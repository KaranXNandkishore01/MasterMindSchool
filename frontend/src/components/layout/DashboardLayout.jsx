import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LogOut,
  Home,
  Users,
  UserCheck,
  BookOpen,
  Calendar,
  DollarSign,
  Settings,
  Bell,
  Briefcase,
  GraduationCap,
  Menu,
  X,
  ChevronRight,
  ShieldAlert,
  ClipboardList
} from 'lucide-react';
import { logout, logoutAll, reset } from '../../features/auth/authSlice';

const DashboardLayout = () => {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [prevPath, setPrevPath] = useState(location.pathname);

  if (prevPath !== location.pathname) {
    setPrevPath(location.pathname);
    setIsMobileMenuOpen(false);
  }

  const onLogout = () => {
    dispatch(logout());
    dispatch(reset());
    navigate('/');
  };

  const onLogoutAll = async () => {
    if (window.confirm('Are you sure you want to log out all devices immediately for teachers and admin?')) {
      await dispatch(logoutAll());
      dispatch(reset());
      navigate('/login');
    }
  };

  const erpNavLinks = [
    { name: 'Dashboard', path: '/management/dashboard', icon: <Home size={17} strokeWidth={1.75} /> },
    { name: 'Students (SIS)', path: '/management/students', icon: <Users size={17} strokeWidth={1.75} /> },
    { name: 'Staff & HR', path: '/management/staff', icon: <UserCheck size={17} strokeWidth={1.75} /> },
    { name: 'Daily Attendance', path: '/management/attendance', icon: <Calendar size={17} strokeWidth={1.75} /> },
    { name: 'Fees & Accounts', path: '/management/fees', icon: <DollarSign size={17} strokeWidth={1.75} /> },
    { name: "Teacher's Desk", path: '/teacher/dashboard', icon: <GraduationCap size={17} strokeWidth={1.75} /> },
  ];

  const portalNavLinks = [
    { name: 'Announcements', path: '/management/announcements', icon: <Bell size={17} strokeWidth={1.75} /> },
    { name: 'Media Gallery', path: '/management/images', icon: <BookOpen size={17} strokeWidth={1.75} /> },
    { name: 'Job Openings', path: '/management/jobs', icon: <Briefcase size={17} strokeWidth={1.75} /> },
    { name: 'Appointments & Apps', path: '/management/applications', icon: <ClipboardList size={17} strokeWidth={1.75} /> },
    { name: 'Contact Inquiries', path: '/management/messages', icon: <Settings size={17} strokeWidth={1.75} /> },
  ];

  const isActive = (path) => location.pathname === path;

  const getPageTitle = () => {
    const allLinks = [...erpNavLinks, ...portalNavLinks];
    const current = allLinks.find((l) => l.path === location.pathname);
    return current ? current.name : 'Administration';
  };

  return (
    <div className="flex h-screen bg-[#F7F7F7] text-[#202020] overflow-hidden font-sans">
      {/* Mobile Backdrop Overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-[#202020]/30 backdrop-blur-[2px] z-40 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Swiss Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-white text-[#202020] flex flex-col border-r border-[#D9D9D9] transition-transform duration-200 ease-out lg:static lg:w-64 lg:translate-x-0 ${
          isMobileMenuOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full'
        }`}
      >
        {/* Sidebar Header */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-[#D9D9D9] shrink-0">
          <Link
            to="/"
            onClick={() => setIsMobileMenuOpen(false)}
            className="flex items-center gap-2.5 group"
          >
            <div className="w-8 h-8 rounded-md bg-[#151B4B] text-white flex items-center justify-center font-bold text-sm tracking-tight">
              M
            </div>
            <div>
              <span className="font-semibold text-sm text-[#202020] block leading-tight tracking-tight group-hover:text-[#151B4B] transition-colors">
                TheVisarg ERP
              </span>
              <span className="text-[10px] text-[#737373] uppercase tracking-[0.12em] font-medium">
                {user?.role || 'Management'}
              </span>
            </div>
          </Link>

          <button
            onClick={() => setIsMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-[#737373] hover:text-[#202020] hover:bg-[#F7F7F7] border border-[#D9D9D9] cursor-pointer"
            aria-label="Close navigation"
          >
            <X size={17} />
          </button>
        </div>

        {/* Sidebar Nav Links */}
        <div className="flex-1 overflow-y-auto py-5 px-3 space-y-6 overscroll-contain">
          {/* Section 1: Core ERP Engines */}
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#737373] px-3 block mb-2">
              Enterprise Modules
            </span>
            <nav className="space-y-0.5">
              {erpNavLinks.map((link) => {
                const active = isActive(link.path);
                return (
                  <Link
                    key={link.name}
                    to={link.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center justify-between px-3 py-2 rounded-md text-[13px] transition-colors ${
                      active
                        ? 'bg-[#EEF0F8] text-[#151B4B] font-semibold'
                        : 'text-[#737373] hover:text-[#202020] hover:bg-[#F7F7F7] font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {link.icon}
                      <span>{link.name}</span>
                    </div>
                    {active && <ChevronRight size={14} className="text-[#151B4B]" />}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Section 2: Website & Portal Operations */}
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#737373] px-3 block mb-2">
              CMS &amp; Communications
            </span>
            <nav className="space-y-0.5">
              {portalNavLinks.map((link) => {
                const active = isActive(link.path);
                return (
                  <Link
                    key={link.name}
                    to={link.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center justify-between px-3 py-2 rounded-md text-[13px] transition-colors ${
                      active
                        ? 'bg-[#EEF0F8] text-[#151B4B] font-semibold'
                        : 'text-[#737373] hover:text-[#202020] hover:bg-[#F7F7F7] font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {link.icon}
                      <span>{link.name}</span>
                    </div>
                    {active && <ChevronRight size={14} className="text-[#151B4B]" />}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-[#D9D9D9] shrink-0 bg-[#F7F7F7]">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 rounded-md bg-[#202020] text-white font-semibold text-xs flex items-center justify-center shrink-0">
              {user?.managementId?.charAt(0).toUpperCase() || 'M'}
            </div>
            <div className="overflow-hidden text-xs flex-1">
              <p className="font-semibold text-[#202020] truncate">{user?.managementId || 'Admin User'}</p>
              <p className="text-[11px] text-[#737373] flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span> Active Session
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-1.5 w-full">
            <button
              onClick={onLogout}
              className="swiss-btn-secondary flex items-center justify-center gap-2 w-full py-2 text-xs cursor-pointer"
            >
              <LogOut size={14} strokeWidth={1.75} /> Sign Out
            </button>
            <button
              onClick={onLogoutAll}
              className="flex items-center justify-center gap-1.5 w-full py-1.5 bg-white hover:bg-red-50 text-red-700 rounded-md transition-colors font-medium text-[11px] border border-[#D9D9D9] hover:border-red-200 cursor-pointer"
              title="Immediately revoke all active sessions across all devices for teachers and admin"
            >
              <ShieldAlert size={13} strokeWidth={1.75} /> Revoke All Sessions
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden bg-[#F7F7F7] text-[#202020] min-w-0">
        {/* Desktop & Mobile Top Utility Bar */}
        <header className="bg-white border-b border-[#D9D9D9] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className="lg:hidden p-2 -ml-1 text-[#202020] rounded-md bg-[#F7F7F7] border border-[#D9D9D9] cursor-pointer"
              aria-label="Toggle navigation drawer"
            >
              {isMobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div>
              <span className="font-semibold text-sm sm:text-base text-[#202020] block leading-tight tracking-tight">
                {getPageTitle()}
              </span>
              <span className="text-[11px] text-[#737373] hidden sm:block">
                TheVisarg International Academy, Panchmari — Administration
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              className="hidden sm:inline-flex swiss-btn-secondary px-3 py-1.5 text-xs"
            >
              Public Site
            </Link>
            <button
              onClick={onLogout}
              className="lg:hidden flex items-center gap-1 px-2.5 py-1.5 text-xs text-red-700 bg-red-50 rounded-md border border-red-200 cursor-pointer font-medium"
              title="Logout"
            >
              <LogOut size={13} />
              <span>Exit</span>
            </button>
          </div>
        </header>

        {/* Dynamic Outlet Container */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 lg:p-8 overscroll-contain">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;
