import { CheckCircle2, Award, Printer, ArrowRight, X, FileText, UserX } from 'lucide-react';

const WithdrawalSuccessModal = ({ student, onOpenTC, onClose }) => {
  if (!student) return null;

  const tcNo = student.tcSerialNo || `TC/2026-27/${String(student.rollNo || 10).padStart(4, '0')}`;
  const issueDate = student.tcIssueDate || student.withdrawalDate || new Date().toISOString();
  const formattedDate = new Date(issueDate).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#202020]/40 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg max-w-lg w-full p-6 sm:p-7 shadow-lg border border-[#D9D9D9] relative animate-scale-in text-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 text-[#737373] hover:text-[#202020] p-1.5 rounded-md hover:bg-[#F7F7F7] cursor-pointer"
        >
          <X size={18} />
        </button>

        {/* Icon & Title */}
        <div className="w-12 h-12 rounded-lg bg-[#F7F7F7] border border-[#D9D9D9] text-[#151B4B] flex items-center justify-center mx-auto mb-3.5">
          <Award size={24} />
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold uppercase tracking-wider mb-2">
          <CheckCircle2 size={13} /> Action Completed Successfully
        </span>

        <h3 className="text-xl font-bold text-[#202020]">
          Admission Withdrawn & T.C. Generated
        </h3>
        <p className="text-xs sm:text-sm text-[#737373] mt-1 max-w-sm mx-auto">
          The student's status has been transitioned to Withdrawn and an official Transfer Certificate has been drafted.
        </p>

        {/* Withdrawn Student & TC Details Card */}
        <div className="bg-[#F7F7F7] border border-[#D9D9D9] rounded-md p-4 my-5 text-left text-xs space-y-2.5 tabular-nums">
          <div className="flex justify-between items-center pb-2 border-b border-[#D9D9D9]">
            <span className="text-[#737373] font-medium">Student Name:</span>
            <span className="font-bold text-[#202020] text-sm">
              {student.firstName} {student.lastName}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-[#737373] font-medium">Scholar / Admission No:</span>
            <span className="font-mono font-semibold text-[#151B4B]">{student.scholarNo}</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-[#737373] font-medium">Class Last Enrolled:</span>
            <span className="font-semibold text-[#202020]">{student.class} — Sec {student.section}</span>
          </div>

          <div className="flex justify-between items-center pt-1.5 border-t border-[#D9D9D9]">
            <span className="text-[#737373] font-semibold uppercase text-[10px]">T.C. Serial No:</span>
            <span className="font-mono font-semibold text-[#202020] bg-white px-2 py-0.5 rounded border border-[#D9D9D9]">
              {tcNo}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-[#737373] font-medium">Issue Date:</span>
            <span className="font-semibold text-[#202020]">{formattedDate}</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-[#737373] font-medium">Reason:</span>
            <span className="font-medium text-[#202020] truncate max-w-[200px]">
              {student.withdrawalReason || "Parent's Transfer / Relocation"}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2">
          <button
            onClick={() => {
              onClose();
              onOpenTC(student);
            }}
            className="swiss-btn-primary w-full py-2.5 text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <Printer size={15} />
            <span>View & Print Official Transfer Certificate</span>
          </button>

          <button
            onClick={onClose}
            className="swiss-btn-secondary w-full py-2.5 text-xs cursor-pointer"
          >
            Return to Student Directory
          </button>
        </div>
      </div>
    </div>
  );
};

export default WithdrawalSuccessModal;
