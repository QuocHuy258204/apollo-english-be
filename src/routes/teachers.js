const express = require('express');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validation');
const teacherValidator = require('../validators/teacherValidator');
const TeacherController = require('../controllers/teacherController');

const router = express.Router();

router.get('/', TeacherController.getAllTeachers);
router.get('/:teacherId', TeacherController.getTeacherById);
router.get('/:teacherId/schedule', TeacherController.getTeacherSchedule);
router.get('/:teacherId/classes', TeacherController.getTeacherClasses);
router.post('/', authorize('admin'), validate(teacherValidator.createTeacher), TeacherController.createTeacher);
router.put('/:teacherId', authorize('admin', 'staff'), validate(teacherValidator.updateTeacher), TeacherController.updateTeacher);
router.delete('/:teacherId', authorize('admin'), TeacherController.deleteTeacher);

module.exports = router;
