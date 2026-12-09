import { Scale, FileCheck, AlertCircle, Info } from 'lucide-react';

const TermsAndConditions = () => {
  return (
    <div className="bg-white text-[#202020] min-h-screen pb-20">
      <div className="border-b border-[#151B4B] bg-[#151B4B] text-white pt-14 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80 block mb-2">
            Institutional Policies
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-3 tracking-[-0.025em]">
            Terms &amp; Conditions
          </h1>
          <p className="text-white/80 text-base leading-relaxed max-w-2xl">
            Agreement and operational guidelines for using the digital portals and academic services of TheVisarg International Academy, Panchmari.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="bg-white rounded-lg border border-[#D9D9D9] p-6 sm:p-10 space-y-8">
          <section>
            <h2 className="text-lg font-semibold text-[#202020] mb-3 flex items-center gap-2.5">
              <Scale className="text-[#151B4B]" size={20} strokeWidth={1.75} /> Terms of Use
            </h2>
            <p className="text-[#404040] text-sm sm:text-base leading-relaxed">
              By accessing and using the TheVisarg International Academy website and ERP portal, you agree to comply with these terms and conditions.
            </p>
          </section>

          <section className="pt-6 border-t border-[#D9D9D9]">
            <h2 className="text-lg font-semibold text-[#202020] mb-3 flex items-center gap-2.5">
              <FileCheck className="text-[#151B4B]" size={20} strokeWidth={1.75} /> Academic &amp; Admission Rules
            </h2>
            <div className="space-y-3 text-[#404040] text-sm sm:text-base">
              <p>Users, parents, and students agree to adhere to institutional rules:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Admission is subject to verification criteria and seat availability.</li>
                <li>Falsification of documents results in immediate enrollment cancellation.</li>
                <li>All students must uphold the school&apos;s code of conduct and attendance standards.</li>
                <li>Fee payments follow institutional fee and refund policy schedules.</li>
              </ul>
            </div>
          </section>

          <section className="pt-6 border-t border-[#D9D9D9]">
            <h2 className="text-lg font-semibold text-[#202020] mb-3 flex items-center gap-2.5">
              <AlertCircle className="text-[#151B4B]" size={20} strokeWidth={1.75} /> Intellectual Property
            </h2>
            <p className="text-[#404040] text-sm sm:text-base leading-relaxed">
              All content on this platform—including text, documents, logos, imagery, and software—remains the intellectual property of TheVisarg International Academy, Panchmari.
            </p>
          </section>

          <section className="pt-6 border-t border-[#D9D9D9]">
            <h2 className="text-lg font-semibold text-[#202020] mb-3 flex items-center gap-2.5">
              <Info className="text-[#151B4B]" size={20} strokeWidth={1.75} /> Limitation of Liability
            </h2>
            <p className="text-[#404040] text-sm sm:text-base leading-relaxed">
              TheVisarg International Academy, Panchmari strives to maintain accurate, timely information across all digital portals while reserving the right to update schedules and notices as needed.
            </p>
          </section>

          <section className="bg-[#F7F7F7] p-5 rounded-md border-l-2 border-[#151B4B]">
            <h3 className="text-sm font-semibold text-[#202020] mb-1">Governing Law</h3>
            <p className="text-[#404040] text-sm">
              Governed by the laws of India, under the jurisdiction of courts in Madhya Pradesh.
            </p>
          </section>

          <div className="pt-6 border-t border-[#D9D9D9] flex flex-col sm:flex-row justify-between text-xs text-[#737373] gap-2">
            <span>Last Updated: March 2026</span>
            <span>TheVisarg International Academy, Panchmari (M.P.)</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TermsAndConditions;
