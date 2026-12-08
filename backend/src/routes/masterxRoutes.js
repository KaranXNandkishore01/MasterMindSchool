const express = require('express');
const router = express.Router();
const {
  chatWithMasterX,
  confirmAction,
  getConversationHistory,
  getAuditLogs,
  getCAAnalytics,
  chatWithCAAgent,
  exportCAExcel,
} = require('../controllers/masterxController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { apiLimiter } = require('../middleware/rateLimiter');

router.post('/chat', apiLimiter, chatWithMasterX);
router.post('/confirm', protect, confirmAction);
router.get('/history', getConversationHistory);
router.get('/audit-logs', protect, authorize('Management', 'Admin'), getAuditLogs);

// Chartered Accountant AI Analytics, Advisory & Excel Export
router.get('/ca-analytics', protect, authorize('Management', 'Admin', 'Accountant'), getCAAnalytics);
router.post('/ca-chat', protect, authorize('Management', 'Admin', 'Accountant'), apiLimiter, chatWithCAAgent);
router.get('/ca-export', protect, authorize('Management', 'Admin', 'Accountant'), exportCAExcel);

module.exports = router;
