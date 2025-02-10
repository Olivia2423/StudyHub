const express = require('express');
const router = express.Router();
const { createGroup, joinGroup } = require('../controllers/groupController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/', authMiddleware, createGroup);
router.post('/:groupId/join', authMiddleware, joinGroup);

module.exports = router;
