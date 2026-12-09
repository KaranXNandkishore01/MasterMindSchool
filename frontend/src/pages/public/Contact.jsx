import { useState } from 'react';
import axios from 'axios';
import { MapPin, Phone, Mail, Clock, Send, CheckCircle2, X } from 'lucide-react';
import { broadcastUpdate } from '../../utils/realtimeSync';

const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await axios.post('/api/public/contact', formData);
      const savedMsg = res.data?.data || {
        _id: `msg-${Date.now()}`,
        ...formData,
        isRead: false,
        createdAt: new Date().toISOString()
      };
      try {
        const existing = JSON.parse(localStorage.getItem('mmps_messages') || '[]');
        localStorage.setItem('mmps_messages', JSON.stringify([savedMsg, ...existing]));
        broadcastUpdate('messages', savedMsg);
      } catch {
        // Safe fallback
      }
    } catch (err) {
      console.warn('Contact submit notice:', err.message);
    } finally {
      setLoading(false);
      setSubmitted(true);
      setFormData({
        name: '',
        email: '',
        phone: '',
        subject: '',
        message: ''
      });
    }
  };

  return (
    <div className="bg-white text-[#202020] min-h-screen pb-20">
      {/* Submission Success Modal */}
      {submitted && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#202020]/40 backdrop-blur-[2px] animate-fade-in"
          onClick={() => setSubmitted(false)}
        >
          <div
            className="relative w-full max-w-md bg-white rounded-lg p-7 shadow-xl border border-[#D9D9D9] text-center animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSubmitted(false)}
              className="absolute top-4 right-4 text-[#737373] hover:text-[#202020] p-1.5 rounded-md hover:bg-[#F7F7F7] transition-colors cursor-pointer"
              aria-label="Close Notification"
            >
              <X size={18} />
            </button>

            <div className="w-12 h-12 rounded-lg bg-[#EEF0F8] border border-[#151B4B]/20 text-[#151B4B] flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 size={24} strokeWidth={1.75} />
            </div>

            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#151B4B] block mb-1.5">
              Inquiry Recorded
            </span>

            <h3 className="text-xl font-bold text-[#202020] tracking-tight mb-2">
              Message Received
            </h3>

            <p className="text-[#404040] text-sm leading-relaxed mb-6">
              Thank you for contacting TheVisarg International Academy, Panchmari. Our administration office will review your inquiry and respond shortly.
            </p>

            <button
              onClick={() => setSubmitted(false)}
              className="w-full swiss-btn-primary py-2.5 px-5 text-xs uppercase tracking-wider cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="border-b border-[#151B4B] bg-[#151B4B] text-white pt-14 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80 block mb-3">
              Campus Communication
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-[-0.03em] leading-[1.1]">
              Contact Administration
            </h1>
          </div>
          <p className="lg:col-span-4 text-white/80 text-sm sm:text-base leading-relaxed">
            Reach out directly to our admissions, accounts, and administrative desk in Panchmari.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="swiss-card overflow-hidden flex flex-col lg:flex-row">
          {/* Contact Info Sidebar */}
          <div className="bg-[#F7F7F7] text-[#202020] p-6 sm:p-10 lg:w-2/5 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#D9D9D9]">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151B4B] block mb-2">
                Campus Details
              </span>
              <h2 className="text-2xl font-bold mb-8 tracking-tight">Get in Touch</h2>

              <div className="space-y-6">
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-md bg-white border border-[#D9D9D9] text-[#151B4B] flex items-center justify-center shrink-0 mt-0.5">
                    <MapPin className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-xs text-[#202020] uppercase tracking-wider mb-1">Address</h4>
                    <a
                      href="https://maps.google.com/?q=State+Highway,+Pachmarhi,+Madhya+Pradesh"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#737373] hover:text-[#151B4B] transition-colors text-sm leading-relaxed"
                    >
                      State Highway, Panchmari, Madhya Pradesh
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-md bg-white border border-[#D9D9D9] text-[#151B4B] flex items-center justify-center shrink-0 mt-0.5">
                    <Phone className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-xs text-[#202020] uppercase tracking-wider mb-1">Direct Line</h4>
                    <a href="tel:9876543210" className="text-[#151B4B] hover:underline text-sm font-semibold tabular-nums">
                      9876543210
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-md bg-white border border-[#D9D9D9] text-[#151B4B] flex items-center justify-center shrink-0 mt-0.5">
                    <Mail className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-xs text-[#202020] uppercase tracking-wider mb-1">Email Address</h4>
                    <a href="mailto:support@thevisargindore.com" className="text-[#737373] hover:text-[#151B4B] transition-colors text-sm break-all">
                      support@thevisargindore.com
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-md bg-white border border-[#D9D9D9] text-[#151B4B] flex items-center justify-center shrink-0 mt-0.5">
                    <Clock className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-xs text-[#202020] uppercase tracking-wider mb-1">Working Hours</h4>
                    <p className="text-[#404040] text-sm">Monday – Saturday: 08:00 AM - 05:00 PM</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-10 pt-5 border-t border-[#D9D9D9]">
              <p className="text-xs text-[#404040] leading-relaxed">
                For urgent admission queries, call during office hours or submit your inquiry using the form.
              </p>
            </div>
          </div>

          {/* Contact Form & Google Map */}
          <div className="p-6 sm:p-10 lg:w-3/5 flex flex-col justify-between bg-white">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151B4B] block mb-2">
                Online Inquiry
              </span>
              <h2 className="text-2xl font-bold text-[#202020] mb-6 tracking-tight">
                Send Us a Message
              </h2>

              <form id="contact-form" onSubmit={handleSubmit} className="space-y-4 mb-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#737373] mb-1.5">Full Name</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      className="swiss-input w-full px-3.5 py-2.5 text-sm"
                      placeholder="e.g. Ramesh Patel"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#737373] mb-1.5">Email Address</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className="swiss-input w-full px-3.5 py-2.5 text-sm"
                      placeholder="e.g. ramesh@example.com"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#737373] mb-1.5">Phone Number</label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      required
                      className="swiss-input w-full px-3.5 py-2.5 text-sm tabular-nums"
                      placeholder="+91 98765 43210"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#737373] mb-1.5">Subject</label>
                    <input
                      type="text"
                      name="subject"
                      value={formData.subject}
                      onChange={handleChange}
                      required
                      className="swiss-input w-full px-3.5 py-2.5 text-sm"
                      placeholder="e.g. Admission for Class IX"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#737373] mb-1.5">Message</label>
                  <textarea
                    rows="3"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    required
                    className="swiss-input w-full px-3.5 py-2.5 resize-none text-sm"
                    placeholder="Write your inquiry or question here..."
                  ></textarea>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="swiss-btn-primary disabled:opacity-60 disabled:cursor-not-allowed px-6 py-2.5 flex items-center justify-center gap-2 text-xs uppercase tracking-wider cursor-pointer"
                >
                  <span>{loading ? 'Submitting...' : 'Send Message'}</span>
                  <Send size={14} />
                </button>
              </form>
            </div>

            {/* Google Map */}
            <div className="h-60 rounded-lg w-full border border-[#D9D9D9] overflow-hidden relative bg-[#F7F7F7]">
              <iframe
                title="Google Maps — Panchmari"
                src="https://maps.google.com/maps?q=State%20Highway,%20Pachmarhi,%20Madhya%20Pradesh&t=&z=14&ie=UTF8&iwloc=&output=embed"
                className="absolute inset-0 w-full h-full border-0"
                allowFullScreen=""
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              ></iframe>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;
