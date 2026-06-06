const express = require('express');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validation');
const studentValidator = require('../validators/studentValidator');
const StudentController = require('../controllers/studentController');

const router = express.Router();

router.get('/', StudentController.getAllStudents);
router.get('/:studentId', StudentController.getStudentById);
router.get('/:studentId/enrollments', StudentController.getStudentEnrollments);
router.post('/', authorize('admin'), validate(studentValidator.createStudent), StudentController.createStudent);
router.put('/:studentId', authorize('admin', 'staff'), validate(studentValidator.updateStudent), StudentController.updateStudent);
router.delete('/:studentId', authorize('admin'), StudentController.deleteStudent);

module.exports = router;
