import { CheckCircle2, Calendar, FileText, ArrowUpRight, CreditCard } from 'lucide-react';
import { Link } from 'react-router-dom';
import AdmissionAppointmentForm from '../../components/common/AdmissionAppointmentForm';

const Admissions = () => {
  return (
    <div className="bg-white text-[#202020] min-h-screen pb-20">
      {/* Swiss Header */}
      <div className="border-b border-[#151B4B] bg-[#151B4B] text-white pt-14 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80 block mb-3">
              Academic Session 2026–27
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-[-0.03em] leading-[1.1]">
              Admissions Open 2026–27
            </h1>
          </div>
          <p className="lg:col-span-4 text-white/80 text-sm sm:text-base leading-relaxed">
            A clear, structured enrollment process welcoming curious students across Nursery through Class XII.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-8">
            {/* Overview Section */}
            <section className="swiss-card p-6 sm:p-8">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#151B4B] block mb-2">
                Enrollment Overview
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-[#202020] mb-4 flex items-center gap-2.5 tracking-tight">
                <FileText className="text-[#151B4B]" size={22} strokeWidth={1.75} />
                Start Your Journey With Us
              </h2>
              <p className="text-[#404040] text-sm sm:text-base leading-relaxed mb-7">
                We welcome students eager to learn, grow, and lead. TheVisarg International Academy, Panchmari offers a straightforward, parent-friendly admission process focused on every child&apos;s aptitude and growth.
              </p>

              <div className="grid md:grid-cols-2 gap-5">
                <div className="swiss-card-muted p-5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#737373] block mb-1.5">Academic Programs</span>
                  <h3 className="text-base font-bold text-[#202020] mb-3">Classes Offered</h3>
                  <ul className="space-y-2 text-[#202020] text-sm">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#151B4B]" /> Nursery to Class XII
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#151B4B]" /> Senior Secondary: Science &amp; Commerce
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#151B4B]" /> English &amp; Hindi Medium Support
                    </li>
                  </ul>
                </div>

                <div className="swiss-card-muted p-5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#151B4B] block mb-1.5">Checklist</span>
                  <h3 className="text-base font-bold text-[#202020] mb-3">Essential Documents</h3>
                  <ul className="space-y-2 text-[#404040] text-xs sm:text-sm">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={15} className="text-[#151B4B] shrink-0" strokeWidth={1.75} /> Birth Certificate (Nursery – Class I)
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={15} className="text-[#151B4B] shrink-0" strokeWidth={1.75} /> Transfer Certificate (Class II+)
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={15} className="text-[#151B4B] shrink-0" strokeWidth={1.75} /> Previous Year&apos;s Marksheet
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={15} className="text-[#151B4B] shrink-0" strokeWidth={1.75} /> Student &amp; Parent Aadhaar Copies
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={15} className="text-[#151B4B] shrink-0" strokeWidth={1.75} /> 4 Passport-size Photographs
                    </li>
                  </ul>
                </div>
              </div>
            </section>

            {/* Step-by-Step Procedure */}
            <section className="swiss-card p-6 sm:p-8">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#151B4B] block mb-2">
                4-Step Enrollment
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-[#202020] mb-6 tracking-tight">
                Admission Process
              </h2>
              <div className="divide-y divide-[#D9D9D9]">
                {[
                  { step: '01', title: 'Registration', desc: 'Submit the online application form or visit our campus office at State Highway, Panchmari.' },
                  { step: '02', title: 'Interaction & Assessment', desc: 'Attend a short, welcoming interaction or placement check for the applied grade level.' },
                  { step: '03', title: 'Document Verification', desc: 'Verify Aadhaar cards, birth certificate, transfer certificate, and photographs.' },
                  { step: '04', title: 'Seat Confirmation', desc: 'Complete the admission fee schedule and receive your child\'s welcome onboarding kit.' },
                ].map((item) => (
                  <div key={item.step} className="flex gap-5 items-start py-5 first:pt-0 last:pb-0">
                    <div className="bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20 w-9 h-9 rounded-md flex items-center justify-center font-bold text-xs tabular-nums shrink-0">
                      {item.step}
                    </div>
                    <div>
                      <h4 className="text-base font-semibold text-[#202020] mb-1">{item.title}</h4>
                      <p className="text-[#404040] leading-relaxed text-sm">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Admission Appointment Form Section */}
            <section id="admission-form" className="swiss-card p-6 sm:p-8 scroll-mt-24">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#151B4B] block mb-2">
                Session 2026–27 Active
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-[#202020] tracking-tight mb-2">
                Book Your Admission Appointment
              </h2>
              <p className="text-[#404040] text-sm mb-6 leading-relaxed">
                Reserve a campus visit and counseling slot with our admissions team at TheVisarg International Academy, Panchmari.
              </p>
              <AdmissionAppointmentForm />
            </section>
          </div>

          <div className="lg:col-span-4 space-y-6">
            {/* Quick Info Sidebar */}
            <div className="swiss-card p-6">
              <h3 className="text-base font-bold text-[#202020] mb-5 flex items-center gap-2 pb-3 border-b border-[#D9D9D9]">
                <Calendar className="w-4 h-4 text-[#151B4B]" strokeWidth={1.75} />
                Key Admission Details
              </h3>
              <ul className="space-y-4">
                <li>
                  <span className="text-[#737373] text-[11px] font-semibold uppercase tracking-wider block mb-0.5">Session Starts</span>
                  <span className="font-semibold text-[#202020] text-sm">Academic Session 2026–27</span>
                </li>
                <li>
                  <span className="text-[#737373] text-[11px] font-semibold uppercase tracking-wider block mb-0.5">Eligible Classes</span>
                  <span className="font-semibold text-[#202020] text-sm">Nursery to Class XII (Science &amp; Commerce)</span>
                </li>
                <li>
                  <span className="text-[#737373] text-[11px] font-semibold uppercase tracking-wider block mb-0.5">Scholarships</span>
                  <span className="font-semibold text-[#202020] text-sm">Merit Scholarships &amp; Sibling Concessions upon review</span>
                </li>
              </ul>
            </div>

            {/* Fees Notice */}
            <div id="fees" className="swiss-card p-6">
              <h3 className="text-base font-bold text-[#202020] mb-2 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#151B4B]" strokeWidth={1.75} />
                Fee Structure
              </h3>
              <p className="text-[#404040] text-sm mb-5 leading-relaxed">
                Grade-wise fee breakdowns are available directly at the campus office or through our inquiry desk.
              </p>
              <Link
                to="/contact"
                className="swiss-btn-secondary w-full py-2.5 px-4 text-xs inline-flex items-center justify-center gap-1.5 text-[#151B4B]"
              >
                <span>Inquire About Fees</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Admissions;
