import { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import {
  Sparkles,
  X,
  Send,
  Maximize2,
  Minimize2,
  ShieldAlert,
  Download,
  Printer,
  Loader2,
  Bot,
} from 'lucide-react';
import { broadcastUpdate } from '../../utils/realtimeSync';

function formatMessageText(raw) {
  const text = String(raw ?? '').trim();
  if ((text.startsWith('{') && text.endsWith('}')) || (text.startsWith('[') && text.endsWith(']'))) {
    try {
      const parsed = JSON.parse(text);
      const formatItem = (obj) => {
        if (!obj || typeof obj !== 'object') return String(obj ?? '');
        const title = obj.title || obj.subject || '';
        const body = obj.content || obj.message || obj.description || '';
        const dateVal = obj.date || obj.startDate;
        const formattedDate = dateVal
          ? new Date(dateVal).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
          : '';
        if (title || body) {
          return `${title}${formattedDate ? ` (${formattedDate})` : ''}\n${body}`.trim();
        }
        return Object.entries(obj)
          .filter(([k]) => !['_id', '__v', 'createdAt', 'updatedAt', 'isActive'].includes(k))
          .map(([k, v]) => `${k}: ${v}`)
          .join('\n');
      };
      return Array.isArray(parsed) ? parsed.map(formatItem).join('\n\n') : formatItem(parsed);
    } catch {
      return text;
    }
  }
  return text;
}

function exportTableToCSV(table) {
  if (!table?.columns || !table?.rows) return;
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    table.columns.map(escape).join(','),
    ...table.rows.map((r) => r.map(escape).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(table.title || 'MasterX_Report').replace(/[^a-z0-9]/gi, '_')}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function downloadCAExcel(downloadUrl, filename = 'MMPS_CA_Financial_GST_Report.xlsx') {
  const res = await axios.get(downloadUrl, { responseType: 'blob', withCredentials: true });
  const blob = new Blob([res.data], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const getWelcomeMessage = (role) => ({
  role: 'assistant',
  content:
    role === 'Guest'
      ? 'Hello! Welcome to The Visarg Galaxy (TheVisarg International Academy, Panchmari). Ask briefly about our Academic Calendar, school notices, facilities, or Admissions 2026–27.'
      : `Hello, I am MasterX (${role}) at The Visarg Galaxy. Ask briefly about students, fees, attendance, staff, or notices.`,
  timestamp: new Date().toISOString(),
});

const getQuickPrompts = (role) => {
  if (role === 'Guest') {
    return [
      'Upcoming calendar events & notices',
      'What facilities does the school offer?',
      'How can I book an admission visit?',
    ];
  }
  if (role === 'Teacher') {
    return [
      'Students below 75% attendance',
      'Syllabus completion status',
      'Upcoming academic calendar',
    ];
  }
  if (role === 'Accountant') {
    return [
      'Paid vs unpaid fee breakdown',
      'Generate CA 18% GST Excel report',
      'Total pending fee dues',
    ];
  }
  if (role === 'Student') {
    return [
      'Show my attendance',
      'Show my fee status',
      'Upcoming school events & notices',
    ];
  }
  return [
    'Live school & fee summary',
    'Show admission appointments',
    'Generate CA 18% GST Excel report',
  ];
};

const MasterXWidget = () => {
  const { user } = useSelector((state) => state.auth);
  const location = useLocation();
  const role = user?.role || 'Guest';

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [confirmingToken, setConfirmingToken] = useState(null);
  const prevRoleRef = useRef(role);

  const [sessionId, setSessionId] = useState(() => {
    const existing = sessionStorage.getItem('masterx_session_id');
    if (existing) return existing;
    const id = `mx-${Date.now()}`;
    sessionStorage.setItem('masterx_session_id', id);
    return id;
  });

  const [messages, setMessages] = useState(() => [getWelcomeMessage(role)]);

  const scrollRef = useRef(null);

  useEffect(() => {
    if (prevRoleRef.current !== role) {
      prevRoleRef.current = role;
      const freshId = `mx-${Date.now()}`;
      sessionStorage.setItem('masterx_session_id', freshId);
      setSessionId(freshId);
      setMessages([getWelcomeMessage(role)]);
    }
  }, [role]);

  useEffect(() => {
    if (isOpen && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (!isOpen || role === 'Guest') return;
    axios
      .get('/api/masterx/history', { params: { sessionId }, withCredentials: true })
      .then((res) => {
        if (res.data?.success && Array.isArray(res.data.messages) && res.data.messages.length > 0) {
          setMessages(res.data.messages);
        }
      })
      .catch(() => { });
  }, [isOpen, sessionId, role]);

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || isLoading) return;

    const userMsg = { role: 'user', content: text, timestamp: new Date().toISOString() };
    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput('');
    setIsLoading(true);

    try {
      const res = await axios.post(
        '/api/masterx/chat',
        { message: text, sessionId, currentPath: location.pathname },
        { withCredentials: true }
      );
      const data = res.data;
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply || 'Done.',
          toolUsed: data.toolUsed,
          structuredData: data.structuredData,
          pendingConfirmation: data.pendingConfirmation,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err.response?.data?.message || 'Unable to reach MasterX backend. Please ensure the server is running.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmAction = async (token) => {
    setConfirmingToken(token);
    try {
      const res = await axios.post('/api/masterx/confirm', { token }, { withCredentials: true });
      const actionType = res.data?.action;
      if (actionType === 'CREATE_ANNOUNCEMENT') {
        broadcastUpdate('announcements');
      } else if (actionType === 'ADD_STUDENT_FINE') {
        broadcastUpdate('fees');
      } else if (actionType === 'ARCHIVE_STUDENT') {
        broadcastUpdate('students');
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.data?.message || 'Action confirmed and executed.',
          toolUsed: actionType || 'Confirmed',
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err.response?.data?.message || 'Confirmation failed or expired.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setConfirmingToken(null);
    }
  };

  return (
    <>
      {/* Floating MasterX Trigger Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          aria-label="Open MasterX AI Assistant"
          className="fixed bottom-5 right-5 z-[90] flex items-center gap-2.5 pl-3.5 pr-4 py-2.5 rounded-lg bg-[#151B4B] hover:bg-[#1E266B] text-white border border-[#1E266B] shadow-md transition-colors cursor-pointer"
        >
          <span className="w-6 h-6 rounded-md bg-white/15 flex items-center justify-center">
            <Sparkles size={15} className="text-white" strokeWidth={2} />
          </span>
          <span className="font-semibold text-xs tracking-wide uppercase">MasterX AI</span>
        </button>
      )}

      {/* MasterX Chat Drawer / Workspace */}
      {isOpen && (
        <div
          className={`fixed z-[95] bg-white text-[#202020] border border-[#D9D9D9] shadow-2xl flex flex-col overflow-hidden transition-all duration-200 animate-scale-in ${isExpanded
            ? 'inset-3 sm:inset-6 lg:inset-10 rounded-lg'
            : 'bottom-4 right-4 w-[calc(100vw-2rem)] sm:w-[420px] h-[560px] max-h-[82vh] rounded-lg'
            }`}
        >
          {/* Header */}
          <div className="bg-[#F7F7F7] px-4 py-3.5 border-b border-[#D9D9D9] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-md bg-[#151B4B] text-white flex items-center justify-center">
                <Bot size={18} strokeWidth={2} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-sm text-[#202020] tracking-tight">MasterX</h3>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20">
                    {role}
                  </span>
                </div>
                <p className="text-[11px] text-[#737373]">The Visarg Galaxy • Assistant</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsExpanded((prev) => !prev)}
                className="p-2 rounded-md text-[#737373] hover:text-[#202020] hover:bg-white border border-transparent hover:border-[#D9D9D9] transition-colors cursor-pointer"
                title={isExpanded ? 'Compact View' : 'Expand Workspace'}
              >
                {isExpanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-md text-[#737373] hover:text-[#202020] hover:bg-white border border-transparent hover:border-[#D9D9D9] transition-colors cursor-pointer"
                title="Close MasterX"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3.5 overscroll-contain bg-white">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-lg px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed whitespace-pre-line ${msg.role === 'user'
                    ? 'bg-[#151B4B] text-white font-medium'
                    : 'bg-[#F7F7F7] border border-[#D9D9D9] text-[#202020]'
                    }`}
                >
                  {msg.role === 'assistant' ? formatMessageText(msg.content) : msg.content}
                </div>

                {/* CA Excel Workbook Card (Authenticated Only) */}
                {role !== 'Guest' && msg.structuredData?.type === 'ca_excel' && (
                  <div className="mt-2 w-full bg-[#F7F7F7] border border-[#D9D9D9] rounded-lg p-3.5 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#151B4B] block">
                          Chartered Accountant Workbook
                        </span>
                        <h4 className="font-semibold text-[#202020] text-xs">{msg.structuredData.title}</h4>
                      </div>
                      <button
                        onClick={() => downloadCAExcel(msg.structuredData.downloadUrl, msg.structuredData.filename)}
                        className="swiss-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-[11px] cursor-pointer shrink-0"
                      >
                        <Download size={12} /> Excel (.xlsx)
                      </button>
                    </div>
                  </div>
                )}

                {/* Structured Table Output */}
                {msg.structuredData?.type === 'table' && (
                  <div className="mt-2 w-full bg-white border border-[#D9D9D9] rounded-lg overflow-hidden">
                    <div className="px-3.5 py-2 bg-[#F7F7F7] border-b border-[#D9D9D9] flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#202020] truncate">
                        {msg.structuredData.title}
                      </span>
                      {role !== 'Guest' && (
                        <button
                          onClick={() => exportTableToCSV(msg.structuredData)}
                          className="swiss-btn-secondary inline-flex items-center gap-1 text-[10px] px-2.5 py-1 cursor-pointer shrink-0"
                        >
                          <Download size={11} /> CSV
                        </button>
                      )}
                    </div>
                    <div className="overflow-x-auto max-h-56">
                      <table className="w-full text-left text-[11px] tabular-nums">
                        <thead className="bg-[#F7F7F7] text-[#737373] uppercase border-b border-[#D9D9D9]">
                          <tr>
                            {msg.structuredData.columns.map((col, cIdx) => (
                              <th key={cIdx} className="px-3 py-2 font-semibold whitespace-nowrap">{col}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#D9D9D9] text-[#202020]">
                          {msg.structuredData.rows.length === 0 ? (
                            <tr>
                              <td colSpan={msg.structuredData.columns.length} className="px-3 py-4 text-center text-[#737373]">
                                No records available.
                              </td>
                            </tr>
                          ) : (
                            msg.structuredData.rows.map((row, rIdx) => (
                              <tr key={rIdx} className="hover:bg-[#F7F7F7]">
                                {row.map((cell, cellIdx) => (
                                  <td key={cellIdx} className="px-3 py-2 whitespace-nowrap">{cell}</td>
                                ))}
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Structured PTM Report Card (Authenticated Only) */}
                {role !== 'Guest' && msg.structuredData?.reportType === 'PTM_REPORT' && (
                  <div className="mt-2 w-full bg-[#F7F7F7] border border-[#D9D9D9] rounded-lg p-3.5 space-y-3 text-xs">
                    <div className="flex items-center justify-between border-b border-[#D9D9D9] pb-2">
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#151B4B]">PTM Dossier</span>
                        <h4 className="font-semibold text-[#202020] text-sm">{msg.structuredData.student.name}</h4>
                        <p className="text-[11px] text-[#737373]">
                          {msg.structuredData.student.scholarNo} • {msg.structuredData.student.class}-{msg.structuredData.student.section}
                        </p>
                      </div>
                      <button
                        onClick={() => window.print()}
                        className="swiss-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-[11px] cursor-pointer"
                      >
                        <Printer size={12} /> Print PDF
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-white border border-[#D9D9D9] p-2.5 rounded-md">
                        <span className="text-[10px] text-[#737373] block">Attendance</span>
                        <span className="font-semibold text-[#202020] text-sm tabular-nums">
                          {msg.structuredData.attendance.attendancePercentage}%
                        </span>
                      </div>
                      <div className="bg-white border border-[#D9D9D9] p-2.5 rounded-md">
                        <span className="text-[10px] text-[#737373] block">Syllabus Progress</span>
                        <span className="font-semibold text-[#151B4B] text-sm tabular-nums">
                          {msg.structuredData.syllabusCompletionPercentage}%
                        </span>
                      </div>
                    </div>
                    {msg.structuredData.discussionPoints?.length > 0 && (
                      <div>
                        <span className="text-[10px] font-semibold uppercase text-[#737373] block mb-1">Suggested Discussion Points</span>
                        <ul className="list-disc pl-4 space-y-1 text-[#202020] text-[11px]">
                          {msg.structuredData.discussionPoints.map((pt, pIdx) => (
                            <li key={pIdx}>{pt}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* High-Risk Confirmation Card */}
                {msg.pendingConfirmation?.token && (
                  <div className="mt-2 w-full bg-red-50 border border-red-200 rounded-lg p-3.5 space-y-3 text-xs">
                    <div className="flex items-start gap-2.5">
                      <ShieldAlert size={17} className="text-red-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-semibold text-[#202020]">{msg.pendingConfirmation.title}</h4>
                        <p className="text-[#737373] text-[11px] mt-1 leading-relaxed">
                          {msg.pendingConfirmation.description}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleConfirmAction(msg.pendingConfirmation.token)}
                        disabled={confirmingToken === msg.pendingConfirmation.token}
                        className="px-3.5 py-1.5 rounded-md bg-red-600 hover:bg-red-700 text-white font-semibold text-[11px] cursor-pointer disabled:opacity-50"
                      >
                        {confirmingToken === msg.pendingConfirmation.token ? 'Executing...' : 'Confirm & Execute'}
                      </button>
                      <button
                        onClick={() =>
                          setMessages((prev) => [
                            ...prev,
                            { role: 'assistant', content: 'Operation cancelled. No changes were made.', timestamp: new Date().toISOString() },
                          ])
                        }
                        className="swiss-btn-secondary px-3.5 py-1.5 text-[11px] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex items-center gap-2 text-xs text-[#151B4B] bg-[#EEF0F8] border border-[#151B4B]/20 rounded-md px-3.5 py-2 w-fit">
                <Loader2 size={14} className="animate-spin" />
                <span>MasterX is checking school records</span>
              </div>
            )}

            {messages.length <= 1 && !isLoading && (
              <div className="pt-2 flex flex-wrap gap-1.5">
                {getQuickPrompts(role).map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="text-[11px] font-medium px-2.5 py-1.5 rounded-md bg-[#F7F7F7] hover:bg-[#EEF0F8] text-[#404040] hover:text-[#151B4B] border border-[#D9D9D9] hover:border-[#151B4B]/30 transition-colors cursor-pointer text-left"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 bg-[#F7F7F7] border-t border-[#D9D9D9] flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask MasterX..."
              className="flex-1 swiss-input px-3.5 py-2 text-xs sm:text-sm"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              aria-label="Send to MasterX"
              className="w-9 h-9 rounded-md swiss-btn-primary flex items-center justify-center shrink-0 disabled:opacity-45 cursor-pointer"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default MasterXWidget;
