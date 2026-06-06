const express = require('express');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validation');
const courseValidator = require('../validators/courseValidator');
const CourseController = require('../controllers/courseController');

const router = express.Router();

router.get('/', CourseController.getAllCourses);
router.post('/bulk', authorize('admin'), CourseController.bulkCreateCourses);
router.get('/:courseId', CourseController.getCourseById);
router.post('/', authorize('admin'), validate(courseValidator.createCourse), CourseController.createCourse);
router.put('/:courseId', authorize('admin'), validate(courseValidator.updateCourse), CourseController.updateCourse);
router.delete('/:courseId', authorize('admin'), CourseController.deleteCourse);

module.exports = router;
