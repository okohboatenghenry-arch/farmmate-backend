const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const { list, markRead, markAllRead } = require('../controllers/notificationsController');

const router = express.Router();

router.use(requireAuth);

router.get('/', asyncHandler(list));
router.patch('/read-all', asyncHandler(markAllRead));
router.patch('/:id/read', asyncHandler(markRead));

module.exports = router;
