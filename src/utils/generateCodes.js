const Student = require('../models/Student');
const Teacher = require('../models/Teacher');

const generateStudentCode = async () => {
  const last = await Student.findOne({}, {}, { sort: { createdAt: -1 } });
  if (!last || !last.studentCode) return 'ST001';
  const match = last.studentCode.match(/\d+/);
  const num = match ? parseInt(match[0], 10) + 1 : 1;
  return `ST${String(num).padStart(3, '0')}`;
};

const generateTeacherCode = async () => {
  const last = await Teacher.findOne({}, {}, { sort: { createdAt: -1 } });
  if (!last || !last.teacherCode) return 'TC001';
  const match = last.teacherCode.match(/\d+/);
  const num = match ? parseInt(match[0], 10) + 1 : 1;
  return `TC${String(num).padStart(3, '0')}`;
};

module.exports = { generateStudentCode, generateTeacherCode };
