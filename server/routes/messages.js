const express = require('express');
const router = express.Router();
const { getMessages, sendMessage, deleteMessage } = require('../controllers/chatController');
const { verifyToken } = require('../middleware/auth');

router.get('/:conversationId', verifyToken, getMessages);
router.post('/', verifyToken, sendMessage);
router.delete('/:id', verifyToken, deleteMessage);

module.exports = router;
