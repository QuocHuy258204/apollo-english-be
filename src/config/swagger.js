const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Apollo English Training Management System API',
      version: '1.0.0',
      description:
        'RESTful API for managing students, teachers, courses, classes, schedules, attendance, scores, and reports for an English training center.',
      contact: {
        name: 'Apollo Dev Team',
        email: 'dev@apollo.com',
      },
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT || 3000}/api/${process.env.API_VERSION || 'v1'}`,
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter JWT token obtained from /auth/login',
        },
      },
      schemas: {
        PaginationMeta: {
          type: 'object',
          properties: {
            total: { type: 'integer', example: 100 },
            page: { type: 'integer', example: 1 },
            limit: { type: 'integer', example: 20 },
            pages: { type: 'integer', example: 5 },
          },
        },
        SuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string', example: 'Operation successful' },
            data: { type: 'object' },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            error: {
              type: 'object',
              properties: {
                code: { type: 'string', example: 'NOT_FOUND' },
                message: { type: 'string', example: 'Resource not found' },
              },
            },
          },
        },
        User: {
          type: 'object',
          properties: {
            _id: { type: 'string', example: '60d21b4667d0d8992e610c85' },
            name: { type: 'string', example: 'John Doe' },
            email: { type: 'string', example: 'john@example.com' },
            role: { type: 'string', enum: ['admin', 'teacher', 'staff', 'student'] },
            status: { type: 'string', enum: ['active', 'inactive', 'suspended'] },
            lastLogin: { type: 'string', format: 'date-time' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Student: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            studentCode: { type: 'string', example: 'ST001' },
            fullName: { type: 'string', example: 'Nguyen Van A' },
            dateOfBirth: { type: 'string', format: 'date' },
            phone: { type: 'string', example: '0912345678' },
            email: { type: 'string' },
            level: { type: 'string', enum: ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'] },
            parentPhone: { type: 'string' },
            parentEmail: { type: 'string' },
            status: { type: 'string', enum: ['active', 'paused', 'graduated', 'dropped'] },
            enrollmentDate: { type: 'string', format: 'date-time' },
          },
        },
        Teacher: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            teacherCode: { type: 'string', example: 'TC001' },
            fullName: { type: 'string', example: 'Tran Thi B' },
            specialization: { type: 'string', example: 'IELTS Preparation' },
            phone: { type: 'string' },
            email: { type: 'string' },
            qualifications: { type: 'array', items: { type: 'string' } },
            yearsOfExperience: { type: 'integer' },
            maxClassesPerWeek: { type: 'integer', example: 20 },
            status: { type: 'string', enum: ['active', 'inactive', 'on_leave'] },
          },
        },
        Course: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            name: { type: 'string', example: 'English A1 - Beginners' },
            description: { type: 'string' },
            level: { type: 'string', enum: ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'] },
            durationWeeks: { type: 'integer', example: 12 },
            totalSessions: { type: 'integer', example: 24 },
            price: { type: 'number', example: 500000 },
            objectives: { type: 'array', items: { type: 'string' } },
            status: { type: 'string', enum: ['active', 'inactive', 'archived'] },
          },
        },
        Class: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            className: { type: 'string', example: 'English A1 - Class 1' },
            courseId: { type: 'string' },
            teacherId: { type: 'string' },
            roomId: { type: 'string' },
            startDate: { type: 'string', format: 'date' },
            endDate: { type: 'string', format: 'date' },
            maxStudents: { type: 'integer', example: 20 },
            currentStudents: { type: 'integer', example: 0 },
            status: { type: 'string', enum: ['upcoming', 'ongoing', 'completed', 'cancelled'] },
          },
        },
        Room: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            name: { type: 'string', example: 'Room 101' },
            capacity: { type: 'integer', example: 25 },
            location: { type: 'string', example: 'Building A, Floor 1' },
            facilities: { type: 'array', items: { type: 'string' } },
            status: { type: 'string', enum: ['available', 'under_maintenance', 'unavailable'] },
          },
        },
        Schedule: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            classId: { type: 'string' },
            teacherId: { type: 'string' },
            roomId: { type: 'string' },
            sessionNumber: { type: 'integer' },
            date: { type: 'string', format: 'date' },
            startTime: { type: 'string', example: '09:00' },
            endTime: { type: 'string', example: '11:00' },
            topic: { type: 'string' },
            status: { type: 'string', enum: ['scheduled', 'completed', 'cancelled'] },
          },
        },
        Attendance: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            scheduleId: { type: 'string' },
            studentId: { type: 'string' },
            classId: { type: 'string' },
            status: { type: 'string', enum: ['present', 'absent', 'late', 'excused'] },
            checkInTime: { type: 'string', format: 'date-time' },
            note: { type: 'string' },
          },
        },
        Score: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            classId: { type: 'string' },
            studentId: { type: 'string' },
            teacherId: { type: 'string' },
            score: { type: 'number', example: 85 },
            scoreType: { type: 'string', enum: ['midterm', 'final', 'homework', 'participation'] },
            maxScore: { type: 'number', example: 100 },
            comment: { type: 'string' },
            recordedDate: { type: 'string', format: 'date' },
          },
        },
        Assessment: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            studentId: { type: 'string' },
            teacherId: { type: 'string' },
            classId: { type: 'string' },
            listeningScore: { type: 'number' },
            speakingScore: { type: 'number' },
            readingScore: { type: 'number' },
            writingScore: { type: 'number' },
            overallScore: { type: 'number' },
            level: { type: 'string' },
            comment: { type: 'string' },
            assessmentDate: { type: 'string', format: 'date' },
          },
        },
        Enrollment: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            studentId: { type: 'string' },
            courseId: { type: 'string' },
            preferredTime: { type: 'object' },
            enrollmentStatus: {
              type: 'string',
              enum: ['pending', 'approved', 'rejected', 'enrolled', 'completed'],
            },
            requestDate: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
    tags: [
      { name: 'Auth', description: 'Authentication & authorization' },
      { name: 'Users', description: 'User management' },
      { name: 'Students', description: 'Student management' },
      { name: 'Teachers', description: 'Teacher management' },
      { name: 'Courses', description: 'Course management' },
      { name: 'Classes', description: 'Class management' },
      { name: 'Schedules', description: 'Schedule management' },
      { name: 'Rooms', description: 'Room management' },
      { name: 'Attendances', description: 'Attendance management' },
      { name: 'Scores', description: 'Score management' },
      { name: 'Assessments', description: 'Skill assessment management' },
      { name: 'Enrollments', description: 'Enrollment management' },
      { name: 'Reports', description: 'Reports & analytics' },
    ],
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/routes/*.js', './src/docs/*.js'],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
