import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import {
  Camera,
  BookOpen,
  FileText,
  CalendarDays,
  CheckCircle2,
  Plus,
  Printer,
  Sparkles,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';

const AcademicOperationsHub = ({
  selectedClass = 'Class 10',
  selectedSection = 'A',
  studentsList = [],
  userRole = 'Teacher',
  initialTab = 'syllabus',
}) => {
  const [subTab, setSubTab] = useState(initialTab);

  // Syllabus State
  const [chapters, setChapters] = useState([]);
  const [overallPct, setOverallPct] = useState(0);
  const [newChapter, setNewChapter] = useState({ subject: '', chapterTitle: '', topicsText: '' });
  const [syllabusMsg, setSyllabusMsg] = useState('');

  // Remarks / Marks / PTM State
  const [selectedScholar, setSelectedScholar] = useState('');
  const [ptmReport, setPtmReport] = useState(null);
  const [remarkForm, setRemarkForm] = useState({ category: 'Academic', remark: '', recommendation: '' });
  const [markForm, setMarkForm] = useState({ examName: 'Half-Yearly', subject: '', marksObtained: '', maxMarks: '100' });
  const [perfMsg, setPerfMsg] = useState('');

  // Camera Attendance State
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [capturedImg, setCapturedImg] = useState('');
  const [cameraReview, setCameraReview] = useState([]);
  const [cameraMsg, setCameraMsg] = useState('');

  // Academic Calendar State
  const [events, setEvents] = useState([]);
  const [eventForm, setEventForm] = useState({
    title: '',
    category: 'School Holiday',
    startDate: '',
    description: '',
    autoPublish: false,
  });
  const [calMsg, setCalMsg] = useState('');

  const [fetchedStudents, setFetchedStudents] = useState([]);
  const activeStudents = studentsList.length > 0 ? studentsList : fetchedStudents;

  const loadSyllabus = useCallback(() => {
    axios
      .get('/api/academic/syllabus', { params: { className: selectedClass, section: selectedSection }, withCredentials: true })
      .then((res) => {
        if (res.data?.success) {
          setChapters(res.data.data || []);
          setOverallPct(res.data.overallPercentage || 0);
        }
      })
      .catch(() => {});
  }, [selectedClass, selectedSection]);

  const loadCalendar = useCallback(() => {
    axios
      .get('/api/academic/calendar', { withCredentials: true })
      .then((res) => {
        if (res.data?.success) setEvents(res.data.data || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadSyllabus();
    loadCalendar();
    if (studentsList.length === 0) {
      axios
        .get('/api/erp/students', { params: { limit: 60, status: 'Active' }, withCredentials: true })
        .then((res) => {
          if (res.data?.success && Array.isArray(res.data.data)) {
            setFetchedStudents(res.data.data);
          }
        })
        .catch(() => {});
    }
  }, [loadSyllabus, loadCalendar, studentsList.length]);

  const handleAddChapter = async (e) => {
    e.preventDefault();
    setSyllabusMsg('');
    const topics = newChapter.topicsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    try {
      await axios.post(
        '/api/academic/syllabus',
        {
          className: selectedClass,
          section: selectedSection,
          subject: newChapter.subject,
          chapterTitle: newChapter.chapterTitle,
          topics,
        },
        { withCredentials: true }
      );
      setNewChapter({ subject: '', chapterTitle: '', topicsText: '' });
      setSyllabusMsg('Chapter & topics saved.');
      loadSyllabus();
    } catch (err) {
      setSyllabusMsg(err.response?.data?.message || 'Failed to save chapter.');
    }
  };

  const handleToggleTopic = async (chapterId, topicId, currentCompleted) => {
    try {
      await axios.patch(
        `/api/academic/syllabus/${chapterId}/topics/${topicId}`,
        { completed: !currentCompleted },
        { withCredentials: true }
      );
      loadSyllabus();
    } catch {
      // Ignore
    }
  };

  const fetchPTM = async (scholarNo) => {
    if (!scholarNo) return;
    try {
      const res = await axios.get(`/api/academic/ptm/${scholarNo}`, { withCredentials: true });
      if (res.data?.success) setPtmReport(res.data.data);
    } catch (err) {
      setPerfMsg(err.response?.data?.message || 'Unable to load PTM dossier.');
    }
  };

  const handleAddRemark = async (e) => {
    e.preventDefault();
    if (!selectedScholar) return;
    try {
      await axios.post(`/api/academic/performance/${selectedScholar}/remarks`, remarkForm, { withCredentials: true });
      setRemarkForm({ category: 'Academic', remark: '', recommendation: '' });
      setPerfMsg('Remark added to student progress history.');
      fetchPTM(selectedScholar);
    } catch (err) {
      setPerfMsg(err.response?.data?.message || 'Error saving remark.');
    }
  };

  const handleAddMark = async (e) => {
    e.preventDefault();
    if (!selectedScholar) return;
    try {
      await axios.post(`/api/academic/performance/${selectedScholar}/marks`, markForm, { withCredentials: true });
      setMarkForm({ examName: 'Half-Yearly', subject: '', marksObtained: '', maxMarks: '100' });
      setPerfMsg('Exam mark recorded.');
      fetchPTM(selectedScholar);
    } catch (err) {
      setPerfMsg(err.response?.data?.message || 'Error saving mark.');
    }
  };

  useEffect(() => {
    const videoEl = videoRef.current;
    if (cameraOn && videoEl && streamRef.current) {
      videoEl.srcObject = streamRef.current;
      videoEl.play().catch(() => {});
    }
  }, [cameraOn]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    setCameraMsg('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraMsg('Camera API unavailable. Open over HTTPS and enable camera permission.');
      return;
    }
    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      }
      streamRef.current = stream;
      setCameraOn(true);
    } catch {
      setCameraMsg('Camera access unavailable or denied. Use manual attendance or allow camera permission.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOn(false);
  };

  const captureClassroom = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    if (videoRef.current.readyState < 2 || !videoRef.current.videoWidth) {
      setCameraMsg('Camera stream is still initializing. Wait a moment and capture again.');
      return;
    }
    const canvas = canvasRef.current;
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    canvas.getContext('2d').drawImage(videoRef.current, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
    setCapturedImg(dataUrl);
    stopCamera();

    try {
      const res = await axios.post(
        '/api/academic/attendance/camera-match',
        { className: selectedClass, section: selectedSection, imageCaptured: true, detectedFacesCount: 0 },
        { withCredentials: true }
      );
      if (res.data?.success) {
        setCameraReview(res.data.reviewList || []);
        setCameraMsg(res.data.complianceNotice);
      }
    } catch (err) {
      setCameraMsg(err.response?.data?.message || 'Unable to prepare verification roster.');
    }
  };

  const confirmAndSaveCameraAttendance = async () => {
    if (cameraReview.length === 0) return;
    const unverified = cameraReview.filter((r) => r.suggestedStatus === 'Unverified');
    if (unverified.length > 0) {
      setCameraMsg(`Please verify all ${unverified.length} unverified student(s) as Present or Absent before saving.`);
      return;
    }
    try {
      await axios.post(
        '/api/erp/attendance',
        {
          className: selectedClass,
          section: selectedSection,
          date: new Date().toISOString().split('T')[0],
          records: cameraReview.map((r) => ({
            student: r.student,
            scholarNo: r.scholarNo,
            rollNo: r.rollNo,
            studentName: r.studentName,
            status: r.suggestedStatus,
            remarks: 'Teacher-confirmed camera attendance',
          })),
        },
        { withCredentials: true }
      );
      setCameraMsg('Attendance verified and saved permanently to register.');
    } catch (err) {
      setCameraMsg(err.response?.data?.message || 'Error saving confirmed attendance.');
    }
  };

  const handleAddEvent = async (e) => {
    e.preventDefault();
    setCalMsg('');
    try {
      await axios.post('/api/academic/calendar', eventForm, { withCredentials: true });
      setEventForm({ title: '', category: 'School Holiday', startDate: '', description: '', autoPublish: false });
      setCalMsg('Event added to Academic Calendar.');
      loadCalendar();
    } catch (err) {
      setCalMsg(err.response?.data?.message || 'Unable to save event.');
    }
  };

  const handleApproveEvent = async (id) => {
    try {
      await axios.post(`/api/academic/calendar/${id}/approve`, {}, { withCredentials: true });
      setCalMsg('Notice approved and published to school Noticeboard.');
      loadCalendar();
    } catch (err) {
      setCalMsg(err.response?.data?.message || 'Unable to publish notice.');
    }
  };

  return (
    <div className="space-y-6 text-[#202020]">
      {/* Sub-navigation Pills */}
      <div className="flex flex-wrap gap-2 border-b border-[#D9D9D9] pb-3">
        {[
          { id: 'syllabus', label: 'Syllabus Tracker', icon: <BookOpen size={15} strokeWidth={1.75} /> },
          { id: 'ptm', label: 'Remarks, Marks & PTM', icon: <FileText size={15} strokeWidth={1.75} /> },
          { id: 'camera', label: 'AI Camera Attendance', icon: <Camera size={15} strokeWidth={1.75} /> },
          { id: 'calendar', label: 'Academic Calendar & Auto-Notices', icon: <CalendarDays size={15} strokeWidth={1.75} /> },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer border ${
              subTab === tab.id
                ? 'bg-[#151B4B] text-white border-[#151B4B]'
                : 'bg-white text-[#737373] hover:text-[#202020] hover:bg-[#F7F7F7] border-[#D9D9D9]'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* 1. SYLLABUS TRACKER */}
      {subTab === 'syllabus' && (
        <div className="swiss-card p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#D9D9D9]">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#202020] tracking-tight">
                Syllabus Progress — {selectedClass} ({selectedSection})
              </h3>
              <p className="text-xs text-[#737373] mt-0.5">
                Overall Completion: <span className="text-[#151B4B] font-bold tabular-nums">{overallPct}%</span>
              </p>
            </div>
          </div>

          <form onSubmit={handleAddChapter} className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-[#F7F7F7] p-4 rounded-lg border border-[#D9D9D9]">
            <input
              type="text"
              placeholder="Subject (e.g. Physics)"
              value={newChapter.subject}
              onChange={(e) => setNewChapter((p) => ({ ...p, subject: e.target.value }))}
              required
              className="swiss-input px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Chapter Title"
              value={newChapter.chapterTitle}
              onChange={(e) => setNewChapter((p) => ({ ...p, chapterTitle: e.target.value }))}
              required
              className="swiss-input px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Topics (comma separated)"
              value={newChapter.topicsText}
              onChange={(e) => setNewChapter((p) => ({ ...p, topicsText: e.target.value }))}
              required
              className="swiss-input px-3 py-2 text-xs"
            />
            <button type="submit" className="swiss-btn-primary px-4 py-2 text-xs flex items-center justify-center gap-1.5 cursor-pointer">
              <Plus size={14} /> Add Chapter
            </button>
          </form>

          {syllabusMsg && <p className="text-xs text-emerald-700 font-semibold">{syllabusMsg}</p>}

          <div className="space-y-4">
            {chapters.length === 0 ? (
              <p className="text-xs text-[#737373] py-6 text-center bg-[#F7F7F7] rounded-lg border border-[#D9D9D9]">
                No syllabus chapters added yet for {selectedClass}-{selectedSection}.
              </p>
            ) : (
              chapters.map((ch) => (
                <div key={ch._id} className="bg-[#F7F7F7] border border-[#D9D9D9] rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#151B4B]">{ch.subject}</span>
                      <h4 className="font-semibold text-[#202020] text-sm">{ch.chapterTitle}</h4>
                    </div>
                    <span className="px-2.5 py-1 rounded text-xs font-semibold tabular-nums bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20">
                      {ch.completionPercentage}% ({ch.completedTopics}/{ch.totalTopics})
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(ch.topics || []).map((t) => (
                      <label
                        key={t._id}
                        className="flex items-center gap-2.5 p-2.5 rounded-md bg-white border border-[#D9D9D9] cursor-pointer hover:border-[#151B4B] text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(t.completed)}
                          onChange={() => handleToggleTopic(ch._id, t._id, t.completed)}
                          className="accent-[#151B4B]"
                        />
                        <span className={t.completed ? 'line-through text-[#737373]' : 'text-[#202020]'}>{t.title}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 2. REMARKS, MARKS & PTM REPORT */}
      {subTab === 'ptm' && (
        <div className="swiss-card p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#D9D9D9]">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#202020] flex items-center gap-2 tracking-tight">
                <Sparkles size={17} className="text-[#151B4B]" /> MasterX PTM &amp; Performance Desk
              </h3>
              <p className="text-xs text-[#737373] mt-0.5">Record remarks, exam marks, and generate printable PTM dossiers.</p>
            </div>

            <select
              value={selectedScholar}
              onChange={(e) => {
                setSelectedScholar(e.target.value);
                fetchPTM(e.target.value);
              }}
              className="swiss-input px-3.5 py-2 text-xs min-w-[240px]"
            >
              <option value="">Select Student</option>
              {activeStudents.map((st) => (
                <option key={st.scholarNo} value={st.scholarNo}>
                  {st.rollNo ? `#${st.rollNo} ` : ''}{st.firstName || st.studentName} {st.lastName || ''} ({st.scholarNo})
                </option>
              ))}
            </select>
          </div>

          {perfMsg && <p className="text-xs text-emerald-700 font-semibold">{perfMsg}</p>}

          {selectedScholar && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <form onSubmit={handleAddRemark} className="bg-[#F7F7F7] p-4 rounded-lg border border-[#D9D9D9] space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#151B4B]">Add Teacher Remark</h4>
                <select
                  value={remarkForm.category}
                  onChange={(e) => setRemarkForm((p) => ({ ...p, category: e.target.value }))}
                  className="swiss-input w-full px-3 py-2 text-xs"
                >
                  {['Academic', 'Behavioural', 'Disciplinary', 'Strength', 'Improvement'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Observation / Remark"
                  value={remarkForm.remark}
                  onChange={(e) => setRemarkForm((p) => ({ ...p, remark: e.target.value }))}
                  required
                  className="swiss-input w-full px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Recommendation (optional)"
                  value={remarkForm.recommendation}
                  onChange={(e) => setRemarkForm((p) => ({ ...p, recommendation: e.target.value }))}
                  className="swiss-input w-full px-3 py-2 text-xs"
                />
                <button type="submit" className="swiss-btn-primary px-4 py-2 text-xs cursor-pointer">
                  Save Remark
                </button>
              </form>

              <form onSubmit={handleAddMark} className="bg-[#F7F7F7] p-4 rounded-lg border border-[#D9D9D9] space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#202020]">Add Exam Mark</h4>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Exam (e.g. Unit Test 1)"
                    value={markForm.examName}
                    onChange={(e) => setMarkForm((p) => ({ ...p, examName: e.target.value }))}
                    required
                    className="swiss-input px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Subject"
                    value={markForm.subject}
                    onChange={(e) => setMarkForm((p) => ({ ...p, subject: e.target.value }))}
                    required
                    className="swiss-input px-3 py-2 text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    placeholder="Marks Obtained"
                    value={markForm.marksObtained}
                    onChange={(e) => setMarkForm((p) => ({ ...p, marksObtained: e.target.value }))}
                    required
                    className="swiss-input px-3 py-2 text-xs tabular-nums"
                  />
                  <input
                    type="number"
                    placeholder="Max Marks"
                    value={markForm.maxMarks}
                    onChange={(e) => setMarkForm((p) => ({ ...p, maxMarks: e.target.value }))}
                    required
                    className="swiss-input px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <button type="submit" className="swiss-btn-primary px-4 py-2 text-xs cursor-pointer">
                  Record Exam Mark
                </button>
              </form>
            </div>
          )}

          {ptmReport && (
            <div className="printable-erp-doc bg-white text-[#202020] rounded-lg p-6 space-y-4 border border-[#D9D9D9]">
              <div className="flex items-center justify-between border-b border-[#D9D9D9] pb-3">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#151B4B]">
                    TheVisarg International Academy, Panchmari • Official PTM Report
                  </span>
                  <h4 className="text-xl font-bold text-[#202020]">{ptmReport.student.name}</h4>
                  <p className="text-xs text-[#737373]">
                    Scholar No: {ptmReport.student.scholarNo} | {ptmReport.student.class}-{ptmReport.student.section} | Father: {ptmReport.student.fatherName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="swiss-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer print:hidden"
                >
                  <Printer size={14} /> Print / PDF
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
                <div className="p-3 rounded-md bg-[#F7F7F7] border border-[#D9D9D9]">
                  <span className="text-[#737373] block">Attendance %</span>
                  <strong className="text-base text-[#202020]">{ptmReport.attendance.attendancePercentage}%</strong>
                </div>
                <div className="p-3 rounded-md bg-[#F7F7F7] border border-[#D9D9D9]">
                  <span className="text-[#737373] block">Present / Total</span>
                  <strong className="text-base">{ptmReport.attendance.presentDays} / {ptmReport.attendance.totalWorkingDays}</strong>
                </div>
                <div className="p-3 rounded-md bg-[#F7F7F7] border border-[#D9D9D9]">
                  <span className="text-[#737373] block">Syllabus Done</span>
                  <strong className="text-base text-[#151B4B]">{ptmReport.syllabusCompletionPercentage}%</strong>
                </div>
                <div className="p-3 rounded-md bg-[#F7F7F7] border border-[#D9D9D9]">
                  <span className="text-[#737373] block">Pending Fees</span>
                  <strong className="text-base">
                    {ptmReport.pendingFees === 'Restricted' ? 'Restricted' : ptmReport.pendingFees === null ? 'No Record' : `₹${ptmReport.pendingFees}`}
                  </strong>
                </div>
              </div>

              {ptmReport.discussionPoints?.length > 0 && (
                <div>
                  <h5 className="text-xs font-semibold uppercase text-[#737373] mb-1.5">Suggested Parent Discussion Points</h5>
                  <ul className="list-disc pl-5 text-xs text-[#202020] space-y-1">
                    {ptmReport.discussionPoints.map((pt, i) => <li key={i}>{pt}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 3. AI CAMERA ATTENDANCE */}
      {subTab === 'camera' && (
        <div className="swiss-card p-6 space-y-5">
          <div className="flex items-start gap-3 bg-[#EEF0F8] border border-[#151B4B]/20 rounded-lg p-4 text-xs text-[#202020]">
            <ShieldCheck size={18} className="text-[#151B4B] shrink-0 mt-0.5" />
            <div>
              <strong>Privacy &amp; Teacher-Confirmation Policy:</strong> Classroom snapshots are processed with strict child-data safeguards. Uncertain or unrecognized faces are <strong>never</strong> auto-marked Present or Absent — teacher verification is mandatory before saving.
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {!cameraOn ? (
              <button onClick={startCamera} className="swiss-btn-primary px-5 py-2.5 text-xs inline-flex items-center gap-2 cursor-pointer">
                <Camera size={15} /> Open Classroom Camera
              </button>
            ) : (
              <button onClick={captureClassroom} className="swiss-btn-primary px-5 py-2.5 text-xs inline-flex items-center gap-2 cursor-pointer">
                <CheckCircle2 size={15} /> Capture &amp; Review Roster
              </button>
            )}
          </div>

          <canvas ref={canvasRef} className="hidden" />
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={cameraOn ? 'w-full max-w-lg rounded-lg border border-[#D9D9D9]' : 'hidden'}
          />
          {capturedImg && !cameraOn && (
            <img src={capturedImg} alt="Captured Classroom" className="w-full max-w-md rounded-lg border border-[#D9D9D9]" />
          )}

          {cameraMsg && (
            <div className="flex items-center gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-4 py-2.5">
              <AlertTriangle size={14} /> <span>{cameraMsg}</span>
            </div>
          )}

          {cameraReview.length > 0 && (
            <div className="space-y-3">
              <div className="overflow-x-auto border border-[#D9D9D9] rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F7F7F7] text-[#737373] uppercase border-b border-[#D9D9D9]">
                    <tr>
                      <th className="px-4 py-2.5">Roll / Scholar</th>
                      <th className="px-4 py-2.5">Student</th>
                      <th className="px-4 py-2.5">Teacher Verification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D9D9D9] text-[#202020]">
                    {cameraReview.map((row, idx) => (
                      <tr key={row.scholarNo}>
                        <td className="px-4 py-2.5 font-mono tabular-nums">{row.rollNo} • {row.scholarNo}</td>
                        <td className="px-4 py-2.5 font-semibold">{row.studentName}</td>
                        <td className="px-4 py-2.5">
                          <div className="flex gap-1.5">
                            {['Present', 'Absent', 'Late'].map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() =>
                                  setCameraReview((prev) =>
                                    prev.map((item, i) => (i === idx ? { ...item, suggestedStatus: st, verifiedByTeacher: true } : item))
                                  )
                                }
                                className={`px-3 py-1 rounded text-[11px] font-semibold cursor-pointer border ${
                                  row.suggestedStatus === st
                                    ? st === 'Present'
                                      ? 'bg-emerald-600 text-white border-emerald-600'
                                      : st === 'Absent'
                                      ? 'bg-red-600 text-white border-red-600'
                                      : 'bg-amber-500 text-white border-amber-500'
                                    : 'bg-white text-[#737373] border-[#D9D9D9]'
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                type="button"
                onClick={confirmAndSaveCameraAttendance}
                className="swiss-btn-primary px-5 py-2.5 text-xs cursor-pointer"
              >
                Confirm &amp; Save Verified Attendance
              </button>
            </div>
          )}
        </div>
      )}

      {/* 4. ACADEMIC CALENDAR & AUTO-NOTICEBOARD */}
      {subTab === 'calendar' && (
        <div className="swiss-card p-6 space-y-6">
          <div className="pb-4 border-b border-[#D9D9D9]">
            <h3 className="text-base sm:text-lg font-bold text-[#202020] tracking-tight">
              Academic Calendar &amp; Notice Automation
            </h3>
            <p className="text-xs text-[#737373] mt-0.5">
              Schedule holidays, exams, and PTMs with automated notice drafts and administrator approval.
            </p>
          </div>

          {['Management', 'Admin'].includes(userRole) && (
            <form onSubmit={handleAddEvent} className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-[#F7F7F7] p-4 rounded-lg border border-[#D9D9D9]">
              <input
                type="text"
                placeholder="Event / Holiday Title"
                value={eventForm.title}
                onChange={(e) => setEventForm((p) => ({ ...p, title: e.target.value }))}
                required
                className="swiss-input px-3 py-2 text-xs"
              />
              <select
                value={eventForm.category}
                onChange={(e) => setEventForm((p) => ({ ...p, category: e.target.value }))}
                className="swiss-input px-3 py-2 text-xs"
              >
                {['National Holiday', 'School Holiday', 'Examination', 'PTM', 'Admission', 'Sports & Event'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                type="date"
                value={eventForm.startDate}
                onChange={(e) => setEventForm((p) => ({ ...p, startDate: e.target.value }))}
                required
                className="swiss-input px-3 py-2 text-xs"
              />
              <button type="submit" className="swiss-btn-primary px-4 py-2 text-xs cursor-pointer">
                Add &amp; Draft Notice
              </button>
            </form>
          )}

          {calMsg && <p className="text-xs text-emerald-700 font-semibold">{calMsg}</p>}

          <div className="space-y-3">
            {events.length === 0 ? (
              <p className="text-xs text-[#737373] text-center py-6 bg-[#F7F7F7] rounded-lg border border-[#D9D9D9]">
                No events scheduled on the Academic Calendar yet.
              </p>
            ) : (
              events.map((ev) => (
                <div key={ev._id} className="bg-[#F7F7F7] border border-[#D9D9D9] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20">
                        {ev.category}
                      </span>
                      <span className="text-xs text-[#737373] tabular-nums">
                        {new Date(ev.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                    <h4 className="font-semibold text-[#202020] text-sm">{ev.title}</h4>
                    {ev.announcementDraft && <p className="text-xs text-[#737373] mt-1">{ev.announcementDraft}</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {ev.approvalStatus === 'Published' ? (
                      <span className="px-2.5 py-1 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Published
                      </span>
                    ) : ['Management', 'Admin'].includes(userRole) ? (
                      <button
                        type="button"
                        onClick={() => handleApproveEvent(ev._id)}
                        className="swiss-btn-primary px-3.5 py-1.5 text-[11px] cursor-pointer"
                      >
                        Approve &amp; Publish
                      </button>
                    ) : (
                      <span className="px-2.5 py-1 rounded text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                        {ev.approvalStatus}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AcademicOperationsHub;
