const { Pool } = require('pg');
const path = require('path');
const fs = require('fs');

let pool = null;
let usePg = false;

if (process.env.DATABASE_URL && process.env.DATABASE_URL.trim() !== '') {
    try {
        pool = new Pool({
            connectionString: process.env.DATABASE_URL,
            ssl: process.env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false }
        });
        usePg = true;
        console.log('🔗 Configured PostgreSQL Connection Pool.');
    } catch (err) {
        console.warn('⚠️ Error initializing PostgreSQL pool, falling back to local store:', err.message);
    }
}

// Local JSON File Store Fallback (Zero native compilation needed)
const storeFile = path.join(__dirname, '..', 'chatsphere_store.json');
let localStore = {
    users: [],
    conversations: [],
    conversation_members: [],
    messages: [],
    message_status: [],
    blocked_users: [],
    autoIds: { users: 1, conversations: 1, conversation_members: 1, messages: 1, message_status: 1, blocked_users: 1 }
};

if (!usePg) {
    if (fs.existsSync(storeFile)) {
        try {
            const data = fs.readFileSync(storeFile, 'utf8');
            localStore = JSON.parse(data);
        } catch (e) {
            saveStore();
        }
    } else {
        saveStore();
    }
    console.log('📁 Using local JSON store:', storeFile);
}

function saveStore() {
    if (!usePg) {
        fs.writeFileSync(storeFile, JSON.stringify(localStore, null, 2));
    }
}

async function query(sql, params = []) {
    if (usePg) {
        const res = await pool.query(sql, params);
        return { rows: res.rows, rowCount: res.rowCount };
    } else {
        return handleLocalQuery(sql, params);
    }
}

function handleLocalQuery(sql, params) {
    const s = sql.trim().toUpperCase().replace(/\s+/g, ' ');

    // 1. Users Queries
    if (s.includes('FROM USERS WHERE EMAIL =') || s.includes('FROM USERS  WHERE EMAIL =')) {
        const email = params[0];
        const user = localStore.users.find(u => u.email.toLowerCase() === (email || '').toLowerCase());
        return { rows: user ? [{ ...user }] : [], rowCount: user ? 1 : 0 };
    }
    if (s.includes('INSERT INTO USERS')) {
        const id = localStore.autoIds.users++;
        const newUser = {
            id,
            name: params[0],
            email: params[1],
            password_hash: params[2],
            profile_photo: '',
            bio: 'Hey there! I am using ChatSphere.',
            is_online: 0,
            last_seen: new Date().toISOString(),
            created_at: new Date().toISOString()
        };
        localStore.users.push(newUser);
        saveStore();
        return { rows: [{ ...newUser }], rowCount: 1 };
    }
    if (s.includes('SELECT') && s.includes('FROM USERS WHERE ID =')) {
        const id = parseInt(params[0], 10);
        const user = localStore.users.find(u => u.id === id);
        return { rows: user ? [{ ...user }] : [], rowCount: user ? 1 : 0 };
    }
    if (s.includes('SELECT ID, NAME, EMAIL, PROFILE_PHOTO, BIO, IS_ONLINE') && s.includes('FROM USERS WHERE ID !=')) {
        const currentUserId = parseInt(params[0], 10);
        let list = localStore.users.filter(u => u.id !== currentUserId);
        if (params.length > 1 && params[1]) {
            const search = params[1].replace(/%/g, '').toLowerCase();
            list = list.filter(u => u.name.toLowerCase().includes(search) || u.email.toLowerCase().includes(search));
        }
        return { rows: list, rowCount: list.length };
    }
    if (s.includes('UPDATE USERS SET IS_ONLINE =')) {
        const val = params[0];
        const userId = parseInt(s.includes('WHERE ID = $1') ? params[0] : (params[1] || params[0]), 10);
        const u = localStore.users.find(user => user.id === (s.includes('WHERE ID = $1') ? params[0] : params[s.includes('LAST_SEEN') ? 0 : 0]));
        // find by id parameter
        const targetId = params.length > 1 ? params[params.length - 1] : params[0];
        const user = localStore.users.find(user => user.id === parseInt(targetId, 10));
        if (user) {
            if (s.includes('IS_ONLINE = 1')) user.is_online = 1;
            if (s.includes('IS_ONLINE = 0')) { user.is_online = 0; user.last_seen = new Date().toISOString(); }
            saveStore();
        }
        return { rows: [], rowCount: 1 };
    }
    if (s.includes('UPDATE USERS SET NAME = COALESCE')) {
        const name = params[0];
        const bio = params[1];
        const photo = params[2];
        const id = parseInt(params[3], 10);
        const u = localStore.users.find(user => user.id === id);
        if (u) {
            if (name) u.name = name;
            if (bio) u.bio = bio;
            if (photo) u.profile_photo = photo;
            saveStore();
        }
        return { rows: [], rowCount: 1 };
    }

    // 2. Conversations Queries
    if (s.includes('FROM CONVERSATIONS C') && s.includes('JOIN CONVERSATION_MEMBERS CM')) {
        const userId = parseInt(params[0], 10);
        const memberConvIds = localStore.conversation_members.filter(cm => cm.user_id === userId).map(cm => cm.conversation_id);
        const convs = localStore.conversations.filter(c => memberConvIds.includes(c.id)).sort((a, b) => b.id - a.id);
        return { rows: convs, rowCount: convs.length };
    }
    if (s.includes('INSERT INTO CONVERSATIONS')) {
        const id = localStore.autoIds.conversations++;
        const type = params[0];
        let newConv;
        if (type === 'group') {
            newConv = { id, type: 'group', name: params[0] === 'group' ? params[0] : params[0], avatar: null, created_by: params[1], created_at: new Date().toISOString() };
            if (s.includes('VALUES (\'GROUP\', $1, $2)') || s.includes('VALUES (\'group\', $1, $2)')) {
                newConv.name = params[0];
                newConv.created_by = params[1];
            }
        } else {
            newConv = { id, type: 'direct', name: null, avatar: null, created_by: params[0], created_at: new Date().toISOString() };
        }
        localStore.conversations.push(newConv);
        saveStore();
        return { rows: [newConv], rowCount: 1 };
    }
    if (s.includes('SELECT C.ID FROM CONVERSATIONS C') || (s.includes('CONVERSATION_MEMBERS CM1') && s.includes('CONVERSATION_MEMBERS CM2'))) {
        const u1 = parseInt(params[0], 10);
        const u2 = parseInt(params[1], 10);
        const directConvs = localStore.conversations.filter(c => c.type === 'direct');
        for (const c of directConvs) {
            const members = localStore.conversation_members.filter(cm => cm.conversation_id === c.id).map(cm => cm.user_id);
            if (members.includes(u1) && members.includes(u2)) {
                return { rows: [{ id: c.id }], rowCount: 1 };
            }
        }
        return { rows: [], rowCount: 0 };
    }

    // 3. Conversation Members Queries
    if (s.includes('FROM USERS U JOIN CONVERSATION_MEMBERS CM')) {
        const convId = parseInt(params[0], 10);
        const memberUserIds = localStore.conversation_members.filter(cm => cm.conversation_id === convId).map(cm => cm.user_id);
        const users = localStore.users.filter(u => memberUserIds.includes(u.id));
        return { rows: users, rowCount: users.length };
    }
    if (s.includes('INSERT INTO CONVERSATION_MEMBERS')) {
        const id = localStore.autoIds.conversation_members++;
        const newCm = { id, conversation_id: parseInt(params[0], 10), user_id: parseInt(params[1], 10), joined_at: new Date().toISOString() };
        localStore.conversation_members.push(newCm);
        saveStore();
        return { rows: [newCm], rowCount: 1 };
    }
    if (s.includes('SELECT ID FROM CONVERSATION_MEMBERS WHERE CONVERSATION_ID =')) {
        const convId = parseInt(params[0], 10);
        const userId = parseInt(params[1], 10);
        const cm = localStore.conversation_members.find(m => m.conversation_id === convId && m.user_id === userId);
        return { rows: cm ? [{ id: cm.id }] : [], rowCount: cm ? 1 : 0 };
    }
    if (s.includes('SELECT USER_ID FROM CONVERSATION_MEMBERS WHERE CONVERSATION_ID =')) {
        const convId = parseInt(params[0], 10);
        const members = localStore.conversation_members.filter(m => m.conversation_id === convId);
        if (params.length > 1) {
            const excludeId = parseInt(params[1], 10);
            return { rows: members.filter(m => m.user_id !== excludeId).map(m => ({ user_id: m.user_id })), rowCount: members.length };
        }
        return { rows: members.map(m => ({ user_id: m.user_id })), rowCount: members.length };
    }

    // 4. Messages Queries
    if (s.includes('INSERT INTO MESSAGES')) {
        const id = localStore.autoIds.messages++;
        const newMsg = {
            id,
            conversation_id: parseInt(params[0], 10),
            sender_id: parseInt(params[1], 10),
            message_text: params[2] || '',
            media_url: params[3] || null,
            message_type: params[4] || 'text',
            created_at: new Date().toISOString()
        };
        localStore.messages.push(newMsg);
        saveStore();
        return { rows: [newMsg], rowCount: 1 };
    }
    if (s.includes('FROM MESSAGES M JOIN USERS U') || (s.includes('FROM MESSAGES M') && s.includes('WHERE M.CONVERSATION_ID ='))) {
        const convId = parseInt(params[0], 10);
        const msgs = localStore.messages.filter(m => m.conversation_id === convId).sort((a, b) => a.id - b.id);
        const result = msgs.map(m => {
            const sender = localStore.users.find(u => u.id === m.sender_id);
            return {
                ...m,
                sender_name: sender ? sender.name : 'Unknown',
                sender_avatar: sender ? sender.profile_photo : ''
            };
        });
        return { rows: result, rowCount: result.length };
    }
    if (s.includes('FROM MESSAGES M LEFT JOIN USERS U WHERE M.CONVERSATION_ID =')) {
        const convId = parseInt(params[0], 10);
        const msgs = localStore.messages.filter(m => m.conversation_id === convId).sort((a, b) => b.id - a.id);
        if (msgs.length > 0) {
            const m = msgs[0];
            const sender = localStore.users.find(u => u.id === m.sender_id);
            return { rows: [{ ...m, sender_name: sender ? sender.name : 'Unknown' }], rowCount: 1 };
        }
        return { rows: [], rowCount: 0 };
    }
    if (s.includes('DELETE FROM MESSAGES WHERE ID =')) {
        const id = parseInt(params[0], 10);
        localStore.messages = localStore.messages.filter(m => m.id !== id);
        saveStore();
        return { rows: [], rowCount: 1 };
    }
    if (s.includes('SELECT SENDER_ID FROM MESSAGES WHERE ID =')) {
        const id = parseInt(params[0], 10);
        const msg = localStore.messages.find(m => m.id === id);
        return { rows: msg ? [{ sender_id: msg.sender_id }] : [], rowCount: msg ? 1 : 0 };
    }

    // 5. Message Status Queries
    if (s.includes('INSERT INTO MESSAGE_STATUS')) {
        const id = localStore.autoIds.message_status++;
        const newMs = { id, message_id: parseInt(params[0], 10), user_id: parseInt(params[1], 10), status: params[2] || 'sent', updated_at: new Date().toISOString() };
        localStore.message_status.push(newMs);
        saveStore();
        return { rows: [newMs], rowCount: 1 };
    }
    if (s.includes('SELECT STATUS FROM MESSAGE_STATUS WHERE MESSAGE_ID =')) {
        const msgId = parseInt(params[0], 10);
        const senderId = parseInt(params[1], 10);
        const st = localStore.message_status.find(ms => ms.message_id === msgId && ms.user_id !== senderId);
        return { rows: st ? [{ status: st.status }] : [], rowCount: st ? 1 : 0 };
    }
    if (s.includes('COUNT(*) AS UNREAD_COUNT')) {
        const convId = parseInt(params[0], 10);
        const userId = parseInt(params[1], 10);
        const convMsgIds = localStore.messages.filter(m => m.conversation_id === convId).map(m => m.id);
        const unread = localStore.message_status.filter(ms => convMsgIds.includes(ms.message_id) && ms.user_id === userId && ms.status !== 'seen');
        return { rows: [{ unread_count: unread.length }], rowCount: 1 };
    }
    if (s.includes('UPDATE MESSAGE_STATUS SET STATUS =')) {
        const newStatus = s.includes('DELIVERED') ? 'delivered' : 'seen';
        const msgId = parseInt(params[0], 10);
        const userId = parseInt(params[1], 10);
        localStore.message_status.forEach(ms => {
            if (ms.message_id === msgId && ms.user_id === userId) {
                ms.status = newStatus;
                ms.updated_at = new Date().toISOString();
            }
        });
        saveStore();
        return { rows: [], rowCount: 1 };
    }

    // 6. Blocked Users Queries
    if (s.includes('SELECT ID FROM BLOCKED_USERS WHERE BLOCKER_ID =')) {
        const bId = parseInt(params[0], 10);
        const targetId = parseInt(params[1], 10);
        const entry = localStore.blocked_users.find(b => b.blocker_id === bId && b.blocked_id === targetId);
        return { rows: entry ? [{ id: entry.id }] : [], rowCount: entry ? 1 : 0 };
    }
    if (s.includes('INSERT INTO BLOCKED_USERS')) {
        const id = localStore.autoIds.blocked_users++;
        const newBlock = { id, blocker_id: parseInt(params[0], 10), blocked_id: parseInt(params[1], 10), created_at: new Date().toISOString() };
        localStore.blocked_users.push(newBlock);
        saveStore();
        return { rows: [newBlock], rowCount: 1 };
    }
    if (s.includes('DELETE FROM BLOCKED_USERS WHERE BLOCKER_ID =')) {
        const bId = parseInt(params[0], 10);
        const targetId = parseInt(params[1], 10);
        localStore.blocked_users = localStore.blocked_users.filter(b => !(b.blocker_id === bId && b.blocked_id === targetId));
        saveStore();
        return { rows: [], rowCount: 1 };
    }
    if (s.includes('FROM USERS U JOIN BLOCKED_USERS B ON U.ID = B.BLOCKED_ID')) {
        const bId = parseInt(params[0], 10);
        const blockedUserIds = localStore.blocked_users.filter(b => b.blocker_id === bId).map(b => b.blocked_id);
        const users = localStore.users.filter(u => blockedUserIds.includes(u.id));
        return { rows: users, rowCount: users.length };
    }

    return { rows: [], rowCount: 0 };
}

module.exports = {
    query,
    isPg: () => usePg
};
