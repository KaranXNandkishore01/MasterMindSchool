import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, LayoutDashboard, ArrowUpRight } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { logout, reset } from '../../features/auth/authSlice';
import sitelogo from '../../assets/Sitelogo.png';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { user } = useSelector((state) => state.auth);

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'About Us', path: '/about' },
    { name: 'Facilities', path: '/facilities' },
    { name: 'Admissions', path: '/admissions' },
    { name: 'Careers', path: '/careers' },
    { name: 'Contact', path: '/contact' },
  ];

  const onLogout = () => {
    dispatch(logout());
    dispatch(reset());
    navigate('/');
    setIsOpen(false);
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="bg-white border-b border-[#D9D9D9] text-[#202020] sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Brand */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="h-11 w-11 rounded-md bg-white border border-[#D9D9D9]/70 overflow-hidden flex items-center justify-center shrink-0">
                <img
                  src={sitelogo}
                  alt="The Visarg Galaxy Logo"
                  className="h-full w-full object-contain scale-125"
                />
              </div>
              <div className="flex flex-col">
                <span className="font-semibold text-sm sm:text-base tracking-[-0.02em] leading-tight text-[#202020] group-hover:text-[#151B4B] transition-colors">
                  The Visarg Galaxy
                </span>
                <span className="text-[10px] text-[#737373] font-medium tracking-[0.14em] uppercase">
                  PANCHMARI
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                className={`px-3 py-1.5 rounded-md text-[13px] font-medium transition-colors ${isActive(link.path)
                  ? 'text-[#151B4B] bg-[#EEF0F8]'
                  : 'text-[#737373] hover:text-[#202020] hover:bg-[#F7F7F7]'
                  }`}
              >
                {link.name}
              </Link>
            ))}

            <div className="pl-3 ml-2 border-l border-[#D9D9D9] flex items-center gap-2">
              <Link
                to="/admissions#admission-form"
                className="swiss-btn-primary px-4 py-2 text-xs tracking-tight flex items-center gap-1.5"
              >
                <span>Enroll Now</span>
                <ArrowUpRight size={14} strokeWidth={2} />
              </Link>

              {user && (
                <div className="flex items-center gap-1.5 pl-2 border-l border-[#D9D9D9]">
                  <Link
                    to="/management/dashboard"
                    className="swiss-btn-secondary p-2 text-[#202020] hover:text-[#151B4B]"
                    title="Dashboard"
                  >
                    <LayoutDashboard className="w-4 h-4" strokeWidth={1.75} />
                  </Link>
                  <button
                    onClick={onLogout}
                    className="p-2 rounded-md border border-[#D9D9D9] text-[#737373] hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors cursor-pointer"
                    title="Logout"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center gap-2">
            <Link
              to="/admissions#admission-form"
              className="swiss-btn-primary px-3 py-1.5 text-xs"
            >
              Enroll
            </Link>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-[#202020] p-2 rounded-md border border-[#D9D9D9] hover:bg-[#F7F7F7] transition-colors focus:outline-none cursor-pointer"
              aria-label="Toggle Menu"
            >
              {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden bg-white border-t border-[#D9D9D9] animate-fade-in">
          <div className="px-4 py-4 space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                className={`block px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive(link.path)
                  ? 'bg-[#EEF0F8] text-[#151B4B]'
                  : 'text-[#737373] hover:bg-[#F7F7F7] hover:text-[#202020]'
                  }`}
                onClick={() => setIsOpen(false)}
              >
                {link.name}
              </Link>
            ))}

            <div className="pt-3 mt-3 border-t border-[#D9D9D9]">
              <Link
                to="/admissions#admission-form"
                onClick={() => setIsOpen(false)}
                className="w-full swiss-btn-primary py-2.5 px-4 flex items-center justify-center gap-2 text-sm"
              >
                <span>Enroll Now (Session 2026-27)</span>
                <ArrowUpRight size={15} />
              </Link>

              {user && (
                <div className="grid grid-cols-2 gap-2 mt-2.5">
                  <Link
                    to="/management/dashboard"
                    className="swiss-btn-secondary flex items-center justify-center gap-2 py-2.5 text-xs"
                    onClick={() => setIsOpen(false)}
                  >
                    <LayoutDashboard size={15} /> Dashboard
                  </Link>
                  <button
                    onClick={onLogout}
                    className="flex items-center justify-center gap-2 bg-red-50 text-red-700 border border-red-200 py-2.5 rounded-md font-medium text-xs cursor-pointer"
                  >
                    <LogOut size={15} /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
