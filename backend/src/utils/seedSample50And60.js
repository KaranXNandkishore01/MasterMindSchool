const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const Student = require('../models/Student');
const FeeRecord = require('../models/FeeRecord');
const Attendance = require('../models/Attendance');
const StudentPerformance = require('../models/StudentPerformance');
const Staff = require('../models/Staff');
const StaffAttendance = require('../models/StaffAttendance');
const StaffPayroll = require('../models/StaffPayroll');

const FIRST_NAMES_MALE = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Ayaan', 'Krishna', 'Ishaan',
  'Shaurya', 'Atharv', 'Advik', 'Pranav', 'Kabir', 'Rohan', 'Karan', 'Devansh', 'Yash', 'Harsh',
  'Manav', 'Nikhil', 'Aniket', 'Samarth', 'Lakshya',
];

const FIRST_NAMES_FEMALE = [
  'Ananya', 'Diya', 'Aadhya', 'Pari', 'Anika', 'Navya', 'Myra', 'Ira', 'Riya', 'Saanvi',
  'Kavya', 'Sneha', 'Priya', 'Nandini', 'Tanvi', 'shruti', 'Meera', 'Aarohi', 'Khushi', 'Muskan',
  'Neha', 'Pooja', 'Payal', 'Sakshi', 'Vanshika',
];

const LAST_NAMES = [
  'Sharma', 'Patel', 'Verma', 'Prajapati', 'Dubey', 'Tiwari', 'Sahu', 'Yadav', 'Chouhan', 'Rajput',
  'Mishra', 'Jain', 'Agrawal', 'Lodhi', 'Kurmi', 'Mehta', 'Malviya', 'Kushwaha', 'Solanki', 'Pandey',
];

const FATHER_NAMES = [
  'Ramesh', 'Suresh', 'Mahesh', 'Rajesh', 'Dinesh', 'Naresh', 'Mukesh', 'Kamlesh', 'Prakash', 'Ashok',
  'devendra', 'Harish', 'Santosh', 'Pawan', 'Manoj', 'Sanjay', 'Vijay', 'Ajay', 'Ravindra', 'Gopal',
];

const MOTHER_NAMES = [
  'Sunita', 'Anita', 'Kavita', 'Savita', 'Mamta', 'Seema', 'Meena', 'Rekha', 'Suman', 'Pooja',
  'Archana', 'Vandana', 'Neelam', 'Geeta', 'Babita', 'Sadhna', 'Kalpana', 'Nirmala', 'Ranjana', 'Usha',
];

const OCCUPATIONS = [
  'Agriculture & Farming', 'Government Service', 'Business Owner', 'Private Service',
  'School Teacher', 'Medical Practitioner', 'Civil Contractor', 'Banking Officer', 'Shopkeeper', 'Engineer',
];

const LOCALITIES = [
  'Hathwas', 'Station Road', 'Shobhapur Road', 'Mangalwara Bazar', 'Sandia Road',
  'Galla Mandi', 'Narmada Colony', 'Civil Lines', 'Subhash Ward', 'Nehru Ward',
];

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'O+', 'O-'];
const CATEGORIES = ['General', 'OBC', 'SC', 'ST', 'EWS'];
const CLASSES_LIST = [
  'Nursery', 'LKG', 'UKG',
  'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
  'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12',
];

const CLASS_FEES = {
  'Nursery': 18000, 'LKG': 18000, 'UKG': 18000,
  'Class 1': 20000, 'Class 2': 20000, 'Class 3': 22000, 'Class 4': 22000, 'Class 5': 24000,
  'Class 6': 26000, 'Class 7': 26000, 'Class 8': 28000, 'Class 9': 32000, 'Class 10': 34000,
  'Class 11': 38000, 'Class 12': 40000,
};

function cap(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
}

function getDobForClass(className, idx) {
  const baseAgeMap = {
    'Nursery': 4, 'LKG': 5, 'UKG': 6,
    'Class 1': 7, 'Class 2': 8, 'Class 3': 9, 'Class 4': 10, 'Class 5': 11,
    'Class 6': 12, 'Class 7': 13, 'Class 8': 14, 'Class 9': 15, 'Class 10': 16,
    'Class 11': 17, 'Class 12': 18,
  };
  const age = baseAgeMap[className] || 12;
  const year = 2026 - age;
  const month = (idx * 3) % 12;
  const day = ((idx * 7) % 27) + 1;
  return new Date(year, month, day);
}

async function seedSampleData() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI missing in backend/.env');
  }
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  console.log('Connected to MongoDB Atlas.');

  // =========================================================
  // 1. SEED 50 SAMPLE STUDENTS WITH FULL DETAILS
  // =========================================================
  const createdStudents = [];
  for (let i = 1; i <= 50; i++) {
    const scholarNo = `MMPS-2026-${String(100 + i).padStart(4, '0')}`; // MMPS-2026-0101 .. 0150
    const isFemale = i % 2 === 0;
    const firstName = cap(isFemale ? FIRST_NAMES_FEMALE[(i - 1) % FIRST_NAMES_FEMALE.length] : FIRST_NAMES_MALE[(i - 1) % FIRST_NAMES_MALE.length]);
    const lastName = LAST_NAMES[(i * 3) % LAST_NAMES.length];
    const className = CLASSES_LIST[(i - 1) % CLASSES_LIST.length];
    const section = ['A', 'B', 'C'][(i - 1) % 3];
    const rollNo = Math.ceil(i / CLASSES_LIST.length) + 10;
    const stream = ['Class 11', 'Class 12'].includes(className) ? (i % 2 === 0 ? 'Science' : 'Commerce') : 'None';
    const gender = isFemale ? 'Female' : 'Male';
    const fatherFirst = cap(FATHER_NAMES[(i * 5) % FATHER_NAMES.length]);
    const motherFirst = cap(MOTHER_NAMES[(i * 7) % MOTHER_NAMES.length]);
    const parentPhone = `9826${String(100000 + i * 137).slice(-6)}`;
    const emergencyPhone = `9425${String(200000 + i * 241).slice(-6)}`;
    const aadhaarNo = `${4120 + i} ${5510 + i} ${8200 + i}`;
    const locality = LOCALITIES[i % LOCALITIES.length];
    const address = `Ward No. ${(i % 18) + 1}, ${locality}, Pipariya, Dist. Narmadapuram (M.P.) - 461775`;

    const existing = await Student.findOne({ scholarNo });
    if (existing) {
      createdStudents.push(existing);
      continue;
    }

    const totalWorkingDays = 210;
    const daysPresent = i % 6 === 0 ? 132 : 175 + (i % 32); // some below 75% for realistic AI queries!

    const studentDoc = await Student.create({
      scholarNo,
      rollNo,
      firstName,
      lastName,
      class: className,
      section,
      stream,
      gender,
      dob: getDobForClass(className, i),
      bloodGroup: BLOOD_GROUPS[i % BLOOD_GROUPS.length],
      aadhaarNo,
      category: CATEGORIES[i % CATEGORIES.length],
      nationality: 'Indian',
      religion: i % 10 === 0 ? 'Jain' : 'Hindu',
      studentPhone: `8871${String(300000 + i * 193).slice(-6)}`,
      studentEmail: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@mmps.edu.in`,
      fatherName: `${fatherFirst} ${lastName}`,
      fatherOccupation: OCCUPATIONS[i % OCCUPATIONS.length],
      fatherPhone: parentPhone,
      fatherAadhaar: `${5120 + i} ${6210 + i} ${3100 + i}`,
      motherName: `${motherFirst} ${lastName}`,
      motherOccupation: i % 4 === 0 ? 'Government Teacher' : 'Homemaker',
      motherPhone: emergencyPhone,
      motherAadhaar: `${6120 + i} ${7210 + i} ${4100 + i}`,
      emergencyContact: emergencyPhone,
      emergencyRelation: 'Mother / Guardian',
      parentPhone,
      parentEmail: `${fatherFirst.toLowerCase()}.${lastName.toLowerCase()}${i}@gmail.com`,
      address,
      permanentAddress: address,
      isFresher: true,
      admissionDate: new Date(2026, 3, (i % 25) + 1),
      academicYear: '2026-2027',
      status: 'Active',
      totalWorkingDays,
      daysPresent,
      generalConduct: i % 7 === 0 ? 'Very Good' : 'Exemplary',
      duesClearedUpTo: i % 3 === 0 ? 'March 2027' : 'December 2026',
      promotionStatus: 'Studying in Current Session',
      remarks: 'Sample student profile with complete guardian and academic records.',
    });
    createdStudents.push(studentDoc);

    // FeeRecord for this student
    const totalFee = CLASS_FEES[className] || 24000;
    const discount = i % 5 === 0 ? 2000 : 0;
    const fine = i % 8 === 0 ? 250 : 0;
    const netPayable = totalFee - discount + fine;
    let paidAmount = 0;
    let status = 'Unpaid';
    const payments = [];

    if (i % 3 === 0) {
      paidAmount = netPayable;
      status = 'Paid';
      payments.push({
        receiptNo: `RCP-2026-${String(500 + i)}`,
        amount: paidAmount,
        date: new Date(2026, 6, (i % 25) + 1),
        paymentMode: i % 2 === 0 ? 'UPI' : 'Bank Transfer',
        transactionId: `TXN${Date.now().toString().slice(-6)}${i}`,
        remarks: 'Annual Session Fee Cleared',
        collectedBy: 'Admin Office',
      });
    } else if (i % 2 === 0) {
      paidAmount = Math.round(netPayable * 0.5);
      status = 'Partial';
      payments.push({
        receiptNo: `RCP-2026-${String(500 + i)}`,
        amount: paidAmount,
        date: new Date(2026, 7, (i % 25) + 1),
        paymentMode: 'Cash',
        remarks: 'Term 1 Installment Paid',
        collectedBy: 'Accountant',
      });
    }

    await FeeRecord.findOneAndUpdate(
      { student: studentDoc._id, academicYear: '2026-2027' },
      {
        $setOnInsert: {
          student: studentDoc._id,
          scholarNo: studentDoc.scholarNo,
          studentName: `${firstName} ${lastName}`,
          class: className,
          section,
          academicYear: '2026-2027',
          totalFee,
          discount,
          fine,
          paidAmount,
          dueAmount: Math.max(0, netPayable - paidAmount),
          status,
          payments,
        },
      },
      { upsert: true }
    );

    // StudentPerformance (Exam Marks, Assignments, Teacher Remarks)
    const mathScore = 52 + ((i * 7) % 45);
    const sciScore = 48 + ((i * 11) % 48);
    const engScore = 60 + ((i * 5) % 38);
    const toGrade = (m) => (m >= 90 ? 'A+' : m >= 75 ? 'A' : m >= 60 ? 'B' : m >= 45 ? 'C' : 'D');

    await StudentPerformance.findOneAndUpdate(
      { scholarNo: studentDoc.scholarNo },
      {
        $setOnInsert: {
          student: studentDoc._id,
          scholarNo: studentDoc.scholarNo,
          studentName: `${firstName} ${lastName}`,
          className,
          section,
          examMarks: [
            { examName: 'Half-Yearly 2026', subject: 'Mathematics', marksObtained: mathScore, maxMarks: 100, grade: toGrade(mathScore) },
            { examName: 'Half-Yearly 2026', subject: 'Science', marksObtained: sciScore, maxMarks: 100, grade: toGrade(sciScore) },
            { examName: 'Half-Yearly 2026', subject: 'English', marksObtained: engScore, maxMarks: 100, grade: toGrade(engScore) },
          ],
          assignments: [
            { title: 'Chapter 1-3 Practice Worksheet', subject: 'Mathematics', status: i % 4 === 0 ? 'Pending' : 'Evaluated', score: i % 4 === 0 ? null : 9, maxScore: 10 },
            { title: 'Science Lab Project Record', subject: 'Science', status: i % 7 === 0 ? 'Late' : 'Submitted', score: 8, maxScore: 10 },
          ],
          remarks: [
            {
              category: i % 6 === 0 ? 'Improvement' : 'Academic',
              remark: i % 6 === 0
                ? 'Requires regular attendance and extra revision in core numerical topics.'
                : 'Active participant in classroom discussions and neat written presentation.',
              recommendation: i % 6 === 0 ? 'Ensure minimum 85% attendance before annual exams.' : 'Encourage participation in inter-school Olympiads.',
              addedBy: 'Class Teacher',
            },
          ],
        },
      },
      { upsert: true }
    );
  }

  // Clean up any legacy single-student indexes on attendances (e.g. studentId_1_date_-1) so multi-class attendance works
  try {
    const attIndexes = await Attendance.collection.indexes();
    for (const staleName of ['studentId_1_date_-1', 'studentId_1', 'markedByTeacherId_1']) {
      if (attIndexes.some((idx) => idx.name === staleName)) {
        await Attendance.collection.dropIndex(staleName);
        console.log(`Dropped stale attendances index: ${staleName}`);
      }
    }
  } catch (idxErr) {
    console.warn('Index cleanup warning on attendances:', idxErr.message);
  }

  // Create/Update 4 recent days of Attendance across classes present in createdStudents
  const classSectionGroups = new Map();
  createdStudents.forEach((st) => {
    const key = `${st.class}__${st.section}`;
    if (!classSectionGroups.has(key)) classSectionGroups.set(key, []);
    classSectionGroups.get(key).push(st);
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let d = 0; d < 4; d++) {
    const attDate = new Date(today);
    attDate.setDate(attDate.getDate() - d);

    for (const [key, list] of classSectionGroups.entries()) {
      const [cls, sec] = key.split('__');
      const existingAtt = await Attendance.findOne({ class: cls, section: sec, date: attDate });
      if (existingAtt) continue;

      const records = list.map((st, idx) => {
        const num = parseInt(st.scholarNo.split('-').pop(), 10) || (idx + 1);
        const isAbsent = (num % 6 === 0 && d < 3) || ((num + d) % 9 === 0);
        return {
          student: st._id,
          scholarNo: st.scholarNo,
          rollNo: st.rollNo,
          studentName: `${st.firstName} ${st.lastName}`,
          status: isAbsent ? 'Absent' : 'Present',
          remarks: isAbsent ? 'Absent' : '',
        };
      });
      const presentCount = records.filter((r) => r.status === 'Present').length;
      const absentCount = records.filter((r) => r.status === 'Absent').length;
      await Attendance.create({
        class: cls,
        section: sec,
        date: attDate,
        academicYear: '2026-2027',
        records,
        totalStudents: records.length,
        presentCount,
        absentCount,
      });
    }
  }

  // =========================================================
  // 2. SEED 60 SAMPLE STAFF WITH FULL DETAILS, ATTENDANCE & PAYROLL
  // =========================================================
  const STAFF_ROLES = [
    { role: 'Teacher', dept: 'Academics', salary: 32000, count: 26 },
    { role: 'Assistant', dept: 'Administration', salary: 16500, count: 7 },
    { role: 'Staff Assistant', dept: 'Support Services', salary: 14000, count: 6 },
    { role: 'Driver', dept: 'Transport Fleet', salary: 15500, count: 6 },
    { role: 'Maid', dept: 'Campus Housekeeping', salary: 11000, count: 5 },
    { role: 'Gardener', dept: 'Campus Grounds', salary: 12000, count: 3 },
    { role: 'Security Guard', dept: 'Campus Security', salary: 13500, count: 4 },
    { role: 'Manager', dept: 'Operations', salary: 42000, count: 2 },
    { role: 'Accountant', dept: 'Finance & Accounts', salary: 28000, count: 1 },
  ];

  const rolePool = [];
  STAFF_ROLES.forEach((cfg) => {
    for (let k = 0; k < cfg.count; k++) rolePool.push(cfg);
  });

  const STAFF_FIRST_M = ['Rajendra', 'Vikram', 'Dharmendra', 'Pankaj', 'Subhash', 'Gaurav', 'Akhilesh', 'Deepak', 'Hemant', 'Nitin', 'Yogesh', 'Rakesh', 'Jitendra', 'Mahendra', 'Shailendra'];
  const STAFF_FIRST_F = ['Sunita', 'Vandana', 'Shalini', 'Archana', 'Kiran', 'Bhavna', 'Rashmi', 'Sarita', 'Pushpa', 'Laxmi', 'Rekha', 'Sangeeta', 'Alka', 'Preeti', 'Jyoti'];

  let staffSeeded = 0;
  for (let i = 1; i <= 60; i++) {
    const employeeId = `MMPS-STF-${String(100 + i).padStart(4, '0')}`; // MMPS-STF-0101 .. 0160
    const cfg = rolePool[(i - 1) % rolePool.length];
    const isFemale = cfg.role === 'Maid' || (cfg.role !== 'Driver' && cfg.role !== 'Security Guard' && i % 2 === 0);
    const first = isFemale ? STAFF_FIRST_F[(i - 1) % STAFF_FIRST_F.length] : STAFF_FIRST_M[(i - 1) % STAFF_FIRST_M.length];
    const last = LAST_NAMES[(i * 2) % LAST_NAMES.length];
    const fullName = `${first} ${last}`;
    const employmentType = i % 5 === 0 ? 'Part-Time' : 'Full-Time';
    const monthlySalary = employmentType === 'Part-Time' ? Math.round(cfg.salary * 0.6) : cfg.salary + ((i % 4) * 1000);
    const dailyRate = Math.round(monthlySalary / 26);
    const phone = `9752${String(400000 + i * 173).slice(-6)}`;
    const last4 = String(2100 + i).slice(-4);
    const aadhaarNo = `7845 3312 ${last4}`;
    const locality = LOCALITIES[(i + 3) % LOCALITIES.length];

    let staffDoc = await Staff.findOne({ employeeId });
    if (!staffDoc) {
      staffDoc = await Staff.create({
        employeeId,
        fullName,
        role: cfg.role,
        employmentType,
        department: cfg.dept,
        phone,
        email: `${first.toLowerCase()}.${last.toLowerCase()}${i}@mmps.edu.in`,
        gender: isFemale ? 'Female' : 'Male',
        dob: new Date(1982 + (i % 18), (i * 2) % 12, ((i * 5) % 27) + 1),
        joiningDate: new Date(2019 + (i % 7), (i * 3) % 12, ((i * 4) % 27) + 1),
        monthlySalary,
        dailyRate,
        aadhaarNo,
        bankAccount: {
          accountNumber: `3401000${String(10000 + i * 19)}`,
          ifscCode: 'SBIN0001425',
          bankName: 'State Bank of India, Pipariya',
        },
        address: `${locality}, Pipariya, Dist. Narmadapuram (M.P.) - 461775`,
        status: i === 58 ? 'On Leave' : 'Active',
      });
      staffSeeded++;
    }

    // Today's Staff Attendance
    const existingAtt = await StaffAttendance.findOne({ date: today, employeeId });
    if (!existingAtt) {
      const attStatus = i === 58 ? 'On Leave' : i % 10 === 0 ? 'Half-Day' : i % 15 === 0 ? 'Absent' : 'Present';
      const checkInTime = new Date(today);
      checkInTime.setHours(8, (i * 3) % 45, 0);
      await StaffAttendance.create({
        staff: staffDoc._id,
        employeeId,
        staffName: fullName,
        role: cfg.role,
        date: today,
        checkIn: attStatus === 'Present' || attStatus === 'Half-Day' ? {
          time: checkInTime,
          latitude: 22.7562,
          longitude: 78.3547,
          inSchool: true,
          distanceMeters: 18 + (i % 40),
          locationNote: 'Main Campus Gate, MMPS Pipariya',
        } : undefined,
        status: attStatus,
        halfDay: attStatus === 'Half-Day',
        halfDayReason: attStatus === 'Half-Day' ? 'Medical / Personal Half-Day Approved' : '',
        workHours: attStatus === 'Present' ? 7 : attStatus === 'Half-Day' ? 4 : 0,
      });
    }

    // Payroll for 2026-11
    const existingPay = await StaffPayroll.findOne({ staff: staffDoc._id, monthYear: '2026-11' });
    if (!existingPay) {
      const halfDayCount = i % 10 === 0 ? 1 : 0;
      const absentCount = i % 15 === 0 ? 1 : 0;
      const deductions = Math.round((halfDayCount * 0.5 + absentCount) * dailyRate);
      const allowances = cfg.role === 'Teacher' ? 1500 : 500;
      const netPayable = Math.max(0, monthlySalary + allowances - deductions);
      const isPaid = i % 2 === 0;
      await StaffPayroll.create({
        staff: staffDoc._id,
        employeeId,
        staffName: fullName,
        role: cfg.role,
        employmentType,
        monthYear: '2026-11',
        baseSalary: monthlySalary,
        allowances,
        deductions,
        halfDayCount,
        absentCount,
        netPayable,
        paymentStatus: isPaid ? 'Paid' : 'Pending',
        paymentDate: isPaid ? new Date(2026, 11, 1) : undefined,
        paymentMode: 'Bank Transfer',
        transactionRef: isPaid ? `MMPS-SAL-202611-${String(i).padStart(3, '0')}` : '',
        payslipNo: isPaid ? `PS-2026-11-${1000 + i}` : '',
      });
    }
  }

  const finalCounts = {
    totalStudents: await Student.countDocuments(),
    totalStaff: await Staff.countDocuments(),
    totalFeeRecords: await FeeRecord.countDocuments(),
    totalPerformances: await StudentPerformance.countDocuments(),
    totalStaffAttendanceToday: await StaffAttendance.countDocuments({ date: today }),
    totalStaffPayroll: await StaffPayroll.countDocuments({ monthYear: '2026-11' }),
    newlyCreatedStudents: createdStudents.length,
    newlyCreatedStaff: staffSeeded,
  };

  console.log('Sample seeding complete:', finalCounts);
  await mongoose.disconnect();
  process.exit(0);
}

seedSampleData().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
