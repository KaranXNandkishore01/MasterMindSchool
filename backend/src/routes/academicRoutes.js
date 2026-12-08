const express = require('express');
const router = express.Router();
const {
  getSyllabus,
  createSyllabusChapter,
  toggleSyllabusTopic,
  getStudentPerformance,
  addStudentRemark,
  addExamMark,
  analyzeClassroomSnapshot,
  getPTMReport,
  getClassPTMSummaries,
  getCalendarEvents,
  createCalendarEvent,
  approveCalendarAnnouncement,
  getInquiries,
  updateInquiryStatus,
} = require('../controllers/academicController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Public read for academic calendar
router.get('/calendar', getCalendarEvents);

// Protected academic routes
router.use(protect);
router.use(authorize('Management', 'Admin', 'Teacher', 'Accountant', 'Student'));

router.route('/syllabus')
  .get(getSyllabus)
  .post(authorize('Management', 'Admin', 'Teacher'), createSyllabusChapter);

router.patch('/syllabus/:chapterId/topics/:topicId', authorize('Management', 'Admin', 'Teacher'), toggleSyllabusTopic);

router.get('/performance/:scholarNo', getStudentPerformance);
router.post('/performance/:scholarNo/remarks', authorize('Management', 'Admin', 'Teacher'), addStudentRemark);
router.post('/performance/:scholarNo/marks', authorize('Management', 'Admin', 'Teacher'), addExamMark);

router.post('/attendance/camera-match', authorize('Management', 'Admin', 'Teacher'), analyzeClassroomSnapshot);

router.get('/ptm/class/:className/:section', authorize('Management', 'Admin', 'Teacher'), getClassPTMSummaries);
router.get('/ptm/:scholarNo', authorize('Management', 'Admin', 'Teacher'), getPTMReport);

router.post('/calendar', authorize('Management', 'Admin'), createCalendarEvent);
router.post('/calendar/:id/approve', authorize('Management', 'Admin'), approveCalendarAnnouncement);

router.get('/inquiries', authorize('Management', 'Admin'), getInquiries);
router.patch('/inquiries/:id', authorize('Management', 'Admin'), updateInquiryStatus);

module.exports = router;
