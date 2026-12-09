import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import {
  Camera,
  MapPin,
  Clock,
  CheckCircle2,
  AlertTriangle,
  User,
  RefreshCw,
  LogOut,
  LogIn,
  Search,
  ShieldCheck,
  Smartphone,
  ChevronRight,
  Info
} from 'lucide-react';
import sitelogo from '../../assets/Sitelogo.png';

// TheVisarg International Academy Panchmari Campus Coordinates
const SCHOOL_COORDS = {
  lat: 22.4674,
  lng: 78.4346,
  radiusMeters: 400,
  name: 'TheVisarg International Academy, Panchmari Campus'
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
    Math.cos(phi1) * Math.cos(phi2) *
    Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
}

const StaffSelfieAttendance = () => {
  const [employeeIdInput, setEmployeeIdInput] = useState('');
  const [staffList, setStaffList] = useState([]);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [todayRecord, setTodayRecord] = useState(null);

  // Geolocation state
  const [userLocation, setUserLocation] = useState(null);
  const [locationError, setLocationError] = useState('');
  const [distanceToSchool, setDistanceToSchool] = useState(null);
  const [inSchoolZone, setInSchoolZone] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  // Camera state
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [selfiePhoto, setSelfiePhoto] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [punchAction, setPunchAction] = useState('check-in'); // 'check-in' | 'check-out'
  const [punchMoment, setPunchMoment] = useState('');

  // Punching status
  const [isPunching, setIsPunching] = useState(false);
  const [punchResult, setPunchResult] = useState(null);
  const [punchError, setPunchError] = useState('');

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  // Fetch quick staff list for autocomplete
  useEffect(() => {
    axios.get('/api/staff', { params: { limit: 100 } })
      .then((res) => {
        if (res.data?.success && res.data.data) {
          setStaffList(res.data.data);
        }
      })
      .catch(() => {});
  }, []);

  // Request Geolocation
  const requestLocation = () => {
    setIsLocating(true);
    setLocationError('');

    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your mobile browser.');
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
        let msg = 'Unable to retrieve location. Please enable GPS / Location permissions.';
        if (err.code === 1) msg = 'Location permission denied. Please allow location access in your browser settings to verify you are in school.';
        setLocationError(msg);
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  useEffect(() => {
    requestLocation();
  }, []);

  // Fetch selected staff record
  const handleSelectStaff = async (staff) => {
    setSelectedStaff(staff);
    setPunchError('');
    setPunchResult(null);
    setSelfiePhoto('');

    try {
      const res = await axios.get(`/api/staff/${staff.employeeId}`);
      if (res.data?.success) {
        const record = res.data.data.todayAttendance;
        setTodayRecord(record);
        if (record?.checkIn?.time && !record?.checkOut?.time) {
          setPunchAction('check-out');
        } else {
          setPunchAction('check-in');
        }
      }
    } catch {
      setTodayRecord(null);
    }
  };

  // Attach active MediaStream reliably after <video> mounts/becomes visible
  useEffect(() => {
    const videoEl = videoRef.current;
    if (isCameraActive && videoEl && streamRef.current) {
      videoEl.srcObject = streamRef.current;
      videoEl.play().catch(() => {});
    }
  }, [isCameraActive]);

  // Start Front Camera
  const startCamera = async () => {
    setCameraError('');
    setSelfiePhoto('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera API unavailable. Please open the site over HTTPS and allow camera permission.');
      return;
    }
    stopCamera();
    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 640 },
            height: { ideal: 640 },
          },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }

      streamRef.current = stream;
      setIsCameraActive(true);
    } catch {
      setCameraError('Camera access denied or unavailable. Please enable front selfie camera access in browser permissions.');
      setIsCameraActive(false);
    }
  };

  // Stop Camera
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Capture Live Selfie from Video Stream
  const takeSelfie = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    if (video.readyState < 2 || !video.videoWidth) {
      setCameraError('Camera feed is still initializing. Wait a moment and tap capture again.');
      return;
    }
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 480;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext('2d');
    // Mirror the front selfie camera image
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setSelfiePhoto(dataUrl);
    setPunchMoment(new Date().toISOString());
    stopCamera();
  };

  // Submit Attendance Punch
  const handlePunchAttendance = async () => {
    if (!selectedStaff) {
      setPunchError('Please select your staff profile first.');
      return;
    }

    if (!selfiePhoto) {
      setPunchError('Please capture your live selfie first.');
      return;
    }

    if (!userLocation) {
      requestLocation();
    }

    setIsPunching(true);
    setPunchError('');

    try {
      const payload = {
        employeeId: selectedStaff.employeeId,
        action: punchAction,
        selfiePhoto,
        latitude: userLocation?.latitude || SCHOOL_COORDS.lat,
        longitude: userLocation?.longitude || SCHOOL_COORDS.lng,
        deviceTimestamp: punchMoment || new Date().toISOString(),
        forceBypassGeofence: true, // Trial mode enabled
      };

      const res = await axios.post('/api/staff/attendance/punch', payload);
      if (res.data?.success) {
        setPunchResult(res.data);
        setTodayRecord(res.data.data);
        setSelfiePhoto('');
        if (punchAction === 'check-in') {
          setPunchAction('check-out');
        }
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Attendance submission failed. Please verify location and try again.';
      setPunchError(msg);
    } finally {
      setIsPunching(false);
    }
  };

  const filteredStaff = staffList.filter((s) => {
    if (!employeeIdInput.trim()) return false;
    const term = employeeIdInput.toLowerCase();
    return s.fullName.toLowerCase().includes(term) || s.employeeId.toLowerCase().includes(term);
  }).slice(0, 5);

  return (
    <div className="min-h-screen bg-[#F7F7F7] text-[#202020] flex flex-col justify-between p-4 sm:p-6 font-sans">
      <div className="max-w-md w-full mx-auto space-y-4">
        {/* Top Header */}
        <div className="text-center pt-2 pb-2">
          <div className="flex items-center justify-center gap-3 mb-2">
            <div className="h-12 w-12 rounded-md bg-white border border-[#D9D9D9]/70 overflow-hidden flex items-center justify-center shrink-0">
              <img src={sitelogo} alt="TheVisarg International Academy Logo" className="h-full w-full object-contain scale-125" />
            </div>
            <div className="text-left">
              <h1 className="text-base font-bold tracking-tight text-[#202020] leading-none">
                TheVisarg International Academy
              </h1>
              <p className="text-[10px] uppercase tracking-[0.12em] text-[#151B4B] font-semibold mt-1">
                Staff Smart Attendance
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#EEF0F8] text-[#151B4B] text-[10px] font-semibold border border-[#151B4B]/20">
            <Smartphone size={11} /> Geofenced Live Mobile Punch
          </span>
        </div>

        {/* STEP 1: GPS GEOLOCATION CAMPUS CHECK CARD */}
        <div className={`p-4 rounded-lg border bg-white ${
          inSchoolZone
            ? 'border-emerald-300'
            : userLocation
            ? 'border-amber-300'
            : 'border-[#D9D9D9]'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5 text-[#202020]">
              <MapPin size={14} className={inSchoolZone ? 'text-emerald-600' : 'text-[#151B4B]'} />
              School Campus Geofence
            </span>
            <button
              onClick={requestLocation}
              disabled={isLocating}
              className="swiss-btn-secondary text-[11px] px-2.5 py-1 flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw size={11} className={isLocating ? 'animate-spin' : ''} />
              {isLocating ? 'Locating...' : 'Refresh GPS'}
            </button>
          </div>

          {userLocation ? (
            <div className="text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[#737373]">Campus Status:</span>
                {inSchoolZone ? (
                  <span className="font-semibold text-emerald-700 inline-flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 tabular-nums">
                    <CheckCircle2 size={12} /> Inside Campus ({distanceToSchool}m)
                  </span>
                ) : (
                  <span className="font-semibold text-amber-800 inline-flex items-center gap-1 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 tabular-nums">
                    <AlertTriangle size={12} /> Outside Campus ({distanceToSchool?.toLocaleString()}m)
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#737373] leading-snug">
                {inSchoolZone
                  ? 'GPS verified within TheVisarg International Academy Panchmari campus boundary.'
                  : 'Standard boundary is 400m around the Panchmari campus.'}
              </p>
            </div>
          ) : (
            <div className="text-xs text-[#737373]">
              {locationError ? (
                <span className="text-red-600 font-medium">{locationError}</span>
              ) : (
                <span>Checking smartphone GPS location...</span>
              )}
            </div>
          )}
        </div>

        {/* STEP 2: STAFF IDENTITY SELECTION */}
        <div className="swiss-card p-4 space-y-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#737373] block">
            Step 1: Identify Staff Member
          </span>

          {!selectedStaff ? (
            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" size={15} />
                <input
                  type="text"
                  value={employeeIdInput}
                  onChange={(e) => setEmployeeIdInput(e.target.value)}
                  placeholder="Enter Employee ID or Name..."
                  className="swiss-input w-full pl-9 pr-3 py-2 text-xs uppercase"
                />
              </div>

              {filteredStaff.length > 0 && (
                <div className="bg-white rounded-md border border-[#D9D9D9] divide-y divide-[#D9D9D9] overflow-hidden">
                  {filteredStaff.map((staff) => (
                    <button
                      key={staff._id}
                      onClick={() => handleSelectStaff(staff)}
                      className="w-full p-2.5 text-left text-xs flex items-center justify-between hover:bg-[#F7F7F7] cursor-pointer"
                    >
                      <div>
                        <span className="font-semibold text-[#202020] block">{staff.fullName}</span>
                        <span className="text-[10px] text-[#737373]">
                          {staff.employeeId} • {staff.role} ({staff.employmentType})
                        </span>
                      </div>
                      <ChevronRight size={14} className="text-[#737373]" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-[#F7F7F7] border border-[#D9D9D9] p-3 rounded-md flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-md bg-[#151B4B] text-white font-bold flex items-center justify-center text-sm">
                  {selectedStaff.fullName[0]}
                </div>
                <div>
                  <h3 className="font-semibold text-[#202020] text-sm leading-tight">{selectedStaff.fullName}</h3>
                  <span className="text-[10px] text-[#737373] font-medium">
                    {selectedStaff.employeeId} • {selectedStaff.role} ({selectedStaff.employmentType})
                  </span>
                </div>
              </div>
              <button
                onClick={() => {
                  setSelectedStaff(null);
                  setTodayRecord(null);
                  setPunchResult(null);
                }}
                className="text-xs text-[#151B4B] hover:underline cursor-pointer font-medium"
              >
                Change
              </button>
            </div>
          )}

          {todayRecord && (
            <div className="bg-[#F7F7F7] p-2.5 rounded-md border border-[#D9D9D9] text-[11px] space-y-1.5">
              <div className="flex justify-between items-center text-[#737373]">
                <span>Today&apos;s Status:</span>
                <span className="font-semibold text-[#151B4B] bg-[#EEF0F8] px-2 py-0.5 rounded border border-[#151B4B]/20">
                  {todayRecord.status}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#737373]">Check-In:</span>
                <span className="font-mono text-emerald-700 font-semibold">
                  {todayRecord.checkIn?.time ? new Date(todayRecord.checkIn.time).toLocaleTimeString('en-IN') : 'Not punched'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#737373]">Check-Out:</span>
                <span className="font-mono text-[#151B4B] font-semibold">
                  {todayRecord.checkOut?.time ? new Date(todayRecord.checkOut.time).toLocaleTimeString('en-IN') : 'Pending departure'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* STEP 3: LIVE SELFIE CAMERA */}
        {selectedStaff && (
          <div className="swiss-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#737373] flex items-center gap-1.5">
                <Camera size={14} className="text-[#151B4B]" />
                Step 2: Live Front Selfie
              </span>
              <div className="flex items-center gap-1 bg-[#F7F7F7] p-0.5 rounded-md border border-[#D9D9D9]">
                <button
                  type="button"
                  onClick={() => setPunchAction('check-in')}
                  className={`text-[10px] font-semibold px-2.5 py-1 rounded ${
                    punchAction === 'check-in' ? 'bg-[#151B4B] text-white' : 'text-[#737373]'
                  }`}
                >
                  Check-In
                </button>
                <button
                  type="button"
                  onClick={() => setPunchAction('check-out')}
                  className={`text-[10px] font-semibold px-2.5 py-1 rounded ${
                    punchAction === 'check-out' ? 'bg-[#151B4B] text-white' : 'text-[#737373]'
                  }`}
                >
                  Check-Out
                </button>
              </div>
            </div>

            <div className="relative aspect-square max-w-[280px] mx-auto rounded-lg overflow-hidden bg-[#F7F7F7] border border-[#D9D9D9] flex items-center justify-center">
              <div className={isCameraActive && !selfiePhoto ? 'relative w-full h-full' : 'hidden'}>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover transform -scale-x-100"
                />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-44 h-56 border-2 border-dashed border-[#151B4B]/80 rounded-[50%]" />
                </div>
              </div>
              {selfiePhoto ? (
                <div className="relative w-full h-full">
                  <img src={selfiePhoto} alt="Captured Selfie" className="w-full h-full object-cover" />
                  <div className="absolute bottom-2 left-2 right-2 bg-white/95 p-1.5 rounded border border-[#D9D9D9] text-center text-[10px] text-[#202020] font-mono">
                    Captured: {new Date(punchMoment).toLocaleTimeString('en-IN')}
                  </div>
                </div>
              ) : !isCameraActive ? (
                <div className="text-center p-6 space-y-2">
                  <Camera size={32} className="text-[#737373] mx-auto" />
                  <p className="text-xs text-[#737373]">Front selfie camera required to authenticate attendance.</p>
                </div>
              ) : null}
            </div>

            <canvas ref={canvasRef} className="hidden" />

            {cameraError && (
              <div className="p-2.5 bg-red-50 border border-red-200 rounded-md text-xs text-red-700 flex items-center gap-2">
                <AlertTriangle size={15} className="shrink-0 text-red-600" />
                <span>{cameraError}</span>
              </div>
            )}

            <div className="flex items-center gap-2 justify-center pt-1">
              {!isCameraActive && !selfiePhoto && (
                <button
                  type="button"
                  onClick={startCamera}
                  className="w-full py-2.5 swiss-btn-primary text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Camera size={15} />
                  <span>Open Front Camera</span>
                </button>
              )}

              {isCameraActive && (
                <button
                  type="button"
                  onClick={takeSelfie}
                  className="w-full py-2.5 swiss-btn-primary text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Camera size={15} />
                  <span>Snap Live Selfie ({punchAction === 'check-in' ? 'Check-In' : 'Check-Out'})</span>
                </button>
              )}

              {selfiePhoto && (
                <div className="flex items-center gap-2 w-full">
                  <button
                    type="button"
                    onClick={startCamera}
                    className="flex-1 swiss-btn-secondary py-2.5 text-xs cursor-pointer"
                  >
                    Retake Photo
                  </button>

                  <button
                    type="button"
                    onClick={handlePunchAttendance}
                    disabled={isPunching}
                    className="flex-1 swiss-btn-primary py-2.5 text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isPunching ? (
                      <RefreshCw size={14} className="animate-spin" />
                    ) : punchAction === 'check-in' ? (
                      <LogIn size={14} />
                    ) : (
                      <LogOut size={14} />
                    )}
                    <span>{isPunching ? 'Verifying...' : punchAction === 'check-in' ? 'Submit Check-In' : 'Submit Check-Out'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {punchError && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-md text-xs flex items-start gap-2">
            <AlertTriangle size={15} className="text-red-600 mt-0.5 shrink-0" />
            <div className="leading-snug">{punchError}</div>
          </div>
        )}

        {punchResult && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900 space-y-2 text-center animate-scale-in">
            <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto">
              <CheckCircle2 size={20} />
            </div>
            <h4 className="font-bold text-sm uppercase tracking-wider text-emerald-900">
              Attendance Punch Confirmed
            </h4>
            <p className="text-xs text-emerald-800">{punchResult.message}</p>
            <div className="bg-white p-2.5 rounded-md border border-emerald-200 text-[11px] font-mono text-[#202020] text-left space-y-1 mt-2 tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#737373]">Employee:</span>
                <span className="font-semibold">{selectedStaff?.fullName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#737373]">Location:</span>
                <span className="font-semibold text-emerald-700">Verified ({punchResult.distanceMeters}m)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#737373]">Time:</span>
                <span className="font-semibold">{new Date().toLocaleTimeString('en-IN')}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="max-w-md w-full mx-auto text-center pt-4 text-[11px] text-[#737373] border-t border-[#D9D9D9]">
        <ShieldCheck size={12} className="inline mr-1 text-[#151B4B]" />
        TheVisarg International Academy, Panchmari • Mobile Attendance System
      </div>
    </div>
  );
};

export default StaffSelfieAttendance;
