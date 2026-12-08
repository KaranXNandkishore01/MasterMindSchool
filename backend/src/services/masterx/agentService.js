const crypto = require('crypto');
const AgentConversation = require('../../models/AgentConversation');
const { callLLM } = require('./llmProvider');
const tools = require('./tools');
const { askCAAdvisor } = require('./caService');

// Short-lived in-memory confirmation store for high-risk operations (expires in 5 minutes)
const pendingConfirmations = new Map();

function createConfirmationToken(payload) {
  const token = crypto.randomBytes(16).toString('hex');
  pendingConfirmations.set(token, {
    ...payload,
    expiresAt: Date.now() + 5 * 60 * 1000,
  });
  return token;
}

function consumeConfirmationToken(token, actorId) {
  const entry = pendingConfirmations.get(token);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    pendingConfirmations.delete(token);
    return null;
  }
  if (String(entry.actorId) !== String(actorId)) {
    return null;
  }
  pendingConfirmations.delete(token);
  return entry;
}

function sanitizeLLMReply(rawText = '') {
  const trimmed = String(rawText || '').replace(/```(?:json)?/gi, '').replace(/```/g, '').replace(/\*\*/g, '').trim();
  if (!trimmed) return '';

  // Prevent raw MongoDB / JSON document dumps from reaching users
  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
    try {
      const parsed = JSON.parse(trimmed);
      const formatObj = (obj) => {
        if (!obj || typeof obj !== 'object') return String(obj ?? '');
        const title = obj.title || obj.subject || '';
        const content = obj.content || obj.message || obj.description || obj.summary || '';
        const dateVal = obj.date || obj.startDate;
        const formattedDate = dateVal
          ? new Date(dateVal).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
          : '';
        if (title || content) {
          return [
            title ? `${title}${formattedDate ? ` (${formattedDate})` : ''}` : '',
            content,
          ]
            .filter(Boolean)
            .join('\n\n');
        }
        return Object.entries(obj)
          .filter(([k]) => !['_id', '__v', 'createdAt', 'updatedAt', 'isActive'].includes(k))
          .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`)
          .join('\n');
      };

      if (Array.isArray(parsed)) {
        return parsed.map(formatObj).filter(Boolean).join('\n\n');
      }
      return formatObj(parsed);
    } catch {
      // Fall through if not strict JSON
    }
  }

  return trimmed;
}

function extractClass(text) {
  const match = text.match(/\b(?:class|grade|std)\s*(\d{1,2}|nursery|lkg|ukg)\b/i);
  if (!match) return null;
  const val = match[1];
  if (/^\d+$/.test(val)) return `Class ${val}`;
  return val.toUpperCase();
}

function extractPersonIdentifier(text, keywordsToStrip = []) {
  let cleaned = String(text || '')
    .replace(
      /\b(?:please|masterx|show|find|get|prepare|generate|check|add|fine|are|there|in|of|for|to|at|the|is|was|were|have|has|who|with|about|what|which|whose|tell|me|my|his|her|their|him|them|this|that|record|records|attendance|fees|fee|payment|payments|ptm|report|profile|details?|scholar|number|no|id|marks|result|performance|remarks|archive|delete|remove|student|students|school|count|how|many|total|all|list|full|paid|unpaid|partial|pending|status|rs|inr)\b/gi,
      ' '
    )
    .replace(/₹|\b\d+\b/g, ' ')
    .replace(/[^\w\s-]/g, ' ');
  keywordsToStrip.forEach((kw) => {
    cleaned = cleaned.replace(new RegExp(`\\b${kw}\\b`, 'gi'), ' ');
  });
  cleaned = cleaned.replace(/\s+/g, ' ').trim();
  const scholarMatch = text.match(/\b(MMPS[-/]?[A-Z0-9-]+|[A-Z]{2,}\d{3,}|\d{4,8})\b/i);
  if (scholarMatch && /\d/.test(scholarMatch[1])) return scholarMatch[1];
  return cleaned || null;
}

const PUBLIC_SCHOOL_PROFILE = {
  schoolName: 'Master Mind Public Hr. Sec. School',
  shortName: 'Master Mind School',
  affiliation: 'MPBSE Affiliated (Nursery to Class XII — Science, Commerce & Humanities)',
  location: 'Khedapati Mata Mandir Jamada Road, Hathwas, Pipariya, Dist. Narmadapuram (M.P.) 461775',
  officeHours: 'Monday to Saturday, 08:00 AM - 05:00 PM',
  phone: '+91 82694 20850',
  email: 'mastermindschoolpipariya@gmail.com',
  leadership: {
    director: 'Mr. Lochan Sagar Prajapati',
    principal: 'Mrs. Anita Prajapati',
  },
  facilities: [
    'Air-Conditioned Smart Classrooms with Interactive Digital Boards',
    'Modern Computer Science & IT Laboratory',
    'Dedicated Physics, Chemistry & Biology Laboratories',
    'Well-Cataloged Quiet Knowledge Library',
    'Expansive Sports Complex (Cricket, Football, Basketball, Badminton & Athletics)',
    'Art & Creativity Studio for Visual & Performing Arts',
    'GPS-Enabled Campus Bus Transport Across Pipariya & Nearby Routes',
    'Hygienic Vegetarian Cafeteria',
  ],
  admissions: 'Admissions open for Session 2026–27 (Nursery to Class XII). Merit scholarships & sibling concessions available. Parents can book an Admission Appointment directly on the Admissions page.',
};

function isSensitivePublicQuery(lower) {
  return /\b(?:accounts?|payments?|transactions?|receipts?|utr|upi|ifsc|cheque|bank\s*(?:account|details?|number)?|ledger|revenue|income|expense|collection|collected|disburse|fee\s*(?:due|paid|unpaid|balance|collection|record|student|status|history|payment|account)|pending\s*fees?|unpaid|full\s*paid|partial\s*paid|dues?|paid\s*amount|student\s*ids?|scholar\s*(?:no|number|ids?)|roll\s*(?:no|number|ids?)|admission\s*(?:no|number|id)|aadhaa?r|pan\s*card|gstin|student\s*(?:list|directory|count|record|detail|details|name|attendance|fee|fees|marks|profile|info|information)|how\s*many\s*students|how\s*many\s*staff|find\s*student|search\s*student|parent\s*phone|guardian\s*(?:phone|email|details?)|salary|salaries|payroll|payslip|selfie|staff\s*(?:list|directory|salary|attendance|phone|contact)|employee\s*id|appointment\s*(?:list|who|count|booked|details?)|job\s*applicants?|resumes?|candidates?\s*(?:list|applied|details?)|audit\s*logs?|gst|cgst|sgst|profit|p&l|balance\s*sheet|financial\s*report|inquiries?\s*(?:list|details?)|impose\s*fine|archive\s*student|password|jwt|token|api\s*key|database|mongo)\b/i.test(lower);
}

function hasForbiddenPublicLeak(text) {
  return /_id|__v|scholar\s*no|student\s*id|roll\s*no|salary|dueAmount|paidAmount|parentPhone|aadhaar|ifsc|\butr\b|\bupi\b|bank\s*account|receipt\s*#|₹\s*\d{3,}/i.test(String(text || ''));
}

async function resolveRecentStudentFromHistory({ sessionId, actorId, actor }) {
  try {
    const conv = await AgentConversation.findOne({ sessionId, userId: actorId }).lean();
    const recentMsgs = (conv?.messages || []).slice(-8).reverse();
    for (const m of recentMsgs) {
      if (m.structuredData?.student?.scholarNo) return m.structuredData.student.scholarNo;
      if (Array.isArray(m.structuredData?.rows) && m.structuredData.rows.length === 1 && m.structuredData.rows[0]?.[0]) {
        const candidateId = String(m.structuredData.rows[0][0]);
        if (candidateId.length >= 4) return candidateId;
      }
      const idMatch = String(m.content || '').match(/\b(MMPS[-/]?[A-Z0-9-]+|[A-Z]{2,}\d{3,})\b/);
      if (idMatch?.[1]) return idMatch[1];
      const nameCandidate = extractPersonIdentifier(String(m.content || ''), ['added', 'student', 'karan']);
      if (nameCandidate && nameCandidate.length >= 3) {
        const res = await tools.searchStudent({ query: nameCandidate, actor }).catch(() => null);
        if (res?.students?.length === 1) return res.students[0].scholarNo;
      }
    }
    // Single-student convenience if there is literally 1 active student in the school
    if (actor.role !== 'Student') {
      const all = await tools.searchStudent({ query: '', actor });
      if (all.count === 1 && all.students?.[0]?.scholarNo) {
        return all.students[0].scholarNo;
      }
    }
  } catch {
    // Non-fatal
  }
  return null;
}

async function handlePublicGuestChat({ text, lower, currentPath }) {
  if (isSensitivePublicQuery(lower)) {
    return {
      reply:
        'For institutional and student privacy, I cannot share sensitive information such as school accounts, payment records, fee balances, Student IDs / Scholar Numbers, staff salaries, appointments, or applicant details in public interactions. Authorised users may sign in to the school portal. On the public website, I can happily help with upcoming Academic Calendar events, official school notices, campus facilities, and Session 2026–27 admissions!',
      toolUsed: 'publicPrivacyGuard',
      structuredData: null,
      pendingConfirmation: null,
    };
  }

  const pub = await tools.getSchoolPublicInfo();
  let reply = '';
  let structuredData = null;

  const llm = await callLLM({
    systemPrompt: `You are MasterX (never claim to be ChatGPT or OpenAI), the warm, welcoming Public Ambassador for Master Mind Public Hr. Sec. School, Pipariya (M.P.), India.
Rules you MUST follow strictly:
1. On the public website, ONLY discuss:
   - Upcoming Academic Calendar events and official school notices/circulars from the live context provided.
   - General conversation promoting Master Mind Public School's strengths, Smart Classrooms, Labs, Library, Sports Complex, Art Studio, GPS Bus Transport, Hygienic Cafeteria, MPBSE Nursery-to-Class XII academics, and Session 2026-27 Admission Appointments.
2. NEVER reveal, discuss, or fabricate any sensitive/private information: school accounts, fee payments, receipts, bank details, student names, student counts, Student IDs / scholar numbers / roll numbers, parent phone numbers, fee balances, staff salaries, employee lists, submitted appointments, job applicants, or internal database IDs (_id, __v, createdAt). If asked for sensitive or private data, politely decline and redirect to campus facilities, admissions, or events.
3. Write in clean, natural plain text without raw JSON, curly braces, or markdown asterisks. Current page: ${currentPath}.`,
    userMessage: text,
    contextData: {
      schoolProfile: PUBLIC_SCHOOL_PROFILE,
      officialNotices: pub.announcements,
      academicCalendarEvents: pub.upcomingEvents,
    },
  });

  const cleanExternal = llm.usedExternalLLM && llm.text ? sanitizeLLMReply(llm.text) : '';
  const hasForbiddenEcho = hasForbiddenPublicLeak(cleanExternal);

  if (cleanExternal && !hasForbiddenEcho) {
    reply = cleanExternal;
  } else if (/notice|announcement|circular|news/i.test(lower)) {
    structuredData = {
      type: 'table',
      title: 'Official School Notices & Announcements',
      columns: ['Date', 'Title', 'Details'],
      rows: pub.announcements.map((a) => [a.date || 'Latest', a.title, a.content]),
    };
    reply = pub.announcements.length > 0
      ? `Here are the ${pub.announcements.length} official notice(s) currently live on the Master Mind Public School noticeboard.`
      : 'There are currently no new notices posted on the noticeboard. Check back soon or explore our upcoming academic calendar and campus facilities.';
  } else if (/calendar|event|holiday|exam|schedule|vacation|ptm/i.test(lower)) {
    structuredData = {
      type: 'table',
      title: 'Academic Calendar & Upcoming Events',
      columns: ['Date', 'Event', 'Category'],
      rows: pub.upcomingEvents.map((e) => [e.date, e.title, e.category]),
    };
    reply = pub.upcomingEvents.length > 0
      ? `Master Mind Public School has ${pub.upcomingEvents.length} upcoming event(s) on the Academic Calendar. Stay tuned to our official noticeboard for circulars and holiday schedules.`
      : 'Upcoming academic events, examinations, and holiday schedules are regularly published through our official noticeboard and Academic Calendar. Feel free to explore our facilities or Admissions for Session 2026–27.';
  } else if (/facilit|lab|library|sport|transport|bus|cafeteria|classroom|computer|art|campus|why|feature|highlight/i.test(lower)) {
    reply =
      'Master Mind Public Hr. Sec. School, Pipariya offers an inspiring campus designed for balanced academic and personal growth:\n\n' +
      '• Air-conditioned Digital Smart Classrooms & Modern Computer Lab\n' +
      '• Dedicated Physics, Chemistry & Biology Science Labs\n' +
      '• Comprehensive Quiet Library & Art Studio\n' +
      '• Expansive Sports Complex (Cricket, Football, Basketball, Badminton & Athletics)\n' +
      '• GPS-Enabled School Bus Transport & Hygienic Vegetarian Cafeteria\n\n' +
      'You can explore our campus photos on the Facilities page or book a visit on the Admissions page.';
  } else if (/admission|enroll|classes|apply|visit/i.test(lower)) {
    reply =
      'Admissions for Academic Session 2026–27 are now open at Master Mind Public Hr. Sec. School from Nursery to Class XII (Science, Commerce & Humanities, MPBSE Affiliated), with merit scholarships and sibling concessions available. You can book a campus visit directly using our Admission Appointment form on the Admissions page.';
  } else if (/director|principal|address|location|phone|contact|email|timing|hours/i.test(lower)) {
    reply =
      'Master Mind Public Hr. Sec. School is guided by Director Mr. Lochan Sagar Prajapati and Principal Mrs. Anita Prajapati.\n' +
      'Campus Address: Khedapati Mata Mandir Jamada Road, Hathwas, Pipariya (M.P.) 461775\n' +
      'Office Hours: Monday to Saturday, 08:00 AM - 05:00 PM | Phone: +91 82694 20850 | Email: mastermindschoolpipariya@gmail.com.';
  } else {
    reply =
      'Welcome to Master Mind Public Hr. Sec. School, Pipariya (MPBSE Affiliated, Nursery to Class XII). Ask me about our upcoming Academic Calendar events, official school notices, smart classrooms, labs, sports complex, GPS transport, or Admissions for Session 2026–27!';
  }

  return {
    reply,
    toolUsed: 'getSchoolPublicInfo',
    structuredData,
    pendingConfirmation: null,
  };
}

async function processChat({ message, sessionId, actor, currentPath = '/' }) {
  const text = String(message || '').trim();
  const lower = text.toLowerCase();
  const role = actor?.role || 'Guest';
  const actorId = String(actor?.userId || actor?._id || 'guest');

  let reply = '';
  let toolUsed = 'none';
  let structuredData = null;
  let pendingConfirmation = null;

  try {
    // STRICT PUBLIC PROFILE FIREWALL (Guest visitors only get Academic Calendar, Notices & School Promotion)
    if (role === 'Guest') {
      const publicResult = await handlePublicGuestChat({ text, lower, currentPath });
      reply = publicResult.reply;
      toolUsed = publicResult.toolUsed;
      structuredData = publicResult.structuredData;
      pendingConfirmation = null;
    }
    // 1. HIGH-RISK: Add Fine to Student (requires confirmation)
    else if (/(add|impose|charge).*(fine)|fine.*(to|on)\b/i.test(lower)) {
      tools.assertRole(actor, ['Management', 'Admin', 'Accountant']);
      const amountMatch = text.match(/(?:₹|rs\.?|inr)?\s*(\d{2,6})/i);
      const amount = amountMatch ? Number(amountMatch[1]) : null;
      const identifier = extractPersonIdentifier(text);

      if (!amount || !identifier) {
        reply = 'Please specify both the student name (or scholar number) and the fine amount in ₹. Example: "Add a fine of ₹100 to Rahul Sharma."';
      } else {
        const lookup = await tools.searchStudent({ query: identifier, actor });
        if (lookup.count === 0) {
          reply = `No active student found matching "${identifier}". Please verify the name or scholar number.`;
        } else if (lookup.count > 1) {
          structuredData = { type: 'table', title: 'Multiple Students Matched — Please Specify Scholar No.', columns: ['Scholar No', 'Name', 'Class', 'Father'], rows: lookup.students.map((s) => [s.scholarNo, `${s.firstName} ${s.lastName}`, `${s.class}-${s.section}`, s.fatherName]) };
          reply = `I found ${lookup.count} students matching "${identifier}". Please confirm using the exact Scholar Number.`;
        } else {
          const st = lookup.students[0];
          const token = createConfirmationToken({
            actorId,
            action: 'ADD_STUDENT_FINE',
            params: { identifier: st.scholarNo, amount, reason: `Fine added via MasterX by ${actor?.name || role}` },
          });
          toolUsed = 'addStudentFine (Pending Confirmation)';
          pendingConfirmation = {
            token,
            action: 'ADD_STUDENT_FINE',
            title: `Confirm Fine of ₹${amount}`,
            description: `You are about to add a fine of ₹${amount} to ${st.firstName} ${st.lastName} (${st.scholarNo}, ${st.class}-${st.section}). This will update their fee balance and record an audit entry.`,
            riskLevel: 'high',
          };
          reply = `I found ${st.firstName} ${st.lastName} (${st.scholarNo}, ${st.class}-${st.section}). Please confirm below before I apply the ₹${amount} fine.`;
        }
      }
    }

    // 2. HIGH-RISK: Archive / Delete Student (Multi-step confirmation, soft-archive only)
    else if (/(archive|remove|delete|withdraw)\s+(student|record)/i.test(lower)) {
      tools.assertRole(actor, ['Management', 'Admin']);
      const identifier = extractPersonIdentifier(text, ['withdraw']);
      if (!identifier) {
        reply = 'Please provide the exact Scholar Number or full name of the student you wish to archive.';
      } else {
        const lookup = await tools.searchStudent({ query: identifier, actor });
        if (lookup.count === 0) {
          reply = `No student record found matching "${identifier}".`;
        } else if (lookup.count > 1) {
          structuredData = { type: 'table', title: 'Ambiguous Match — Select Exact Scholar No.', columns: ['Scholar No', 'Name', 'Class'], rows: lookup.students.map((s) => [s.scholarNo, `${s.firstName} ${s.lastName}`, `${s.class}-${s.section}`]) };
          reply = 'Permanent/archival actions cannot run on ambiguous names. Please specify the exact Scholar Number.';
        } else {
          const st = lookup.students[0];
          const token = createConfirmationToken({
            actorId,
            action: 'ARCHIVE_STUDENT',
            params: { identifier: st.scholarNo, reason: 'Archived with administrator confirmation via MasterX' },
          });
          toolUsed = 'archiveStudent (Pending Confirmation)';
          pendingConfirmation = {
            token,
            action: 'ARCHIVE_STUDENT',
            title: `Confirm Student Archival: ${st.firstName} ${st.lastName}`,
            description: `This will mark ${st.firstName} ${st.lastName} (${st.scholarNo}, ${st.class}-${st.section}) as Withdrawn/Archived while preserving historical records for audit & recovery.`,
            riskLevel: 'critical',
          };
          reply = `I located ${st.firstName} ${st.lastName} (${st.scholarNo}). Because archiving a student affects active enrollment, please review and confirm explicitly.`;
        }
      }
    }

    // 2B. CHARTERED ACCOUNTANT (CA) FINANCIAL, 18% GST, PROFIT/LOSS & EXCEL REPORT
    else if (
      /(chartered\s*accountant|\bca\b|18\s*%|gst|cgst|sgst|profit|p&l|surplus|margin|balance\s*sheet|financial\s*(audit|report|summary|analy)|paid.*unpaid|unpaid.*paid|excel|xlsx|export.*(fee|account|gst|report))/i.test(lower)
    ) {
      tools.assertRole(actor, ['Management', 'Admin', 'Accountant']);
      const className = extractClass(text) || 'All';
      const gstMode = /inclusive/i.test(lower) ? 'inclusive' : 'exclusive';
      const caResult = await askCAAdvisor({ message: text, actor, className, monthYear: '2026-11', gstMode });
      toolUsed = caResult.toolUsed;
      structuredData = caResult.structuredData;
      reply = caResult.reply;
    }

    // 3. PTM Report Preparation
    else if (/\bptm\b|parent[- ]teacher/i.test(lower)) {
      tools.assertRole(actor, ['Management', 'Admin', 'Teacher']);
      const identifier = extractPersonIdentifier(text, ['prepare', 'ptm', 'report']);
      if (!identifier) {
        reply = 'Please specify the student name or Scholar Number to prepare a PTM report. Example: "Prepare the PTM report for Rahul Sharma."';
      } else {
        const data = await tools.generatePTMReportData({ identifier, actor });
        if (data.ambiguous) {
          structuredData = { type: 'table', title: 'Select Student for PTM Report', columns: ['Scholar No', 'Name', 'Class'], rows: data.candidates.map((s) => [s.scholarNo, `${s.firstName} ${s.lastName}`, `${s.class}-${s.section}`]) };
          reply = `Multiple students matched "${identifier}". Please provide the exact Scholar Number.`;
        } else {
          toolUsed = 'generatePTMReportData';
          structuredData = data;
          reply = `Prepared the PTM dossier for ${data.student.name} (${data.student.scholarNo}, ${data.student.class}-${data.student.section}). Attendance: ${data.attendance.attendancePercentage}% (${data.attendance.presentDays}/${data.attendance.totalWorkingDays} days). Syllabus completion: ${data.syllabusCompletionPercentage}%.`;
        }
      }
    }

    // 4. Low Attendance Query ("attendance below 75%" / "absent more than")
    else if (/attendance.*below|below\s*\d+%|absent.*more\s*than|frequently\s*absent|eligible.*exam/i.test(lower)) {
      tools.assertRole(actor, ['Management', 'Admin', 'Teacher']);
      const pctMatch = text.match(/(\d{1,3})\s*%/);
      const threshold = pctMatch ? Number(pctMatch[1]) : 75;
      const className = extractClass(text);
      const res = await tools.getLowAttendanceStudents({ threshold, className, actor });
      toolUsed = 'getLowAttendanceStudents';
      if (res.count === 0) {
        reply = `All active students${className ? ` in ${className}` : ''} currently have attendance at or above ${threshold}%.`;
      } else {
        structuredData = {
          type: 'table',
          title: `Students Below ${threshold}% Attendance${className ? ` (${className})` : ''}`,
          columns: ['Scholar No', 'Name', 'Class', 'Present', 'Absent', 'Attendance %'],
          rows: res.students.map((s) => [s.scholarNo, s.name, s.class, s.presentDays, s.absentDays, `${s.attendancePercentage}%`]),
        };
        reply = `Found ${res.count} student(s) with attendance below ${threshold}%${className ? ` in ${className}` : ''}.`;
      }
    }

    // 5. Fee Status Breakdown & Counts (Paid / Unpaid / Partial / Pending Dues)
    else if (
      /(?:paid|unpaid|partial|pending|full\s*paid).*(?:count|how\s*many|students?|list|summary)|(?:how\s*many|count|total).*(?:paid|unpaid|partial|pending)\s*(?:fee|fees)|pending\s*fees?|fees?\s*(?:pending|due|unpaid|balance|summary|status)/i.test(lower)
    ) {
      if (role === 'Student' && actor?.scholarNo) {
        const res = await tools.getStudentFees({ identifier: actor.scholarNo, actor });
        toolUsed = 'getStudentFees';
        structuredData = res.feeRecord;
        reply = res.feeRecord
          ? `Your fee status: Total ₹${res.feeRecord.totalFee}, Paid ₹${res.feeRecord.paidAmount}, Pending Due ₹${res.feeRecord.dueAmount} (${res.feeRecord.status}).`
          : 'No fee record found for your scholar number.';
      } else {
        tools.assertRole(actor, ['Management', 'Admin', 'Accountant']);
        const className = extractClass(text);
        let statusFilter = '';
        if (/\bfull\s*paid\b|\bpaid\s*(?:fee|students?|count)\b/i.test(lower) && !/unpaid|pending|due/i.test(lower)) {
          statusFilter = 'Paid';
        } else if (/\bpartial\b/i.test(lower)) {
          statusFilter = 'Partial';
        } else if (/unpaid|pending|due/i.test(lower)) {
          statusFilter = 'Unpaid';
        }
        const summary = await tools.getFeeCollectionSummary({ statusFilter, className, actor });
        toolUsed = 'getFeeCollectionSummary';
        structuredData = {
          type: 'table',
          title: `Live Fee Accounts${statusFilter ? ` — ${statusFilter}` : ''}${className ? ` (${className})` : ''}`,
          columns: ['Scholar No', 'Student', 'Class', 'Total (₹)', 'Paid (₹)', 'Due (₹)', 'Status'],
          rows: summary.records.map((r) => [
            r.scholarNo,
            r.studentName,
            `${r.class}-${r.section}`,
            `₹${Number(r.totalFee || 0).toLocaleString('en-IN')}`,
            `₹${Number(r.paidAmount || 0).toLocaleString('en-IN')}`,
            `₹${Number(r.dueAmount || 0).toLocaleString('en-IN')}`,
            r.status,
          ]),
        };
        reply =
          `Live Fee Summary${className ? ` (${className})` : ''}: Out of ${summary.totalAccounts} student fee account(s), ` +
          `${summary.paidCount} Full Paid, ${summary.partialCount} Partial, and ${summary.unpaidCount} Unpaid. ` +
          `Total Collected: ₹${summary.totalCollected.toLocaleString('en-IN')} | Total Pending Due: ₹${summary.totalPendingDue.toLocaleString('en-IN')}.`;
      }
    }

    // 6. Specific Student Profile / Student ID / Attendance / Fees / Marks (with Pronoun History Resolution)
    else if (/(attendance|profile|details?|scholar\s*(?:no|number|id)|student\s*id|fee|fees|payment|marks|result|performance|remarks)/i.test(lower) && !/staff|teacher|syllabus|notice|holiday/i.test(lower)) {
      let identifier = role === 'Student' && actor.scholarNo ? actor.scholarNo : extractPersonIdentifier(text);
      if (!identifier && role !== 'Student' && /\b(?:his|her|their|him|student|that)\b/i.test(lower)) {
        identifier = await resolveRecentStudentFromHistory({ sessionId, actorId, actor });
      }
      if (!identifier) {
        reply = 'Please mention the student name or Scholar Number (e.g., "Show me the profile or fees of Karan Prajapati").';
      } else if (/fee|fees|payment/i.test(lower)) {
        const res = await tools.getStudentFees({ identifier, actor });
        if (res.ambiguous) {
          structuredData = { type: 'table', title: 'Multiple Students Found', columns: ['Scholar No', 'Name', 'Class'], rows: res.candidates.map((s) => [s.scholarNo, `${s.firstName} ${s.lastName}`, `${s.class}-${s.section}`]) };
          reply = `I found multiple students matching "${identifier}". Please specify the Scholar Number.`;
        } else {
          toolUsed = 'getStudentFees';
          structuredData = res.feeRecord;
          reply = res.feeRecord
            ? `Fee summary for ${res.student.firstName} ${res.student.lastName} (${res.student.scholarNo}): Total ₹${res.feeRecord.totalFee}, Paid ₹${res.feeRecord.paidAmount}, Fine ₹${res.feeRecord.fine || 0}, Due ₹${res.feeRecord.dueAmount} (${res.feeRecord.status}).`
            : `No fee record has been generated yet for ${res.student.firstName} ${res.student.lastName}.`;
        }
      } else if (/profile|details?|scholar\s*(?:no|number|id)|student\s*id/i.test(lower)) {
        const res = await tools.getStudentProfile({ identifier, actor });
        if (res.ambiguous) {
          structuredData = { type: 'table', title: 'Multiple Students Matched', columns: ['Scholar No', 'Name', 'Class'], rows: res.candidates.map((s) => [s.scholarNo, `${s.firstName} ${s.lastName}`, `${s.class}-${s.section}`]) };
          reply = `Multiple students matched "${identifier}". Please select by Scholar Number.`;
        } else {
          const s = res.student;
          toolUsed = 'getStudentProfile';
          structuredData = {
            type: 'table',
            title: `Student Profile — ${s.firstName} ${s.lastName}`,
            columns: ['Field', 'Value'],
            rows: [
              ['Scholar / Student ID', s.scholarNo],
              ['Full Name', `${s.firstName} ${s.lastName}`],
              ['Class & Section', `${s.class} - ${s.section}`],
              ['Roll Number', s.rollNo || '—'],
              ['Guardian / Father', s.fatherName || '—'],
              ['Contact Phone', s.parentPhone || '—'],
              ['Status', s.status],
            ],
          };
          reply = `Student Profile: ${s.firstName} ${s.lastName} | Student ID (Scholar No): ${s.scholarNo} | Class: ${s.class}-${s.section} | Roll No: ${s.rollNo || '—'} | Status: ${s.status}.`;
        }
      } else if (/marks|result|performance|remarks/i.test(lower)) {
        const res = await tools.getStudentMarks({ identifier, actor });
        if (res.ambiguous) {
          structuredData = { type: 'table', title: 'Multiple Students Found', columns: ['Scholar No', 'Name', 'Class'], rows: res.candidates.map((s) => [s.scholarNo, `${s.firstName} ${s.lastName}`, `${s.class}-${s.section}`]) };
          reply = `Please specify the exact Scholar Number for "${identifier}".`;
        } else {
          toolUsed = 'getStudentMarks';
          structuredData = {
            type: 'table',
            title: `Academic Performance — ${res.student.firstName} ${res.student.lastName}`,
            columns: ['Exam', 'Subject', 'Score', 'Grade'],
            rows: res.examMarks.map((m) => [m.examName, m.subject, `${m.marksObtained}/${m.maxMarks}`, m.grade || '—']),
          };
          reply = `Retrieved ${res.examMarks.length} exam score(s), ${res.assignments.length} assignment(s), and ${res.remarks.length} teacher remark(s) for ${res.student.firstName} ${res.student.lastName}.`;
        }
      } else {
        const res = await tools.getStudentAttendance({ identifier, actor });
        if (res.ambiguous) {
          structuredData = { type: 'table', title: 'Multiple Students Found', columns: ['Scholar No', 'Name', 'Class'], rows: res.candidates.map((s) => [s.scholarNo, `${s.firstName} ${s.lastName}`, `${s.class}-${s.section}`]) };
          reply = `I found multiple students matching "${identifier}". Please provide the exact Scholar Number.`;
        } else {
          toolUsed = 'getStudentAttendance';
          structuredData = {
            type: 'table',
            title: `Attendance Summary — ${res.student.firstName} ${res.student.lastName} (${res.student.scholarNo})`,
            columns: ['Metric', 'Value'],
            rows: [
              ['Class & Section', `${res.student.class} - ${res.student.section}`],
              ['Total Working Days', res.totalWorkingDays],
              ['Present Days', res.presentDays],
              ['Absent Days', res.absentDays],
              ['Late / Leave', `${res.lateDays} Late / ${res.leaveDays} Leave`],
              ['Attendance %', `${res.attendancePercentage}%`],
            ],
          };
          reply = `${res.student.firstName} ${res.student.lastName} (${res.student.class}-${res.student.section}) has ${res.attendancePercentage}% attendance (${res.presentDays} present, ${res.absentDays} absent out of ${res.totalWorkingDays} working days).`;
        }
      }
    }

    // 7. Syllabus Progress
    else if (/syllabus/i.test(lower)) {
      tools.assertRole(actor, ['Management', 'Admin', 'Teacher', 'Student']);
      const className = extractClass(text);
      const res = await tools.getSyllabusProgress({ className, actor });
      toolUsed = 'getSyllabusProgress';
      structuredData = {
        type: 'table',
        title: `Syllabus Completion${className ? ` — ${className}` : ''} (Overall: ${res.overallPercentage}%)`,
        columns: ['Class', 'Subject', 'Chapter', 'Teacher', 'Progress'],
        rows: res.chapters.map((c) => [`${c.className}-${c.section}`, c.subject, c.chapterTitle, c.teacherName, `${c.completionPercentage}% (${c.completedTopics}/${c.totalTopics})`]),
      };
      reply = res.totalChapters > 0
        ? `Overall syllabus completion${className ? ` for ${className}` : ''} is ${res.overallPercentage}% across ${res.totalChapters} chapter(s).`
        : 'No syllabus chapters have been added yet. Teachers can add chapters and topics in the Teacher Desk → Syllabus Tracker.';
    }

    // 8. Staff Directory, Staff Selfie Attendance & Leaves
    else if (/\bstaff\b|\bteacher\b|\bdriver\b|\bemployee\b/i.test(lower)) {
      if (/attendance|punch|selfie|leave|half[- ]?day/i.test(lower)) {
        tools.assertRole(actor, ['Management', 'Admin']);
        const identifier = extractPersonIdentifier(text, ['staff', 'teacher', 'driver', 'employee', 'leave', 'half', 'day', 'punch', 'selfie', 'log', 'logs']);
        const res = await tools.getStaffAttendanceSummary({ identifier, actor });
        toolUsed = 'getStaffAttendanceSummary';
        structuredData = {
          type: 'table',
          title: `Staff Attendance & Leave Logs (${res.count} punch log(s))`,
          columns: ['Emp ID', 'Name', 'Date', 'Status', 'Check-In'],
          rows: res.attendanceLogs.slice(0, 20).map((l) => [
            l.employeeId,
            l.staffName || '—',
            l.date ? new Date(l.date).toLocaleDateString('en-IN') : '—',
            l.status,
            l.checkInTime ? new Date(l.checkInTime).toLocaleTimeString('en-IN') : '—',
          ]),
        };
        reply = `Retrieved ${res.count} recent staff attendance punch log(s) and ${res.leaves.length} leave record(s).`;
      } else {
        tools.assertRole(actor, ['Management', 'Admin', 'Accountant']);
        const isAll = /\b(?:how\s*many|total|count|all|list)\b/i.test(lower);
        const query = isAll ? '' : extractPersonIdentifier(text, ['list', 'all', 'show', 'staff', 'teacher', 'driver', 'employee']);
        const res = await tools.searchStaff({ query, actor });
        toolUsed = 'searchStaff';
        structuredData = {
          type: 'table',
          title: `Staff Directory (${res.count} matched)`,
          columns: ['Emp ID', 'Name', 'Role', 'Type', 'Phone', 'Status'],
          rows: res.staff.map((s) => [s.employeeId, s.fullName, s.role, s.employmentType, s.phone, s.status]),
        };
        reply = `Found ${res.count} staff record(s) in the school directory.`;
      }
    }

    // 8B. Audit Logs (Management / Admin)
    else if (/\baudit\s*logs?\b|\bactivity\s*logs?\b/i.test(lower)) {
      tools.assertRole(actor, ['Management', 'Admin']);
      const res = await tools.getRecentAuditLogs({ actor });
      toolUsed = 'getRecentAuditLogs';
      structuredData = {
        type: 'table',
        title: `Recent MasterX Audit Logs (${res.count})`,
        columns: ['Date/Time', 'Actor', 'Role', 'Action', 'Module', 'Target'],
        rows: res.logs.map((l) => [l.date, l.actorName, l.actorRole, l.action, l.module, l.targetLabel]),
      };
      reply = `Retrieved the latest ${res.count} audit trail event(s).`;
    }

    // 9. Inquiries
    else if (/inquir|enquiry|messages|helpdesk/i.test(lower)) {
      tools.assertRole(actor, ['Management', 'Admin']);
      const res = await tools.getInquiriesTool({ actor });
      toolUsed = 'getInquiriesTool';
      structuredData = {
        type: 'table',
        title: `Recent Parent & Admission Inquiries (${res.count})`,
        columns: ['Name', 'Category', 'Phone', 'Subject', 'Status'],
        rows: res.inquiries.slice(0, 15).map((m) => [m.name, m.category || 'General', m.phone, m.subject || 'Inquiry', m.status || 'New']),
      };
      reply = `Retrieved ${res.count} recent website inquiry record(s).`;
    }

    // 9B. Admission Appointments & Job Applications (Admin / Management)
    else if (/\b(?:appointment|appointments|job\s*application|job\s*applications|applicants?|candidates?)\b/i.test(lower)) {
      tools.assertRole(actor, ['Management', 'Admin']);
      if (/job|applicant|candidate|resume/i.test(lower)) {
        const res = await tools.getJobApplicationsSummary({ actor });
        toolUsed = 'getJobApplicationsSummary';
        structuredData = {
          type: 'table',
          title: `Live Job Applications (${res.count} total, ${res.newCount} New)`,
          columns: ['App ID', 'Candidate', 'Job Role', 'Phone', 'Status'],
          rows: res.applications.slice(0, 20).map((a) => [a.applicationId || '—', a.name, a.jobRole, a.phone, a.status]),
        };
        reply = `There are currently ${res.count} job application(s) in the system (${res.newCount} New). View resumes in Administration → Appointments & Apps.`;
      } else {
        const res = await tools.getAppointmentsSummary({ actor });
        toolUsed = 'getAppointmentsSummary';
        structuredData = {
          type: 'table',
          title: `Admission Appointments (${res.count} total, ${res.pendingCount} Pending)`,
          columns: ['Ref ID', 'Student', 'Guardian', 'Phone', 'Visit Date', 'Status'],
          rows: res.appointments.slice(0, 20).map((a) => [a.referenceId || '—', a.studentName, a.guardianName, a.phone, a.appointmentDate, a.status]),
        };
        reply = `There are currently ${res.count} admission appointment(s) scheduled (${res.pendingCount} Pending).`;
      }
    }

    // 10. Student Directory / Class List / Total Student Count
    else if (/(?:list|show|search|find|how\s*many|total|count)\b.*\bstudents?\b|\bstudents?\s*(?:count|total|list|directory)\b/i.test(lower)) {
      tools.assertRole(actor, ['Management', 'Admin', 'Teacher', 'Accountant']);
      const className = extractClass(text);
      const isCountOrAllQuery = /\b(?:how\s*many|total|count|all)\b/i.test(lower);
      const query = className || isCountOrAllQuery
        ? ''
        : extractPersonIdentifier(text, ['list', 'show', 'all', 'how', 'many', 'total', 'count', 'students', 'student', 'are', 'there', 'in', 'school']);
      const res = await tools.searchStudent({ className, query, actor });
      toolUsed = 'searchStudent';
      structuredData = {
        type: 'table',
        title: `Student Directory${className ? ` (${className})` : ''} — ${res.count} total`,
        columns: ['Scholar No', 'Roll', 'Name', 'Class', 'Father', 'Phone'],
        rows: res.students.map((s) => [s.scholarNo, s.rollNo, `${s.firstName} ${s.lastName}`, `${s.class}-${s.section}`, s.fatherName, s.parentPhone || '—']),
      };
      reply = `There ${res.count === 1 ? 'is' : 'are'} ${res.count} active student record(s)${className ? ` in ${className}` : ''} in the live school database.`;
    }

    // 10B. Create / Publish Official Announcement or Notice (Requires Confirmation)
    else if (
      /\b(?:create|post|publish|add|issue|draft|make)\b.*\b(?:notice|announcement|circular)\b/i.test(lower)
    ) {
      tools.assertRole(actor, ['Management', 'Admin']);
      let title = text
        .replace(/^(?:please\s+)?(?:create|post|publish|add|issue|draft|make)\s+(?:a\s+|an\s+|new\s+)?(?:school\s+)?(?:notice|announcement|circular)\s*(?:about|for|on|:)?\s*/i, '')
        .trim();
      let content = title;

      const llm = await callLLM({
        systemPrompt:
          'You draft concise, formal school notices for Master Mind Public Hr. Sec. School, Pipariya. Return EXACTLY two lines:\nLine 1: TITLE: <short crisp notice title>\nLine 2: CONTENT: <clear 2-sentence notice body for students and parents>\nDo not output JSON, curly braces, database fields, or markdown asterisks.',
        userMessage: text,
      });

      if (llm.usedExternalLLM && llm.text) {
        const tMatch = llm.text.match(/TITLE:\s*(.+)/i);
        const cMatch = llm.text.match(/CONTENT:\s*([\s\S]+)/i);
        if (tMatch?.[1]) title = tMatch[1].trim();
        if (cMatch?.[1]) content = cMatch[1].trim();
      }

      if (!title) {
        reply = 'Please tell me the subject and details of the notice you want to publish. Example: "Post a notice: Sankranti holidays from 14th to 16th January."';
      } else {
        const shortTitle = title.length > 72 ? `${title.slice(0, 69).trim()}...` : title;
        const noticeBody = content.startsWith('Notice:') ? content : `Notice: ${content}`;
        const token = createConfirmationToken({
          actorId,
          action: 'CREATE_ANNOUNCEMENT',
          params: { title: shortTitle, content: noticeBody },
        });
        toolUsed = 'createAnnouncement (Pending Confirmation)';
        pendingConfirmation = {
          token,
          action: 'CREATE_ANNOUNCEMENT',
          title: `Publish Notice: ${shortTitle}`,
          description: noticeBody,
          riskLevel: 'medium',
        };
        reply = `I have drafted the notice below. Click "Confirm & Execute" to publish it to the live school noticeboard.\n\nTitle: ${shortTitle}\n${noticeBody}`;
      }
    }

    // 11. Authenticated General & Realtime Snapshot Q&A
    else {
      const snapshot = await tools.getRealtimeSchoolSnapshot({ actor });
      toolUsed = 'getRealtimeSchoolSnapshot';

      // Optionally enhance general Q&A with configured LLM provider using live database snapshot
      const llm = await callLLM({
        systemPrompt: `You are MasterX (never say you are ChatGPT or OpenAI), the enterprise ERP assistant for Master Mind Public Hr. Sec. School, Pipariya (M.P.), India. Answer accurately using ONLY the live real-time database snapshot provided in Context Data. Quote exact live counts strictly from Context Data, never invent students or claim actions succeeded unless a confirmation tool ran, and NEVER output raw JSON, curly braces, MongoDB fields (_id, __v, createdAt), or markdown asterisks. Current page: ${currentPath}, User role: ${role}.`,
        userMessage: text,
        contextData: snapshot,
      });

      if (llm.usedExternalLLM && llm.text) {
        reply = sanitizeLLMReply(llm.text);
      } else if (/notice|announcement|news/i.test(lower)) {
        structuredData = {
          type: 'table',
          title: 'Active School Notices',
          columns: ['Date', 'Title', 'Details'],
          rows: snapshot.announcements.map((a) => [a.date, a.title, a.content]),
        };
        reply = `Here are the ${snapshot.announcements.length} latest official notices on the school noticeboard.`;
      } else if (/holiday|calendar|event|exam|schedule/i.test(lower)) {
        structuredData = {
          type: 'table',
          title: 'Upcoming Academic Calendar Events',
          columns: ['Date', 'Event', 'Category'],
          rows: snapshot.upcomingEvents.map((e) => [e.date, e.title, e.category]),
        };
        reply = snapshot.upcomingEvents.length > 0
          ? `There are ${snapshot.upcomingEvents.length} upcoming event(s) on the Academic Calendar.`
          : 'No upcoming events are currently scheduled on the Academic Calendar. Administrators can add holidays, exams, and PTMs in the Calendar module.';
      } else if (snapshot.students) {
        reply =
          `Live ERP Status (${role}): ${snapshot.students.activeCount} active student(s), ` +
          `${snapshot.staff?.activeCount ?? 0} active staff member(s), ` +
          `${snapshot.fees?.fullPaidStudentsCount ?? 0} full paid / ${snapshot.fees?.unpaidStudentsCount ?? 0} unpaid fee accounts. ` +
          `Ask me for student details, fee analytics, attendance, notices, appointments, or job applications.`;
      } else {
        reply = `Hello, I am MasterX, your school assistant. You are signed in as ${role}. Tell me what you would like to check or manage today.`;
      }
    }
  } catch (error) {
    if (String(error.message || '').startsWith('Authorization denied')) {
      reply = `${error.message} As ${role}, you can ask MasterX only for operations authorized for your role.`;
    } else {
      reply = error.message || 'Unable to process your request.';
    }
  }

  // Persist conversation history ONLY for authenticated sessions (never store shared Guest sessions)
  if (role !== 'Guest') {
    try {
      await AgentConversation.findOneAndUpdate(
        { sessionId, userId: actorId },
        {
          $set: { userRole: role, lastActiveAt: new Date() },
          $push: {
            messages: {
              $each: [
                { role: 'user', content: text, timestamp: new Date() },
                { role: 'assistant', content: reply, toolUsed, structuredData, pendingConfirmation, timestamp: new Date() },
              ],
              $slice: -40,
            },
          },
        },
        { upsert: true, returnDocument: 'after' }
      );
    } catch (err) {
      console.warn('[MasterX History Notice]:', err.message);
    }
  }

  return {
    reply,
    toolUsed,
    structuredData,
    pendingConfirmation,
  };
}

async function confirmHighRiskAction({ token, actor }) {
  const actorId = String(actor?.userId || actor?._id || 'guest');
  const pending = consumeConfirmationToken(token, actorId);
  if (!pending) {
    throw new Error('Confirmation expired or invalid. Please initiate the request again.');
  }

  if (pending.action === 'ADD_STUDENT_FINE') {
    const result = await tools.addStudentFine({ ...pending.params, actor });
    return {
      success: true,
      action: pending.action,
      message: `Verified & Completed: Fine of ₹${result.fineAdded} added to ${result.student.firstName} ${result.student.lastName} (${result.student.scholarNo}). New Due Amount: ₹${result.dueAmount.toLocaleString('en-IN')}. Action recorded in Audit Log.`,
      result,
    };
  }

  if (pending.action === 'ARCHIVE_STUDENT') {
    const result = await tools.archiveStudent({ ...pending.params, actor });
    return {
      success: true,
      action: pending.action,
      message: `Verified & Completed: Student ${result.student.firstName} ${result.student.lastName} (${result.student.scholarNo}) has been safely archived (Withdrawn) and logged in the Audit Log.`,
      result,
    };
  }

  if (pending.action === 'CREATE_ANNOUNCEMENT') {
    const result = await tools.createAnnouncementTool({ ...pending.params, actor });
    return {
      success: true,
      action: pending.action,
      message: `Verified & Published: Notice "${result.announcement.title}" is now live on the school noticeboard.`,
      result,
    };
  }

  throw new Error('Unsupported confirmation action.');
}

module.exports = {
  processChat,
  confirmHighRiskAction,
};
