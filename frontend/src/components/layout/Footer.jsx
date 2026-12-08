import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Clock } from 'lucide-react';
import sitelogo from '../../assets/sitelogo.png';
import facebook from '../../assets/facebook.png';
import instagram from '../../assets/instagram.png';
import linkedin from '../../assets/linkedin.png';
import whatsapp from '../../assets/whatsapp.png';
import youtube from '../../assets/youtube.png';

const Footer = () => {
  return (
    <footer className="bg-[#151B4B] text-white/80 border-t border-[#151B4B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="bg-white p-1 rounded-md shrink-0">
                <img src={sitelogo} alt="MMPS Logo" className="h-9 w-auto object-contain" />
              </div>
              <div className="flex flex-col">
                <span className="font-semibold text-sm text-white tracking-tight leading-snug">
                  Master Mind Public Hr Sec School
                </span>
                <span className="text-[11px] text-white/70 font-medium tracking-[0.12em] uppercase">
                  Pipariya (M.P.)
                </span>
              </div>
            </Link>
            <p className="text-sm text-white/75 leading-relaxed">
              Link learning to life. Dedicated to academic brilliance, moral character, and holistic education for future leaders.
            </p>
            <div className="pt-1 flex flex-wrap gap-2">
              {[
                { name: 'Instagram', href: 'https://www.instagram.com/mastermindschool_pipariya/', icon: instagram },
                { name: 'Facebook', href: 'https://www.facebook.com/people/MasterMind-PublicSchool/pfbid02LdviifeoE2QCbAUbdBNL1P4BN57MxiXaA7sYKTPn9KAZhWkQswktA4oGWBbj8MRel/', icon: facebook },
                { name: 'YouTube', href: 'https://www.youtube.com/@mastermindschoolpipariyaon7350', icon: youtube },
                { name: 'LinkedIn', href: 'https://www.linkedin.com/in/lochan-sagar-prajapati-bb8880363/', icon: linkedin },
                { name: 'WhatsApp', href: 'https://whatsapp.com/channel/0029VbAXqYxBadmUEehN0A0M', icon: whatsapp },
              ].map((s) => (
                <a
                  key={s.name}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-md bg-white hover:bg-[#F7F7F7] border border-white/20 flex items-center justify-center transition-colors"
                  title={s.name}
                >
                  <img src={s.icon} alt={s.name} className="h-4 w-4 object-contain" />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white font-semibold text-xs uppercase tracking-[0.08em] mb-4">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { name: 'About Us', path: '/about' },
                { name: 'Academics & Admissions', path: '/admissions' },
                { name: 'Campus Facilities', path: '/facilities' },
                { name: 'Career Opportunities', path: '/careers' },
                { name: 'Contact Us', path: '/contact' },
              ].map((link) => (
                <li key={link.name}>
                  <Link
                    to={link.path}
                    className="text-white/75 hover:text-white transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Services */}
          <div>
            <h3 className="text-white font-semibold text-xs uppercase tracking-[0.08em] mb-4">
              Campus Services
            </h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li>
                <Link to="/#announcements" className="hover:text-white transition-colors">
                  Parent-Teacher Meetings
                </Link>
              </li>
              <li>
                <Link to="/facilities" className="hover:text-white transition-colors">
                  Curriculum Activities
                </Link>
              </li>
              <li>
                <Link to="/facilities" className="hover:text-white transition-colors">
                  Digital Learning &amp; Smart Classes
                </Link>
              </li>
              <li>
                <Link to="/careers" className="hover:text-white transition-colors">
                  Career Guidance
                </Link>
              </li>
              <li>
                <Link to="/facilities" className="hover:text-white transition-colors">
                  CCTV Surveillance Campus
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Us */}
          <div>
            <h3 className="text-white font-semibold text-xs uppercase tracking-[0.08em] mb-4">
              Contact Us
            </h3>
            <ul className="space-y-3 text-sm text-white/75">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-white shrink-0 mt-1" strokeWidth={1.75} />
                <a
                  href="https://maps.app.goo.gl/vUjrrdx9cuBK6nK68"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors leading-relaxed"
                >
                  Khedapati Mata Mandir Jamada Road, Hathwas, Pipariya (M.P.) 461775
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-white shrink-0" strokeWidth={1.75} />
                <span>Mon – Sat: 08:00 AM - 05:00 PM</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-white shrink-0" strokeWidth={1.75} />
                <a
                  href="mailto:mastermindschoolpipariya@gmail.com"
                  className="hover:text-white transition-colors truncate"
                >
                  mastermindschoolpipariya@gmail.com
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-white shrink-0" strokeWidth={1.75} />
                <a href="tel:8269420850" className="hover:text-white transition-colors tabular-nums">
                  +91 82694 20850
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-white/15 mt-12 pt-6 flex flex-col md:flex-row justify-between items-center text-xs text-white/70 gap-4">
          <p>
            &copy; {new Date().getFullYear()} Master Mind Public Hr. Sec. School. Built by{' '}
            <a
              href="https://sites.google.com/view/thevisarggalaxy/home"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white hover:underline transition-colors font-medium underline-offset-2"
            >
              TheVisargGalaxy
            </a>
            . All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link to="/privacy-policy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
