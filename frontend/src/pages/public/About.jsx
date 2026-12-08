import { Target, Eye, ShieldCheck, Trophy, CheckCircle2, Award } from 'lucide-react';
import schoolPhoto from '../../assets/schoolphoto.png';

const About = () => {
  return (
    <div className="bg-white text-[#202020] min-h-screen pb-20">
      {/* Swiss Editorial Header */}
      <div className="border-b border-[#151B4B] bg-[#151B4B] text-white pt-14 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80 block mb-3">
              About Master Mind Public School
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-[-0.03em] leading-[1.1]">
              Building the Future, One Student at a Time
            </h1>
          </div>
          <p className="lg:col-span-4 text-white/80 text-sm sm:text-base leading-relaxed">
            Founded in Pipariya with a clear commitment to blend academic discipline with moral character and critical inquiry.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 space-y-12">
        {/* Welcome Editorial Block */}
        <div className="swiss-card p-6 sm:p-10">
          <div className="grid md:grid-cols-2 gap-10 items-center">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151B4B] block mb-2">
                Institutional Legacy
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#202020] mb-4 tracking-tight">
                Welcome to MMPS
              </h2>
              <p className="text-[#404040] leading-relaxed mb-6 text-sm sm:text-base">
                We shape responsible, analytical, and confident individuals prepared to contribute meaningfully in a rapidly changing world. Our academic model balances structured subject mastery with character development.
              </p>
              <div className="bg-[#F7F7F7] p-5 rounded-md border-l-2 border-[#151B4B]">
                <p className="text-[#202020] font-medium text-sm sm:text-base leading-relaxed">
                  &ldquo;Education is not merely the learning of facts, but training the mind to think critically and lead with empathy.&rdquo;
                </p>
              </div>
            </div>

            <div className="relative rounded-lg overflow-hidden min-h-[320px] sm:min-h-[360px] border border-[#D9D9D9] bg-[#F7F7F7]">
              <img
                src={schoolPhoto}
                alt="School Campus"
                loading="lazy"
                className="w-full h-full object-cover min-h-[320px] sm:min-h-[360px]"
              />
              <div className="absolute bottom-4 right-4 bg-white px-4 py-3 rounded-md border border-[#D9D9D9] shadow-sm">
                <span className="text-2xl font-bold text-[#151B4B] tabular-nums block leading-none">20+</span>
                <span className="text-[10px] font-semibold text-[#737373] uppercase tracking-[0.12em]">Years of Excellence</span>
              </div>
            </div>
          </div>
        </div>

        {/* Mission & Vision Grid */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="swiss-card p-6 sm:p-8">
            <div className="w-10 h-10 rounded-md bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20 flex items-center justify-center mb-5">
              <Target size={20} strokeWidth={1.75} />
            </div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#151B4B] block mb-1.5">Purpose</span>
            <h3 className="text-xl sm:text-2xl font-bold text-[#202020] mb-3 tracking-tight">Our Mission</h3>
            <p className="text-[#404040] text-sm sm:text-base leading-relaxed">
              To deliver empowering education that nurtures students intellectually, emotionally, and socially while instilling scientific temper, ethical character, and curiosity.
            </p>
          </div>

          <div className="swiss-card p-6 sm:p-8">
            <div className="w-10 h-10 rounded-md bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20 flex items-center justify-center mb-5">
              <Eye size={20} strokeWidth={1.75} />
            </div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#151B4B] block mb-1.5">Aspiration</span>
            <h3 className="text-xl sm:text-2xl font-bold text-[#202020] mb-3 tracking-tight">Our Vision</h3>
            <p className="text-[#404040] text-sm sm:text-base leading-relaxed">
              To stand as a benchmark institution recognized for holistic development, preparing young minds as disciplined, creative, and principled citizens.
            </p>
          </div>
        </div>

        {/* School Anthem */}
        <div className="swiss-card p-6 sm:p-10">
          <div className="max-w-2xl mb-6">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151B4B] block mb-2">
              School Heritage
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#202020] mb-2 flex items-center gap-2.5 tracking-tight">
              <ShieldCheck className="text-[#151B4B]" size={24} strokeWidth={1.75} />
              Our School Anthem
            </h2>
            <p className="text-[#404040] text-sm sm:text-base">
              The Master Mind Public School Anthem reflects our shared commitment to unity, discipline, and purposeful learning.
            </p>
          </div>

          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-lg border border-[#D9D9D9] bg-[#F7F7F7]"
            style={{ paddingTop: '56.25%' }}
          >
            <iframe
              className="absolute top-0 left-0 w-full h-full border-0"
              src="https://www.youtube.com/embed/Ux3_h4tsaqU?rel=0"
              title="MMPS School Anthem"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            ></iframe>
          </div>
        </div>

        {/* Approach & Highlights */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="swiss-card p-6 sm:p-8">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#151B4B] block mb-1.5">
              Pedagogy
            </span>
            <h3 className="text-xl font-bold text-[#202020] mb-4 tracking-tight">
              Student-Centric Approach
            </h3>
            <p className="text-[#404040] mb-5 text-sm leading-relaxed">
              Instruction emphasizes conceptual understanding and real-world readiness over rote recall:
            </p>
            <div className="space-y-2.5">
              {[
                { title: 'Conceptual Clarity', desc: 'Deep foundational mastery across core subjects.' },
                { title: 'Critical Thinking', desc: 'Analytical problem-solving and scientific inquiry.' },
                { title: 'Collaboration & Arts', desc: 'Group projects, debate, and cultural expression.' },
                { title: 'Ethical Leadership', desc: 'Integrity, civic responsibility, and resilience.' },
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-3 bg-[#F7F7F7] p-3.5 rounded-md border border-[#D9D9D9]">
                  <CheckCircle2 size={17} className="text-[#151B4B] shrink-0 mt-0.5" strokeWidth={1.75} />
                  <div>
                    <h4 className="font-semibold text-[#202020] text-sm">{item.title}</h4>
                    <p className="text-xs text-[#737373] mt-0.5">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="swiss-card p-6 sm:p-8">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#151B4B] block mb-1.5">
              Institutional Highlights
            </span>
            <h3 className="text-xl font-bold text-[#202020] mb-5 tracking-tight">
              Why Families Choose MMPS
            </h3>
            <div className="space-y-5">
              {[
                {
                  no: '01',
                  title: 'Consistent State & District Toppers',
                  desc: 'Students consistently earn positions in MPBSE state and district merit lists.',
                },
                {
                  no: '02',
                  title: 'Academic & Co-Curricular Balance',
                  desc: 'Equal focus on board examinations, sports training, and computer literacy.',
                },
                {
                  no: '03',
                  title: 'Two Decades of Community Trust',
                  desc: 'Over 20 years serving Pipariya families with transparent administration.',
                },
              ].map((item) => (
                <div key={item.no} className="flex gap-4 items-start pt-4 first:pt-0 border-t first:border-t-0 border-[#D9D9D9]">
                  <div className="shrink-0 w-9 h-9 rounded-md bg-[#F7F7F7] border border-[#D9D9D9] text-[#151B4B] font-bold text-xs tabular-nums flex items-center justify-center">
                    {item.no}
                  </div>
                  <div>
                    <h4 className="font-semibold text-[#202020] text-sm sm:text-base">{item.title}</h4>
                    <p className="text-[#404040] text-xs sm:text-sm mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Historic Merit Record */}
        <div className="swiss-card p-6 sm:p-10">
          <div className="mb-8">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151B4B] block mb-2">
              Academic Honors
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#202020] mb-2 flex items-center gap-2.5 tracking-tight">
              <Trophy className="text-[#151B4B]" size={24} strokeWidth={1.75} />
              Historic Merit &amp; Achievement Record
            </h2>
            <p className="text-[#404040] text-sm sm:text-base max-w-2xl">
              Recognizing students who achieved top ranks in MPBSE state, district, and block merit lists.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* 2022-23 */}
            <div className="swiss-card-muted p-5">
              <span className="inline-block bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20 font-semibold py-1 px-2.5 rounded text-[11px] tracking-wider uppercase mb-4 tabular-nums">
                2022 – 23
              </span>
              <ul className="space-y-3.5">
                <li>
                  <span className="text-[#202020] font-semibold text-sm flex items-center gap-1.5">
                    <Award size={14} className="text-[#151B4B] shrink-0" /> Varsha Sahu
                  </span>
                  <span className="text-xs text-[#737373] block pl-5 mt-0.5">M.P. State Merit (6th Rank)</span>
                </li>
                <li>
                  <span className="text-[#202020] font-semibold text-sm flex items-center gap-1.5">
                    <Award size={14} className="text-[#151B4B] shrink-0" /> Ritu Goswami
                  </span>
                  <span className="text-xs text-[#737373] block pl-5 mt-0.5">M.P. State Merit (10th Rank)</span>
                </li>
              </ul>
            </div>

            {/* 2023-24 */}
            <div className="swiss-card-muted p-5">
              <span className="inline-block bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20 font-semibold py-1 px-2.5 rounded text-[11px] tracking-wider uppercase mb-4 tabular-nums">
                2023 – 24
              </span>
              <ul className="space-y-3.5">
                <li>
                  <span className="text-[#202020] font-semibold text-sm flex items-center gap-1.5">
                    <Award size={14} className="text-[#151B4B] shrink-0" /> Soumya Rai
                  </span>
                  <span className="text-xs text-[#737373] block pl-5 mt-0.5">Block Merit List (Topper)</span>
                </li>
                <li>
                  <span className="text-[#202020] font-semibold text-sm flex items-center gap-1.5">
                    <Award size={14} className="text-[#151B4B] shrink-0" /> Arpit Rai
                  </span>
                  <span className="text-xs text-[#737373] block pl-5 mt-0.5">Block Merit List (Topper)</span>
                </li>
              </ul>
            </div>

            {/* 2024-25 */}
            <div className="swiss-card-muted p-5">
              <span className="inline-block bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20 font-semibold py-1 px-2.5 rounded text-[11px] tracking-wider uppercase mb-4 tabular-nums">
                2024 – 25
              </span>
              <ul className="space-y-3.5">
                <li>
                  <span className="text-[#202020] font-semibold text-sm flex items-center gap-1.5">
                    <Award size={14} className="text-[#151B4B] shrink-0" /> Sakshi Kushwaha
                  </span>
                  <span className="text-xs text-[#737373] block pl-5 mt-0.5">M.P. State Merit (8th Rank)</span>
                </li>
                <li>
                  <span className="text-[#202020] font-semibold text-sm flex items-center gap-1.5">
                    <Award size={14} className="text-[#151B4B] shrink-0" /> Shivani Sahu
                  </span>
                  <span className="text-xs text-[#737373] block pl-5 mt-0.5">District Merit List (Topper)</span>
                </li>
              </ul>
            </div>

            {/* 2025-26 */}
            <div className="swiss-card-muted p-5">
              <span className="inline-block bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20 font-semibold py-1 px-2.5 rounded text-[11px] tracking-wider uppercase mb-4 tabular-nums">
                2025 – 26
              </span>
              <h4 className="font-semibold text-[#737373] mb-2.5 text-[11px] uppercase tracking-wider">
                District Merit Toppers
              </h4>
              <ul className="space-y-2">
                {['Alankritika Malviya', 'Saloni Patel', 'Akanksha Goswami', 'Simran Rajput'].map((name, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-2 text-[#202020] font-medium text-xs bg-white px-3 py-1.5 rounded border border-[#D9D9D9]"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#151B4B]" />
                    <span>{name}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default About;
