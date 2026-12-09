import { ShieldCheck, Lock, Eye, FileText } from 'lucide-react';

const PrivacyPolicy = () => {
  return (
    <div className="bg-white text-[#202020] min-h-screen pb-20">
      <div className="border-b border-[#151B4B] bg-[#151B4B] text-white pt-14 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80 block mb-2">
            Legal &amp; Compliance
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-3 tracking-[-0.025em]">
            Privacy Policy
          </h1>
          <p className="text-white/80 text-base leading-relaxed max-w-2xl">
            How TheVisarg International Academy, Panchmari collects, uses, and safeguards student, guardian, and staff information.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="bg-white rounded-lg border border-[#D9D9D9] p-6 sm:p-10 space-y-8">
          <section>
            <h2 className="text-lg font-semibold text-[#202020] mb-3 flex items-center gap-2.5">
              <ShieldCheck className="text-[#151B4B]" size={20} strokeWidth={1.75} /> Introduction
            </h2>
            <p className="text-[#404040] text-sm sm:text-base leading-relaxed">
              TheVisarg International Academy, Panchmari (&ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;) is committed to protecting the privacy and security of the personal information of our students, parents, staff, and website visitors. This Privacy Policy explains how we collect, use, and safeguard your information when you visit our website or use our services.
            </p>
          </section>

          <section className="pt-6 border-t border-[#D9D9D9]">
            <h2 className="text-lg font-semibold text-[#202020] mb-3 flex items-center gap-2.5">
              <Lock className="text-[#151B4B]" size={20} strokeWidth={1.75} /> Information We Collect
            </h2>
            <div className="space-y-3 text-[#404040] text-sm sm:text-base">
              <p>We may collect personal information that you voluntarily provide to us, including:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Contact information (name, email address, phone number, mailing address).</li>
                <li>Student records and academic information for admission and statutory purposes.</li>
                <li>Information submitted through contact, recruitment, or enrollment forms.</li>
                <li>Fee billing and receipt records processed by school administration.</li>
              </ul>
            </div>
          </section>

          <section className="pt-6 border-t border-[#D9D9D9]">
            <h2 className="text-lg font-semibold text-[#202020] mb-3 flex items-center gap-2.5">
              <Eye className="text-[#151B4B]" size={20} strokeWidth={1.75} /> How We Use Your Information
            </h2>
            <div className="space-y-3 text-[#404040] text-sm sm:text-base">
              <p>Collected data is strictly used for institutional operations:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Processing admissions and maintaining student academic registers.</li>
                <li>Communicating school notices, academic updates, and PTM schedules.</li>
                <li>Managing school human resources, payroll, and compliance.</li>
                <li>Meeting MPBSE board and regulatory requirements.</li>
              </ul>
            </div>
          </section>

          <section className="pt-6 border-t border-[#D9D9D9]">
            <h2 className="text-lg font-semibold text-[#202020] mb-3 flex items-center gap-2.5">
              <FileText className="text-[#151B4B]" size={20} strokeWidth={1.75} /> Data Security &amp; Sharing
            </h2>
            <p className="text-[#404040] text-sm sm:text-base leading-relaxed mb-3">
              We implement appropriate technical and organizational controls to safeguard personal records against unauthorized access, loss, or misuse. We never sell or rent personal data to third parties.
            </p>
            <p className="text-[#404040] text-sm sm:text-base leading-relaxed">
              Records are shared with educational authorities only when legally mandated.
            </p>
          </section>

          <section className="bg-[#F7F7F7] p-5 rounded-md border-l-2 border-[#151B4B]">
            <h3 className="text-sm font-semibold text-[#202020] mb-1">Policy Updates</h3>
            <p className="text-[#404040] text-sm">
              We may revise this Privacy Policy periodically; updates are posted directly on this page.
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

export default PrivacyPolicy;
