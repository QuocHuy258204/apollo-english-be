require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../src/models/User');
const Student = require('../src/models/Student');
const Teacher = require('../src/models/Teacher');
const Course = require('../src/models/Course');
const Room = require('../src/models/Room');
const Class = require('../src/models/Class');
const ClassStudent = require('../src/models/ClassStudent');
const Schedule = require('../src/models/Schedule');
const Enrollment = require('../src/models/Enrollment');
const Score = require('../src/models/Score');
const Attendance = require('../src/models/Attendance');

// ─── Constants ────────────────────────────────────────────────────────────────
const NUM_TEACHERS = 50;
const NUM_STUDENTS = 1000;
const NUM_ROOMS = 30;
const NUM_CLASSES = 200;
const STUDENTS_PER_CLASS = 5;   // 200 × 5 = 1000 ClassStudent
const SESSIONS_PER_CLASS = 5;   // 200 × 5 = 1000 Schedule

// ─── Name data ────────────────────────────────────────────────────────────────
const HO = [
  'Nguyễn', 'Trần', 'Lê', 'Phạm', 'Huỳnh', 'Hoàng', 'Phan',
  'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý',
];
const DEM_NAM = ['Văn', 'Đức', 'Minh', 'Thanh', 'Quốc', 'Hữu', 'Anh', 'Bảo', 'Trọng', 'Duy'];
const DEM_NU  = ['Thị', 'Ngọc', 'Thu', 'Hoài', 'Thùy', 'Phương', 'Kim', 'Bảo', 'Như', 'Diễm'];
const TEN_NAM = ['An', 'Bình', 'Cường', 'Dũng', 'Hùng', 'Khánh', 'Long', 'Nam', 'Phúc', 'Quân', 'Sơn', 'Tài', 'Uy', 'Vinh', 'Xuân'];
const TEN_NU  = ['Anh', 'Châu', 'Duyên', 'Giang', 'Hà', 'Khánh', 'Lan', 'Mai', 'Nhi', 'Oanh', 'Phương', 'Quỳnh', 'Trang', 'Uyên', 'Yến'];

function makeName(i) {
  const isNam = i % 2 === 0;
  const ho  = HO[i % HO.length];
  const dem = isNam ? DEM_NAM[Math.floor(i / 2) % DEM_NAM.length] : DEM_NU[Math.floor(i / 2) % DEM_NU.length];
  const ten = isNam ? TEN_NAM[Math.floor(i / 3) % TEN_NAM.length] : TEN_NU[Math.floor(i / 3) % TEN_NU.length];
  return `${ho} ${dem} ${ten}`;
}

function makePhone(i) {
  const prefixes = ['032', '033', '034', '035', '036', '037', '038', '070', '076', '077', '078', '086', '096', '097'];
  return `${prefixes[i % prefixes.length]}${String(i % 10000000).padStart(7, '0')}`;
}

// ─── Course catalogue ─────────────────────────────────────────────────────────
const LEVELS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

const COURSE_CATALOGUE = {
  A0: [
    { name: 'Nhập môn tiếng Anh A0', weeks: 8,  sessions: 24,  price: 2000000 },
    { name: 'Starter English A0',    weeks: 10, sessions: 30,  price: 2200000 },
    { name: 'A0 Tiếng Anh từ đầu',   weeks: 8,  sessions: 24,  price: 1900000 },
  ],
  A1: [
    { name: 'Tiếng Anh cơ bản A1',   weeks: 12, sessions: 36,  price: 2500000 },
    { name: 'English A1 Foundation',  weeks: 10, sessions: 30,  price: 2400000 },
    { name: 'A1 Beginners Course',    weeks: 12, sessions: 36,  price: 2600000 },
  ],
  A2: [
    { name: 'Tiếng Anh sơ cấp A2',   weeks: 12, sessions: 36,  price: 3000000 },
    { name: 'A2 Elementary English',  weeks: 14, sessions: 42,  price: 3200000 },
    { name: 'A2 Pre-Intermediate',    weeks: 12, sessions: 36,  price: 3100000 },
  ],
  B1: [
    { name: 'Tiếng Anh trung cấp B1', weeks: 16, sessions: 48,  price: 4000000 },
    { name: 'B1 Intermediate English', weeks: 14, sessions: 42,  price: 3800000 },
    { name: 'B1 General English',      weeks: 16, sessions: 48,  price: 4100000 },
  ],
  B2: [
    { name: 'Tiếng Anh khá B2',        weeks: 16, sessions: 48,  price: 5000000 },
    { name: 'IELTS Preparation B2',    weeks: 20, sessions: 60,  price: 5500000 },
    { name: 'B2 Upper-Intermediate',   weeks: 16, sessions: 48,  price: 5200000 },
  ],
  C1: [
    { name: 'Tiếng Anh nâng cao C1',  weeks: 20, sessions: 60,  price: 6500000 },
    { name: 'IELTS Advanced C1',       weeks: 24, sessions: 72,  price: 7000000 },
    { name: 'C1 Academic English',     weeks: 20, sessions: 60,  price: 6800000 },
  ],
  C2: [
    { name: 'Tiếng Anh thành thạo C2', weeks: 24, sessions: 72,  price: 8000000 },
    { name: 'IELTS Master C2',          weeks: 28, sessions: 84,  price: 9000000 },
    { name: 'C2 Proficiency',           weeks: 24, sessions: 72,  price: 8500000 },
  ],
};

// ─── Schedule templates ───────────────────────────────────────────────────────
const TIME_SLOTS = [
  { start: '07:00', end: '09:00' }, { start: '07:30', end: '09:30' },
  { start: '08:00', end: '10:00' }, { start: '09:00', end: '11:00' },
  { start: '09:30', end: '11:30' }, { start: '13:00', end: '15:00' },
  { start: '13:30', end: '15:30' }, { start: '14:00', end: '16:00' },
  { start: '15:00', end: '17:00' }, { start: '17:00', end: '19:00' },
  { start: '17:30', end: '19:30' }, { start: '18:00', end: '20:00' },
  { start: '19:00', end: '21:00' },
];
const DAY_SETS = [
  [1, 3, 5], [2, 4, 6], [1, 3], [2, 4], [6, 0], [1, 4], [2, 5],
];

// ─── Lesson topics ────────────────────────────────────────────────────────────
const TOPICS = [
  'Giới thiệu và chào hỏi',    'Gia đình và bạn bè',        'Cuộc sống hàng ngày',
  'Công việc và nghề nghiệp',  'Du lịch và giao thông',     'Ăn uống và nhà hàng',
  'Sức khỏe và y tế',          'Mua sắm',                   'Giải trí và sở thích',
  'Thời tiết và môi trường',   'Ngữ pháp cơ bản',           'Từ vựng theo chủ đề',
  'Kỹ năng nghe',              'Kỹ năng nói',               'Kỹ năng đọc',
  'Kỹ năng viết',              'Ôn tập giữa kỳ',            'Ôn tập cuối kỳ',
  'Luyện đề thi',              'Kiểm tra thử',
];

const SPECIALIZATIONS = [
  'IELTS Preparation', 'Business English', 'General English', 'TOEIC Preparation',
  'Cambridge Exams',   'Communication Skills', 'Academic English', 'Kids English',
];
const QUALIFICATIONS_POOL = [
  ['IELTS 7.5', 'CELTA', 'Cử nhân Sư phạm tiếng Anh'],
  ['IELTS 8.0', 'DELTA', 'Thạc sĩ Ngôn ngữ học'],
  ['TOEFL 100', 'Cambridge CELTA', 'Cử nhân tiếng Anh'],
  ['IELTS 8.5', 'British Council certified', 'Cử nhân Sư phạm'],
  ['TOEIC 990', 'TESOL', 'Thạc sĩ Giáo dục'],
];
const BUILDINGS = ['Tòa A', 'Tòa B', 'Tòa C'];
const FLOORS    = ['Tầng 1', 'Tầng 2', 'Tầng 3', 'Tầng 4'];

// ─── Main seed ────────────────────────────────────────────────────────────────
async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✓ Đã kết nối MongoDB');

    // Clear all collections
    await Promise.all([
      User.deleteMany({}),
      Student.deleteMany({}),
      Teacher.deleteMany({}),
      Course.deleteMany({}),
      Room.deleteMany({}),
      Class.deleteMany({}),
      ClassStudent.deleteMany({}),
      Schedule.deleteMany({}),
      Enrollment.deleteMany({}),
      Score.deleteMany({}),
      Attendance.deleteMany({}),
    ]);
    console.log('✓ Đã xóa dữ liệu cũ');

    // Pre-hash passwords once per role (insertMany skips pre-save hooks)
    const [adminHash, teacherHash, studentHash] = await Promise.all([
      bcrypt.hash('admin123456', 10),
      bcrypt.hash('teacher123456', 10),
      bcrypt.hash('student123456', 10),
    ]);
    console.log('✓ Hash mật khẩu xong');

    // ── 1. Users ──────────────────────────────────────────────────────────────
    const userDocs = [];

    userDocs.push({
      name: 'Admin Apollo',
      email: 'admin@apollo.com',
      password: adminHash,
      role: 'admin',
      status: 'active',
    });

    for (let i = 0; i < NUM_TEACHERS; i++) {
      userDocs.push({
        name: makeName(i + 2000),
        email: `teacher${String(i + 1).padStart(2, '0')}@apollo.com`,
        password: teacherHash,
        role: 'teacher',
        status: i < 45 ? 'active' : 'inactive',
      });
    }

    for (let i = 0; i < NUM_STUDENTS; i++) {
      userDocs.push({
        name: makeName(i),
        email: `student${String(i + 1).padStart(4, '0')}@apollo.com`,
        password: studentHash,
        role: 'student',
        status: i < 900 ? 'active' : 'inactive',
      });
    }

    const users = await User.insertMany(userDocs, { ordered: true });
    const teacherUsers = users.slice(1, 1 + NUM_TEACHERS);
    const studentUsers = users.slice(1 + NUM_TEACHERS);
    console.log(`✓ Users: ${users.length} (1 admin + ${NUM_TEACHERS} giáo viên + ${NUM_STUDENTS} học sinh)`);

    // ── 2. Teachers ───────────────────────────────────────────────────────────
    const teacherDocs = teacherUsers.map((u, i) => ({
      userId: u._id,
      teacherCode: `TC${String(i + 1).padStart(3, '0')}`,
      fullName: u.name,
      specialization: SPECIALIZATIONS[i % SPECIALIZATIONS.length],
      phone: makePhone(i + 10000),
      email: u.email,
      qualifications: QUALIFICATIONS_POOL[i % QUALIFICATIONS_POOL.length],
      yearsOfExperience: (i % 15) + 1,
      maxClassesPerWeek: 20,
      status: i < 45 ? 'active' : 'inactive',
    }));
    const teachers = await Teacher.insertMany(teacherDocs);
    console.log(`✓ Teachers: ${teachers.length}`);

    // ── 3. Students ───────────────────────────────────────────────────────────
    const studentStatuses = ['active', 'active', 'active', 'active', 'active',
                             'active', 'active', 'active', 'paused', 'active'];
    const studentDocs = studentUsers.map((u, i) => ({
      userId: u._id,
      studentCode: `ST${String(i + 1).padStart(4, '0')}`,
      fullName: u.name,
      dateOfBirth: new Date(1995 + (i % 20), i % 12, (i % 28) + 1),
      phone: makePhone(i),
      email: u.email,
      level: LEVELS[i % LEVELS.length],
      parentPhone: i % 3 === 0 ? makePhone(i + 5000) : undefined,
      status: studentStatuses[i % 10],
      enrollmentDate: new Date(Date.now() - (i % 365) * 24 * 60 * 60 * 1000),
    }));
    const students = await Student.insertMany(studentDocs);
    console.log(`✓ Students: ${students.length}`);

    // ── 4. Courses ────────────────────────────────────────────────────────────
    const courseDocs = [];
    for (const level of LEVELS) {
      for (const c of COURSE_CATALOGUE[level]) {
        courseDocs.push({
          name: c.name,
          description: `${c.name} - Trung tâm Apollo English`,
          level,
          duration_weeks: c.weeks,
          total_sessions: c.sessions,
          price: c.price,
          status: 'active',
        });
      }
    }
    const courses = await Course.insertMany(courseDocs);
    console.log(`✓ Courses: ${courses.length}`);

    // ── 5. Rooms ──────────────────────────────────────────────────────────────
    const roomDocs = [];
    for (let i = 0; i < NUM_ROOMS; i++) {
      const building = BUILDINGS[Math.floor(i / 10)];
      const floor    = FLOORS[i % 4];
      const caps     = [15, 20, 20, 25, 25, 30];
      roomDocs.push({
        name: `Phòng ${String(i + 1).padStart(3, '0')}`,
        capacity: caps[i % caps.length],
        location: `${building}, ${floor}`,
        facilities: i % 3 === 0
          ? ['Máy chiếu', 'Bảng trắng', 'Điều hòa', 'Loa']
          : ['Bảng trắng', 'Điều hòa'],
        status: i < 27 ? 'available' : 'under_maintenance',
      });
    }
    const rooms = await Room.insertMany(roomDocs);
    console.log(`✓ Rooms: ${rooms.length}`);

    // ── 6. Classes ────────────────────────────────────────────────────────────
    const now = new Date();
    // Đầu tháng hiện tại theo UTC (tránh timezone offset làm lệch sang tháng trước)
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const classDocs = [];

    for (let i = 0; i < NUM_CLASSES; i++) {
      const teacher = teachers[i % NUM_TEACHERS];
      const course  = courses[i % courses.length];
      const room    = rooms[i % NUM_ROOMS];
      const slot    = TIME_SLOTS[i % TIME_SLOTS.length];
      const days    = DAY_SETS[i % DAY_SETS.length];

      // Spread từ đầu tháng này đến 60 ngày tới (0..60 ngày offset)
      const offsetDays = (i % 13) * 5;   // 0, 5, 10, ..., 60
      const startDate  = new Date(monthStart.getTime() + offsetDays * 86400000);
      const endDate    = new Date(startDate.getTime() + course.duration_weeks * 7 * 86400000);

      let status;
      if (endDate < now)         status = 'completed';
      else if (startDate <= now) status = 'ongoing';
      else                       status = 'upcoming';

      const shortName = course.name.replace(/[^A-Za-z0-9À-ɏ ]/g, '').slice(0, 12).trim();
      classDocs.push({
        courseId: course._id,
        teacherId: teacher._id,
        className: `${course.level}-${shortName}-${String(i + 1).padStart(3, '0')}`,
        startDate,
        endDate,
        maxStudents: 25,
        currentStudents: STUDENTS_PER_CLASS,
        roomId: room._id,
        schedule: { dayOfWeek: days, startTime: slot.start, endTime: slot.end },
        status,
        description: `Lớp ${course.name} - GV ${teacher.fullName}`,
      });
    }

    const classes = await Class.insertMany(classDocs);
    console.log(`✓ Classes: ${classes.length}`);

    // ── 7. ClassStudents (1000 enrollments) ───────────────────────────────────
    // Each student appears exactly once across all classes (no duplicate constraint issue)
    const classStudentDocs = [];
    for (let ci = 0; ci < NUM_CLASSES; ci++) {
      for (let si = 0; si < STUDENTS_PER_CLASS; si++) {
        const studentIdx = ci * STUDENTS_PER_CLASS + si; // 0..999, no repeats
        classStudentDocs.push({
          classId: classes[ci]._id,
          studentId: students[studentIdx]._id,
          enrollmentStatus: 'active',
          enrolledAt: classes[ci].startDate,
          progressPercentage: Math.min(100, Math.floor(((si + 1) * 20) % 101)),
          totalAttendance: Math.floor(SESSIONS_PER_CLASS * 0.8),
        });
      }
    }
    await ClassStudent.insertMany(classStudentDocs);
    console.log(`✓ ClassStudents: ${classStudentDocs.length}`);

    // ── 8. Schedules (1000 sessions) ──────────────────────────────────────────
    // Mỗi lớp sinh 5 buổi, bắt đầu từ max(startDate lớp, đầu tháng này)
    const scheduleDocs = [];
    for (let ci = 0; ci < NUM_CLASSES; ci++) {
      const cls     = classes[ci];
      const teacher = teachers[ci % NUM_TEACHERS];
      const room    = rooms[ci % NUM_ROOMS];
      const slot    = TIME_SLOTS[ci % TIME_SLOTS.length];
      const days    = DAY_SETS[ci % DAY_SETS.length];

      let session = 1;
      // Cursor bắt đầu từ startDate hoặc đầu tháng, lấy cái nào muộn hơn
      const cursorStart = cls.startDate > monthStart ? new Date(cls.startDate) : new Date(monthStart);
      const cursor = cursorStart;
      const limit  = new Date(cls.endDate.getTime() + 14 * 86400000);

      while (session <= SESSIONS_PER_CLASS && cursor <= limit) {
        if (days.includes(cursor.getDay())) {
          const sessionDate = new Date(cursor);
          let status = 'scheduled';
          if (sessionDate < now)          status = 'completed';
          if (cls.status === 'cancelled') status = 'cancelled';

          scheduleDocs.push({
            classId: cls._id,
            teacherId: teacher._id,
            roomId: room._id,
            sessionNumber: session,
            date: sessionDate,
            startTime: slot.start,
            endTime: slot.end,
            topic: TOPICS[(ci + session) % TOPICS.length],
            duration: 120,
            status,
          });
          session++;
        }
        cursor.setDate(cursor.getDate() + 1);
      }
    }
    await Schedule.insertMany(scheduleDocs);
    console.log(`✓ Schedules: ${scheduleDocs.length}`);

    // ── 9. Enrollments (1000 course enrollment requests) ──────────────────────
    const enrollmentDocs = [];
    for (let i = 0; i < NUM_STUDENTS; i++) {
      const course = courses[i % courses.length];
      const cls    = classes[i % NUM_CLASSES];
      const requestDate = new Date(now.getTime() - (i % 180) * 86400000);
      enrollmentDocs.push({
        studentId: students[i]._id,
        courseId: course._id,
        classId: cls._id,
        preferredTime: {
          dayOfWeek: DAY_SETS[i % DAY_SETS.length],
          startTime: TIME_SLOTS[i % TIME_SLOTS.length].start,
          endTime: TIME_SLOTS[i % TIME_SLOTS.length].end,
        },
        enrollmentStatus: 'enrolled',
        requestDate,
        approvedDate: new Date(requestDate.getTime() + 2 * 86400000),
        enrolledAt: new Date(requestDate.getTime() + 3 * 86400000),
      });
    }
    await Enrollment.insertMany(enrollmentDocs);
    console.log(`✓ Enrollments: ${enrollmentDocs.length}`);

    // ── 10. Scores (1000 records) ─────────────────────────────────────────────
    const SCORE_TYPES = ['midterm', 'final', 'homework', 'participation'];
    const scoreDocs = [];
    for (let i = 0; i < NUM_STUDENTS; i++) {
      const cs      = classStudentDocs[i];
      const teacher = teachers[(i * 7) % NUM_TEACHERS];
      scoreDocs.push({
        classId: cs.classId,
        studentId: cs.studentId,
        teacherId: teacher._id,
        score: 40 + (i * 13 % 61),           // range 40–100
        scoreType: SCORE_TYPES[i % 4],
        maxScore: 100,
        comment: i % 5 === 0 ? 'Cần cải thiện thêm' : undefined,
        recordedDate: new Date(now.getTime() - (i % 60) * 86400000),
      });
    }
    await Score.insertMany(scoreDocs);
    console.log(`✓ Scores: ${scoreDocs.length}`);

    // ── 11. Attendance (1000 records) ─────────────────────────────────────────
    const ATTENDANCE_STATUSES = ['present', 'present', 'present', 'present', 'absent', 'late', 'present', 'present', 'excused', 'present'];
    const attendanceDocs = [];
    for (let i = 0; i < NUM_STUDENTS; i++) {
      const cs = classStudentDocs[i];
      // Use first schedule of the same class
      const matchingSchedule = scheduleDocs.find(s => s.classId.equals(cs.classId));
      if (!matchingSchedule) continue;
      attendanceDocs.push({
        scheduleId: scheduleDocs[i % scheduleDocs.length].classId, // approximate ref
        studentId: cs.studentId,
        classId: cs.classId,
        status: ATTENDANCE_STATUSES[i % 10],
        checkInTime: ATTENDANCE_STATUSES[i % 10] !== 'absent' ? new Date(now.getTime() - (i % 30) * 86400000) : undefined,
        note: ATTENDANCE_STATUSES[i % 10] === 'excused' ? 'Có giấy phép' : undefined,
      });
    }

    // Attendance scheduleId must be a valid Schedule _id — build properly
    const savedSchedules = await Schedule.find({}).select('_id classId').lean();
    const scheduleByClass = {};
    for (const s of savedSchedules) {
      if (!scheduleByClass[s.classId.toString()]) scheduleByClass[s.classId.toString()] = s._id;
    }

    const attendanceDocsFinal = classStudentDocs.map((cs, i) => {
      const scheduleId = scheduleByClass[cs.classId.toString()];
      if (!scheduleId) return null;
      return {
        scheduleId,
        studentId: cs.studentId,
        classId: cs.classId,
        status: ATTENDANCE_STATUSES[i % 10],
        checkInTime: ATTENDANCE_STATUSES[i % 10] !== 'absent'
          ? new Date(now.getTime() - (i % 30) * 86400000)
          : undefined,
        note: ATTENDANCE_STATUSES[i % 10] === 'excused' ? 'Có giấy phép' : undefined,
      };
    }).filter(Boolean);

    await Attendance.insertMany(attendanceDocsFinal);
    console.log(`✓ Attendance: ${attendanceDocsFinal.length}`);

    // ── Summary ───────────────────────────────────────────────────────────────
    console.log('\n═══════════════════════════════════════════════════');
    console.log('  ✅  Database seeded thành công!');
    console.log('═══════════════════════════════════════════════════');
    console.log('  Tài khoản test:');
    console.log('  Admin   | admin@apollo.com           | admin123456');
    console.log('  Teacher | teacher01@apollo.com       | teacher123456');
    console.log('  Teacher | teacher02@apollo.com       | teacher123456');
    console.log('  Student | student0001@apollo.com     | student123456');
    console.log('  Student | student0002@apollo.com     | student123456');
    console.log('───────────────────────────────────────────────────');
    console.log(`  Users        : ${users.length}`);
    console.log(`  Teachers     : ${teachers.length}`);
    console.log(`  Students     : ${students.length}`);
    console.log(`  Courses      : ${courses.length}`);
    console.log(`  Rooms        : ${rooms.length}`);
    console.log(`  Classes      : ${classes.length}`);
    console.log(`  ClassStudents: ${classStudentDocs.length}`);
    console.log(`  Schedules    : ${scheduleDocs.length}`);
    console.log(`  Enrollments  : ${enrollmentDocs.length}`);
    console.log(`  Scores       : ${scoreDocs.length}`);
    console.log(`  Attendance   : ${attendanceDocsFinal.length}`);
    console.log('═══════════════════════════════════════════════════\n');

    process.exit(0);
  } catch (err) {
    console.error('✗ Seeding thất bại:', err.message);
    if (err.writeErrors) {
      err.writeErrors.slice(0, 3).forEach(e => console.error('  -', e.errmsg));
    }
    process.exit(1);
  }
}

seed();
