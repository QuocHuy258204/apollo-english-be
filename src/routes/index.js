const express = require("express");
const authenticate = require("../middleware/authenticate");

const authRoutes = require("./auth");
const userRoutes = require("./users");
const studentRoutes = require("./students");
const teacherRoutes = require("./teachers");
const courseRoutes = require("./courses");
const classRoutes = require("./classes");
const scheduleRoutes = require("./schedules");
const roomRoutes = require("./rooms");
const attendanceRoutes = require("./attendances");
const scoreRoutes = require("./scores");
const assessmentRoutes = require("./assessments");
const enrollmentRoutes = require("./enrollments");
const reportRoutes = require("./reports");
const aiRoutes = require("./ai");

const router = express.Router();

router.use("/auth", authRoutes);

router.use(authenticate);

router.use("/users", userRoutes);
router.use("/students", studentRoutes);
router.use("/teachers", teacherRoutes);
router.use("/courses", courseRoutes);
router.use("/classes", classRoutes);
router.use("/schedules", scheduleRoutes);
router.use("/rooms", roomRoutes);
router.use("/attendances", attendanceRoutes);
router.use("/scores", scoreRoutes);
router.use("/assessments", assessmentRoutes);
router.use("/enrollments", enrollmentRoutes);
router.use("/reports", reportRoutes);
router.use("/ai", aiRoutes);

module.exports = router;

