const express = require('express');
const router = express.Router();
const {
  getStaffOverview,
  getStaff,
  getStaffById,
  createStaff,
  updateStaff,
  deleteStaff,
  relieveStaff,
  wipeDummyStaff,
  punchSelfieAttendance,
  getStaffAttendanceRoster,
  adjustStaffAttendance,
  getStaffLeaves,
  createStaffLeave,
  updateStaffLeaveStatus,
  getStaffPayroll,
  disburseStaffSalary,
  staffPortalLogin,
  getStaffPersonalAttendance,
  getTeacherSelfWorkspace,
  applyTeacherLeave,
  submitStaffTicket,
  getStaffTickets,
} = require('../controllers/staffController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { authLimiter, publicFormLimiter } = require('../middleware/rateLimiter');

// Public / Mobile Attendance punch route (staff can punch directly from smartphone with camera & geolocation)
router.post('/attendance/punch', publicFormLimiter, punchSelfieAttendance);

// Staff Self-Service Portal Routes (Protected by login credentials & rate-limited)
router.post('/portal/login', authLimiter, staffPortalLogin);
router.get('/portal/my-attendance', getStaffPersonalAttendance);
router.post('/portal/helpdesk', publicFormLimiter, submitStaffTicket);
router.get('/portal/helpdesk', getStaffTickets);

// Protected ERP Routes
router.use(protect);

// Teacher & Staff Self-Service (Read-only track record + leave application)
router.get('/teacher/self', authorize('Teacher', 'Management', 'Admin', 'Accountant'), getTeacherSelfWorkspace);
router.post('/teacher/apply-leave', authorize('Teacher', 'Management', 'Admin', 'Accountant'), applyTeacherLeave);

router.get('/overview', authorize('Management', 'Admin', 'Accountant', 'Teacher'), getStaffOverview);

router.route('/')
  .get(authorize('Management', 'Admin', 'Accountant', 'Teacher'), getStaff)
  .post(authorize('Management', 'Admin'), createStaff);

router.get('/attendance/roster', authorize('Management', 'Admin', 'Accountant'), getStaffAttendanceRoster);
// Teachers cannot manually adjust/edit attendance records
router.post('/attendance/adjust', authorize('Management', 'Admin'), adjustStaffAttendance);

router.route('/leaves')
  .get(authorize('Management', 'Admin', 'Accountant', 'Teacher'), getStaffLeaves)
  .post(authorize('Management', 'Admin', 'Teacher'), createStaffLeave);

// Teachers cannot approve/reject or edit leave status
router.patch('/leaves/:id/status', authorize('Management', 'Admin'), updateStaffLeaveStatus);

router.get('/payroll', authorize('Management', 'Admin', 'Accountant'), getStaffPayroll);
router.get('/payroll/list', authorize('Management', 'Admin', 'Accountant'), getStaffPayroll);
router.post('/payroll/disburse', authorize('Management', 'Admin'), disburseStaffSalary);
router.post('/payroll/disburse/:id', authorize('Management', 'Admin'), disburseStaffSalary);

router.delete('/wipe/dummy', authorize('Management', 'Admin'), wipeDummyStaff);
router.post('/:id/relieve', authorize('Management', 'Admin'), relieveStaff);

router.route('/:id')
  .get(authorize('Management', 'Admin', 'Accountant', 'Teacher'), getStaffById)
  .put(authorize('Management', 'Admin'), updateStaff)
  .delete(authorize('Management', 'Admin'), deleteStaff);

module.exports = router;
