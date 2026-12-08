const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AgentConversation = require('../models/AgentConversation');
const AuditLog = require('../models/AuditLog');
const { processChat, confirmHighRiskAction } = require('../services/masterx/agentService');
const { computeCAFinancialReport, generateCAExcelBuffer, askCAAdvisor } = require('../services/masterx/caService');

// Resolves optional authenticated user without blocking public guests
async function resolveActor(req) {
  let token = req.cookies?.jwt;
  if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token || token === 'local_demo_token' || token === 'local_teacher_token') {
    return { role: 'Guest', userId: 'guest', name: 'Visitor' };
  }

  try {
    const jwtSecret = process.env.JWT_SECRET || 'mmps_sec_6c9ba1c3c060bbbef50fc02e0117e19eb3ca77e8a1219ae6558903a107a9c548';
    const decoded = jwt.verify(token, jwtSecret);
    const user = await User.findById(decoded.userId).select('-password').lean();
    if (!user) return { role: 'Guest', userId: 'guest', name: 'Visitor' };
    if (user.tokenVersion && decoded.tokenVersion && decoded.tokenVersion < user.tokenVersion) {
      return { role: 'Guest', userId: 'guest', name: 'Visitor' };
    }
    if (user.sessionRevokedAt && decoded.iat && decoded.iat * 1000 < new Date(user.sessionRevokedAt).getTime()) {
      return { role: 'Guest', userId: 'guest', name: 'Visitor' };
    }
    return {
      userId: String(user._id),
      managementId: user.managementId,
      name: user.name || user.managementId,
      role: user.role,
      scholarNo: user.scholarNo || '',
      assignedClass: user.assignedClass,
      assignedSection: user.assignedSection,
    };
  } catch {
    return { role: 'Guest', userId: 'guest', name: 'Visitor' };
  }
}

exports.chatWithMasterX = async (req, res) => {
  try {
    const { message, sessionId = 'default', currentPath = '/' } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({ success: false, message: 'Message is required.' });
    }
    const actor = await resolveActor(req);
    const response = await processChat({
      message: String(message).trim(),
      sessionId: String(sessionId),
      actor,
      currentPath,
    });
    res.json({ success: true, role: actor.role, ...response });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.confirmAction = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ success: false, message: 'Confirmation token is required.' });
    }
    const actor = await resolveActor(req);
    if (actor.role === 'Guest') {
      return res.status(401).json({ success: false, message: 'Authentication required to confirm actions.' });
    }
    const result = await confirmHighRiskAction({ token, actor });
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.getConversationHistory = async (req, res) => {
  try {
    const actor = await resolveActor(req);
    if (!actor || actor.role === 'Guest') {
      return res.json({ success: true, messages: [] });
    }
    const sessionId = String(req.query.sessionId || 'default');
    const doc = await AgentConversation.findOne({ sessionId, userId: String(actor.userId) }).lean();
    res.json({ success: true, messages: doc?.messages || [] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getAuditLogs = async (req, res) => {
  try {
    const logs = await AuditLog.find({}).sort({ createdAt: -1 }).limit(100).lean();
    res.json({ success: true, count: logs.length, data: logs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get Chartered Accountant Financial, 18% GST & P&L Analytics
// @route   GET /api/masterx/ca-analytics
// @access  Private (Management, Admin, Accountant)
exports.getCAAnalytics = async (req, res) => {
  try {
    const { className = 'All', monthYear = '2026-11', gstMode = 'exclusive' } = req.query;
    const report = await computeCAFinancialReport({
      className: String(className),
      monthYear: String(monthYear),
      gstMode: gstMode === 'inclusive' ? 'inclusive' : 'exclusive',
    });
    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Chartered Accountant AI Personalized Chat & Advisory
// @route   POST /api/masterx/ca-chat
// @access  Private (Management, Admin, Accountant)
exports.chatWithCAAgent = async (req, res) => {
  try {
    const { message, sessionId = 'ca-desk', className = 'All', monthYear = '2026-11', gstMode = 'exclusive' } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({ success: false, message: 'Message is required.' });
    }
    const actor = await resolveActor(req);
    const result = await askCAAdvisor({
      message: String(message).trim(),
      actor,
      className: String(className),
      monthYear: String(monthYear),
      gstMode: gstMode === 'inclusive' ? 'inclusive' : 'exclusive',
    });

    try {
      await AgentConversation.findOneAndUpdate(
        { sessionId: String(sessionId), userId: String(actor.userId) },
        {
          $set: { userRole: actor.role, lastActiveAt: new Date() },
          $push: {
            messages: {
              $each: [
                { role: 'user', content: String(message).trim(), timestamp: new Date() },
                { role: 'assistant', content: result.reply, toolUsed: result.toolUsed, structuredData: result.structuredData, timestamp: new Date() },
              ],
              $slice: -40,
            },
          },
        },
        { upsert: true, returnDocument: 'after' }
      );
    } catch (histErr) {
      console.warn('[CA History Notice]:', histErr.message);
    }

    res.json({
      success: true,
      reply: result.reply,
      toolUsed: result.toolUsed,
      structuredData: result.structuredData,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Export Multi-Sheet Chartered Accountant Excel Workbook (.xlsx)
// @route   GET /api/masterx/ca-export
// @access  Private (Management, Admin, Accountant)
exports.exportCAExcel = async (req, res) => {
  try {
    const { className = 'All', monthYear = '2026-11', gstMode = 'exclusive' } = req.query;
    const actor = await resolveActor(req);
    const buffer = await generateCAExcelBuffer({
      className: String(className),
      monthYear: String(monthYear),
      gstMode: gstMode === 'inclusive' ? 'inclusive' : 'exclusive',
      actor,
    });
    const safeMonth = String(monthYear).replace(/[^a-z0-9_-]/gi, '');
    const filename = `MMPS_CA_Financial_GST_Report_${safeMonth}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(Buffer.from(buffer));
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
