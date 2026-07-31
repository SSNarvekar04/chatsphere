const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../middleware/auth');
const db = require('../config/db');

// Map of userId -> Set of socket.id
const activeUsers = new Map();

function initSocket(io) {
    // Middleware to authenticate socket connection via JWT token
    io.use((socket, next) => {
        const token = socket.handshake.auth?.token || socket.handshake.query?.token;
        if (!token) {
            return next(new Error('Authentication token required'));
        }

        try {
            const decoded = jwt.verify(token, JWT_SECRET);
            socket.user = decoded;
            next();
        } catch (err) {
            return next(new Error('Invalid socket authentication token'));
        }
    });

    io.on('connection', async (socket) => {
        const userId = socket.user.id;
        console.log(`⚡ User connected to socket: ${socket.user.name} (ID: ${userId})`);

        // Register user in activeUsers map
        if (!activeUsers.has(userId)) {
            activeUsers.set(userId, new Set());
        }
        activeUsers.get(userId).add(socket.id);

        // Update database presence to online
        try {
            await db.query(`UPDATE users SET is_online = 1 WHERE id = $1`, [userId]);
            // Broadcast user online event
            io.emit('user_online', { userId, isOnline: true });
        } catch (err) {
            console.error('Error setting user online:', err.message);
        }

        // Join personal room for targeted alerts/notifications
        socket.join(`user_${userId}`);

        // Join specific conversation room
        socket.on('join_conversation', ({ conversationId }) => {
            if (conversationId) {
                const roomName = `conv_${conversationId}`;
                socket.join(roomName);
                console.log(`👤 User ${userId} joined room ${roomName}`);
            }
        });

        // Leave conversation room
        socket.on('leave_conversation', ({ conversationId }) => {
            if (conversationId) {
                const roomName = `conv_${conversationId}`;
                socket.leave(roomName);
            }
        });

        // Typing start indicator
        socket.on('typing_start', ({ conversationId }) => {
            socket.to(`conv_${conversationId}`).emit('typing_start', {
                conversationId,
                userId,
                userName: socket.user.name
            });
        });

        // Typing stop indicator
        socket.on('typing_stop', ({ conversationId }) => {
            socket.to(`conv_${conversationId}`).emit('typing_stop', {
                conversationId,
                userId
            });
        });

        // Send real-time message
        socket.on('send_message', async (messageData) => {
            const { conversation_id, message_text, media_url, message_type } = messageData;
            try {
                // Save to database
                const newMsgRes = await db.query(
                    `INSERT INTO messages (conversation_id, sender_id, message_text, media_url, message_type)
                     VALUES ($1, $2, $3, $4, $5) RETURNING id, conversation_id, sender_id, message_text, media_url, message_type, created_at`,
                    [conversation_id, userId, message_text || '', media_url || null, message_type || 'text']
                );
                const msg = newMsgRes.rows[0];

                const senderRes = await db.query(`SELECT name, profile_photo FROM users WHERE id = $1`, [userId]);
                msg.sender_name = senderRes.rows[0]?.name;
                msg.sender_avatar = senderRes.rows[0]?.profile_photo;
                msg.status = 'sent';

                // Broadcast to room
                io.to(`conv_${conversation_id}`).emit('receive_message', msg);

                // Notify offline/other members for conversation preview update
                const membersRes = await db.query(
                    `SELECT user_id FROM conversation_members WHERE conversation_id = $1`,
                    [conversation_id]
                );
                for (const member of membersRes.rows) {
                    io.to(`user_${member.user_id}`).emit('conversation_updated', {
                        conversationId: conversation_id,
                        lastMessage: msg
                    });
                }
            } catch (err) {
                console.error('Socket send_message error:', err);
            }
        });

        // Mark message as delivered
        socket.on('message_delivered', async ({ messageId, conversationId }) => {
            try {
                await db.query(
                    `UPDATE message_status SET status = 'delivered', updated_at = CURRENT_TIMESTAMP WHERE message_id = $1 AND user_id = $2`,
                    [messageId, userId]
                );
                io.to(`conv_${conversationId}`).emit('message_status_updated', {
                    messageId,
                    status: 'delivered',
                    userId
                });
            } catch (err) {
                console.error('Error updating delivered status:', err);
            }
        });

        // Mark message as seen
        socket.on('message_seen', async ({ messageId, conversationId }) => {
            try {
                await db.query(
                    `UPDATE message_status SET status = 'seen', updated_at = CURRENT_TIMESTAMP WHERE message_id = $1 AND user_id = $2`,
                    [messageId, userId]
                );
                io.to(`conv_${conversationId}`).emit('message_status_updated', {
                    messageId,
                    status: 'seen',
                    userId
                });
            } catch (err) {
                console.error('Error updating seen status:', err);
            }
        });

        // Handle disconnect
        socket.on('disconnect', async () => {
            console.log(`🔌 User disconnected: ${socket.user.name} (ID: ${userId})`);

            if (activeUsers.has(userId)) {
                const userSockets = activeUsers.get(userId);
                userSockets.delete(socket.id);
                if (userSockets.size === 0) {
                    activeUsers.delete(userId);

                    // Update presence in database
                    try {
                        await db.query(
                            `UPDATE users SET is_online = 0, last_seen = CURRENT_TIMESTAMP WHERE id = $1`,
                            [userId]
                        );
                        io.emit('user_offline', { userId, lastSeen: new Date().toISOString() });
                    } catch (err) {
                        console.error('Error setting user offline:', err.message);
                    }
                }
            }
        });
    });
}

module.exports = {
    initSocket
};
