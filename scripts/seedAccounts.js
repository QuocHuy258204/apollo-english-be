require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../src/models/User');
const Teacher = require('../src/models/Teacher');
const Student = require('../src/models/Student');

const TEST_ACCOUNTS = [
  {
    name: 'Admin Apollo',
    email: 'admin@apollo.com',
    password: 'admin123456',
    role: 'admin',
  },
  {
    name: 'Teacher Apollo',
    email: 'teacher@apollo.com',
    password: 'teacher123456',
    role: 'teacher',
    teacherProfile: {
      teacherCode: 'TC-DEMO',
      fullName: 'Teacher Apollo',
      specialization: 'General English',
      phone: '0900000002',
      email: 'teacher@apollo.com',
      qualifications: ['TESOL'],
      yearsOfExperience: 5,
      maxClassesPerWeek: 20,
      status: 'active',
    },
  },
  {
    name: 'Student Apollo',
    email: 'student@apollo.com',
    password: 'student123456',
    role: 'student',
    studentProfile: {
      studentCode: 'ST-DEMO',
      fullName: 'Student Apollo',
      dateOfBirth: new Date('2005-01-01'),
      phone: '0900000003',
      email: 'student@apollo.com',
      level: 'A1',
      status: 'active',
      enrollmentDate: new Date(),
    },
  },
];

async function upsertUser(account) {
  const password = await bcrypt.hash(account.password, 10);

  const user = await User.findOneAndUpdate(
    { email: account.email },
    {
      $set: {
        name: account.name,
        email: account.email,
        password,
        role: account.role,
        status: 'active',
      },
    },
    {
      returnDocument: 'after',
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );

  if (account.teacherProfile) {
    await Teacher.findOneAndUpdate(
      { userId: user._id },
      { $set: { ...account.teacherProfile, userId: user._id } },
      {
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );
  }

  if (account.studentProfile) {
    await Student.findOneAndUpdate(
      { userId: user._id },
      { $set: { ...account.studentProfile, userId: user._id } },
      {
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );
  }

  return user;
}

async function seedAccounts() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is not configured');
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✓ Đã kết nối MongoDB');

    for (const account of TEST_ACCOUNTS) {
      await upsertUser(account);
      console.log(`✓ ${account.role.padEnd(7)} | ${account.email} | ${account.password}`);
    }

    console.log('\nSeed 3 tài khoản test thành công.');
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('✗ Seed tài khoản thất bại:', error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seedAccounts();
