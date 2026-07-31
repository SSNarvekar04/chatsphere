const db = require('../config/db');

async function searchUsers(req, res) {
    try {
        const queryStr = req.query.search || '';
        const currentUserId = req.user.id;

        let sql = `
            SELECT id, name, email, profile_photo, bio, is_online, last_seen 
            FROM users 
            WHERE id != $1
        `;
        const params = [currentUserId];

        if (queryStr.trim() !== '') {
            sql += ` AND (LOWER(name) LIKE $2 OR LOWER(email) LIKE $2)`;
            params.push(`%${queryStr.toLowerCase().trim()}%`);
        }

        sql += ` ORDER BY name ASC LIMIT 30`;

        const result = await db.query(sql, params);
        return res.json({ users: result.rows });
    } catch (err) {
        console.error('Search users error:', err);
        return res.status(500).json({ error: 'Server error searching users.' });
    }
}

async function getUserProfile(req, res) {
    try {
        const userId = req.params.id;
        const result = await db.query(
            'SELECT id, name, email, profile_photo, bio, is_online, last_seen, created_at FROM users WHERE id = $1',
            [userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found.' });
        }

        return res.json({ user: result.rows[0] });
    } catch (err) {
        console.error('Get user profile error:', err);
        return res.status(500).json({ error: 'Server error fetching user profile.' });
    }
}

async function updateProfile(req, res) {
    try {
        const currentUserId = req.user.id;
        const { name, bio, profile_photo } = req.body;

        await db.query(
            `UPDATE users 
             SET name = COALESCE($1, name), 
                 bio = COALESCE($2, bio), 
                 profile_photo = COALESCE($3, profile_photo) 
             WHERE id = $4`,
            [name, bio, profile_photo, currentUserId]
        );

        const updated = await db.query(
            'SELECT id, name, email, profile_photo, bio, is_online, last_seen FROM users WHERE id = $1',
            [currentUserId]
        );

        return res.json({
            message: 'Profile updated successfully',
            user: updated.rows[0]
        });
    } catch (err) {
        console.error('Update profile error:', err);
        return res.status(500).json({ error: 'Server error updating profile.' });
    }
}

module.exports = {
    searchUsers,
    getUserProfile,
    updateProfile
};
