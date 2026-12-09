import { X, ArrowUpRight, GraduationCap, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const AdmissionPopup = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#202020]/40 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg bg-white rounded-lg overflow-hidden shadow-xl border border-[#D9D9D9] animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#F7F7F7] p-6 sm:p-7 border-b border-[#D9D9D9] relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 text-[#737373] hover:text-[#202020] bg-white hover:bg-[#F7F7F7] p-2 rounded-md transition-colors border border-[#D9D9D9] cursor-pointer"
            aria-label="Close"
          >
            <X size={18} />
          </button>

          <div className="flex items-center gap-4">
            <div className="bg-[#EEF0F8] border border-[#151B4B]/20 p-3 rounded-md text-[#151B4B]">
              <GraduationCap className="w-7 h-7" strokeWidth={1.75} />
            </div>
            <div>
              <span className="text-[#151B4B] text-[11px] font-semibold uppercase tracking-[0.12em] block mb-1">
                Session 2026-27
              </span>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight leading-none text-[#202020]">
                Admissions Open
              </h2>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="p-6 sm:p-7">
          <p className="text-[#737373] mb-6 leading-relaxed text-sm">
            Take the next step in your child&apos;s education at TheVisarg International Academy, Panchmari. Registrations are now open for the upcoming academic session.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-7">
            {[
              'Nursery to Class XII',
              'Science & Commerce',
              'Merit Scholarships',
              'Smart Digital Classes',
              'Safe Campus Transport',
              'Sports & Cultural Arts',
            ].map((text, i) => (
              <div key={i} className="flex items-center gap-2.5 p-2 rounded-md bg-[#F7F7F7] border border-[#D9D9D9]">
                <CheckCircle2 size={16} className="text-[#151B4B] shrink-0" strokeWidth={2} />
                <span className="text-[#202020] font-medium text-xs">{text}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2.5">
            <Link
              to="/admissions#admission-form"
              onClick={onClose}
              className="swiss-btn-primary py-3 px-5 flex items-center justify-center gap-2 text-sm"
            >
              <span>Book Admission Appointment</span>
              <ArrowUpRight size={16} strokeWidth={2} />
            </Link>

            <button
              onClick={onClose}
              className="swiss-btn-secondary py-2.5 text-xs uppercase tracking-wider text-[#737373] cursor-pointer"
            >
              Maybe Later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdmissionPopup;
