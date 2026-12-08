import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import {
  Users,
  Calendar,
  DollarSign,
  BookOpen,
  Bell,
  Mail,
  ArrowUpRight,
  Sparkles,
  UserCheck,
  Smartphone
} from 'lucide-react';
import { subscribeToUpdates } from '../../utils/realtimeSync';
import AcademicOperationsHub from '../../components/academic/AcademicOperationsHub';

const formatCurrencyCompact = (amount) => {
  const num = Number(amount) || 0;
  if (num >= 10000000) return `₹ ${(num / 10000000).toFixed(2)} Cr`;
  return `₹ ${num.toLocaleString('en-IN')}`;
};

const ManagementDashboard = () => {
  const [stats, setStats] = useState({
    totalStudents: 0,
    maleStudents: 0,
    femaleStudents: 0,
    attendanceRate: 0,
    todayPresent: 0,
    todayAbsent: 0,
    totalExpectedFee: 0,
    totalCollectedFee: 0,
    totalOutstandingFee: 0,
    classDistribution: [],
    recentAdmissions: [],
  });

  const [staffStats, setStaffStats] = useState({
    totalStaff: 0,
    present: 0,
    halfDay: 0,
  });

  useEffect(() => {
    let isMounted = true;

    axios.get('/api/erp/overview', { withCredentials: true })
      .then((res) => {
        if (isMounted && res.data?.success && res.data?.data) {
          setStats((prev) => ({ ...prev, ...res.data.data }));
        }
      })
      .catch(() => { });

    axios.get('/api/staff/overview', { withCredentials: true })
      .then((res) => {
        if (isMounted && res.data?.success && res.data?.data) {
          const d = res.data.data;
          setStaffStats({
            totalStaff: d.totalStaff ?? 0,
            present: d.todayAttendance?.present ?? 0,
            halfDay: d.todayAttendance?.halfDay ?? 0,
          });
        }
      })
      .catch(() => { });

    const unsub = subscribeToUpdates('all', () => {
      axios.get('/api/erp/overview', { withCredentials: true })
        .then((res) => {
          if (isMounted && res.data?.success && res.data?.data) {
            setStats((prev) => ({ ...prev, ...res.data.data }));
          }
        })
        .catch(() => { });
    });

    return () => {
      isMounted = false;
      unsub();
    };
  }, []);

  return (
    <div className="space-y-6 text-[#202020]">
      {/* Swiss Enterprise Command Header */}
      <div className="swiss-card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151B4B] block mb-2">
            Master Mind ERP Command Center
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#202020]">
            School Administration Portal
          </h1>
          <p className="text-[#737373] text-sm mt-1.5 max-w-2xl leading-relaxed">
            Centralized enterprise operations for Student Information (SIS), daily attendance registers, staff HR, and Chartered Accountant finance management.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/management/students"
            className="swiss-btn-primary px-4 py-2.5 text-xs uppercase tracking-wider text-center"
          >
            + Admit Student
          </Link>
          <Link
            to="/management/staff"
            className="swiss-btn-secondary px-4 py-2.5 text-xs uppercase tracking-wider text-center inline-flex items-center gap-1.5 tabular-nums"
          >
            <UserCheck size={14} className="text-[#151B4B]" /> Staff &amp; HR ({staffStats.totalStaff})
          </Link>
          <Link
            to="/staff/attendance"
            className="swiss-btn-secondary px-4 py-2.5 text-xs uppercase tracking-wider text-center inline-flex items-center gap-1.5"
          >
            <Smartphone size={14} className="text-[#151B4B]" /> Selfie Punch
          </Link>
        </div>
      </div>

      {/* 4 Core Primary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="swiss-card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="w-9 h-9 rounded-md bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20 flex items-center justify-center">
              <Users size={18} strokeWidth={1.75} />
            </div>
            <span className="text-[10px] font-semibold text-[#737373] bg-[#F7F7F7] border border-[#D9D9D9] px-2 py-0.5 rounded uppercase tracking-wider">
              Session 26–27
            </span>
          </div>
          <span className="text-[11px] font-semibold text-[#737373] uppercase tracking-wider block">Enrolled Students</span>
          <h3 className="text-2xl sm:text-3xl font-bold text-[#202020] mt-1 tabular-nums">
            {stats.totalStudents?.toLocaleString()}
          </h3>
          <p className="text-xs text-[#737373] mt-1.5 tabular-nums">
            <span className="text-[#202020] font-semibold">{stats.maleStudents || 0} Boys</span> • {stats.femaleStudents || 0} Girls
          </p>
        </div>

        <div className="swiss-card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="w-9 h-9 rounded-md bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20 flex items-center justify-center">
              <Calendar size={18} strokeWidth={1.75} />
            </div>
            <span className="text-[10px] font-semibold text-[#151B4B] bg-[#EEF0F8] border border-[#151B4B]/20 px-2 py-0.5 rounded uppercase tracking-wider">
              Today
            </span>
          </div>
          <span className="text-[11px] font-semibold text-[#737373] uppercase tracking-wider block">Daily Attendance</span>
          <h3 className="text-2xl sm:text-3xl font-bold text-[#202020] mt-1 tabular-nums">
            {stats.attendanceRate}%
          </h3>
          <p className="text-xs text-[#737373] mt-1.5 tabular-nums">
            <span className="text-emerald-700 font-semibold">{stats.todayPresent} Present</span> • {stats.todayAbsent} Absent
          </p>
        </div>

        <div className="swiss-card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="w-9 h-9 rounded-md bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20 flex items-center justify-center">
              <DollarSign size={18} strokeWidth={1.75} />
            </div>
            <span className="text-[10px] font-semibold text-[#737373] bg-[#F7F7F7] border border-[#D9D9D9] px-2 py-0.5 rounded uppercase tracking-wider">
              Collections
            </span>
          </div>
          <span className="text-[11px] font-semibold text-[#737373] uppercase tracking-wider block">Fee Realization</span>
          <h3 className="text-2xl sm:text-3xl font-bold text-[#202020] mt-1 tabular-nums">
            {formatCurrencyCompact(stats.totalCollectedFee)}
          </h3>
          <p className="text-xs text-[#737373] mt-1.5 tabular-nums">
            <span className="text-[#151B4B] font-semibold">
              {stats.totalExpectedFee > 0 ? Math.round((stats.totalCollectedFee / stats.totalExpectedFee) * 100) : 0}%
            </span>{' '}
            of {formatCurrencyCompact(stats.totalExpectedFee)} Expected
          </p>
        </div>

        <Link
          to="/management/staff"
          className="swiss-card p-5 block group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-9 h-9 rounded-md bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20 flex items-center justify-center">
              <UserCheck size={18} strokeWidth={1.75} />
            </div>
            <span className="text-[10px] font-semibold text-[#737373] bg-[#F7F7F7] border border-[#D9D9D9] px-2 py-0.5 rounded uppercase tracking-wider">
              Staff &amp; HR
            </span>
          </div>
          <span className="text-[11px] font-semibold text-[#737373] uppercase tracking-wider block">Total Staff Members</span>
          <h3 className="text-2xl sm:text-3xl font-bold text-[#202020] mt-1 tabular-nums">
            {staffStats.totalStaff}
          </h3>
          <p className="text-xs text-[#737373] mt-1.5 tabular-nums">
            <span className="text-emerald-700 font-semibold">{staffStats.present} Present</span> • <span className="font-semibold text-[#202020]">{staffStats.halfDay} Half-day</span>
          </p>
        </Link>
      </div>

      {/* ERP Operational Modules Grid */}
      <div>
        <h2 className="text-base sm:text-lg font-bold text-[#202020] mb-3.5 tracking-tight">
          ERP Operational Modules
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              to: '/management/students',
              icon: <Users size={18} strokeWidth={1.75} />,
              title: 'Student Information (SIS)',
              desc: 'Admit students, filter by Class & Section, search by scholar number, and manage guardian demographics.',
            },
            {
              to: '/management/staff',
              icon: <UserCheck size={18} strokeWidth={1.75} />,
              title: 'Staff & HR Management',
              desc: 'Manage staff members, geofenced mobile selfie attendance, leaves, half-days & payroll disbursement.',
            },
            {
              to: '/management/attendance',
              icon: <Calendar size={18} strokeWidth={1.75} />,
              title: 'Daily Attendance Engine',
              desc: 'Record section-wise attendance with 1-click absent toggle, date selector, and automated statistics.',
            },
            {
              to: '/management/fees',
              icon: <DollarSign size={18} strokeWidth={1.75} />,
              title: 'Accounts, Fees & CA AI',
              desc: 'Record term collections, 18% GST & P&L CA analytics, Excel export, and printable payment receipts.',
            },
            {
              to: '/management/announcements',
              icon: <Bell size={18} strokeWidth={1.75} />,
              title: 'Live Notice Board',
              desc: 'Publish circulars, holiday notices, and examination schedules directly to the public noticeboard.',
            },
            {
              to: '/management/images',
              icon: <BookOpen size={18} strokeWidth={1.75} />,
              title: 'Campus Media Gallery',
              desc: 'Upload and organize photos across Achievement, Event, and Leadership categories.',
            },
            {
              to: '/management/messages',
              icon: <Mail size={18} strokeWidth={1.75} />,
              title: 'Parent Helpdesk',
              desc: 'Review and resolve contact inquiries submitted through the online public portal.',
            },
          ].map((mod) => (
            <Link
              key={mod.to}
              to={mod.to}
              className="swiss-card group p-5 block"
            >
              <div className="flex items-center justify-between mb-3.5">
                <div className="w-9 h-9 rounded-md bg-[#F7F7F7] text-[#151B4B] group-hover:bg-[#EEF0F8] border border-[#D9D9D9] flex items-center justify-center transition-colors">
                  {mod.icon}
                </div>
                <ArrowUpRight size={16} className="text-[#737373] group-hover:text-[#151B4B] transition-colors" />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-[#202020] group-hover:text-[#151B4B] transition-colors mb-1">{mod.title}</h3>
              <p className="text-xs text-[#737373] leading-relaxed">{mod.desc}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* Bottom Section: Distribution & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="swiss-card p-5 sm:p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#D9D9D9]">
            <h3 className="text-sm sm:text-base font-bold text-[#202020]">
              Student Strength Distribution
            </h3>
            <span className="text-xs text-[#737373] font-medium tabular-nums">15 Classes</span>
          </div>

          {(!stats.classDistribution || stats.classDistribution.length === 0) ? (
            <p className="text-xs text-[#737373] py-6 text-center bg-[#F7F7F7] rounded-md border border-[#D9D9D9]">
              No active student enrollments yet. Admit students in SIS to populate class strength bars.
            </p>
          ) : (
            <div className="space-y-3.5">
              {stats.classDistribution.map((item) => {
                const maxClassCapacity = Math.max(40, ...stats.classDistribution.map((c) => c.count || 0));
                const pct = Math.round((item.count / maxClassCapacity) * 100);
                return (
                  <div key={item._id} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-[#202020] tabular-nums">
                      <span>{item._id}</span>
                      <span className="text-[#737373]">{item.count} Students ({pct}%)</span>
                    </div>
                    <div className="w-full h-2 bg-[#F7F7F7] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#151B4B] rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="swiss-card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#D9D9D9]">
            <h3 className="text-sm sm:text-base font-bold text-[#202020]">
              Recent Admissions
            </h3>
            <Link to="/management/students" className="text-xs font-semibold text-[#151B4B] hover:underline">
              View All
            </Link>
          </div>

          {(!stats.recentAdmissions || stats.recentAdmissions.length === 0) ? (
            <p className="text-xs text-[#737373] py-6 text-center bg-[#F7F7F7] rounded-md border border-[#D9D9D9]">
              No admissions recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-[#D9D9D9]">
              {stats.recentAdmissions.map((ad) => (
                <div key={ad.scholarNo} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-[#202020]">{ad.firstName} {ad.lastName}</p>
                    <p className="text-[#737373] font-mono text-[11px]">{ad.scholarNo}</p>
                  </div>
                  <span className="bg-[#EEF0F8] border border-[#151B4B]/20 text-[#151B4B] font-semibold px-2 py-0.5 rounded text-[11px]">
                    {ad.class}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Academic Calendar, Syllabus & PTM Intelligence */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-[#202020] tracking-tight flex items-center gap-2">
            <Sparkles size={17} className="text-[#151B4B]" />
            <span>Academic Calendar, Syllabus &amp; PTM Intelligence</span>
          </h2>
        </div>
        <AcademicOperationsHub
          selectedClass="Class 10"
          selectedSection="A"
          userRole="Management"
          initialTab="calendar"
        />
      </div>
    </div>
  );
};

export default ManagementDashboard;
