import { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import {
  CalendarCheck,
  Briefcase,
  Search,
  RefreshCw,
  Trash2,
  Phone,
  Mail,
  ExternalLink,
  FileText,
  Download,
  CheckCircle2,
  User,
} from 'lucide-react';
import { subscribeToUpdates } from '../../utils/realtimeSync';

const APPOINTMENT_STATUS_BADGE = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Confirmed: 'bg-[#EEF0F8] text-[#151B4B] border-[#151B4B]/20',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-[#F7F7F7] text-[#737373] border-[#D9D9D9]',
};

const APPLICATION_STATUS_BADGE = {
  New: 'bg-[#EEF0F8] text-[#151B4B] border-[#151B4B]/20',
  Reviewed: 'bg-amber-50 text-amber-800 border-amber-200',
  Shortlisted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-[#F7F7F7] text-[#737373] border-[#D9D9D9]',
};

const ManageSubmissions = () => {
  const [activeTab, setActiveTab] = useState('appointments');
  const [appointments, setAppointments] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  const [aptSearch, setAptSearch] = useState('');
  const [aptStatusFilter, setAptStatusFilter] = useState('All');

  const [appSearch, setAppSearch] = useState('');
  const [appRoleFilter, setAppRoleFilter] = useState('All');
  const [appStatusFilter, setAppStatusFilter] = useState('All');

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [aptRes, appRes] = await Promise.all([
        axios.get('/api/management/admission-appointments', { withCredentials: true }),
        axios.get('/api/management/job-applications', { withCredentials: true }),
      ]);
      if (Array.isArray(aptRes.data)) {
        setAppointments(aptRes.data);
      }
      if (Array.isArray(appRes.data)) {
        setApplications(appRes.data);
      }
    } catch {
      // Handled silently if offline or unauthorized
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    const unsubApt = subscribeToUpdates('admissionAppointments', fetchAll);
    const unsubApp = subscribeToUpdates('jobApplications', fetchAll);
    return () => {
      unsubApt();
      unsubApp();
    };
  }, [fetchAll]);

  const handleUpdateAppointmentStatus = async (id, status) => {
    setAppointments((prev) => prev.map((a) => (String(a._id) === String(id) ? { ...a, status } : a)));
    try {
      await axios.patch(`/api/management/admission-appointments/${id}/status`, { status }, { withCredentials: true });
    } catch {
      fetchAll();
    }
  };

  const handleDeleteAppointment = async (id) => {
    if (!window.confirm('Delete this admission appointment permanently?')) return;
    setAppointments((prev) => prev.filter((a) => String(a._id) !== String(id)));
    try {
      await axios.delete(`/api/management/admission-appointments/${id}`, { withCredentials: true });
    } catch {
      fetchAll();
    }
  };

  const handleUpdateApplicationStatus = async (id, status) => {
    setApplications((prev) => prev.map((a) => (String(a._id) === String(id) ? { ...a, status } : a)));
    try {
      await axios.patch(`/api/management/job-applications/${id}/status`, { status }, { withCredentials: true });
    } catch {
      fetchAll();
    }
  };

  const handleDeleteApplication = async (id) => {
    if (!window.confirm('Delete this job application and its uploaded resume permanently?')) return;
    setApplications((prev) => prev.filter((a) => String(a._id) !== String(id)));
    try {
      await axios.delete(`/api/management/job-applications/${id}`, { withCredentials: true });
    } catch {
      fetchAll();
    }
  };

  const filteredAppointments = useMemo(() => {
    const q = aptSearch.trim().toLowerCase();
    return appointments.filter((item) => {
      const matchesStatus = aptStatusFilter === 'All' || (item.status || 'Pending') === aptStatusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return `${item.studentName} ${item.guardianName} ${item.phone} ${item.email} ${item.referenceId || ''} ${item.appointmentDate}`
        .toLowerCase()
        .includes(q);
    });
  }, [appointments, aptSearch, aptStatusFilter]);

  const uniqueRoles = useMemo(() => {
    const roles = new Set(applications.map((a) => a.jobRole).filter(Boolean));
    return ['All', ...Array.from(roles)];
  }, [applications]);

  const filteredApplications = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    return applications.filter((item) => {
      const matchesRole = appRoleFilter === 'All' || item.jobRole === appRoleFilter;
      const matchesStatus = appStatusFilter === 'All' || (item.status || 'New') === appStatusFilter;
      if (!matchesRole || !matchesStatus) return false;
      if (!q) return true;
      return `${item.name} ${item.email} ${item.phone} ${item.jobRole} ${item.skills} ${item.applicationId || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [applications, appSearch, appRoleFilter, appStatusFilter]);

  const pendingAppointmentsCount = appointments.filter((a) => (a.status || 'Pending') === 'Pending').length;
  const newApplicationsCount = applications.filter((a) => (a.status || 'New') === 'New').length;

  return (
    <div className="space-y-6 text-[#202020]">
      {/* Swiss Header & KPI Overview */}
      <div className="swiss-card p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151B4B] block mb-1.5">
              Admissions &amp; Recruitment Registry
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#202020]">
              Appointments &amp; Job Applications
            </h1>
            <p className="text-[#737373] text-sm mt-1 max-w-2xl">
              Separate administrative workspace to track parent admission appointments and review candidate job applications with PDF resumes.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchAll}
            className="swiss-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-1.5 self-start md:self-auto cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh Records</span>
          </button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-5 border-t border-[#D9D9D9] tabular-nums">
          <div className="bg-[#F7F7F7] border border-[#D9D9D9] rounded-md p-4">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#737373] block">
              Admission Appointments
            </span>
            <p className="text-2xl font-bold text-[#202020] mt-1">{appointments.length}</p>
            <span className="text-[11px] text-[#737373]">Total scheduled visits</span>
          </div>

          <div className="bg-[#F7F7F7] border border-[#D9D9D9] rounded-md p-4">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#737373] block">
              Pending Appointments
            </span>
            <p className="text-2xl font-bold text-[#151B4B] mt-1">{pendingAppointmentsCount}</p>
            <span className="text-[11px] text-[#737373]">Awaiting confirmation</span>
          </div>

          <div className="bg-[#F7F7F7] border border-[#D9D9D9] rounded-md p-4">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#737373] block">
              Job Applications
            </span>
            <p className="text-2xl font-bold text-[#202020] mt-1">{applications.length}</p>
            <span className="text-[11px] text-[#737373]">Total resumes received</span>
          </div>

          <div className="bg-[#F7F7F7] border border-[#D9D9D9] rounded-md p-4">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#737373] block">
              New Candidates
            </span>
            <p className="text-2xl font-bold text-emerald-700 mt-1">{newApplicationsCount}</p>
            <span className="text-[11px] text-[#737373]">Unreviewed profiles</span>
          </div>
        </div>
      </div>

      {/* Section Switcher Tabs */}
      <div className="flex items-center gap-2 border-b border-[#D9D9D9] pb-3 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('appointments')}
          className={`px-4 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === 'appointments'
              ? 'bg-[#151B4B] text-white'
              : 'text-[#737373] hover:text-[#202020] hover:bg-white border border-transparent hover:border-[#D9D9D9]'
          }`}
        >
          <CalendarCheck size={16} />
          <span>Admission Appointments</span>
          <span
            className={`px-2 py-0.5 rounded text-[11px] tabular-nums ${
              activeTab === 'appointments' ? 'bg-white/20 text-white' : 'bg-[#F7F7F7] text-[#202020]'
            }`}
          >
            {appointments.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('applications')}
          className={`px-4 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === 'applications'
              ? 'bg-[#151B4B] text-white'
              : 'text-[#737373] hover:text-[#202020] hover:bg-white border border-transparent hover:border-[#D9D9D9]'
          }`}
        >
          <Briefcase size={16} />
          <span>Job Applications</span>
          <span
            className={`px-2 py-0.5 rounded text-[11px] tabular-nums ${
              activeTab === 'applications' ? 'bg-white/20 text-white' : 'bg-[#F7F7F7] text-[#202020]'
            }`}
          >
            {applications.length}
          </span>
        </button>
      </div>

      {/* TAB 1: ADMISSION APPOINTMENTS */}
      {activeTab === 'appointments' && (
        <div className="space-y-4">
          {/* Search & Status Filter */}
          <div className="swiss-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" />
              <input
                type="text"
                value={aptSearch}
                onChange={(e) => setAptSearch(e.target.value)}
                placeholder="Search student, guardian, phone, email, or date..."
                className="swiss-input w-full pl-9 pr-3 py-2 text-xs sm:text-sm"
              />
            </div>

            <div className="flex items-center gap-2">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#737373]">
                Status:
              </label>
              <select
                value={aptStatusFilter}
                onChange={(e) => setAptStatusFilter(e.target.value)}
                className="swiss-input px-3 py-2 text-xs font-medium bg-white"
              >
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          {/* Appointments Table */}
          <div className="swiss-card overflow-hidden">
            {filteredAppointments.length === 0 ? (
              <div className="p-12 text-center">
                <CalendarCheck className="w-10 h-10 text-[#737373] mx-auto mb-3" strokeWidth={1.5} />
                <p className="text-sm font-semibold text-[#202020]">No Admission Appointments Found</p>
                <p className="text-xs text-[#737373] mt-1">
                  Submitted parent appointments from the Admissions page will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-xs sm:text-sm">
                  <thead className="bg-[#F7F7F7] border-b border-[#D9D9D9] text-[11px] font-semibold uppercase tracking-wider text-[#737373]">
                    <tr>
                      <th className="py-3.5 px-5">Student &amp; Guardian</th>
                      <th className="py-3.5 px-5">Contact Info</th>
                      <th className="py-3.5 px-5">Appointment Date</th>
                      <th className="py-3.5 px-5">Confirmation</th>
                      <th className="py-3.5 px-5">Status</th>
                      <th className="py-3.5 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D9D9D9] tabular-nums">
                    {filteredAppointments.map((apt) => (
                      <tr key={apt._id} className="hover:bg-[#F7F7F7]/60 transition-colors">
                        <td className="py-4 px-5 align-top">
                          <div className="font-semibold text-[#202020] flex items-center gap-1.5">
                            <User size={14} className="text-[#151B4B] shrink-0" />
                            <span>{apt.studentName}</span>
                          </div>
                          <div className="text-xs text-[#737373] mt-1">
                            Guardian: <span className="font-medium text-[#202020]">{apt.guardianName}</span>
                          </div>
                          {apt.referenceId && (
                            <span className="inline-block mt-1.5 text-[10px] font-mono bg-[#F7F7F7] border border-[#D9D9D9] px-2 py-0.5 rounded text-[#737373]">
                              {apt.referenceId}
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-5 align-top space-y-1">
                          <a
                            href={`tel:${apt.phone}`}
                            className="flex items-center gap-1.5 text-xs font-medium text-[#202020] hover:text-[#151B4B]"
                          >
                            <Phone size={12} className="text-[#737373]" />
                            <span>{apt.phone}</span>
                          </a>
                          <a
                            href={`mailto:${apt.email}`}
                            className="flex items-center gap-1.5 text-xs text-[#151B4B] hover:underline break-all"
                          >
                            <Mail size={12} className="shrink-0" />
                            <span>{apt.email}</span>
                          </a>
                        </td>

                        <td className="py-4 px-5 align-top">
                          <div className="font-semibold text-[#202020]">{apt.appointmentDate}</div>
                          {apt.createdAt && (
                            <div className="text-[11px] text-[#737373] mt-1">
                              Booked {new Date(apt.createdAt).toLocaleDateString('en-IN')}
                            </div>
                          )}
                        </td>

                        <td className="py-4 px-5 align-top">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                            <CheckCircle2 size={12} /> Confirmed
                          </span>
                        </td>

                        <td className="py-4 px-5 align-top">
                          <select
                            value={apt.status || 'Pending'}
                            onChange={(e) => handleUpdateAppointmentStatus(apt._id, e.target.value)}
                            className={`text-xs font-semibold px-2.5 py-1.5 rounded border outline-none cursor-pointer ${
                              APPOINTMENT_STATUS_BADGE[apt.status || 'Pending']
                            }`}
                          >
                            <option value="Pending">Pending</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="Completed">Completed</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </td>

                        <td className="py-4 px-5 align-top text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteAppointment(apt._id)}
                            className="p-2 rounded-md border border-[#D9D9D9] text-[#737373] hover:text-red-700 hover:border-red-200 hover:bg-red-50 transition-colors cursor-pointer"
                            title="Delete appointment"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: JOB APPLICATIONS */}
      {activeTab === 'applications' && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="swiss-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" />
              <input
                type="text"
                value={appSearch}
                onChange={(e) => setAppSearch(e.target.value)}
                placeholder="Search applicant name, role, skills, phone, or email..."
                className="swiss-input w-full pl-9 pr-3 py-2 text-xs sm:text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={appRoleFilter}
                onChange={(e) => setAppRoleFilter(e.target.value)}
                className="swiss-input px-3 py-2 text-xs font-medium bg-white max-w-[240px]"
              >
                {uniqueRoles.map((role) => (
                  <option key={role} value={role}>
                    {role === 'All' ? 'All Job Roles' : role}
                  </option>
                ))}
              </select>

              <select
                value={appStatusFilter}
                onChange={(e) => setAppStatusFilter(e.target.value)}
                className="swiss-input px-3 py-2 text-xs font-medium bg-white"
              >
                <option value="All">All Statuses</option>
                <option value="New">New</option>
                <option value="Reviewed">Reviewed</option>
                <option value="Shortlisted">Shortlisted</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </div>

          {/* Applications List */}
          {filteredApplications.length === 0 ? (
            <div className="swiss-card p-12 text-center">
              <Briefcase className="w-10 h-10 text-[#737373] mx-auto mb-3" strokeWidth={1.5} />
              <p className="text-sm font-semibold text-[#202020]">No Job Applications Found</p>
              <p className="text-xs text-[#737373] mt-1">
                Submitted applications from the Careers page will appear here with downloadable PDF resumes.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredApplications.map((app) => (
                <div key={app._id} className="swiss-card p-5 sm:p-6">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-3 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[#202020]">{app.name}</h3>
                        <span className="px-2.5 py-0.5 rounded bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20 text-[11px] font-semibold">
                          {app.jobRole}
                        </span>
                        {app.applicationId && (
                          <span className="text-[10px] font-mono bg-[#F7F7F7] border border-[#D9D9D9] px-2 py-0.5 rounded text-[#737373] tabular-nums">
                            {app.applicationId}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs tabular-nums">
                        <a href={`tel:${app.phone}`} className="inline-flex items-center gap-1.5 text-[#202020] hover:text-[#151B4B] font-medium">
                          <Phone size={13} className="text-[#737373]" />
                          <span>{app.phone}</span>
                        </a>
                        <a href={`mailto:${app.email}`} className="inline-flex items-center gap-1.5 text-[#151B4B] hover:underline">
                          <Mail size={13} />
                          <span>{app.email}</span>
                        </a>
                        {app.socialLink && (
                          <a
                            href={app.socialLink.startsWith('http') ? app.socialLink : `https://${app.socialLink}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#151B4B] hover:underline font-medium"
                          >
                            <span>LinkedIn / Portfolio</span>
                            <ExternalLink size={12} />
                          </a>
                        )}
                        {app.createdAt && (
                          <span className="text-[#737373]">
                            Applied: {new Date(app.createdAt).toLocaleDateString('en-IN')}
                          </span>
                        )}
                      </div>

                      {/* Skills Block */}
                      <div className="bg-[#F7F7F7] border border-[#D9D9D9] rounded-md p-3">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#737373] block mb-1">
                          Candidate Skills
                        </span>
                        <p className="text-xs sm:text-sm text-[#202020] leading-relaxed break-words">
                          {app.skills}
                        </p>
                      </div>
                    </div>

                    {/* Right Column Actions */}
                    <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-2.5 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#D9D9D9]">
                      <div className="flex items-center gap-2">
                        <select
                          value={app.status || 'New'}
                          onChange={(e) => handleUpdateApplicationStatus(app._id, e.target.value)}
                          className={`text-xs font-semibold px-2.5 py-1.5 rounded border outline-none cursor-pointer ${
                            APPLICATION_STATUS_BADGE[app.status || 'New']
                          }`}
                        >
                          <option value="New">New</option>
                          <option value="Reviewed">Reviewed</option>
                          <option value="Shortlisted">Shortlisted</option>
                          <option value="Rejected">Rejected</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => handleDeleteApplication(app._id)}
                          className="p-2 rounded-md border border-[#D9D9D9] text-[#737373] hover:text-red-700 hover:border-red-200 hover:bg-red-50 transition-colors cursor-pointer"
                          title="Delete application"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      {app.resumeUrl && (
                        <div className="flex items-center gap-2">
                          <a
                            href={app.resumeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="swiss-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
                          >
                            <FileText size={13} className="text-[#151B4B]" />
                            <span>View Resume PDF</span>
                          </a>
                          <a
                            href={app.resumeUrl}
                            download={app.resumeOriginalName || 'resume.pdf'}
                            className="swiss-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
                            title="Download PDF"
                          >
                            <Download size={13} />
                            <span>PDF</span>
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ManageSubmissions;
