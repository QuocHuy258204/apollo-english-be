const mongoose = require('mongoose');
const config = require('../config/environment');
const { connectDB } = require('../config/database');
const seedTeachers = require('../utils/seedTeachers');
const seedStudents = require('../utils/seedStudents');
const seedCourses = require('../utils/seedCourses');
const seedRooms = require('../utils/seedRooms');
const seedClasses = require('../utils/seedClasses');

const runSeeds = async () => {
  try {
    await connectDB();
    console.log('Connected to database for seeding...');

    const arg = process.argv[2];

    if (arg === 'teachers') {
      await seedTeachers();
    } else if (arg === 'students') {
      await seedStudents();
    } else if (arg === 'courses') {
      await seedCourses();
    } else if (arg === 'rooms') {
      await seedRooms();
    } else if (arg === 'classes') {
      await seedClasses();
    } else {
      console.log('Seeding all...');
      await seedTeachers();
      await seedStudents();
      await seedCourses();
      await seedRooms();
      await seedClasses();
    }

    console.log('Seeding completed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
};

runSeeds();
