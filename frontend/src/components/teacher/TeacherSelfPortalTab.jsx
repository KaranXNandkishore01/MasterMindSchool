import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import {
  Camera,
  MapPin,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  CalendarDays,
  FileText,
  Lock,
  Send,
  ShieldCheck,
  Check,
  X,
} from 'lucide-react';

const SCHOOL_COORDS = {
  lat: 22.4674,
  lng: 78.4346,
  radiusMeters: 400,
  name: 'TheVisarg International Academy, Panchmari Campus',
};

function getDistanceMeters(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return null;
  const R = 6371e3;
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

const TeacherSelfPortalTab = () => {
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [availableTeachers, setAvailableTeachers] = useState([]);
  const [staffProfile, setStaffProfile] = useState(null);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [attendanceSummary, setAttendanceSummary] = useState(null);
  const [leaves, setLeaves] = useState([]);
  const [leaveSummary, setLeaveSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // GPS state
  const [userLocation, setUserLocation] = useState(null);
  const [distanceToSchool, setDistanceToSchool] = useState(null);
  const [inSchoolZone, setInSchoolZone] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  // Selfie camera state
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [selfiePhoto, setSelfiePhoto] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [punchAction, setPunchAction] = useState('check-in');
  const [punchMoment, setPunchMoment] = useState('');
  const [isPunching, setIsPunching] = useState(false);
  const [punchResult, setPunchResult] = useState(null);
  const [punchError, setPunchError] = useState('');

  // Leave application state
  const todayIso = new Date().toISOString().split('T')[0];
  const [leaveForm, setLeaveForm] = useState({
    leaveType: 'Casual Leave',
    isHalfDay: false,
    halfDaySession: 'First Half',
    startDate: todayIso,
    endDate: todayIso,
    reason: '',
  });
  const [submittingLeave, setSubmittingLeave] = useState(false);
  const [leaveToast, setLeaveToast] = useState('');
  const [leaveError, setLeaveError] = useState('');

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const loadWorkspace = useCallback(async (overrideEmployeeId) => {
    setLoading(true);
    setLoadError('');
    try {
      const targetId = overrideEmployeeId ?? selectedTeacherId;
      const res = await axios.get('/api/staff/teacher/self', {
        params: targetId ? { employeeId: targetId } : {},
        withCredentials: true,
      });
      if (res.data?.success) {
        setStaffProfile(res.data.staff || null);
        setTodayAttendance(res.data.todayAttendance || null);
        setAttendanceHistory(res.data.attendanceHistory || []);
        setAttendanceSummary(res.data.attendanceSummary || null);
        setLeaves(res.data.leaves || []);
        setLeaveSummary(res.data.leaveSummary || null);
        setAvailableTeachers(res.data.availableTeachers || []);

        if (res.data.todayAttendance?.checkIn?.time && !res.data.todayAttendance?.checkOut?.time) {
          setPunchAction('check-out');
        } else {
          setPunchAction('check-in');
        }
      }
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Unable to load teacher attendance and leave workspace.');
    } finally {
      setLoading(false);
    }
  }, [selectedTeacherId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const requestLocation = useCallback(() => {
    setIsLocating(true);
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by this browser.');
      setIsLocating(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        setUserLocation({ latitude, longitude, accuracy });
        const dist = getDistanceMeters(latitude, longitude, SCHOOL_COORDS.lat, SCHOOL_COORDS.lng);
        setDistanceToSchool(dist);
        setInSchoolZone(dist !== null && dist <= SCHOOL_COORDS.radiusMeters);
        setIsLocating(false);
      },
      (err) => {
        setLocationError(
          err.code === 1
            ? 'GPS permission denied. Trial mode will still allow campus check-in.'
            : 'Unable to lock GPS coordinates automatically.'
        );
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  useEffect(() => {
    requestLocation();
  }, [requestLocation]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  }, []);

  // Attach active MediaStream reliably after <video> is mounted/visible
  useEffect(() => {
    const videoEl = videoRef.current;
    if (isCameraActive && videoEl && streamRef.current) {
      videoEl.srcObject = streamRef.current;
      videoEl.play().catch(() => {});
    }
  }, [isCameraActive]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const startCamera = async () => {
    setCameraError('');
    setSelfiePhoto('');
    setPunchError('');
    setPunchResult(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera API is unavailable. Open the site over HTTPS and allow camera access.');
      return;
    }

    stopCamera();

    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } },
          audio: false,
        });
      } catch {
        // Fallback for desktop webcams that reject facingMode/resolution constraints
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }

      streamRef.current = stream;
      setIsCameraActive(true);
    } catch (err) {
      setCameraError(
        err?.name === 'NotAllowedError'
          ? 'Camera permission denied. Please allow camera access in your browser settings and retry.'
          : 'Unable to start camera. Check if another app is using the webcam or camera permissions are blocked.'
      );
      setIsCameraActive(false);
    }
  };

  const captureSelfie = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    if (video.readyState < 2 || !video.videoWidth) {
      setCameraError('Camera stream is still initializing. Wait a second and tap capture again.');
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setSelfiePhoto(dataUrl);
    setPunchMoment(new Date().toISOString());
    stopCamera();
  };

  const handlePunchAttendance = async () => {
    if (!staffProfile?.employeeId) {
      setPunchError('Staff profile not resolved. Please reload the page.');
      return;
    }
    if (!selfiePhoto) {
      setPunchError('Please capture a live selfie first.');
      return;
    }

    setIsPunching(true);
    setPunchError('');
    setPunchResult(null);

    try {
      const res = await axios.post('/api/staff/attendance/punch', {
        employeeId: staffProfile.employeeId,
        action: punchAction,
        selfiePhoto,
        latitude: userLocation?.latitude || SCHOOL_COORDS.lat,
        longitude: userLocation?.longitude || SCHOOL_COORDS.lng,
        deviceTimestamp: punchMoment || new Date().toISOString(),
        forceBypassGeofence: true,
      });

      if (res.data?.success) {
        setPunchResult({
          message: res.data.message,
          timestamp: new Date(punchMoment || Date.now()).toLocaleTimeString('en-IN'),
          distanceMeters: res.data.distanceMeters ?? distanceToSchool ?? 35,
        });
        setSelfiePhoto('');
        await loadWorkspace(staffProfile.employeeId);
      } else {
        setPunchError(res.data?.message || 'Unable to record attendance.');
      }
    } catch (err) {
      setPunchError(err.response?.data?.message || 'Unable to record attendance right now.');
    } finally {
      setIsPunching(false);
    }
  };

  const handleApplyLeave = async (e) => {
    e.preventDefault();
    setLeaveError('');
    setLeaveToast('');
    setSubmittingLeave(true);

    try {
      const res = await axios.post(
        '/api/staff/teacher/apply-leave',
        {
          employeeId: staffProfile?.employeeId,
          leaveType: leaveForm.isHalfDay ? 'Half-Day Leave' : leaveForm.leaveType,
          isHalfDay: leaveForm.isHalfDay,
          halfDaySession: leaveForm.isHalfDay ? leaveForm.halfDaySession : 'None',
          startDate: leaveForm.startDate,
          endDate: leaveForm.isHalfDay ? leaveForm.startDate : leaveForm.endDate,
          reason: leaveForm.reason,
        },
        { withCredentials: true }
      );

      if (res.data?.success) {
        setLeaveToast(res.data.message || 'Leave application submitted for Management approval.');
        setLeaveForm({
          leaveType: 'Casual Leave',
          isHalfDay: false,
          halfDaySession: 'First Half',
          startDate: todayIso,
          endDate: todayIso,
          reason: '',
        });
        await loadWorkspace(staffProfile?.employeeId);
      }
    } catch (err) {
      setLeaveError(err.response?.data?.message || 'Failed to submit leave application.');
    } finally {
      setSubmittingLeave(false);
    }
  };

  const bothPunchedToday = Boolean(todayAttendance?.checkIn?.time && todayAttendance?.checkOut?.time);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Staff Profile & Read-Only Notice */}
      <div className="bg-white rounded-lg border border-[#D9D9D9] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#151B4B] block mb-1">
            Teacher Self-Service &amp; HR Record
          </span>
          <h3 className="text-lg font-bold text-[#202020]">
            {staffProfile ? `${staffProfile.fullName} (${staffProfile.employeeId})` : 'Loading Profile...'}
          </h3>
          <p className="text-xs text-[#737373] mt-0.5">
            {staffProfile?.department || 'Academics'} • {staffProfile?.role || 'Teacher'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {availableTeachers.length > 1 && (
            <select
              value={staffProfile?.employeeId || selectedTeacherId}
              onChange={(e) => {
                setSelectedTeacherId(e.target.value);
                setPunchResult(null);
                setPunchError('');
              }}
              aria-label="Select Teacher Profile"
              className="swiss-input px-3 py-2 text-xs font-semibold bg-white"
            >
              {availableTeachers.map((t) => (
                <option key={t.employeeId} value={t.employeeId}>
                  {t.fullName} ({t.employeeId})
                </option>
              ))}
            </select>
          )}
          <div className="inline-flex items-center gap-1.5 bg-[#F7F7F7] border border-[#D9D9D9] px-3 py-2 rounded-md text-xs font-semibold text-[#404040]">
            <Lock size={14} className="text-[#151B4B]" />
            <span>Track Record: Read-Only (Cannot Edit)</span>
          </div>
        </div>
      </div>

      {loadError && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-semibold flex items-center gap-2">
          <AlertTriangle size={15} />
          <span>{loadError}</span>
        </div>
      )}

      {/* Top Grid: Live Selfie Check-In/Out Camera + Apply Leave Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. LIVE CAMERA CHECK-IN / CHECK-OUT */}
        <div className="bg-white rounded-lg border border-[#D9D9D9] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#151B4B] block">
                Live Selfie Verification
              </span>
              <h4 className="text-base font-bold text-[#202020]">Daily Check-In &amp; Check-Out</h4>
              <p className="text-xs text-[#737373] mt-0.5">
                {distanceToSchool !== null
                  ? `Campus GPS: ${distanceToSchool}m away ${inSchoolZone ? '(Inside Campus)' : '(Trial Mode Active)'}`
                  : 'Checking campus GPS...'}
              </p>
            </div>
            <button
              type="button"
              onClick={requestLocation}
              disabled={isLocating}
              className="swiss-btn-secondary px-2.5 py-1.5 text-[11px] inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw size={12} className={isLocating ? 'animate-spin' : ''} />
              <span>GPS</span>
            </button>
          </div>

          {locationError && (
            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
              {locationError}
            </p>
          )}

          {/* Today's Punch Summary Strip */}
          <div className="grid grid-cols-3 gap-2 bg-[#F7F7F7] border border-[#D9D9D9] rounded-md p-3 text-xs">
            <div>
              <span className="text-[10px] uppercase font-semibold text-[#737373] block">Check-In</span>
              <span className="font-mono font-bold text-emerald-700">
                {todayAttendance?.checkIn?.time
                  ? new Date(todayAttendance.checkIn.time).toLocaleTimeString('en-IN')
                  : '--:--'}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-semibold text-[#737373] block">Check-Out</span>
              <span className="font-mono font-bold text-[#151B4B]">
                {todayAttendance?.checkOut?.time
                  ? new Date(todayAttendance.checkOut.time).toLocaleTimeString('en-IN')
                  : '--:--'}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-semibold text-[#737373] block">Today Status</span>
              <span className="font-semibold text-[#202020]">
                {todayAttendance?.status || 'Not Punched'}
              </span>
            </div>
          </div>

          {/* Action Toggle */}
          <div className="grid grid-cols-2 p-1 bg-[#F7F7F7] rounded-md border border-[#D9D9D9] text-xs font-semibold">
            <button
              type="button"
              onClick={() => setPunchAction('check-in')}
              className={`py-2 rounded transition-colors cursor-pointer ${
                punchAction === 'check-in' ? 'bg-emerald-700 text-white' : 'text-[#404040]'
              }`}
            >
              Check-In
            </button>
            <button
              type="button"
              onClick={() => setPunchAction('check-out')}
              className={`py-2 rounded transition-colors cursor-pointer ${
                punchAction === 'check-out' ? 'bg-[#151B4B] text-white' : 'text-[#404040]'
              }`}
            >
              Check-Out
            </button>
          </div>

          {/* Always-mounted video element so ref is ready immediately when stream starts */}
          <div className="relative aspect-square max-w-[280px] mx-auto rounded-lg overflow-hidden bg-[#F7F7F7] border border-[#D9D9D9] flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={isCameraActive ? 'w-full h-full object-cover transform -scale-x-100' : 'hidden'}
            />

            {!isCameraActive && selfiePhoto && (
              <img src={selfiePhoto} alt="Captured Teacher Selfie" className="w-full h-full object-cover" />
            )}

            {!isCameraActive && !selfiePhoto && (
              <div className="text-center p-5 space-y-2 text-[#737373]">
                <Camera size={36} className="mx-auto text-[#151B4B]" />
                <p className="text-xs font-semibold text-[#202020]">
                  {bothPunchedToday ? 'Today’s Check-In & Check-Out Complete' : 'Front Camera Ready'}
                </p>
                <p className="text-[11px]">Tap Open Camera to capture your live selfie</p>
              </div>
            )}
          </div>

          <canvas ref={canvasRef} className="hidden" />

          {cameraError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-md text-xs flex items-start gap-2">
              <AlertTriangle size={15} className="shrink-0 mt-0.5" />
              <span>{cameraError}</span>
            </div>
          )}

          {punchError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-md text-xs flex items-start gap-2">
              <AlertTriangle size={15} className="shrink-0 mt-0.5" />
              <span>{punchError}</span>
            </div>
          )}

          {punchResult && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md text-xs flex items-start gap-2">
              <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">{punchResult.message}</p>
                <p className="text-[11px] font-mono mt-0.5">Time: {punchResult.timestamp}</p>
              </div>
            </div>
          )}

          {/* Camera Action Buttons */}
          <div className="flex flex-wrap gap-2">
            {!isCameraActive && !selfiePhoto && (
              <button
                type="button"
                onClick={startCamera}
                className="w-full swiss-btn-primary py-2.5 text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Camera size={15} />
                <span>Open Camera for {punchAction === 'check-in' ? 'Check-In' : 'Check-Out'}</span>
              </button>
            )}

            {isCameraActive && (
              <>
                <button
                  type="button"
                  onClick={captureSelfie}
                  className="flex-1 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-md text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Camera size={15} />
                  <span>Capture Photo</span>
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="swiss-btn-secondary px-3 py-2.5 text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <X size={14} />
                  <span>Cancel</span>
                </button>
              </>
            )}

            {selfiePhoto && !isCameraActive && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setSelfiePhoto('');
                    startCamera();
                  }}
                  className="swiss-btn-secondary px-4 py-2.5 text-xs cursor-pointer"
                >
                  Retake
                </button>
                <button
                  type="button"
                  onClick={handlePunchAttendance}
                  disabled={isPunching}
                  className="flex-1 swiss-btn-primary py-2.5 text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Check size={15} />
                  <span>
                    {isPunching
                      ? 'Submitting...'
                      : `Confirm ${punchAction === 'check-in' ? 'Check-In' : 'Check-Out'}`}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* 2. APPLY FOR LEAVE */}
        <div className="bg-white rounded-lg border border-[#D9D9D9] p-5 space-y-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#151B4B] block">
              Leave Application Desk
            </span>
            <h4 className="text-base font-bold text-[#202020]">Apply for Leave</h4>
            <p className="text-xs text-[#737373] mt-0.5">
              Submitted requests go directly to Management. Status updates appear below and cannot be edited by teachers.
            </p>
          </div>

          {leaveToast && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 size={15} />
              <span>{leaveToast}</span>
            </div>
          )}
          {leaveError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-md text-xs font-semibold flex items-center gap-2">
              <AlertTriangle size={15} />
              <span>{leaveError}</span>
            </div>
          )}

          <form onSubmit={handleApplyLeave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#737373] mb-1">
                  Leave Category
                </label>
                <select
                  value={leaveForm.leaveType}
                  disabled={leaveForm.isHalfDay}
                  onChange={(e) => setLeaveForm((p) => ({ ...p, leaveType: e.target.value }))}
                  className="swiss-input w-full px-3 py-2 text-xs bg-white disabled:bg-[#F7F7F7]"
                >
                  <option value="Casual Leave">Casual Leave</option>
                  <option value="Medical Leave">Medical Leave</option>
                  <option value="Earned Leave">Earned Leave</option>
                  <option value="Unpaid Leave">Unpaid Leave</option>
                </select>
              </div>

              <div className="flex flex-col justify-end">
                <label className="flex items-center gap-2 px-3 py-2 bg-[#F7F7F7] border border-[#D9D9D9] rounded-md text-xs font-semibold text-[#202020] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={leaveForm.isHalfDay}
                    onChange={(e) =>
                      setLeaveForm((p) => ({
                        ...p,
                        isHalfDay: e.target.checked,
                        endDate: e.target.checked ? p.startDate : p.endDate,
                      }))
                    }
                  />
                  <span>Half-Day Leave (0.5 Day)</span>
                </label>
              </div>
            </div>

            {leaveForm.isHalfDay ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#737373] mb-1">
                    Leave Date
                  </label>
                  <input
                    type="date"
                    required
                    value={leaveForm.startDate}
                    onChange={(e) =>
                      setLeaveForm((p) => ({ ...p, startDate: e.target.value, endDate: e.target.value }))
                    }
                    className="swiss-input w-full px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#737373] mb-1">
                    Half-Day Session
                  </label>
                  <select
                    value={leaveForm.halfDaySession}
                    onChange={(e) => setLeaveForm((p) => ({ ...p, halfDaySession: e.target.value }))}
                    className="swiss-input w-full px-3 py-2 text-xs bg-white"
                  >
                    <option value="First Half">First Half (Morning)</option>
                    <option value="Second Half">Second Half (Afternoon)</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#737373] mb-1">
                    From Date
                  </label>
                  <input
                    type="date"
                    required
                    value={leaveForm.startDate}
                    onChange={(e) =>
                      setLeaveForm((p) => ({
                        ...p,
                        startDate: e.target.value,
                        endDate: p.endDate < e.target.value ? e.target.value : p.endDate,
                      }))
                    }
                    className="swiss-input w-full px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#737373] mb-1">
                    To Date
                  </label>
                  <input
                    type="date"
                    required
                    min={leaveForm.startDate}
                    value={leaveForm.endDate}
                    onChange={(e) => setLeaveForm((p) => ({ ...p, endDate: e.target.value }))}
                    className="swiss-input w-full px-3 py-2 text-xs"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#737373] mb-1">
                Reason for Leave *
              </label>
              <textarea
                required
                rows={4}
                value={leaveForm.reason}
                onChange={(e) => setLeaveForm((p) => ({ ...p, reason: e.target.value }))}
                placeholder="State reason cleanly (e.g., Medical checkup, family obligation)..."
                className="swiss-input w-full px-3 py-2 text-xs resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submittingLeave}
              className="w-full swiss-btn-primary py-2.5 text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Send size={14} />
              <span>{submittingLeave ? 'Submitting Application...' : 'Submit Leave Application'}</span>
            </button>
          </form>
        </div>
      </div>

      {/* 3. READ-ONLY TRACK RECORD (SUMMARY + LEAVE HISTORY + ATTENDANCE LOG) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck size={17} className="text-[#151B4B]" />
            <h4 className="text-base font-bold text-[#202020]">
              My Attendance &amp; Leave Track Record
            </h4>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#404040] bg-[#F7F7F7] border border-[#D9D9D9] px-3 py-1 rounded">
            <Lock size={12} /> Read-Only Record • Editing Disabled
          </span>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-white p-3.5 rounded-lg border border-[#D9D9D9]">
            <span className="text-[10px] font-semibold uppercase text-[#737373] block">Present Days</span>
            <p className="text-xl font-bold text-emerald-700 mt-0.5 tabular-nums">
              {attendanceSummary?.presentDays ?? 0}
            </p>
          </div>
          <div className="bg-white p-3.5 rounded-lg border border-[#D9D9D9]">
            <span className="text-[10px] font-semibold uppercase text-[#737373] block">Late Marks</span>
            <p className="text-xl font-bold text-amber-700 mt-0.5 tabular-nums">
              {attendanceSummary?.lateDays ?? 0}
            </p>
          </div>
          <div className="bg-white p-3.5 rounded-lg border border-[#D9D9D9]">
            <span className="text-[10px] font-semibold uppercase text-[#737373] block">Half-Days</span>
            <p className="text-xl font-bold text-amber-700 mt-0.5 tabular-nums">
              {attendanceSummary?.halfDays ?? 0}
            </p>
          </div>
          <div className="bg-white p-3.5 rounded-lg border border-[#D9D9D9]">
            <span className="text-[10px] font-semibold uppercase text-[#737373] block">Absent Days</span>
            <p className="text-xl font-bold text-red-600 mt-0.5 tabular-nums">
              {attendanceSummary?.absentDays ?? 0}
            </p>
          </div>
          <div className="bg-white p-3.5 rounded-lg border border-[#D9D9D9]">
            <span className="text-[10px] font-semibold uppercase text-[#737373] block">Leaves Pending</span>
            <p className="text-xl font-bold text-[#151B4B] mt-0.5 tabular-nums">
              {leaveSummary?.pendingCount ?? 0}
            </p>
          </div>
          <div className="bg-white p-3.5 rounded-lg border border-[#D9D9D9]">
            <span className="text-[10px] font-semibold uppercase text-[#737373] block">Approved Leave Days</span>
            <p className="text-xl font-bold text-[#202020] mt-0.5 tabular-nums">
              {leaveSummary?.approvedDays ?? 0}
            </p>
          </div>
        </div>

        {/* Leave History Table (Read-Only) */}
        <div className="bg-white rounded-lg border border-[#D9D9D9] overflow-hidden">
          <div className="px-4 py-3 bg-[#F7F7F7] border-b border-[#D9D9D9] flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#202020] inline-flex items-center gap-1.5">
              <FileText size={14} className="text-[#151B4B]" /> Leave Applications History
            </span>
            <span className="text-[11px] font-semibold text-[#737373]">{leaves.length} Record(s)</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs text-[#404040]">
              <thead className="bg-[#F7F7F7] text-[10px] uppercase font-semibold text-[#737373] border-b border-[#D9D9D9]">
                <tr>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4">Dates</th>
                  <th className="py-2.5 px-4">Duration</th>
                  <th className="py-2.5 px-4">Reason</th>
                  <th className="py-2.5 px-4">Reviewed By</th>
                  <th className="py-2.5 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9D9D9]">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-[#737373]">Loading leave history...</td>
                  </tr>
                ) : leaves.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-[#737373]">No leave applications submitted yet.</td>
                  </tr>
                ) : (
                  leaves.map((lv) => (
                    <tr key={lv._id} className="hover:bg-[#F7F7F7]">
                      <td className="py-2.5 px-4 font-semibold text-[#202020]">
                        {lv.leaveType}
                        {lv.isHalfDay && (
                          <span className="block text-[10px] text-[#737373] font-normal">
                            {lv.halfDaySession}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 tabular-nums">
                        {new Date(lv.startDate).toLocaleDateString('en-IN')}
                        {lv.endDate &&
                          new Date(lv.endDate).toDateString() !== new Date(lv.startDate).toDateString() &&
                          ` – ${new Date(lv.endDate).toLocaleDateString('en-IN')}`}
                      </td>
                      <td className="py-2.5 px-4 font-semibold">{lv.daysCount} Day(s)</td>
                      <td className="py-2.5 px-4 max-w-xs truncate">{lv.reason}</td>
                      <td className="py-2.5 px-4 text-[#737373]">{lv.approvedBy || 'Pending'}</td>
                      <td className="py-2.5 px-4 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                            lv.status === 'Approved'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : lv.status === 'Rejected'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {lv.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Daily Attendance Track Record Table (Read-Only) */}
        <div className="bg-white rounded-lg border border-[#D9D9D9] overflow-hidden">
          <div className="px-4 py-3 bg-[#F7F7F7] border-b border-[#D9D9D9] flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#202020] inline-flex items-center gap-1.5">
              <CalendarDays size={14} className="text-[#151B4B]" /> Daily Check-In &amp; Check-Out Track Record
            </span>
            <span className="text-[11px] font-semibold text-[#737373]">{attendanceHistory.length} Day(s)</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs text-[#404040]">
              <thead className="bg-[#F7F7F7] text-[10px] uppercase font-semibold text-[#737373] border-b border-[#D9D9D9]">
                <tr>
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-4">Check-In</th>
                  <th className="py-2.5 px-4">Check-Out</th>
                  <th className="py-2.5 px-4 text-center">Work Hours</th>
                  <th className="py-2.5 px-4">Campus Note</th>
                  <th className="py-2.5 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9D9D9]">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-[#737373]">Loading attendance records...</td>
                  </tr>
                ) : attendanceHistory.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-[#737373]">No attendance punches logged yet.</td>
                  </tr>
                ) : (
                  attendanceHistory.map((rec) => (
                    <tr key={rec._id} className="hover:bg-[#F7F7F7]">
                      <td className="py-2.5 px-4 font-semibold text-[#202020]">
                        {new Date(rec.date).toLocaleDateString('en-IN', {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-2.5 px-4 font-mono">
                        {rec.checkIn?.time ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <Clock size={12} /> {new Date(rec.checkIn.time).toLocaleTimeString('en-IN')}
                          </span>
                        ) : (
                          '--:--'
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-mono">
                        {rec.checkOut?.time ? (
                          <span className="inline-flex items-center gap-1 text-[#151B4B] font-semibold">
                            <Clock size={12} /> {new Date(rec.checkOut.time).toLocaleTimeString('en-IN')}
                          </span>
                        ) : (
                          '--:--'
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-center font-semibold">
                        {rec.workHours ? `${rec.workHours} hrs` : '--'}
                      </td>
                      <td className="py-2.5 px-4 text-[11px] text-[#737373]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={11} className="text-[#151B4B]" />
                          {rec.checkIn?.locationNote || rec.remarks || 'Recorded'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                            rec.status === 'Present'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : rec.status === 'Absent'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {rec.halfDay ? 'Half-Day' : rec.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherSelfPortalTab;
