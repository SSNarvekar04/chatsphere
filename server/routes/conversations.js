const express = require('express');
const router = express.Router();
const { getConversations, createConversation } = require('../controllers/chatController');
const { verifyToken } = require('../middleware/auth');

router.get('/', verifyToken, getConversations);
router.post('/', verifyToken, createConversation);

module.exports = router;
