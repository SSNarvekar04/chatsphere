const express = require('express');
const router = express.Router();
const { searchUsers, getUserProfile, updateProfile } = require('../controllers/userController');
const { verifyToken } = require('../middleware/auth');

router.get('/', verifyToken, searchUsers);
router.get('/:id', verifyToken, getUserProfile);
router.put('/profile', verifyToken, updateProfile);

module.exports = router;
