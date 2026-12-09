import { Link } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import schoolFrontImg from '../../assets/School_front.png';
import computerLabImg from '../../assets/ComputerLab.png';
import labsImg from '../../assets/sciencelab.png';
import libraryImg from '../../assets/Library.png';
import sportsImg from '../../assets/Sportcomplex.png';
import transportImg from '../../assets/Busservices.png';
import cafeteriaImg from '../../assets/LunchArea.png';
import auditoriumImg from '../../assets/Auditorium.png';
import innovationCenterImg from '../../assets/innovationcenter.png';

const Facilities = () => {
  const facilities = [
    {
      title: 'Academic Campus & Smart Classrooms',
      image: schoolFrontImg,
      tag: 'Digital Learning',
      desc: 'Modern academic campus featuring air-conditioned smart classrooms equipped with interactive digital boards and multimedia teaching aids.',
    },
    {
      title: 'Computer Laboratory',
      image: computerLabImg,
      tag: 'Technology Hub',
      desc: 'Dedicated computing lab with modern systems, programming software, and guided digital literacy instruction.',
    },
    {
      title: 'Science Laboratories',
      image: labsImg,
      tag: 'Hands-on Discovery',
      desc: 'Separate Physics, Chemistry, and Biology laboratories outfitted with apparatus for practical experiments.',
    },
    {
      title: 'Comprehensive Library',
      image: libraryImg,
      tag: 'Knowledge Center',
      desc: 'Well-cataloged quiet reading room stocked with curriculum titles, reference volumes, and periodicals.',
    },
    {
      title: 'Sports Complex',
      image: sportsImg,
      tag: 'Athletics & Fitness',
      desc: 'Expansive outdoor grounds for cricket, football, volleyball, badminton, track athletics, and physical fitness.',
    },
    {
      title: 'GPS-Enabled Transport',
      image: transportImg,
      tag: 'Safe Commute',
      desc: 'Well-maintained GPS-tracked buses with trained drivers and attendants serving Panchmari and nearby routes.',
    },
    {
      title: 'Hygienic Lunch Area & Cafeteria',
      image: cafeteriaImg,
      tag: 'Nutrition & Dining',
      desc: 'Clean dining area providing fresh, wholesome vegetarian meals and snacks prepared under strict hygiene protocols.',
    },
    {
      title: 'Campus Auditorium',
      image: auditoriumImg,
      tag: 'Events & Culture',
      desc: 'Spacious acoustically designed auditorium for academic seminars, cultural programs, assemblies, and annual celebrations.',
    },
    {
      title: 'Innovation Center',
      image: innovationCenterImg,
      tag: 'STEM & Research',
      desc: 'Dedicated innovation and makerspace studio supporting robotics, coding prototypes, project-based learning, and creative problem-solving.',
    },
  ];

  return (
    <div className="bg-white text-[#202020] min-h-screen pb-20">
      {/* Swiss Header */}
      <div className="border-b border-[#151B4B] bg-[#151B4B] text-white pt-14 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80 block mb-3">
              Campus Infrastructure
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-[-0.03em] leading-[1.1]">
              Academic &amp; Campus Facilities
            </h1>
          </div>
          <p className="lg:col-span-4 text-white/80 text-sm sm:text-base leading-relaxed">
            Purpose-built infrastructure designed to support focused study, student safety, athletics, and practical discovery.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        {/* Facilities Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {facilities.map((fac, idx) => (
            <div
              key={idx}
              className="swiss-card overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="relative h-52 overflow-hidden bg-[#F7F7F7] border-b border-[#D9D9D9]">
                  <img
                    src={fac.image}
                    alt={fac.title}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 sm:p-6">
                  <span className="inline-block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#151B4B] bg-[#EEF0F8] border border-[#151B4B]/20 px-2.5 py-0.5 rounded mb-2.5">
                    {fac.tag}
                  </span>
                  <h3 className="text-lg font-bold text-[#202020] mb-2 tracking-tight">{fac.title}</h3>
                  <p className="text-[#404040] text-sm leading-relaxed">{fac.desc}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Admissions Summary Box */}
        <div className="mt-14 swiss-card p-6 sm:p-10 bg-[#F7F7F7]">
          <div className="max-w-2xl mb-8">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151B4B] block mb-2">
              Admissions Open 2026–27
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#202020] mb-3 tracking-tight">
              Join TheVisarg International Academy, Panchmari
            </h2>
            <p className="text-[#404040] text-sm sm:text-base leading-relaxed">
              Experience a disciplined, technology-enabled campus built around transparent parent communication.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 items-start">
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-lg border border-[#D9D9D9]">
                <h3 className="text-base font-bold text-[#202020] mb-3">Classes Offered</h3>
                <ul className="space-y-2 text-[#404040] text-sm">
                  <li className="flex items-center gap-2 text-[#202020] font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#151B4B]" /> Nursery to Class XII
                  </li>
                  <li className="flex items-center gap-2 text-[#202020] font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#151B4B]" /> Senior Secondary: Science &amp; Commerce
                  </li>
                  <li className="flex items-center gap-2 text-[#202020] font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#151B4B]" /> Academic Session 2026–27
                  </li>
                </ul>
              </div>

              <div className="bg-white p-5 rounded-lg border border-[#D9D9D9]">
                <h3 className="text-base font-bold text-[#202020] mb-3">Key Documents Required</h3>
                <ul className="space-y-2 text-[#404040] text-xs sm:text-sm">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={15} className="text-[#151B4B] shrink-0" strokeWidth={1.75} /> Birth Certificate (Nursery – Class I)
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={15} className="text-[#151B4B] shrink-0" strokeWidth={1.75} /> Transfer Certificate (Class II and above)
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={15} className="text-[#151B4B] shrink-0" strokeWidth={1.75} /> Previous Year&apos;s Report Card
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={15} className="text-[#151B4B] shrink-0" strokeWidth={1.75} /> Student &amp; Parent Aadhaar Copies
                  </li>
                </ul>
              </div>
            </div>

            <div className="bg-white rounded-lg p-6 border border-[#D9D9D9]">
              <h3 className="text-base font-bold text-[#202020] mb-4">Quick Admission Steps</h3>
              <div className="space-y-3.5 text-sm text-[#737373]">
                {[
                  'Complete the online inquiry or registration form.',
                  'Attend an interaction or assessment for the applied grade.',
                  'Submit required identity & previous school documents.',
                  'Finalize admission fees and onboarding schedule.',
                ].map((txt, i) => (
                  <div key={i} className="flex gap-3 items-start">
                    <span className="w-6 h-6 rounded-md bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20 font-semibold text-xs tabular-nums flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <span className="text-[#202020]">{txt}</span>
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-5 border-t border-[#D9D9D9]">
                <Link
                  to="/admissions#admission-form"
                  className="w-full swiss-btn-primary py-3 px-5 flex items-center justify-center gap-2 text-sm"
                >
                  <span>Book Admission Appointment</span>
                  <ArrowUpRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Facilities;
