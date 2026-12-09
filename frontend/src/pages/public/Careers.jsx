import {
  Briefcase,
  GraduationCap,
  Heart,
  Users,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Upload,
  FileText,
  Link as LinkIcon,
  User,
  Phone,
  Mail,
  AlertCircle,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { subscribeToUpdates, broadcastUpdate } from '../../utils/realtimeSync';

const DEFAULT_JOBS = [
  {
    _id: 'job-1',
    title: 'PGT - Senior Physics & Mathematics Educator',
    description: 'Seeking dynamic educators for Senior Secondary Classes (XI & XII). Responsible for curriculum delivery, practical lab experiments, and state board examination preparation.',
    requirements: 'M.Sc in Physics or Mathematics with B.Ed. Minimum 2-3 years teaching experience in MPBSE or CBSE board schools.',
    applyLink: 'https://forms.gle/L6r7K6nw5DwewRPF8',
    jobType: 'Full-Time',
    isActive: true,
  },
  {
    _id: 'job-2',
    title: 'TGT - English & Social Sciences Teacher',
    description: 'Responsible for nurturing communicative fluency, English literature, and social studies for Middle Wing (Classes VI to VIII).',
    requirements: 'B.A. / M.A. in English with B.Ed. Strong communicative pedagogy and passion for student engagement.',
    applyLink: 'https://forms.gle/L6r7K6nw5DwewRPF8',
    jobType: 'Full-Time',
    isActive: true,
  },
  {
    _id: 'job-3',
    title: 'Primary Wing (PRT) - Mother Teacher',
    description: 'Looking for caring and creative early childhood educators for Nursery to Class 2. Focus on phonics, numeracy, and activity-based learning.',
    requirements: 'Graduation with D.El.Ed / NTT / B.Ed. Warm disposition and love for foundational learning.',
    applyLink: 'https://forms.gle/L6r7K6nw5DwewRPF8',
    jobType: 'Full-Time',
    isActive: true,
  },
  {
    _id: 'job-4',
    title: 'Campus Physical Education Instructor & Sports Coach',
    description: 'Lead morning physical assemblies, athletic track events, basketball, cricket, and football training across our sports complex.',
    requirements: 'B.P.Ed or M.P.Ed with state/national level athletics experience.',
    applyLink: 'https://forms.gle/L6r7K6nw5DwewRPF8',
    jobType: 'Part-Time',
    isActive: true,
  }
];

const isLegitimateJob = (j) => {
  if (!j || !j.title) return false;
  const text = `${j.title} ${j.description || ''} ${j.requirements || ''}`.toLowerCase();
  return !text.includes('digo') && !text.includes('सुरक्षा ऑडिट') && !text.includes('रखरखाव') && !text.includes('क्रेडेंशियल्स');
};

const sanitizeJobs = (list) => {
  if (!Array.isArray(list)) return DEFAULT_JOBS;
  const valid = list.filter(isLegitimateJob);
  return valid.length > 0 ? valid : DEFAULT_JOBS;
};

const JobOpeningCard = ({ job, onSelectJob, isSelected }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isTruncatable, setIsTruncatable] = useState(false);
  const descRef = useRef(null);

  useEffect(() => {
    const el = descRef.current;
    if (!el) return;

    const checkOverflow = () => {
      if (!isExpanded && descRef.current) {
        setIsTruncatable(descRef.current.scrollHeight > descRef.current.clientHeight + 1);
      }
    };

    checkOverflow();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(checkOverflow);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', checkOverflow);
    return () => window.removeEventListener('resize', checkOverflow);
  }, [job.description, isExpanded]);

  return (
    <div
      className={`p-5 sm:p-6 rounded-lg border transition-colors ${
        isSelected
          ? 'border-[#151B4B] bg-[#EEF0F8]/40'
          : 'border-[#D9D9D9] hover:border-[#D1D5DB] bg-[#F7F7F7]'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <h3 className="text-base sm:text-lg font-bold text-[#202020] leading-snug">{job.title}</h3>
        <span
          className={`self-start sm:self-auto shrink-0 px-2.5 py-0.5 text-[11px] font-semibold rounded uppercase tracking-wider border ${
            job.jobType === 'Part-Time'
              ? 'bg-white text-[#202020] border-[#D9D9D9]'
              : 'bg-[#EEF0F8] text-[#151B4B] border-[#151B4B]/20'
          }`}
        >
          {job.jobType || 'Full-Time'}
        </span>
      </div>

      {job.requirements && (
        <div className="mb-3.5 px-3.5 py-2.5 rounded-md bg-white border border-[#D9D9D9]">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#151B4B] block mb-0.5">
            Requirements
          </span>
          <p className="text-[#202020] text-xs sm:text-sm font-medium leading-relaxed">
            {job.requirements}
          </p>
        </div>
      )}

      {job.description && (
        <div className="mb-4">
          <p
            ref={descRef}
            className={`text-[#737373] text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
              isExpanded ? '' : 'line-clamp-3'
            }`}
          >
            {job.description}
          </p>
          {(isTruncatable || isExpanded) && (
            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              aria-expanded={isExpanded}
              className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#151B4B] hover:underline cursor-pointer py-0.5"
            >
              <span>{isExpanded ? 'Read Less' : 'Read More'}</span>
              {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onSelectJob(job)}
          className="w-full sm:w-auto justify-center inline-flex items-center gap-1.5 swiss-btn-primary px-5 py-2 text-xs uppercase tracking-wider cursor-pointer"
        >
          <span>{isSelected ? 'Selected — Complete Form Below' : 'Apply Now'}</span>
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
};

const Careers = () => {
  const [jobs, setJobs] = useState(() => {
    const saved = localStorage.getItem('mmps_jobs');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const sanitized = sanitizeJobs(parsed);
          localStorage.setItem('mmps_jobs', JSON.stringify(sanitized));
          return sanitized;
        }
      } catch {
        // Fallback
      }
    }
    return DEFAULT_JOBS;
  });

  const formSectionRef = useRef(null);
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    jobId: DEFAULT_JOBS[0]?._id || '',
    jobRole: DEFAULT_JOBS[0]?.title || 'Open / General Faculty Application',
    name: '',
    phone: '',
    email: '',
    socialLink: '',
    skills: '',
    confirmed: false,
  });
  const [resumeFile, setResumeFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedApp, setSubmittedApp] = useState(null);

  useEffect(() => {
    let isMounted = true;

    axios.get('/api/public/jobs')
      .then((res) => {
        if (isMounted && Array.isArray(res.data)) {
          const sanitized = sanitizeJobs(res.data);
          setJobs(sanitized);
          localStorage.setItem('mmps_jobs', JSON.stringify(sanitized));
        }
      })
      .catch(() => {});

    const unsubscribe = subscribeToUpdates('jobs', () => {
      axios.get('/api/public/jobs')
        .then((res) => {
          if (isMounted && Array.isArray(res.data)) {
            const sanitized = sanitizeJobs(res.data);
            setJobs(sanitized);
            localStorage.setItem('mmps_jobs', JSON.stringify(sanitized));
          }
        })
        .catch(() => {});
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const handleSelectJob = (job) => {
    setSubmittedApp(null);
    setErrorMsg('');
    setFormData((prev) => ({
      ...prev,
      jobId: job?._id || '',
      jobRole: job?.title || 'Open / General Faculty Application',
    }));
    if (formSectionRef.current) {
      formSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleResumeChange = (e) => {
    const file = e.target.files?.[0];
    setErrorMsg('');
    if (!file) {
      setResumeFile(null);
      return;
    }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setErrorMsg('Please upload your resume strictly in PDF (.pdf) format.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      setResumeFile(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Resume PDF must be 5 MB or smaller.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      setResumeFile(null);
      return;
    }
    setResumeFile(file);
  };

  const handleSubmitApplication = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.jobRole.trim()) {
      setErrorMsg('Please select a Job Role or click an opening above.');
      return;
    }
    if (!resumeFile) {
      setErrorMsg('Please upload your Resume in PDF (.pdf) format.');
      return;
    }
    if (formData.skills.trim().length === 0 || formData.skills.length > 200) {
      setErrorMsg('Please enter your skills within 200 characters.');
      return;
    }
    if (!formData.confirmed) {
      setErrorMsg('Please tick the confirmation checkbox before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = new FormData();
      payload.append('jobId', formData.jobId);
      payload.append('jobRole', formData.jobRole.trim());
      payload.append('name', formData.name.trim());
      payload.append('phone', formData.phone.trim());
      payload.append('email', formData.email.trim());
      payload.append('socialLink', formData.socialLink.trim());
      payload.append('skills', formData.skills.trim());
      payload.append('confirmed', String(formData.confirmed));
      payload.append('resume', resumeFile);

      const res = await axios.post('/api/public/job-applications', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const created = res.data?.data || {
        applicationId: `JOB-${Date.now().toString().slice(-6)}`,
        jobRole: formData.jobRole,
        name: formData.name,
        email: formData.email,
        resumeOriginalName: resumeFile.name,
      };

      setSubmittedApp(created);
      broadcastUpdate('jobApplications', created);
      setFormData((prev) => ({
        ...prev,
        name: '',
        phone: '',
        email: '',
        socialLink: '',
        skills: '',
        confirmed: false,
      }));
      setResumeFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to submit job application. Please check all fields and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white text-[#202020] min-h-screen pb-20">
      {/* Header */}
      <div className="border-b border-[#151B4B] bg-[#151B4B] text-white pt-14 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80 block mb-3">
              Faculty &amp; Staff Recruitment
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-[-0.03em] leading-[1.1]">
              Join Our Academic Team
            </h1>
          </div>
          <p className="lg:col-span-4 text-white/80 text-sm sm:text-base leading-relaxed">
            Empowering dedicated educators and specialists to mentor future scholars in Panchmari.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-8">
            {/* Why Join Us */}
            <section className="swiss-card p-6 sm:p-8">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#151B4B] block mb-2">
                Work Culture
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-[#202020] mb-4 flex items-center gap-2.5 tracking-tight">
                <Heart className="text-[#151B4B]" size={22} strokeWidth={1.75} />
                Why Build Your Career With Us?
              </h2>
              <p className="text-[#404040] text-sm sm:text-base leading-relaxed mb-6">
                Educators are central to our institution. We foster a collaborative, merit-oriented workplace focused on continuous professional growth.
              </p>

              <div className="grid md:grid-cols-2 gap-4">
                {[
                  { icon: <GraduationCap className="text-[#151B4B]" size={18} strokeWidth={1.75} />, title: 'Continuous Learning', desc: 'Workshops, pedagogical training, and structured curriculum reviews.' },
                  { icon: <Users className="text-[#151B4B]" size={18} strokeWidth={1.75} />, title: 'Collaborative Faculty', desc: 'Peer mentorship, mutual respect, and shared academic excellence.' },
                  { icon: <Briefcase className="text-[#151B4B]" size={18} strokeWidth={1.75} />, title: 'Modern Classrooms', desc: 'Access to digital smart boards, science labs, and computer suites.' },
                  { icon: <CheckCircle2 className="text-[#151B4B]" size={18} strokeWidth={1.75} />, title: 'Structured Schedules', desc: 'Fair compensation, organized timetables, and timely payroll.' },
                ].map((item, index) => (
                  <div key={index} className="swiss-card-muted p-5">
                    <div className="w-9 h-9 bg-white rounded-md border border-[#D9D9D9] flex items-center justify-center mb-3">
                      {item.icon}
                    </div>
                    <h3 className="text-sm font-bold text-[#202020] mb-1">{item.title}</h3>
                    <p className="text-[#404040] text-xs sm:text-sm leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Current Openings */}
            <section className="swiss-card p-6 sm:p-8">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#151B4B] block mb-2">
                Open Positions
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-[#202020] mb-6 tracking-tight">
                Current Opportunities
              </h2>

              <div className="space-y-4">
                {jobs.length === 0 ? (
                  <div className="text-center py-10 bg-[#F7F7F7] rounded-lg border border-[#D9D9D9]">
                    <p className="text-[#404040] text-sm">
                      No listed openings right now. You may submit an open resume for upcoming sessions.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleSelectJob({ _id: '', title: 'Open / General Faculty Application' })}
                      className="inline-block mt-3 text-xs font-semibold text-[#151B4B] hover:underline cursor-pointer"
                    >
                      Submit Open Application
                    </button>
                  </div>
                ) : (
                  jobs.map((job, idx) => (
                    <JobOpeningCard
                      key={job._id || idx}
                      job={job}
                      onSelectJob={handleSelectJob}
                      isSelected={formData.jobRole === job.title}
                    />
                  ))
                )}
              </div>
            </section>

            {/* Job Application Form Section */}
            <section
              id="job-application-form"
              ref={formSectionRef}
              className="swiss-card p-6 sm:p-8 scroll-mt-24"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 mb-6 border-b border-[#D9D9D9]">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#151B4B] block mb-1.5">
                    Direct Candidate Application
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#202020] tracking-tight">
                    Apply for a Position
                  </h2>
                  <p className="text-xs sm:text-sm text-[#737373] mt-1">
                    Click any opening above to auto-fill the role, or select a position below.
                  </p>
                </div>
                {formData.jobRole && (
                  <div className="px-3 py-1.5 rounded-md bg-[#EEF0F8] border border-[#151B4B]/20 text-[11px] font-semibold text-[#151B4B] shrink-0 max-w-xs truncate">
                    Role: {formData.jobRole}
                  </div>
                )}
              </div>

              {submittedApp ? (
                <div className="bg-[#F7F7F7] border border-[#D9D9D9] rounded-lg p-6">
                  <div className="flex items-start gap-3 mb-5">
                    <div className="w-10 h-10 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                      <CheckCircle2 size={20} />
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-700 block">
                        Application Received
                      </span>
                      <h3 className="text-lg font-bold text-[#202020]">
                        Your Job Application Has Been Submitted
                      </h3>
                      <p className="text-xs sm:text-sm text-[#737373] mt-0.5">
                        Our recruitment team will review your profile and contact shortlisted candidates.
                      </p>
                    </div>
                  </div>

                  <div className="bg-white border border-[#D9D9D9] rounded-md p-4 grid sm:grid-cols-2 gap-3 text-xs tabular-nums mb-5">
                    <div>
                      <span className="text-[#737373] block uppercase text-[10px] font-semibold">Application ID</span>
                      <span className="font-mono font-bold text-[#151B4B]">{submittedApp.applicationId || 'Logged'}</span>
                    </div>
                    <div>
                      <span className="text-[#737373] block uppercase text-[10px] font-semibold">Applied Role</span>
                      <span className="font-semibold text-[#202020]">{submittedApp.jobRole}</span>
                    </div>
                    <div>
                      <span className="text-[#737373] block uppercase text-[10px] font-semibold">Candidate Name</span>
                      <span className="font-semibold text-[#202020]">{submittedApp.name}</span>
                    </div>
                    <div>
                      <span className="text-[#737373] block uppercase text-[10px] font-semibold">Resume PDF</span>
                      <span className="font-semibold text-[#202020] truncate block">{submittedApp.resumeOriginalName || 'resume.pdf'}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSubmittedApp(null)}
                    className="swiss-btn-secondary text-xs px-4 py-2 cursor-pointer"
                  >
                    Submit Another Application
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitApplication} className="space-y-4">
                  {errorMsg && (
                    <div className="flex items-start gap-2 p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs">
                      <AlertCircle size={15} className="shrink-0 mt-0.5" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {/* Auto-updated Job Role */}
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202020] mb-1.5">
                      Job Role * <span className="font-normal text-[#737373] lowercase">(auto-updates when clicking an opening)</span>
                    </label>
                    <select
                      value={formData.jobRole}
                      onChange={(e) => {
                        const matched = jobs.find((j) => j.title === e.target.value);
                        setFormData({
                          ...formData,
                          jobRole: e.target.value,
                          jobId: matched?._id || '',
                        });
                      }}
                      className="swiss-input w-full px-3.5 py-2.5 text-sm font-medium bg-white"
                      required
                    >
                      {jobs.map((job, idx) => (
                        <option key={job._id || idx} value={job.title}>
                          {job.title} ({job.jobType || 'Full-Time'})
                        </option>
                      ))}
                      <option value="Open / General Faculty Application">Open / General Faculty Application</option>
                    </select>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202020] mb-1.5">
                        Full Name *
                      </label>
                      <div className="relative">
                        <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" />
                        <input
                          type="text"
                          required
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="e.g., Priya Deshmukh"
                          className="swiss-input w-full pl-9 pr-3 py-2.5 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202020] mb-1.5">
                        Phone Number *
                      </label>
                      <div className="relative">
                        <Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" />
                        <input
                          type="tel"
                          required
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          placeholder="+91 98260 XXXXX"
                          className="swiss-input w-full pl-9 pr-3 py-2.5 text-sm tabular-nums"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202020] mb-1.5">
                        Email ID *
                      </label>
                      <div className="relative">
                        <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" />
                        <input
                          type="email"
                          required
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="candidate@example.com"
                          className="swiss-input w-full pl-9 pr-3 py-2.5 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202020] mb-1.5">
                        Social Media (LinkedIn / Portfolio)
                      </label>
                      <div className="relative">
                        <LinkIcon size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" />
                        <input
                          type="url"
                          value={formData.socialLink}
                          onChange={(e) => setFormData({ ...formData, socialLink: e.target.value })}
                          placeholder="https://linkedin.com/in/your-profile"
                          className="swiss-input w-full pl-9 pr-3 py-2.5 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Resume PDF Upload */}
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202020] mb-1.5">
                      Resume (PDF Only, max 5 MB) *
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={handleResumeChange}
                      className="hidden"
                      id="career-resume-upload"
                    />
                    {resumeFile ? (
                      <div className="flex items-center justify-between gap-3 p-3 rounded-md bg-[#F7F7F7] border border-[#151B4B]/40">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded bg-[#EEF0F8] text-[#151B4B] flex items-center justify-center shrink-0">
                            <FileText size={16} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#202020] truncate">{resumeFile.name}</p>
                            <p className="text-[11px] text-[#737373] tabular-nums">
                              {(resumeFile.size / 1024).toFixed(1)} KB • PDF Document
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setResumeFile(null);
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          className="p-1.5 text-[#737373] hover:text-red-600 rounded hover:bg-red-50 cursor-pointer shrink-0"
                          title="Remove PDF"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ) : (
                      <label
                        htmlFor="career-resume-upload"
                        className="flex flex-col sm:flex-row items-center justify-center gap-2.5 p-4 rounded-md border border-dashed border-[#D1D5DB] bg-[#F7F7F7] hover:border-[#151B4B] hover:bg-[#EEF0F8]/40 transition-colors cursor-pointer text-center"
                      >
                        <Upload size={16} className="text-[#151B4B]" />
                        <span className="text-xs font-medium text-[#202020]">
                          Click to upload Resume <span className="text-[#737373]">(.pdf up to 5 MB)</span>
                        </span>
                      </label>
                    )}
                  </div>

                  {/* Skills (max 200 characters) */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202020]">
                        Key Skills (max 200 characters) *
                      </label>
                      <span
                        className={`text-[11px] font-mono tabular-nums ${
                          formData.skills.length >= 190 ? 'text-amber-700 font-semibold' : 'text-[#737373]'
                        }`}
                      >
                        {formData.skills.length}/200 characters
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      maxLength={200}
                      required
                      value={formData.skills}
                      onChange={(e) => setFormData({ ...formData, skills: e.target.value.slice(0, 200) })}
                      placeholder="Summarize your core subjects, certifications (e.g., B.Ed., CTET), and classroom skills..."
                      className="swiss-input w-full px-3.5 py-2.5 text-sm resize-none"
                    />
                  </div>

                  {/* Confirmation Tick Box */}
                  <label className="flex items-start gap-2.5 p-3.5 rounded-md bg-[#F7F7F7] border border-[#D9D9D9] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      required
                      checked={formData.confirmed}
                      onChange={(e) => setFormData({ ...formData, confirmed: e.target.checked })}
                      className="mt-0.5 h-4 w-4 rounded border-[#D1D5DB] text-[#151B4B] focus:ring-[#151B4B] cursor-pointer shrink-0"
                    />
                    <span className="text-xs text-[#202020] leading-relaxed">
                      I confirm that the details provided above and the attached PDF resume are accurate, and I consent to TheVisarg International Academy, Panchmari reviewing my application for the selected job role.
                    </span>
                  </label>

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={submitting || !formData.confirmed}
                      className="swiss-btn-primary px-6 py-2.5 text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      <span>{submitting ? 'Submitting Application...' : 'Submit Job Application'}</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </form>
              )}
            </section>
          </div>

          <div className="lg:col-span-4 space-y-6">
            {/* Recruitment Sidebar */}
            <div className="swiss-card p-6">
              <h3 className="text-base font-bold text-[#202020] mb-5 flex items-center gap-2 pb-3 border-b border-[#D9D9D9]">
                <Briefcase className="w-4 h-4 text-[#151B4B]" strokeWidth={1.75} />
                Hiring Journey
              </h3>
              <ul className="space-y-4">
                {[
                  { step: '01', title: 'Application Review', desc: 'Submit qualifications via our official application portal.' },
                  { step: '02', title: 'Shortlisting', desc: 'Academic leadership evaluates subject qualifications.' },
                  { step: '03', title: 'Panel Interview', desc: 'Discussion on pedagogy, ethics, and student mentoring.' },
                  { step: '04', title: 'Classroom Demo', desc: 'Short interactive demonstration lesson with students.' },
                ].map((s) => (
                  <li key={s.step} className="flex gap-3.5 items-start">
                    <div className="w-7 h-7 rounded-md bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20 flex items-center justify-center font-semibold text-xs tabular-nums shrink-0">
                      {s.step}
                    </div>
                    <div>
                      <span className="font-semibold text-[#202020] text-sm block">{s.title}</span>
                      <span className="text-[#737373] text-xs leading-relaxed">{s.desc}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Queries Card */}
            <div className="swiss-card p-6">
              <h3 className="text-base font-bold text-[#202020] mb-2">
                Recruitment Desk
              </h3>
              <p className="text-[#404040] text-xs sm:text-sm mb-4 leading-relaxed">
                Questions regarding open faculty or staff positions? Reach out directly:
              </p>
              <a
                href="mailto:support@thevisargindore.com"
                className="text-[#151B4B] hover:underline font-semibold text-sm block break-all"
              >
                support@thevisargindore.com
              </a>
              <div className="mt-4 pt-4 border-t border-[#D9D9D9]">
                <Link to="/contact" className="text-xs font-semibold text-[#202020] hover:text-[#151B4B] inline-flex items-center gap-1">
                  <span>Visit Campus Contact Page</span>
                  <ArrowRight size={12} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Careers;
