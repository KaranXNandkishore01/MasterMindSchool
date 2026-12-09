import { useState } from 'react';
import axios from 'axios';
import { Calendar, CheckCircle2, Phone, Mail, User, ShieldCheck, AlertCircle } from 'lucide-react';
import { broadcastUpdate } from '../../utils/realtimeSync';

const getTodayISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const AdmissionAppointmentForm = () => {
  const [formData, setFormData] = useState({
    studentName: '',
    guardianName: '',
    phone: '',
    email: '',
    appointmentDate: '',
    confirmed: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.confirmed) {
      setErrorMsg('Please tick the confirmation checkbox before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await axios.post('/api/public/admission-appointments', formData);
      const record = res.data?.data || {
        ...formData,
        referenceId: `ADM-${Date.now().toString().slice(-6)}`,
        createdAt: new Date().toISOString(),
      };

      setSubmittedRecord(record);
      broadcastUpdate('admissionAppointments', record);
      setFormData({
        studentName: '',
        guardianName: '',
        phone: '',
        email: '',
        appointmentDate: '',
        confirmed: false,
      });
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to book admission appointment. Please verify your entries and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRecord) {
    return (
      <div className="bg-[#F7F7F7] border border-[#D9D9D9] rounded-lg p-6 sm:p-8">
        <div className="flex items-start gap-3 mb-5">
          <div className="w-10 h-10 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 size={20} strokeWidth={2} />
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-700 block">
              Appointment Scheduled
            </span>
            <h3 className="text-lg font-bold text-[#202020]">
              Admission Visit Request Received
            </h3>
            <p className="text-xs sm:text-sm text-[#737373] mt-0.5">
              Our admissions desk has logged your campus appointment details.
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#D9D9D9] rounded-md p-4 grid sm:grid-cols-2 gap-3 text-xs tabular-nums mb-5">
          <div>
            <span className="text-[#737373] block uppercase text-[10px] font-semibold">Reference ID</span>
            <span className="font-mono font-bold text-[#151B4B]">{submittedRecord.referenceId || 'Confirmed'}</span>
          </div>
          <div>
            <span className="text-[#737373] block uppercase text-[10px] font-semibold">Appointment Date</span>
            <span className="font-semibold text-[#202020]">{submittedRecord.appointmentDate}</span>
          </div>
          <div>
            <span className="text-[#737373] block uppercase text-[10px] font-semibold">Student Name</span>
            <span className="font-semibold text-[#202020]">{submittedRecord.studentName}</span>
          </div>
          <div>
            <span className="text-[#737373] block uppercase text-[10px] font-semibold">Guardian Name</span>
            <span className="font-semibold text-[#202020]">{submittedRecord.guardianName}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSubmittedRecord(null)}
          className="swiss-btn-secondary text-xs px-4 py-2 cursor-pointer"
        >
          Book Another Appointment
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {errorMsg && (
        <div className="flex items-start gap-2 p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs">
          <AlertCircle size={15} className="shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202020] mb-1.5">
            Student Name *
          </label>
          <div className="relative">
            <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" />
            <input
              type="text"
              required
              value={formData.studentName}
              onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
              placeholder="e.g., Aarav Sharma"
              className="swiss-input w-full pl-9 pr-3 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202020] mb-1.5">
            Guardian Name *
          </label>
          <div className="relative">
            <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" />
            <input
              type="text"
              required
              value={formData.guardianName}
              onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
              placeholder="e.g., Rajesh Sharma"
              className="swiss-input w-full pl-9 pr-3 py-2.5 text-sm"
            />
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202020] mb-1.5">
            Phone No. *
          </label>
          <div className="relative">
            <Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" />
            <input
              type="tel"
              required
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="+91 98260 XXXXX"
              className="swiss-input w-full pl-9 pr-3 py-2.5 text-sm tabular-nums"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202020] mb-1.5">
            Email ID *
          </label>
          <div className="relative">
            <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" />
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="parent@example.com"
              className="swiss-input w-full pl-9 pr-3 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202020] mb-1.5">
            Date of Appointment *
          </label>
          <div className="relative">
            <Calendar size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373] pointer-events-none" />
            <input
              type="date"
              required
              min={getTodayISO()}
              value={formData.appointmentDate}
              onChange={(e) => setFormData({ ...formData, appointmentDate: e.target.value })}
              className="swiss-input w-full pl-9 pr-3 py-2.5 text-sm tabular-nums"
            />
          </div>
        </div>
      </div>

      <label className="flex items-start gap-2.5 p-3.5 rounded-md bg-[#F7F7F7] border border-[#D9D9D9] cursor-pointer select-none">
        <input
          type="checkbox"
          required
          checked={formData.confirmed}
          onChange={(e) => setFormData({ ...formData, confirmed: e.target.checked })}
          className="mt-0.5 h-4 w-4 rounded border-[#D1D5DB] text-[#151B4B] focus:ring-[#151B4B] cursor-pointer shrink-0"
        />
        <span className="text-xs text-[#202020] leading-relaxed">
          I confirm that the student and guardian information entered above is accurate, and I request a campus admission appointment on the selected date.
        </span>
      </label>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <span className="inline-flex items-center gap-1.5 text-[11px] text-[#737373]">
          <ShieldCheck size={14} className="text-[#151B4B]" />
          Recorded directly with TheVisarg International Academy Admissions Office
        </span>
        <button
          type="submit"
          disabled={submitting || !formData.confirmed}
          className="swiss-btn-primary px-6 py-2.5 text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? 'Booking Appointment...' : 'Book Admission Appointment'}
        </button>
      </div>
    </form>
  );
};

export default AdmissionAppointmentForm;
