const db = require('../config/db');

// Get all conversations for current user
async function getConversations(req, res) {
    try {
        const userId = req.user.id;

        const convsRes = await db.query(
            `SELECT c.id, c.type, c.name, c.avatar, c.created_at
             FROM conversations c
             JOIN conversation_members cm ON c.id = cm.conversation_id
             WHERE cm.user_id = $1
             ORDER BY c.id DESC`,
            [userId]
        );

        const conversations = [];

        for (const conv of convsRes.rows) {
            // Get members
            const membersRes = await db.query(
                `SELECT u.id, u.name, u.email, u.profile_photo, u.bio, u.is_online, u.last_seen
                 FROM users u
                 JOIN conversation_members cm ON u.id = cm.user_id
                 WHERE cm.conversation_id = $1`,
                [conv.id]
            );
            conv.members = membersRes.rows;

            // For direct conversations, dynamic name and avatar from partner
            if (conv.type === 'direct') {
                const partner = conv.members.find(m => m.id !== userId) || conv.members[0];
                conv.displayName = partner ? partner.name : 'Unknown User';
                conv.displayAvatar = partner ? partner.profile_photo : '';
                conv.partner = partner;
            } else {
                conv.displayName = conv.name || 'Group Chat';
                conv.displayAvatar = conv.avatar || '';
            }

            // Get last message
            const lastMsgRes = await db.query(
                `SELECT m.id, m.sender_id, m.message_text, m.media_url, m.message_type, m.created_at, u.name as sender_name
                 FROM messages m
                 LEFT JOIN users u ON m.sender_id = u.id
                 WHERE m.conversation_id = $1
                 ORDER BY m.id DESC LIMIT 1`,
                [conv.id]
            );
            conv.lastMessage = lastMsgRes.rows[0] || null;

            // Get unread count
            const unreadRes = await db.query(
                `SELECT COUNT(*) as unread_count
                 FROM messages m
                 JOIN message_status ms ON m.id = ms.message_id
                 WHERE m.conversation_id = $1 AND ms.user_id = $2 AND ms.status != 'seen'`,
                [conv.id, userId]
            );
            conv.unreadCount = parseInt(unreadRes.rows[0]?.unread_count || '0', 10);

            conversations.push(conv);
        }

        return res.json({ conversations });
    } catch (err) {
        console.error('Get conversations error:', err);
        return res.status(500).json({ error: 'Server error fetching conversations.' });
    }
}

// Create or get existing conversation (1-on-1 or group)
async function createConversation(req, res) {
    try {
        const userId = req.user.id;
        const { recipientId, isGroup, name, memberIds } = req.body;

        if (isGroup) {
            if (!name || !memberIds || !Array.isArray(memberIds) || memberIds.length === 0) {
                return res.status(400).json({ error: 'Group name and at least one member are required.' });
            }

            const allMembers = Array.from(new Set([...memberIds, userId]));

            const newConv = await db.query(
                `INSERT INTO conversations (type, name, created_by) VALUES ('group', $1, $2) RETURNING id, type, name, created_at`,
                [name, userId]
            );
            const convId = newConv.rows[0].id;

            for (const mId of allMembers) {
                await db.query(
                    `INSERT INTO conversation_members (conversation_id, user_id) VALUES ($1, $2)`,
                    [convId, mId]
                );
            }

            return res.status(201).json({ conversationId: convId, type: 'group', name });
        } else {
            if (!recipientId) {
                return res.status(400).json({ error: 'Recipient ID is required for direct message.' });
            }

            // Check if direct conversation already exists between userId and recipientId
            const existingRes = await db.query(
                `SELECT c.id 
                 FROM conversations c
                 JOIN conversation_members cm1 ON c.id = cm1.conversation_id
                 JOIN conversation_members cm2 ON c.id = cm2.conversation_id
                 WHERE c.type = 'direct' AND cm1.user_id = $1 AND cm2.user_id = $2`,
                [userId, recipientId]
            );

            if (existingRes.rows.length > 0) {
                return res.json({ conversationId: existingRes.rows[0].id, type: 'direct' });
            }

            const newConv = await db.query(
                `INSERT INTO conversations (type, created_by) VALUES ('direct', $1) RETURNING id, type, created_at`,
                [userId]
            );
            const convId = newConv.rows[0].id;

            await db.query(
                `INSERT INTO conversation_members (conversation_id, user_id) VALUES ($1, $2)`,
                [convId, userId]
            );
            await db.query(
                `INSERT INTO conversation_members (conversation_id, user_id) VALUES ($1, $2)`,
                [convId, recipientId]
            );

            return res.status(201).json({ conversationId: convId, type: 'direct' });
        }
    } catch (err) {
        console.error('Create conversation error:', err);
        return res.status(500).json({ error: 'Server error creating conversation.' });
    }
}

// Fetch message history for a conversation
async function getMessages(req, res) {
    try {
        const { conversationId } = req.params;
        const userId = req.user.id;

        // Verify membership
        const memberCheck = await db.query(
            `SELECT id FROM conversation_members WHERE conversation_id = $1 AND user_id = $2`,
            [conversationId, userId]
        );
        if (memberCheck.rows.length === 0) {
            return res.status(403).json({ error: 'Not authorized to view messages in this conversation.' });
        }

        const msgsRes = await db.query(
            `SELECT m.id, m.conversation_id, m.sender_id, m.message_text, m.media_url, m.message_type, m.created_at,
                    u.name as sender_name, u.profile_photo as sender_avatar
             FROM messages m
             JOIN users u ON m.sender_id = u.id
             WHERE m.conversation_id = $1
             ORDER BY m.id ASC`,
            [conversationId]
        );

        // Get status map for current user's sent messages or received messages
        for (const msg of msgsRes.rows) {
            const statusRes = await db.query(
                `SELECT status FROM message_status WHERE message_id = $1 AND user_id != $2 LIMIT 1`,
                [msg.id, msg.sender_id]
            );
            msg.status = statusRes.rows[0]?.status || 'sent';
        }

        // Mark messages as seen for current user
        await db.query(
            `UPDATE message_status 
             SET status = 'seen', updated_at = CURRENT_TIMESTAMP
             WHERE message_id IN (SELECT id FROM messages WHERE conversation_id = $1) AND user_id = $2 AND status != 'seen'`,
            [conversationId, userId]
        );

        return res.json({ messages: msgsRes.rows });
    } catch (err) {
        console.error('Get messages error:', err);
        return res.status(500).json({ error: 'Server error fetching messages.' });
    }
}

// Send a message
async function sendMessage(req, res) {
    try {
        const userId = req.user.id;
        const { conversation_id, message_text, media_url, message_type } = req.body;

        if (!conversation_id) {
            return res.status(400).json({ error: 'Conversation ID is required.' });
        }

        const newMsgRes = await db.query(
            `INSERT INTO messages (conversation_id, sender_id, message_text, media_url, message_type)
             VALUES ($1, $2, $3, $4, $5) RETURNING id, conversation_id, sender_id, message_text, media_url, message_type, created_at`,
            [conversation_id, userId, message_text || '', media_url || null, message_type || 'text']
        );
        const newMsg = newMsgRes.rows[0];

        // Fetch sender details
        const senderRes = await db.query(`SELECT name, profile_photo FROM users WHERE id = $1`, [userId]);
        newMsg.sender_name = senderRes.rows[0]?.name;
        newMsg.sender_avatar = senderRes.rows[0]?.profile_photo;

        // Get all members of conversation except sender to add status records
        const membersRes = await db.query(
            `SELECT user_id FROM conversation_members WHERE conversation_id = $1 AND user_id != $2`,
            [conversation_id, userId]
        );

        for (const m of membersRes.rows) {
            await db.query(
                `INSERT INTO message_status (message_id, user_id, status) VALUES ($1, $2, 'sent')`,
                [newMsg.id, m.user_id]
            );
        }

        newMsg.status = 'sent';

        return res.status(201).json({ message: newMsg });
    } catch (err) {
        console.error('Send message error:', err);
        return res.status(500).json({ error: 'Server error sending message.' });
    }
}

// Delete message
async function deleteMessage(req, res) {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        const msgRes = await db.query('SELECT sender_id FROM messages WHERE id = $1', [id]);
        if (msgRes.rows.length === 0) {
            return res.status(404).json({ error: 'Message not found.' });
        }

        if (msgRes.rows[0].sender_id !== userId) {
            return res.status(403).json({ error: 'You can only delete your own messages.' });
        }

        await db.query('DELETE FROM messages WHERE id = $1', [id]);
        return res.json({ message: 'Message deleted successfully', id: parseInt(id, 10) });
    } catch (err) {
        console.error('Delete message error:', err);
        return res.status(500).json({ error: 'Server error deleting message.' });
    }
}

module.exports = {
    getConversations,
    createConversation,
    getMessages,
    sendMessage,
    deleteMessage
};
