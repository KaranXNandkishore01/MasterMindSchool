import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import {
  Bot,
  FileSpreadsheet,
  TrendingUp,
  TrendingDown,
  Receipt,
  PieChart,
  BarChart3,
  ShieldCheck,
  AlertTriangle,
  Send,
  RefreshCw,
  Loader2,
  Download,
  IndianRupee,
  Calculator,
  Sparkles,
} from 'lucide-react';
import { subscribeToUpdates } from '../../utils/realtimeSync';

const CLASSES = [
  'All',
  'Nursery', 'LKG', 'UKG',
  'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
  'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
  'Class 11', 'Class 12',
];

const MONTHS = [
  { value: '2026-11', label: 'Nov 2026' },
  { value: '2026-12', label: 'Dec 2026' },
  { value: 'All', label: 'All Months' },
];

const formatINR = (val) => `₹${Math.round(Number(val) || 0).toLocaleString('en-IN')}`;

async function downloadAuthenticatedExcel(url, filename = 'MMPS_CA_Financial_GST_Report.xlsx') {
  const res = await axios.get(url, { responseType: 'blob', withCredentials: true });
  const blob = new Blob([res.data], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(blobUrl);
}

const CAAccountantDesk = () => {
  const [gstMode, setGstMode] = useState('exclusive'); // 'exclusive' | 'inclusive'
  const [selectedClass, setSelectedClass] = useState('All');
  const [monthYear, setMonthYear] = useState('2026-11');

  const [report, setReport] = useState(null);
  const [loadingReport, setLoadingReport] = useState(true);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // CA Personalized Agent Chat State
  const [caMessages, setCaMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hello, I am MasterX CA — your personalized Chartered Accountant. I analyze live student fee collections, unpaid receivables, 18% GST (9% CGST + 9% SGST), staff payroll expenses, net operating profit, and generate formatted multi-sheet Excel audit reports.',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [caInput, setCaInput] = useState('');
  const [caSending, setCaSending] = useState(false);
  const chatScrollRef = useRef(null);

  const fetchCAAnalytics = useCallback(async () => {
    setLoadingReport(true);
    setErrorMsg('');
    try {
      const res = await axios.get('/api/masterx/ca-analytics', {
        params: { className: selectedClass, monthYear, gstMode },
        withCredentials: true,
      });
      if (res.data?.success && res.data?.data) {
        setReport(res.data.data);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load CA financial analytics.');
    } finally {
      setLoadingReport(false);
    }
  }, [selectedClass, monthYear, gstMode]);

  useEffect(() => {
    fetchCAAnalytics();
    const unsub = subscribeToUpdates('fees', () => {
      fetchCAAnalytics();
    });
    return () => unsub();
  }, [fetchCAAnalytics]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [caMessages]);

  const handleExportExcel = async (customUrl) => {
    setExportingExcel(true);
    setErrorMsg('');
    try {
      const url =
        customUrl ||
        `/api/masterx/ca-export?className=${encodeURIComponent(selectedClass)}&monthYear=${encodeURIComponent(monthYear)}&gstMode=${encodeURIComponent(gstMode)}`;
      await downloadAuthenticatedExcel(url, `MMPS_CA_Financial_GST_Report_${monthYear}.xlsx`);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to generate Excel workbook.');
    } finally {
      setExportingExcel(false);
    }
  };

  const sendCAQuery = async (overrideText) => {
    const text = (overrideText ?? caInput).trim();
    if (!text || caSending) return;

    setCaMessages((prev) => [
      ...prev,
      { role: 'user', content: text, timestamp: new Date().toISOString() },
    ]);
    if (!overrideText) setCaInput('');
    setCaSending(true);

    try {
      const res = await axios.post(
        '/api/masterx/ca-chat',
        {
          message: text,
          sessionId: 'ca-desk',
          className: selectedClass,
          monthYear,
          gstMode,
        },
        { withCredentials: true }
      );
      setCaMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.data?.reply || 'Analysis ready.',
          structuredData: res.data?.structuredData || null,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setCaMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err.response?.data?.message || 'Unable to process CA query right now.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setCaSending(false);
    }
  };

  const overview = report?.overview || {};
  const gst = report?.gstAnalysis || { collected: {}, unpaid: {}, expected: {} };
  const pnl = report?.profitAndLoss || {};
  const payroll = report?.payrollSummary || {};
  const paymentModes = report?.paymentModes || {};
  const classBreakdown = report?.classBreakdown || [];
  const advisories = report?.advisories || [];

  const collectionPct = Number(overview.collectionRatePct) || 0;
  const donutRadius = 44;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const donutPaidOffset = donutCircumference - (Math.min(100, Math.max(0, collectionPct)) / 100) * donutCircumference;

  const pnlChartBars = [
    { label: 'Base Revenue', value: pnl.realizedRevenueExclGst || 0, color: 'from-emerald-400 to-teal-500' },
    { label: '+18% GST', value: pnl.realizedOutputGst || 0, color: 'from-amber-400 to-orange-500' },
    { label: 'Gross Incl. GST', value: pnl.realizedGrossInclGst || 0, color: 'from-cyan-400 to-blue-500' },
    { label: 'Unpaid Dues', value: overview.unpaidAmount || 0, color: 'from-rose-400 to-pink-600' },
    { label: 'Payroll Cost', value: pnl.realizedOperatingExpense || 0, color: 'from-indigo-400 to-violet-600' },
    {
      label: (pnl.realizedNetProfit || 0) >= 0 ? 'Net Profit' : 'Net Deficit',
      value: Math.abs(pnl.realizedNetProfit || 0),
      color: (pnl.realizedNetProfit || 0) >= 0 ? 'from-emerald-500 to-green-400' : 'from-red-500 to-rose-600',
    },
  ];
  const maxBarValue = Math.max(1, ...pnlChartBars.map((b) => b.value));

  return (
    <div className="space-y-6 text-[#202020]">
      {/* Control Toolbar */}
      <div className="swiss-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20 flex items-center justify-center shrink-0">
            <Calculator size={20} strokeWidth={1.75} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#202020]">
                MasterX Chartered Accountant Desk
              </h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20">
                18% GST &amp; P&amp;L Engine
              </span>
            </div>
            <p className="text-xs text-[#737373] mt-0.5">
              Live 9% CGST + 9% SGST computation, net surplus/deficit analysis, paid vs unpaid audit, and 5-sheet Excel export.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* GST Mode Switcher */}
          <div className="inline-flex rounded-md bg-[#F7F7F7] p-1 border border-[#D9D9D9]">
            <button
              type="button"
              onClick={() => setGstMode('exclusive')}
              className={`px-3 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                gstMode === 'exclusive'
                  ? 'bg-[#151B4B] text-white'
                  : 'text-[#737373] hover:text-[#202020]'
              }`}
            >
              +18% GST Extra
            </button>
            <button
              type="button"
              onClick={() => setGstMode('inclusive')}
              className={`px-3 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                gstMode === 'inclusive'
                  ? 'bg-[#151B4B] text-white'
                  : 'text-[#737373] hover:text-[#202020]'
              }`}
            >
              18% GST Inclusive
            </button>
          </div>

          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="swiss-input px-3 py-1.5 text-xs font-medium cursor-pointer"
          >
            {CLASSES.map((c) => (
              <option key={c} value={c}>{c === 'All' ? 'All Classes' : c}</option>
            ))}
          </select>

          <select
            value={monthYear}
            onChange={(e) => setMonthYear(e.target.value)}
            className="swiss-input px-3 py-1.5 text-xs font-medium cursor-pointer"
          >
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={fetchCAAnalytics}
            disabled={loadingReport}
            className="swiss-btn-secondary p-2 cursor-pointer"
            title="Refresh CA Audit"
          >
            <RefreshCw size={14} className={loadingReport ? 'animate-spin' : ''} />
          </button>

          <button
            type="button"
            onClick={() => handleExportExcel()}
            disabled={exportingExcel}
            className="swiss-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs uppercase tracking-wider cursor-pointer disabled:opacity-60"
          >
            {exportingExcel ? <Loader2 size={14} className="animate-spin" /> : <FileSpreadsheet size={14} />}
            <span>{exportingExcel ? 'Generating...' : 'Export Excel (.xlsx)'}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
          <AlertTriangle size={15} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 6 CA KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Gross Collections (Incl. 18% GST)
            </span>
            <IndianRupee size={16} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">{formatINR(gst.collected?.grossWithGst)}</p>
          <p className="text-xs text-slate-500 mt-1">
            Base Paid: <span className="font-bold text-slate-800">{formatINR(overview.paidAmount)}</span> • {overview.paidAccounts || 0} Paid, {overview.partialAccounts || 0} Partial
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              18% Output GST Liability
            </span>
            <Receipt size={16} className="text-amber-600" />
          </div>
          <p className="text-2xl font-black text-amber-600">{formatINR(gst.collected?.gstAmount)}</p>
          <p className="text-xs text-slate-500 mt-1">
            CGST (9%): <span className="font-bold text-slate-800">{formatINR(gst.collected?.cgst)}</span> • SGST (9%): <span className="font-bold text-slate-800">{formatINR(gst.collected?.sgst)}</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Unpaid / Pending Receivables
            </span>
            <AlertTriangle size={16} className="text-rose-600" />
          </div>
          <p className="text-2xl font-black text-rose-600">{formatINR(overview.unpaidAmount)}</p>
          <p className="text-xs text-slate-500 mt-1">
            Incl. 18% GST: <span className="font-bold text-slate-800">{formatINR(gst.unpaid?.grossWithGst)}</span> • {overview.unpaidAccounts || 0} Unpaid Acc.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Net Recognized Revenue (Excl. GST)
            </span>
            <TrendingUp size={16} className="text-cyan-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">{formatINR(pnl.realizedRevenueExclGst)}</p>
          <p className="text-xs text-slate-500 mt-1">
            Expected Excl. GST: <span className="font-bold text-slate-800">{formatINR(pnl.projectedRevenueExclGst)}</span> ({collectionPct}% realized)
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Operating Expenses (Staff Payroll)
            </span>
            <BarChart3 size={16} className="text-indigo-600" />
          </div>
          <p className="text-2xl font-black text-indigo-700">{formatINR(payroll.payrollDisbursed)}</p>
          <p className="text-xs text-slate-500 mt-1">
            Committed Budget: <span className="font-bold text-slate-800">{formatINR(payroll.payrollTotalBudget)}</span> • Pending: {formatINR(payroll.payrollPending)}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Net Operating Profit / Surplus
            </span>
            {(pnl.realizedNetProfit || 0) >= 0 ? (
              <TrendingUp size={16} className="text-emerald-600" />
            ) : (
              <TrendingDown size={16} className="text-rose-600" />
            )}
          </div>
          <p className={`text-2xl font-black ${(pnl.realizedNetProfit || 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {formatINR(pnl.realizedNetProfit)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Margin: <span className="font-bold text-slate-800">{pnl.realizedMarginPct || 0}%</span> • Projected Accrual: <span className="font-bold text-slate-800">{formatINR(pnl.projectedNetProfit)}</span>
          </p>
        </div>
      </div>

      {/* Interactive Visualizations Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: P&L + GST Comparison Chart */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                <BarChart3 size={18} className="text-indigo-600" />
                Profit, 18% GST &amp; Cash-Flow Breakdown
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Proportional financial flow comparing base revenue, 18% tax component, unpaid receivables, payroll, and net surplus.
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
            {pnlChartBars.map((bar) => {
              const widthPct = maxBarValue > 0 ? Math.max(bar.value > 0 ? 4 : 0, Math.round((bar.value / maxBarValue) * 100)) : 0;
              return (
                <div key={bar.label} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-slate-700">{bar.label}</span>
                    <span className="text-slate-900">{formatINR(bar.value)}</span>
                  </div>
                  <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${bar.color} transition-all duration-500`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Class-wise Fee Recovery Mini Table / Bars */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-3">
              Class-Wise Collection vs Unpaid Status
            </h4>
            {classBreakdown.length === 0 ? (
              <p className="text-xs text-slate-400 py-3">
                No class fee ledgers yet. Admit students to populate class-by-class collection visualizations.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-52 overflow-y-auto pr-1">
                {classBreakdown.map((cls) => (
                  <div key={cls.className} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800 mb-1.5">
                      <span>{cls.className} ({cls.studentCount})</span>
                      <span className="text-emerald-700">{cls.recoveryPct}%</span>
                    </div>
                    <div className="w-full h-2 bg-rose-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${Math.min(100, cls.recoveryPct)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500 mt-1.5">
                      <span>Paid: {formatINR(cls.collected)}</span>
                      <span>Due: {formatINR(cls.due)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 5 Cols: Paid vs Unpaid Donut + Payment Mode Split + Advisories */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2 mb-4">
              <PieChart size={18} className="text-emerald-600" />
              Paid vs Unpaid &amp; Payment Modes
            </h3>

            <div className="flex items-center gap-5">
              <div className="relative w-28 h-28 shrink-0">
                <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r={donutRadius}
                    fill="none"
                    stroke="#fee2e2"
                    strokeWidth="12"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={donutRadius}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="12"
                    strokeDasharray={donutCircumference}
                    strokeDashoffset={donutPaidOffset}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-lg font-black text-slate-900">{collectionPct}%</span>
                  <span className="text-[10px] font-bold uppercase text-slate-400">Collected</span>
                </div>
              </div>

              <div className="flex-1 space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="flex items-center gap-1.5 text-slate-600 font-semibold">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Paid Base
                  </span>
                  <span className="font-extrabold text-slate-900">{formatINR(overview.paidAmount)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="flex items-center gap-1.5 text-slate-600 font-semibold">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400" /> Unpaid Due
                  </span>
                  <span className="font-extrabold text-rose-600">{formatINR(overview.unpaidAmount)}</span>
                </div>
                <div className="flex justify-between items-center pt-1.5 border-t border-slate-100">
                  <span className="text-slate-500 font-semibold">Digital Share</span>
                  <span className="font-extrabold text-indigo-700">{overview.digitalSharePct || 0}%</span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-2.5">
              {Object.entries(paymentModes).map(([mode, stat]) => (
                <div key={mode} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">{mode}</span>
                  <span className="text-xs font-extrabold text-slate-900">{formatINR(stat.amount)}</span>
                  <span className="text-[10px] text-slate-500 block">{stat.count} txn(s)</span>
                </div>
              ))}
            </div>
          </div>

          {/* CA Audit Advisories */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <ShieldCheck size={17} className="text-amber-600" />
              CA Compliance &amp; Audit Notes
            </h3>
            {advisories.map((adv, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-xl border text-xs ${
                  adv.severity === 'rose'
                    ? 'bg-rose-50 border-rose-200 text-rose-900'
                    : adv.severity === 'amber'
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : adv.severity === 'emerald'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <p className="font-extrabold">{adv.title}</p>
                <p className="mt-1 leading-relaxed opacity-90">{adv.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Personalized Chartered Accountant AI Conversational Workspace */}
      <div className="swiss-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D9D9D9] bg-[#F7F7F7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-[#151B4B] text-white flex items-center justify-center shrink-0">
              <Bot size={18} strokeWidth={2} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#202020] flex items-center gap-1.5">
                <span>Ask Your Chartered Accountant AI</span>
                <Sparkles size={13} className="text-[#151B4B]" />
              </h3>
              <p className="text-[11px] text-[#737373]">
                Ask for custom GST splits, P&amp;L insights, pending fee recovery lists, or Excel workbooks.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              'Full P&L & 18% GST audit',
              'Show unpaid dues with GST',
              'Net profit after payroll',
              'Create Excel report',
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => sendCAQuery(chip)}
                className="swiss-btn-secondary px-3 py-1 text-[11px] hover:border-[#151B4B] hover:text-[#151B4B] cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        <div ref={chatScrollRef} className="p-4 sm:p-5 space-y-3 max-h-96 overflow-y-auto bg-white">
          {caMessages.map((msg, idx) => (
            <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[92%] rounded-lg px-4 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                  msg.role === 'user'
                    ? 'bg-[#151B4B] text-white font-medium'
                    : 'bg-[#F7F7F7] border border-[#D9D9D9] text-[#202020]'
                }`}
              >
                {msg.content}
              </div>

              {msg.structuredData?.type === 'ca_excel' && (
                <div className="mt-2 w-full max-w-xl bg-[#F7F7F7] border border-[#D9D9D9] rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#151B4B]">
                        5-Sheet Workbook Ready
                      </span>
                      <h4 className="text-xs sm:text-sm font-bold text-[#202020]">
                        {msg.structuredData.title}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleExportExcel(msg.structuredData.downloadUrl)}
                      className="swiss-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs cursor-pointer shrink-0"
                    >
                      <Download size={13} /> Download .xlsx
                    </button>
                  </div>
                  {msg.structuredData.rows?.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] tabular-nums">
                      {msg.structuredData.rows.map(([k, v], rIdx) => (
                        <div key={rIdx} className="bg-white border border-[#D9D9D9] px-3 py-2 rounded-md flex justify-between gap-2">
                          <span className="text-[#737373]">{k}</span>
                          <span className="font-semibold text-[#202020] text-right">{v}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {msg.structuredData?.type === 'table' && (
                <div className="mt-2 w-full bg-white border border-[#D9D9D9] rounded-lg overflow-hidden">
                  <div className="px-3.5 py-2 bg-[#F7F7F7] border-b border-[#D9D9D9] flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#202020]">{msg.structuredData.title}</span>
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
                              No ledger rows available yet.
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
            </div>
          ))}

          {caSending && (
            <div className="flex items-center gap-2 text-xs text-[#151B4B]">
              <Loader2 size={14} className="animate-spin" />
              <span>Auditing ledgers &amp; calculating 18% GST...</span>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendCAQuery();
          }}
          className="p-3 sm:p-4 border-t border-[#D9D9D9] bg-[#F7F7F7] flex items-center gap-2.5"
        >
          <input
            type="text"
            value={caInput}
            onChange={(e) => setCaInput(e.target.value)}
            placeholder="Ask CA Agent: e.g., Analyze net profit with 18% GST and export Excel report..."
            className="flex-1 swiss-input px-3.5 py-2 text-xs sm:text-sm"
          />
          <button
            type="submit"
            disabled={caSending || !caInput.trim()}
            className="swiss-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs uppercase tracking-wider cursor-pointer disabled:opacity-45"
          >
            <Send size={14} /> Ask CA
          </button>
        </form>
      </div>
    </div>
  );
};

export default CAAccountantDesk;
