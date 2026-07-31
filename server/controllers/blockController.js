const db = require('../config/db');

async function toggleBlockUser(req, res) {
    try {
        const blockerId = req.user.id;
        const targetUserId = parseInt(req.params.userId, 10);

        if (blockerId === targetUserId) {
            return res.status(400).json({ error: 'You cannot block yourself.' });
        }

        const checkRes = await db.query(
            'SELECT id FROM blocked_users WHERE blocker_id = $1 AND blocked_id = $2',
            [blockerId, targetUserId]
        );

        if (checkRes.rows.length > 0) {
            // Unblock
            await db.query(
                'DELETE FROM blocked_users WHERE blocker_id = $1 AND blocked_id = $2',
                [blockerId, targetUserId]
            );
            return res.json({ isBlocked: false, message: 'User unblocked successfully.' });
        } else {
            // Block
            await db.query(
                'INSERT INTO blocked_users (blocker_id, blocked_id) VALUES ($1, $2)',
                [blockerId, targetUserId]
            );
            return res.json({ isBlocked: true, message: 'User blocked successfully.' });
        }
    } catch (err) {
        console.error('Toggle block user error:', err);
        return res.status(500).json({ error: 'Server error processing block status.' });
    }
}

async function getBlockedUsers(req, res) {
    try {
        const blockerId = req.user.id;
        const result = await db.query(
            `SELECT u.id, u.name, u.email, u.profile_photo 
             FROM users u
             JOIN blocked_users b ON u.id = b.blocked_id
             WHERE b.blocker_id = $1`,
            [blockerId]
        );
        return res.json({ blockedUsers: result.rows });
    } catch (err) {
        console.error('Get blocked users error:', err);
        return res.status(500).json({ error: 'Server error fetching blocked users.' });
    }
}

module.exports = {
    toggleBlockUser,
    getBlockedUsers
};
