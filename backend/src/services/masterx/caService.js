const ExcelJS = require('exceljs');
const FeeRecord = require('../../models/FeeRecord');
const StaffPayroll = require('../../models/StaffPayroll');
const Student = require('../../models/Student');
const Staff = require('../../models/Staff');
const { callLLM } = require('./llmProvider');
const { recordAudit } = require('./tools');

const GST_RATE = 0.18;

function splitGst(amount, gstMode = 'exclusive', gstRate = GST_RATE) {
  const clean = Math.max(0, Number(amount) || 0);
  if (gstMode === 'inclusive') {
    const grossWithGst = Math.round(clean);
    const taxableBase = Math.round(grossWithGst / (1 + gstRate));
    const gstAmount = Math.max(0, grossWithGst - taxableBase);
    const cgst = Math.round(gstAmount / 2);
    const sgst = gstAmount - cgst;
    return { taxableBase, gstAmount, cgst, sgst, grossWithGst };
  }
  const taxableBase = Math.round(clean);
  const gstAmount = Math.round(taxableBase * gstRate);
  const cgst = Math.round(gstAmount / 2);
  const sgst = gstAmount - cgst;
  const grossWithGst = taxableBase + gstAmount;
  return { taxableBase, gstAmount, cgst, sgst, grossWithGst };
}

function formatINR(num) {
  return `₹${Math.round(Number(num) || 0).toLocaleString('en-IN')}`;
}

/**
 * Computes comprehensive Chartered Accountant analytics across Student Fees,
 * 18% GST (9% CGST + 9% SGST), Staff Payroll Expenses, and Profit & Loss.
 */
async function computeCAFinancialReport({
  className = 'All',
  monthYear = '2026-11',
  gstMode = 'exclusive',
} = {}) {
  const feeQuery = {};
  if (className && className !== 'All') {
    feeQuery.class = className;
  }

  const payrollQuery = {};
  if (monthYear && monthYear !== 'All') {
    payrollQuery.monthYear = monthYear;
  }

  const [feeRecords, payrollRecords, activeStudentsCount, activeStaffList] = await Promise.all([
    FeeRecord.find(feeQuery).sort({ class: 1, section: 1, scholarNo: 1 }).lean(),
    StaffPayroll.find(payrollQuery).sort({ role: 1, employeeId: 1 }).lean(),
    Student.countDocuments({ status: 'Active' }),
    Staff.find({ status: 'Active' }).select('employeeId fullName role monthlySalary employmentType').lean(),
  ]);

  let grossTuitionFees = 0;
  let totalDiscounts = 0;
  let totalFines = 0;
  let expectedNetReceivable = 0;
  let paidAmount = 0;
  let unpaidAmount = 0;

  let paidAccounts = 0;
  let partialAccounts = 0;
  let unpaidAccounts = 0;

  const paymentModes = {
    Cash: { count: 0, amount: 0 },
    UPI: { count: 0, amount: 0 },
    'Bank Transfer': { count: 0, amount: 0 },
    Cheque: { count: 0, amount: 0 },
  };

  const classMap = new Map();
  const transactions = [];
  const enrichedFeeLedger = [];

  for (const fee of feeRecords) {
    const baseFee = Number(fee.totalFee) || 0;
    const discount = Number(fee.discount) || 0;
    const fine = Number(fee.fine) || 0;
    const netExpected = Math.max(0, baseFee + fine - discount);
    const paid = Number(fee.paidAmount) || 0;
    const due = Number(fee.dueAmount) || 0;

    grossTuitionFees += baseFee;
    totalDiscounts += discount;
    totalFines += fine;
    expectedNetReceivable += netExpected;
    paidAmount += paid;
    unpaidAmount += due;

    if (fee.status === 'Paid') paidAccounts += 1;
    else if (fee.status === 'Partial') partialAccounts += 1;
    else unpaidAccounts += 1;

    const paidGst = splitGst(paid, gstMode);
    const expectedGst = splitGst(netExpected, gstMode);
    const dueGst = splitGst(due, gstMode);

    enrichedFeeLedger.push({
      scholarNo: fee.scholarNo,
      studentName: fee.studentName,
      className: fee.class,
      section: fee.section,
      academicYear: fee.academicYear || '2026-2027',
      baseFee,
      discount,
      fine,
      netExpectedBase: expectedGst.taxableBase,
      expectedGst18: expectedGst.gstAmount,
      expectedInclGst: expectedGst.grossWithGst,
      paidAmount: paid,
      paidBase: paidGst.taxableBase,
      paidGst18: paidGst.gstAmount,
      paidInclGst: paidGst.grossWithGst,
      dueAmount: due,
      dueGst18: dueGst.gstAmount,
      dueInclGst: dueGst.grossWithGst,
      status: fee.status,
      paymentCount: Array.isArray(fee.payments) ? fee.payments.length : 0,
    });

    const clsKey = fee.class || 'Unassigned';
    if (!classMap.has(clsKey)) {
      classMap.set(clsKey, {
        className: clsKey,
        studentCount: 0,
        paidCount: 0,
        partialCount: 0,
        unpaidCount: 0,
        expected: 0,
        collected: 0,
        due: 0,
      });
    }
    const clsEntry = classMap.get(clsKey);
    clsEntry.studentCount += 1;
    if (fee.status === 'Paid') clsEntry.paidCount += 1;
    else if (fee.status === 'Partial') clsEntry.partialCount += 1;
    else clsEntry.unpaidCount += 1;
    clsEntry.expected += netExpected;
    clsEntry.collected += paid;
    clsEntry.due += due;

    if (Array.isArray(fee.payments)) {
      for (const txn of fee.payments) {
        const amt = Number(txn.amount) || 0;
        const mode = paymentModes[txn.paymentMode] ? txn.paymentMode : 'Cash';
        paymentModes[mode].count += 1;
        paymentModes[mode].amount += amt;
        const txnGst = splitGst(amt, gstMode);
        transactions.push({
          receiptNo: txn.receiptNo || '—',
          date: txn.date ? new Date(txn.date).toISOString() : null,
          scholarNo: fee.scholarNo,
          studentName: fee.studentName,
          className: `${fee.class}-${fee.section}`,
          paymentMode: mode,
          rawAmount: amt,
          taxableBase: txnGst.taxableBase,
          gst18: txnGst.gstAmount,
          grossInclGst: txnGst.grossWithGst,
          transactionId: txn.transactionId || '',
          collectedBy: txn.collectedBy || 'Admin',
          remarks: txn.remarks || '',
        });
      }
    }
  }

  transactions.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

  const classBreakdown = Array.from(classMap.values()).map((c) => {
    const paidGst = splitGst(c.collected, gstMode);
    const recoveryPct = c.expected > 0 ? Math.round((c.collected / c.expected) * 1000) / 10 : 0;
    return {
      ...c,
      gstOnCollected: paidGst.gstAmount,
      collectedInclGst: paidGst.grossWithGst,
      recoveryPct,
    };
  });

  // Payroll Expenses Analysis
  let payrollTotalBudget = 0;
  let payrollDisbursed = 0;
  let payrollPending = 0;
  let payrollAllowances = 0;
  let payrollDeductions = 0;
  let payrollPaidCount = 0;
  let payrollPendingCount = 0;
  const rolePayrollMap = new Map();

  for (const pr of payrollRecords) {
    const net = Number(pr.netPayable) || 0;
    payrollTotalBudget += net;
    payrollAllowances += Number(pr.allowances) || 0;
    payrollDeductions += Number(pr.deductions) || 0;

    if (pr.paymentStatus === 'Paid') {
      payrollDisbursed += net;
      payrollPaidCount += 1;
    } else {
      payrollPending += net;
      payrollPendingCount += 1;
    }

    const rKey = pr.role || 'Other';
    if (!rolePayrollMap.has(rKey)) {
      rolePayrollMap.set(rKey, { role: rKey, count: 0, budget: 0, disbursed: 0, pending: 0 });
    }
    const rEntry = rolePayrollMap.get(rKey);
    rEntry.count += 1;
    rEntry.budget += net;
    if (pr.paymentStatus === 'Paid') rEntry.disbursed += net;
    else rEntry.pending += net;
  }

  const roleWisePayroll = Array.from(rolePayrollMap.values()).sort((a, b) => b.budget - a.budget);

  // 18% GST Tax Calculations
  const collectedTax = splitGst(paidAmount, gstMode);
  const unpaidTax = splitGst(unpaidAmount, gstMode);
  const expectedTax = splitGst(expectedNetReceivable, gstMode);

  // Chartered Accountant Profit & Loss (P&L) Summary
  const realizedProfit = collectedTax.taxableBase - payrollDisbursed;
  const realizedMarginPct = collectedTax.taxableBase > 0
    ? Math.round((realizedProfit / collectedTax.taxableBase) * 1000) / 10
    : 0;

  const projectedProfit = expectedTax.taxableBase - payrollTotalBudget;
  const projectedMarginPct = expectedTax.taxableBase > 0
    ? Math.round((projectedProfit / expectedTax.taxableBase) * 1000) / 10
    : 0;

  const collectionRatePct = expectedNetReceivable > 0
    ? Math.round((paidAmount / expectedNetReceivable) * 1000) / 10
    : 0;

  const digitalPaid = (paymentModes.UPI.amount || 0) + (paymentModes['Bank Transfer'].amount || 0) + (paymentModes.Cheque.amount || 0);
  const digitalSharePct = paidAmount > 0 ? Math.round((digitalPaid / paidAmount) * 1000) / 10 : 0;

  const pendingReceivables = enrichedFeeLedger
    .filter((f) => f.dueAmount > 0)
    .sort((a, b) => b.dueAmount - a.dueAmount)
    .slice(0, 25);

  // Personalised CA Advisory Alerts
  const advisories = [];
  if (feeRecords.length === 0 && payrollRecords.length === 0) {
    advisories.push({
      severity: 'info',
      title: 'Clean Ledger Ready for Real Accounting',
      detail: 'No student fees or payroll entries exist yet. Once you admit students or onboard staff, 18% GST (9% CGST + 9% SGST), P&L, and Excel audit sheets will calculate automatically.',
    });
  } else {
    if (collectedTax.gstAmount > 0) {
      advisories.push({
        severity: 'amber',
        title: `Set Aside ${formatINR(collectedTax.gstAmount)} Output GST Reserve`,
        detail: `Under 18% GST (${gstMode} mode), reserve ${formatINR(collectedTax.cgst)} CGST (9%) + ${formatINR(collectedTax.sgst)} SGST (9%) in a separate tax liability ledger before computing distributable surplus.`,
      });
    }
    if (unpaidAmount > 0) {
      advisories.push({
        severity: unpaidAmount > paidAmount ? 'rose' : 'amber',
        title: `Recover ${formatINR(unpaidAmount)} Unpaid Student Receivables`,
        detail: `${partialAccounts + unpaidAccounts} student account(s) hold pending dues (${formatINR(unpaidTax.grossWithGst)} incl. 18% GST). Prioritizing recovery lifts projected profit to ${formatINR(projectedProfit)}.`,
      });
    }
    if (payrollTotalBudget > 0) {
      const coverage = payrollTotalBudget > 0 ? Math.round((collectedTax.taxableBase / payrollTotalBudget) * 100) : 0;
      advisories.push({
        severity: realizedProfit >= 0 ? 'emerald' : 'rose',
        title: `Payroll Expense Coverage: ${coverage}%`,
        detail: `Net recognized base fees (${formatINR(collectedTax.taxableBase)}) vs committed payroll (${formatINR(payrollTotalBudget)}) yields a realized operating ${realizedProfit >= 0 ? 'surplus' : 'deficit'} of ${formatINR(Math.abs(realizedProfit))}.`,
      });
    }
    if (paidAmount > 0) {
      advisories.push({
        severity: digitalSharePct >= 60 ? 'emerald' : 'info',
        title: `Digital Payment Trail: ${digitalSharePct}%`,
        detail: `${formatINR(digitalPaid)} collected via UPI/Bank/Cheque vs ${formatINR(paymentModes.Cash.amount)} in Cash. Maintaining >=70% digital receipts strengthens GST & income tax audit readiness.`,
      });
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    filters: { className, monthYear, gstMode, gstRatePct: 18, cgstRatePct: 9, sgstRatePct: 9 },
    overview: {
      activeStudentsCount,
      activeStaffCount: activeStaffList.length,
      totalFeeAccounts: feeRecords.length,
      paidAccounts,
      partialAccounts,
      unpaidAccounts,
      grossTuitionFees,
      totalDiscounts,
      totalFines,
      expectedNetReceivable,
      paidAmount,
      unpaidAmount,
      collectionRatePct,
      digitalSharePct,
    },
    gstAnalysis: {
      gstMode,
      gstRatePct: 18,
      cgstRatePct: 9,
      sgstRatePct: 9,
      collected: collectedTax,
      unpaid: unpaidTax,
      expected: expectedTax,
    },
    payrollSummary: {
      monthYear,
      payrollCount: payrollRecords.length,
      payrollPaidCount,
      payrollPendingCount,
      payrollTotalBudget,
      payrollDisbursed,
      payrollPending,
      payrollAllowances,
      payrollDeductions,
      roleWisePayroll,
    },
    profitAndLoss: {
      realizedRevenueExclGst: collectedTax.taxableBase,
      realizedGrossInclGst: collectedTax.grossWithGst,
      realizedOutputGst: collectedTax.gstAmount,
      realizedOperatingExpense: payrollDisbursed,
      realizedNetProfit: realizedProfit,
      realizedMarginPct,
      projectedRevenueExclGst: expectedTax.taxableBase,
      projectedGrossInclGst: expectedTax.grossWithGst,
      projectedOutputGst: expectedTax.gstAmount,
      committedOperatingExpense: payrollTotalBudget,
      projectedNetProfit: projectedProfit,
      projectedMarginPct,
    },
    paymentModes,
    classBreakdown,
    pendingReceivables,
    feeLedger: enrichedFeeLedger,
    payrollRecords,
    transactions,
    advisories,
  };
}

function styleHeaderRow(row, fillHex = 'FF0F172A') {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillHex } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
  });
}

function autoFitColumns(sheet, minWidth = 12, maxWidth = 36) {
  sheet.columns.forEach((col) => {
    let longest = minWidth;
    col.eachCell({ includeEmpty: false }, (cell) => {
      const len = String(cell.value ?? '').length + 3;
      if (len > longest) longest = len;
    });
    col.width = Math.min(maxWidth, longest);
  });
}

/**
 * Generates a formatted multi-sheet Excel (.xlsx) Chartered Accountant Financial & 18% GST Report.
 */
async function generateCAExcelBuffer({ className = 'All', monthYear = '2026-11', gstMode = 'exclusive', actor = null } = {}) {
  const report = await computeCAFinancialReport({ className, monthYear, gstMode });
  const wb = new ExcelJS.Workbook();
  wb.creator = 'MasterX Chartered Accountant AI — MMPS ERP';
  wb.created = new Date();

  const INR_FMT = '₹#,##0';

  // ==========================================================
  // SHEET 1: CA P&L, 18% GST & EXECUTIVE AUDIT SUMMARY
  // ==========================================================
  const s1 = wb.addWorksheet('CA P&L & GST Summary', { views: [{ state: 'frozen', ySplit: 4 }] });
  s1.mergeCells('A1:E1');
  s1.getCell('A1').value = 'THEVISARG INTERNATIONAL ACADEMY, PANCHMARI — CHARTERED ACCOUNTANT FINANCIAL & GST REPORT';
  s1.getCell('A1').font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } };
  s1.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF064E3B' } };
  s1.getCell('A1').alignment = { vertical: 'middle', horizontal: 'center' };
  s1.getRow(1).height = 30;

  s1.mergeCells('A2:E2');
  s1.getCell('A2').value = `Generated: ${new Date(report.generatedAt).toLocaleString('en-IN')} | Class Filter: ${className} | Payroll Month: ${monthYear} | GST Mode: 18% (${gstMode === 'inclusive' ? 'Inclusive in Fee' : 'Exclusive +18% GST'})`;
  s1.getCell('A2').font = { italic: true, size: 10, color: { argb: 'FF334155' } };
  s1.getCell('A2').alignment = { horizontal: 'center' };
  s1.getRow(2).height = 20;

  s1.addRow([]);
  const hdr1 = s1.addRow(['Statement Line Item', 'Base Amount (Excl. GST)', 'CGST (9%)', 'SGST (9%)', 'Total (Incl. 18% GST)']);
  styleHeaderRow(hdr1);

  const gstRows = [
    [
      'Fee Collections Realized (Paid Receipts)',
      report.gstAnalysis.collected.taxableBase,
      report.gstAnalysis.collected.cgst,
      report.gstAnalysis.collected.sgst,
      report.gstAnalysis.collected.grossWithGst,
    ],
    [
      'Pending / Unpaid Student Receivables',
      report.gstAnalysis.unpaid.taxableBase,
      report.gstAnalysis.unpaid.cgst,
      report.gstAnalysis.unpaid.sgst,
      report.gstAnalysis.unpaid.grossWithGst,
    ],
    [
      'Total Expected Session Fee Revenue',
      report.gstAnalysis.expected.taxableBase,
      report.gstAnalysis.expected.cgst,
      report.gstAnalysis.expected.sgst,
      report.gstAnalysis.expected.grossWithGst,
    ],
  ];

  gstRows.forEach((vals) => {
    const r = s1.addRow(vals);
    [2, 3, 4, 5].forEach((idx) => { r.getCell(idx).numFmt = INR_FMT; });
  });

  s1.addRow([]);
  const pnlHdr = s1.addRow(['Profit & Loss (Income & Expenditure Statement)', 'Cash Basis (Realized)', 'Accrual Basis (Projected)', 'Variance / Notes', 'Margin %']);
  styleHeaderRow(pnlHdr, 'FF1E1B4B');

  const pnlRows = [
    ['Recognized Fee Revenue (Excl. 18% GST)', report.profitAndLoss.realizedRevenueExclGst, report.profitAndLoss.projectedRevenueExclGst, 'Net of discounts & GST reserve', '—'],
    ['Output GST Liability Reserve (18% = 9% CGST + 9% SGST)', report.profitAndLoss.realizedOutputGst, report.profitAndLoss.projectedOutputGst, 'Payable to GST portal', '18.0%'],
    ['Gross Inflow Including 18% GST', report.profitAndLoss.realizedGrossInclGst, report.profitAndLoss.projectedGrossInclGst, 'Total customer-facing billing', '—'],
    ['Less: Staff Payroll Expenditure', report.profitAndLoss.realizedOperatingExpense, report.profitAndLoss.committedOperatingExpense, `Disbursed ${report.payrollSummary.payrollPaidCount} / Pending ${report.payrollSummary.payrollPendingCount}`, '—'],
    ['Net Operating Profit / Surplus (Before Income Tax)', report.profitAndLoss.realizedNetProfit, report.profitAndLoss.projectedNetProfit, report.profitAndLoss.realizedNetProfit >= 0 ? 'Operating Surplus' : 'Operating Deficit', `${report.profitAndLoss.realizedMarginPct}% / ${report.profitAndLoss.projectedMarginPct}%`],
  ];
  pnlRows.forEach((vals, idx) => {
    const r = s1.addRow(vals);
    r.getCell(2).numFmt = INR_FMT;
    r.getCell(3).numFmt = INR_FMT;
    if (idx === pnlRows.length - 1) {
      r.font = { bold: true };
      r.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };
    }
  });

  s1.addRow([]);
  const modeHdr = s1.addRow(['Payment Mode Audit', 'Transaction Count', 'Collected Amount (₹)', 'Share %', 'Compliance Note']);
  styleHeaderRow(modeHdr, 'FF0F172A');
  Object.entries(report.paymentModes).forEach(([mode, stats]) => {
    const pct = report.overview.paidAmount > 0 ? Math.round((stats.amount / report.overview.paidAmount) * 1000) / 10 : 0;
    const r = s1.addRow([mode, stats.count, stats.amount, `${pct}%`, mode === 'Cash' ? 'Physical voucher verification' : 'Digital bank trail verified']);
    r.getCell(3).numFmt = INR_FMT;
  });

  s1.addRow([]);
  const advHdr = s1.addRow(['CA Audit Advisories & Key Findings', 'Priority', 'Recommendation', '', '']);
  styleHeaderRow(advHdr, 'FF78350F');
  s1.mergeCells(advHdr.number, 3, advHdr.number, 5);
  report.advisories.forEach((adv) => {
    const r = s1.addRow([adv.title, adv.severity.toUpperCase(), adv.detail, '', '']);
    s1.mergeCells(r.number, 3, r.number, 5);
    r.getCell(3).alignment = { wrapText: true };
  });
  autoFitColumns(s1, 16, 44);

  // ==========================================================
  // SHEET 2: STUDENT FEE LEDGER (INCL. 18% GST)
  // ==========================================================
  const s2 = wb.addWorksheet('Student Fee Ledger (GST)', { views: [{ state: 'frozen', ySplit: 2 }] });
  s2.mergeCells('A1:M1');
  s2.getCell('A1').value = `STUDENT FEE & 18% GST LEDGER (${gstMode.toUpperCase()} MODE)`;
  s2.getCell('A1').font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } };
  s2.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  s2.getRow(1).height = 24;

  const hdr2 = s2.addRow([
    'Scholar No', 'Student Name', 'Class', 'Section', 'Base Fee', 'Discount', 'Fine',
    'Net Base (Excl. GST)', '18% GST', 'Total (Incl. GST)', 'Paid Amount', 'Unpaid Due', 'Status',
  ]);
  styleHeaderRow(hdr2, 'FF1E293B');

  report.feeLedger.forEach((row) => {
    const r = s2.addRow([
      row.scholarNo, row.studentName, row.className, row.section,
      row.baseFee, row.discount, row.fine,
      row.netExpectedBase, row.expectedGst18, row.expectedInclGst,
      row.paidAmount, row.dueAmount, row.status,
    ]);
    for (let c = 5; c <= 12; c += 1) r.getCell(c).numFmt = INR_FMT;
  });

  const tot2 = s2.addRow([
    'TOTAL', `${report.feeLedger.length} Account(s)`, '', '',
    report.overview.grossTuitionFees, report.overview.totalDiscounts, report.overview.totalFines,
    report.gstAnalysis.expected.taxableBase, report.gstAnalysis.expected.gstAmount, report.gstAnalysis.expected.grossWithGst,
    report.overview.paidAmount, report.overview.unpaidAmount, `${report.overview.collectionRatePct}%`,
  ]);
  tot2.font = { bold: true };
  for (let c = 5; c <= 12; c += 1) tot2.getCell(c).numFmt = INR_FMT;
  autoFitColumns(s2);

  // ==========================================================
  // SHEET 3: STAFF PAYROLL & OPERATING EXPENSES
  // ==========================================================
  const s3 = wb.addWorksheet('Staff Payroll & Expenses', { views: [{ state: 'frozen', ySplit: 2 }] });
  s3.mergeCells('A1:L1');
  s3.getCell('A1').value = `STAFF PAYROLL & SALARY EXPENDITURE (${monthYear})`;
  s3.getCell('A1').font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } };
  s3.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E1B4B' } };
  s3.getRow(1).height = 24;

  const hdr3 = s3.addRow([
    'Employee ID', 'Staff Name', 'Role', 'Type', 'Month',
    'Base Salary', 'Allowances', 'Deductions', 'Net Payable',
    'Status', 'Payment Mode', 'Transaction Ref',
  ]);
  styleHeaderRow(hdr3, 'FF312E81');

  report.payrollRecords.forEach((p) => {
    const r = s3.addRow([
      p.employeeId, p.staffName, p.role, p.employmentType, p.monthYear,
      p.baseSalary || 0, p.allowances || 0, p.deductions || 0, p.netPayable || 0,
      p.paymentStatus, p.paymentMode || '—', p.transactionRef || '—',
    ]);
    for (let c = 6; c <= 9; c += 1) r.getCell(c).numFmt = INR_FMT;
  });

  const tot3 = s3.addRow([
    'TOTAL', `${report.payrollSummary.payrollCount} Staff`, '', '', monthYear,
    '', report.payrollSummary.payrollAllowances, report.payrollSummary.payrollDeductions, report.payrollSummary.payrollTotalBudget,
    `Paid: ${report.payrollSummary.payrollPaidCount}`, '', '',
  ]);
  tot3.font = { bold: true };
  for (let c = 7; c <= 9; c += 1) tot3.getCell(c).numFmt = INR_FMT;
  autoFitColumns(s3);

  // ==========================================================
  // SHEET 4: CLASS-WISE COLLECTIONS & RECOVERY
  // ==========================================================
  const s4 = wb.addWorksheet('Class-Wise Recovery', { views: [{ state: 'frozen', ySplit: 1 }] });
  const hdr4 = s4.addRow([
    'Class', 'Students', 'Paid Accounts', 'Partial', 'Unpaid',
    'Expected Fee', 'Collected', 'Unpaid Due', '18% GST (Collected)', 'Gross Incl. GST', 'Recovery %',
  ]);
  styleHeaderRow(hdr4, 'FF065F46');

  report.classBreakdown.forEach((c) => {
    const r = s4.addRow([
      c.className, c.studentCount, c.paidCount, c.partialCount, c.unpaidCount,
      c.expected, c.collected, c.due, c.gstOnCollected, c.collectedInclGst, `${c.recoveryPct}%`,
    ]);
    for (let col = 6; col <= 10; col += 1) r.getCell(col).numFmt = INR_FMT;
  });
  autoFitColumns(s4);

  // ==========================================================
  // SHEET 5: PAYMENT RECEIPTS & TAX TRAIL
  // ==========================================================
  const s5 = wb.addWorksheet('Payment Receipts Trail', { views: [{ state: 'frozen', ySplit: 1 }] });
  const hdr5 = s5.addRow([
    'Receipt No', 'Date', 'Scholar No', 'Student Name', 'Class',
    'Mode', 'Base Amount', '18% GST', 'Total (Incl. GST)', 'Transaction ID', 'Collected By',
  ]);
  styleHeaderRow(hdr5, 'FF0F172A');

  report.transactions.forEach((t) => {
    const r = s5.addRow([
      t.receiptNo,
      t.date ? new Date(t.date).toLocaleDateString('en-IN') : '—',
      t.scholarNo, t.studentName, t.className, t.paymentMode,
      t.taxableBase, t.gst18, t.grossInclGst, t.transactionId || '—', t.collectedBy,
    ]);
    for (let col = 7; col <= 9; col += 1) r.getCell(col).numFmt = INR_FMT;
  });
  autoFitColumns(s5);

  if (actor && actor.role !== 'Guest') {
    await recordAudit({
      actor,
      action: 'EXPORT_CA_EXCEL_REPORT',
      module: 'Accounts & Finance',
      targetLabel: `CA_Report_${monthYear}_${gstMode}`,
      details: { className, monthYear, gstMode, totalAccounts: report.overview.totalFeeAccounts },
    });
  }

  return wb.xlsx.writeBuffer();
}

/**
 * Chartered Accountant AI conversational advisor backed by live Accounts/GST/P&L data
 * + optional external LLM synthesis and direct Excel report export triggers.
 */
async function askCAAdvisor({ message, actor, className = 'All', monthYear = '2026-11', gstMode = 'exclusive' }) {
  const report = await computeCAFinancialReport({ className, monthYear, gstMode });
  const text = String(message || '').trim();
  const lower = text.toLowerCase();

  const wantsExcel = /(excel|xlsx|spreadsheet|download\s+report|export\s+(?:ca|fee|gst|profit|financial|account)|generate\s+report)/i.test(lower);
  const excelUrl = `/api/masterx/ca-export?className=${encodeURIComponent(className)}&monthYear=${encodeURIComponent(monthYear)}&gstMode=${encodeURIComponent(gstMode)}`;

  // Build deterministic financial tables when relevant
  let structuredData = null;

  if (wantsExcel) {
    structuredData = {
      type: 'ca_excel',
      title: 'Chartered Accountant Multi-Sheet Excel Report (.xlsx)',
      downloadUrl: excelUrl,
      filename: `MMPS_CA_Financial_GST_Report_${monthYear}.xlsx`,
      columns: ['Metric', 'Value'],
      rows: [
        ['Total Fee Accounts', report.overview.totalFeeAccounts],
        ['Fees Collected (Paid)', formatINR(report.overview.paidAmount)],
        ['Pending / Unpaid Dues', formatINR(report.overview.unpaidAmount)],
        [`18% GST Liability (${gstMode})`, `${formatINR(report.gstAnalysis.collected.gstAmount)} (CGST ${formatINR(report.gstAnalysis.collected.cgst)} + SGST ${formatINR(report.gstAnalysis.collected.sgst)})`],
        ['Gross Collections (Incl. 18% GST)', formatINR(report.gstAnalysis.collected.grossWithGst)],
        ['Staff Payroll Disbursed / Budget', `${formatINR(report.payrollSummary.payrollDisbursed)} / ${formatINR(report.payrollSummary.payrollTotalBudget)}`],
        ['Realized Net Operating Profit', `${formatINR(report.profitAndLoss.realizedNetProfit)} (${report.profitAndLoss.realizedMarginPct}% margin)`],
      ],
    };
  } else if (/(unpaid|pending|due|overdue|defaulter|recover)/i.test(lower)) {
    structuredData = {
      type: 'table',
      title: `Unpaid & Pending Fee Receivables (${report.pendingReceivables.length} shown)`,
      columns: ['Scholar No', 'Student', 'Class', 'Paid (₹)', 'Unpaid Base (₹)', '18% GST on Due', 'Due Incl. GST'],
      rows: report.pendingReceivables.map((r) => [
        r.scholarNo,
        r.studentName,
        `${r.className}-${r.section}`,
        formatINR(r.paidAmount),
        formatINR(r.dueAmount),
        formatINR(r.dueGst18),
        formatINR(r.dueInclGst),
      ]),
    };
  } else if (/(gst|tax|cgst|sgst|profit|loss|p&l|surplus|margin|payroll|salary|balance|overview|audit|analy)/i.test(lower)) {
    structuredData = {
      type: 'table',
      title: `CA Financial & 18% GST Audit Summary (${gstMode === 'inclusive' ? 'GST Inclusive' : '+18% GST Exclusive'})`,
      columns: ['Account Head', 'Amount (₹)', 'Notes'],
      rows: [
        ['Recognized Revenue (Excl. 18% GST)', formatINR(report.profitAndLoss.realizedRevenueExclGst), `${report.overview.paidAccounts} paid, ${report.overview.partialAccounts} partial`],
        ['Output CGST (9%) + SGST (9%)', formatINR(report.gstAnalysis.collected.gstAmount), `${formatINR(report.gstAnalysis.collected.cgst)} + ${formatINR(report.gstAnalysis.collected.sgst)}`],
        ['Gross Collections (Incl. 18% GST)', formatINR(report.profitAndLoss.realizedGrossInclGst), `${report.overview.collectionRatePct}% recovery rate`],
        ['Unpaid Student Receivables', formatINR(report.overview.unpaidAmount), `${formatINR(report.gstAnalysis.unpaid.grossWithGst)} incl. 18% GST`],
        ['Staff Payroll Disbursed', formatINR(report.payrollSummary.payrollDisbursed), `Total budget: ${formatINR(report.payrollSummary.payrollTotalBudget)}`],
        ['Net Realized Profit / Surplus', formatINR(report.profitAndLoss.realizedNetProfit), `Margin: ${report.profitAndLoss.realizedMarginPct}%`],
        ['Projected Net Profit (Accrual)', formatINR(report.profitAndLoss.projectedNetProfit), `Margin: ${report.profitAndLoss.projectedMarginPct}%`],
      ],
    };
  }

  // Deterministic CA executive reply fallback
  let deterministicReply = '';
  if (report.overview.totalFeeAccounts === 0 && report.payrollSummary.payrollCount === 0) {
    deterministicReply = wantsExcel
      ? `Your Accounts ledger is currently clean (0 student fee accounts and 0 payroll entries), and your formatted multi-sheet Excel template is ready to download below. As you add students and staff, I will automatically compute 18% GST (9% CGST + 9% SGST), profit & loss, and recovery analytics.`
      : `CA Ledger Status: Clean and ready for real data (0 fee accounts, 0 payroll records). Admit students or add staff members anytime, and I will analyze 18% GST (9% CGST + 9% SGST), net operating profit, paid/unpaid receivables, and generate your Excel audit report.`;
  } else if (wantsExcel) {
    deterministicReply = `I have prepared your Chartered Accountant Excel Workbook (.xlsx) across 5 sheets (P&L & 18% GST Summary, Student Fee Ledger, Staff Payroll, Class Recovery, and Payment Receipts Trail). Summary: Recognized Base Revenue ${formatINR(report.profitAndLoss.realizedRevenueExclGst)}, 18% Output GST ${formatINR(report.gstAnalysis.collected.gstAmount)}, Gross Collections ${formatINR(report.gstAnalysis.collected.grossWithGst)}, Unpaid Dues ${formatINR(report.overview.unpaidAmount)}, and Net Realized ${report.profitAndLoss.realizedNetProfit >= 0 ? 'Profit' : 'Deficit'} ${formatINR(report.profitAndLoss.realizedNetProfit)}. Click Download Excel Report (.xlsx) below.`;
  } else {
    deterministicReply = `CA Audit (${gstMode === 'inclusive' ? '18% GST Inclusive' : '+18% GST Exclusive'}): Collected ${formatINR(report.overview.paidAmount)} (${report.overview.collectionRatePct}% recovery) with ${formatINR(report.overview.unpaidAmount)} unpaid across ${report.overview.partialAccounts + report.overview.unpaidAccounts} accounts. Output GST @ 18% stands at ${formatINR(report.gstAnalysis.collected.gstAmount)} (9% CGST ${formatINR(report.gstAnalysis.collected.cgst)} + 9% SGST ${formatINR(report.gstAnalysis.collected.sgst)}), making Gross Collections Incl. GST ${formatINR(report.gstAnalysis.collected.grossWithGst)}. Against Payroll Disbursed of ${formatINR(report.payrollSummary.payrollDisbursed)} (Budget ${formatINR(report.payrollSummary.payrollTotalBudget)}), Realized Net ${report.profitAndLoss.realizedNetProfit >= 0 ? 'Profit' : 'Deficit'} is ${formatINR(report.profitAndLoss.realizedNetProfit)} (${report.profitAndLoss.realizedMarginPct}% margin).`;
  }

  // Optional personalized LLM synthesis using exact live ledger metrics
  const compactContext = {
    filters: report.filters,
    overview: report.overview,
    gstAnalysis: report.gstAnalysis,
    payrollSummary: {
      ...report.payrollSummary,
      roleWisePayroll: report.payrollSummary.roleWisePayroll,
    },
    profitAndLoss: report.profitAndLoss,
    paymentModes: report.paymentModes,
    topUnpaid: report.pendingReceivables.slice(0, 8),
    advisories: report.advisories,
    excelReportAvailable: wantsExcel,
  };

  const llm = await callLLM({
    systemPrompt: `You are MasterX CA, the personal Chartered Accountant AI for TheVisarg International Academy, Panchmari (${actor?.name || 'Admin'}, role: ${actor?.role || 'Management'}). Use ONLY the verified numbers from the Live School Data Context. Explain clearly with Indian Rupee formatting (₹), 18% GST breakdown (9% CGST + 9% SGST), paid vs unpaid receivables, payroll expenses, and net profit/surplus. Keep responses sharp, advisory, and plain text without markdown asterisks (**). If the user asked for an Excel report, confirm the Excel (.xlsx) workbook is ready to download below.`,
    userMessage: text,
    contextData: compactContext,
    temperature: 0.2,
  });

  const finalReply = llm.usedExternalLLM && llm.text
    ? llm.text.replace(/\*\*/g, '').trim()
    : deterministicReply;

  return {
    reply: finalReply,
    toolUsed: wantsExcel ? 'caGenerateExcelReport' : 'caFinancialAudit',
    structuredData,
    reportSummary: report,
  };
}

module.exports = {
  computeCAFinancialReport,
  generateCAExcelBuffer,
  askCAAdvisor,
};
