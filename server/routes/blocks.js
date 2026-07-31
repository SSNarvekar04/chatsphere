const express = require('express');
const router = express.Router();
const { toggleBlockUser, getBlockedUsers } = require('../controllers/blockController');
const { verifyToken } = require('../middleware/auth');

router.get('/', verifyToken, getBlockedUsers);
router.post('/:userId', verifyToken, toggleBlockUser);

module.exports = router;
