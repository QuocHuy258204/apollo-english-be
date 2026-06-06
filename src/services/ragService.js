const { GoogleGenAI } = require("@google/genai");
const Schedule = require("../models/Schedule");
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const ClassStudent = require("../models/ClassStudent");
const Class = require("../models/Class");
const Course = require("../models/Course");
const Room = require("../models/Room");
const logger = require("../logger/logger");

const DAY_NAMES = [
  "Chủ nhật",
  "Thứ hai",
  "Thứ ba",
  "Thứ tư",
  "Thứ năm",
  "Thứ sáu",
  "Thứ bảy",
];

const createAiError = (code, message, statusCode = 500) => {
  const error = new Error(message);
  error.code = code;
  error.statusCode = statusCode;
  return error;
};

const startOfDay = (date = new Date()) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const addDays = (date, days) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

const startOfWeek = (date = new Date()) => {
  const d = startOfDay(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(d, diff);
};

const normalizeText = (text) =>
  String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");

// ─── Admin function declarations (Gemini tool calling) ────────────────────────
const ADMIN_TOOLS = [
  {
    functionDeclarations: [
      {
        name: "searchStudents",
        description:
          "Tìm kiếm thông tin học sinh theo tên, mã số, cấp độ hoặc trạng thái",
        parameters: {
          type: "OBJECT",
          properties: {
            search: {
              type: "STRING",
              description: "Tên hoặc mã học sinh (tùy chọn)",
            },
            level: {
              type: "STRING",
              description: "Cấp độ: A0, A1, A2, B1, B2, C1, C2 (tùy chọn)",
            },
            status: {
              type: "STRING",
              description:
                "Trạng thái: active, paused, graduated, dropped (tùy chọn)",
            },
            limit: {
              type: "NUMBER",
              description: "Số kết quả tối đa, mặc định 10",
            },
          },
          required: [],
        },
      },
      {
        name: "searchTeachers",
        description:
          "Tìm kiếm thông tin giáo viên theo tên, mã, chuyên ngành hoặc trạng thái",
        parameters: {
          type: "OBJECT",
          properties: {
            search: {
              type: "STRING",
              description: "Tên hoặc mã giáo viên (tùy chọn)",
            },
            status: {
              type: "STRING",
              description: "Trạng thái: active, inactive, on_leave (tùy chọn)",
            },
            limit: {
              type: "NUMBER",
              description: "Số kết quả tối đa, mặc định 10",
            },
          },
          required: [],
        },
      },
      {
        name: "searchClasses",
        description:
          "Tìm kiếm lớp học theo tên, trạng thái, giáo viên hoặc cấp độ",
        parameters: {
          type: "OBJECT",
          properties: {
            search: {
              type: "STRING",
              description: "Tên lớp hoặc từ khóa (tùy chọn)",
            },
            status: {
              type: "STRING",
              description: "upcoming, ongoing, completed, cancelled (tùy chọn)",
            },
            teacherName: {
              type: "STRING",
              description: "Tên giáo viên (tùy chọn)",
            },
            level: { type: "STRING", description: "Cấp độ A0-C2 (tùy chọn)" },
            limit: {
              type: "NUMBER",
              description: "Số kết quả tối đa, mặc định 10",
            },
          },
          required: [],
        },
      },
      {
        name: "getClassDetails",
        description:
          "Lấy chi tiết đầy đủ một lớp học: danh sách học sinh và lịch học sắp tới",
        parameters: {
          type: "OBJECT",
          properties: {
            className: {
              type: "STRING",
              description: "Tên lớp học cần xem chi tiết",
            },
          },
          required: ["className"],
        },
      },
      {
        name: "searchRooms",
        description:
          "Tìm kiếm phòng học, kiểm tra trạng thái và lịch sử dụng phòng theo ngày",
        parameters: {
          type: "OBJECT",
          properties: {
            search: { type: "STRING", description: "Tên phòng (tùy chọn)" },
            status: {
              type: "STRING",
              description:
                "available, under_maintenance, unavailable (tùy chọn)",
            },
            date: {
              type: "STRING",
              description:
                "Ngày kiểm tra lịch phòng định dạng YYYY-MM-DD (tùy chọn)",
            },
            limit: {
              type: "NUMBER",
              description: "Số kết quả tối đa, mặc định 10",
            },
          },
          required: [],
        },
      },
      {
        name: "searchSchedules",
        description:
          "Tìm lịch học theo ngày, khoảng thời gian, giáo viên, phòng hoặc lớp",
        parameters: {
          type: "OBJECT",
          properties: {
            date: {
              type: "STRING",
              description: "Ngày cụ thể YYYY-MM-DD (tùy chọn)",
            },
            startDate: {
              type: "STRING",
              description: "Từ ngày YYYY-MM-DD (tùy chọn)",
            },
            endDate: {
              type: "STRING",
              description: "Đến ngày YYYY-MM-DD (tùy chọn)",
            },
            teacherName: {
              type: "STRING",
              description: "Tên giáo viên (tùy chọn)",
            },
            roomName: { type: "STRING", description: "Tên phòng (tùy chọn)" },
            className: { type: "STRING", description: "Tên lớp (tùy chọn)" },
            status: {
              type: "STRING",
              description: "scheduled, completed, cancelled (tùy chọn)",
            },
            limit: {
              type: "NUMBER",
              description: "Số kết quả tối đa, mặc định 20",
            },
          },
          required: [],
        },
      },
      {
        name: "getStatistics",
        description:
          "Lấy thống kê tổng quan hệ thống: số lượng học sinh, giáo viên, lớp học, phòng, lịch",
        parameters: {
          type: "OBJECT",
          properties: {
            entities: {
              type: "ARRAY",
              items: { type: "STRING" },
              description:
                "Danh sách cần thống kê: students, teachers, classes, rooms, schedules",
            },
          },
          required: ["entities"],
        },
      },
    ],
  },
];

class RagService {
  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const keySuffix = process.env.GEMINI_API_KEY
      ? process.env.GEMINI_API_KEY.slice(-4)
      : "none";
    logger.info(
      `Gemini configured: model=${this._getModelName()}, keySuffix=${keySuffix}`,
    );
  }

  _getModelName() {
    return process.env.GEMINI_MODEL || "gemini-3.5-flash";
  }

  _buildContents(userMessage, history = []) {
    const contents = history
      .filter((m) => m.role === "user" || m.role === "model")
      .map((m) => ({
        role: m.role,
        parts: [{ text: String(m.parts?.[0]?.text || m.text || "") }],
      }));

    contents.push({
      role: "user",
      parts: [{ text: userMessage }],
    });

    return contents;
  }

  async _generateContent({ contents, systemInstruction, tools }) {
    return this._withRetry(() =>
      this.ai.models.generateContent({
        model: this._getModelName(),
        contents,
        config: {
          systemInstruction,
          ...(tools ? { tools } : {}),
        },
      }),
    );
  }

  _getResponseText(response) {
    return response?.text || "";
  }

  // ─── Student/Teacher context ────────────────────────────────────────────────

  async _getStudentContext(userId) {
    const student = await Student.findOne({ userId });
    if (!student) return null;

    const enrollments = await ClassStudent.find({
      studentId: student._id,
      enrollmentStatus: "active",
    }).select("classId");

    const classIds = enrollments.map((e) => e.classId);
    const now = new Date();
    const todayStart = startOfDay(now);

    const [upcomingSchedules, recentSchedules] = await Promise.all([
      Schedule.find({
        classId: { $in: classIds },
        date: { $gte: todayStart, $lte: addDays(todayStart, 60) },
        status: { $ne: "cancelled" },
      })
        .populate("classId", "className")
        .populate("teacherId", "fullName")
        .populate("roomId", "name location")
        .sort({ date: 1 })
        .limit(50),
      Schedule.find({
        classId: { $in: classIds },
        date: { $gte: addDays(todayStart, -30), $lt: todayStart },
      })
        .populate("classId", "className")
        .populate("teacherId", "fullName")
        .populate("roomId", "name location")
        .sort({ date: -1 })
        .limit(10),
    ]);

    return { student, upcomingSchedules, recentSchedules };
  }

  async _getTeacherContext(userId) {
    const teacher = await Teacher.findOne({ userId });
    if (!teacher) return null;

    const now = new Date();
    const todayStart = startOfDay(now);

    const [upcomingSchedules, recentSchedules] = await Promise.all([
      Schedule.find({
        teacherId: teacher._id,
        date: { $gte: todayStart, $lte: addDays(todayStart, 60) },
        status: { $ne: "cancelled" },
      })
        .populate("classId", "className")
        .populate("roomId", "name location")
        .sort({ date: 1 })
        .limit(50),
      Schedule.find({
        teacherId: teacher._id,
        date: { $gte: addDays(todayStart, -30), $lt: todayStart },
      })
        .populate("classId", "className")
        .populate("roomId", "name location")
        .sort({ date: -1 })
        .limit(10),
    ]);

    return { teacher, upcomingSchedules, recentSchedules };
  }

  _formatSchedules(schedules) {
    if (!schedules || schedules.length === 0) return "  (Không có lịch)";
    return schedules
      .map((s) => {
        const d = new Date(s.date);
        const day = DAY_NAMES[d.getDay()];
        const dateStr = d.toLocaleDateString("vi-VN");
        const room = s.roomId?.name || "Chưa xác định";
        const location = s.roomId?.location ? ` (${s.roomId.location})` : "";
        const topic = s.topic ? ` | Chủ đề: ${s.topic}` : "";
        const teacher = s.teacherId?.fullName
          ? ` | GV: ${s.teacherId.fullName}`
          : "";
        return `  • ${day} ${dateStr} | ${s.startTime}–${s.endTime} | Lớp: ${s.classId?.className || ""} | Phòng: ${room}${location}${teacher}${topic}`;
      })
      .join("\n");
  }

  _isDailyQuotaError(err) {
    const message = String(err?.message || "");
    return (
      err?.code === "GEMINI_DAILY_QUOTA_EXCEEDED" ||
      /PerDay|GenerateRequestsPerDay|daily/i.test(message)
    );
  }

  _isRateLimitError(err) {
    const message = String(err?.message || "");
    return (
      err?.code === "GEMINI_DAILY_QUOTA_EXCEEDED" ||
      message.includes("429") ||
      message.includes("Too Many Requests") ||
      message.includes("RESOURCE_EXHAUSTED")
    );
  }

  _isOverloadedError(err) {
    const message = String(err?.message || "");
    return message.includes("503") || message.includes("overloaded");
  }

  _getFallbackDateRange(userMessage) {
    const text = normalizeText(userMessage);
    const today = startOfDay();

    if (text.includes("hom nay") || text.includes("today")) {
      return {
        label: "hôm nay",
        start: today,
        end: addDays(today, 1),
      };
    }

    if (
      text.includes("ngay mai") ||
      /\bmai\b/.test(text) ||
      text.includes("tomorrow")
    ) {
      const start = addDays(today, 1);
      return {
        label: "ngày mai",
        start,
        end: addDays(start, 1),
      };
    }

    if (
      text.includes("tuan sau") ||
      text.includes("tuan toi") ||
      text.includes("next week")
    ) {
      const start = addDays(startOfWeek(today), 7);
      return {
        label: "tuần sau",
        start,
        end: addDays(start, 7),
      };
    }

    if (text.includes("tuan nay") || text.includes("this week")) {
      const start = startOfWeek(today);
      return {
        label: "tuần này",
        start,
        end: addDays(start, 7),
      };
    }

    return null;
  }

  _isScheduleQuestion(userMessage) {
    const text = normalizeText(userMessage);
    return /lich|schedule|hom nay|ngay mai|\bmai\b|tuan nay|tuan sau|tuan toi|buoi|hoc|giang/.test(
      text,
    );
  }

  _dedupeSchedules(schedules) {
    const map = new Map();
    schedules.forEach((schedule) => {
      if (schedule?._id) map.set(schedule._id.toString(), schedule);
    });
    return Array.from(map.values()).sort((a, b) => {
      const dateDiff = new Date(a.date).getTime() - new Date(b.date).getTime();
      if (dateDiff !== 0) return dateDiff;
      return String(a.startTime || "").localeCompare(String(b.startTime || ""));
    });
  }

  _formatFallbackSchedules(schedules, role) {
    return schedules
      .map((schedule) => {
        const date = new Date(schedule.date);
        const dateText = date.toLocaleDateString("vi-VN");
        const dayText = DAY_NAMES[date.getDay()];
        const room = schedule.roomId?.name || "chưa có phòng";
        const className = schedule.classId?.className || "N/A";
        const teacher =
          role !== "teacher" && schedule.teacherId?.fullName
            ? ` | GV: ${schedule.teacherId.fullName}`
            : "";
        const topic = schedule.topic ? ` | Chủ đề: ${schedule.topic}` : "";
        return `- ${dayText} ${dateText}, ${schedule.startTime}-${schedule.endTime}: ${className} | Phòng: ${room}${teacher}${topic}`;
      })
      .join("\n");
  }

  _fallbackStudentTeacherChat(role, contextData, userMessage) {
    if (!this._isScheduleQuestion(userMessage)) return null;

    const scheduleLabel = role === "student" ? "lịch học" : "lịch giảng dạy";
    const upcomingSchedules = contextData.upcomingSchedules || [];
    const recentSchedules = contextData.recentSchedules || [];
    const allSchedules = this._dedupeSchedules([
      ...upcomingSchedules,
      ...recentSchedules,
    ]);
    const range = this._getFallbackDateRange(userMessage);
    const prefix =
      "Gemini đang vượt quota, mình trả lời nhanh từ dữ liệu lịch trong hệ thống.";

    if (range) {
      const schedules = allSchedules.filter((schedule) => {
        const date = new Date(schedule.date);
        return date >= range.start && date < range.end;
      });

      if (!schedules.length) {
        return {
          reply: `${prefix}\n\nBạn không có ${scheduleLabel} ${range.label}.`,
        };
      }

      return {
        reply: `${prefix}\n\n${scheduleLabel[0].toUpperCase()}${scheduleLabel.slice(1)} ${range.label}:\n${this._formatFallbackSchedules(schedules, role)}`,
      };
    }

    if (upcomingSchedules.length) {
      const schedules = this._dedupeSchedules(upcomingSchedules).slice(0, 8);
      return {
        reply: `${prefix}\n\n${scheduleLabel[0].toUpperCase()}${scheduleLabel.slice(1)} sắp tới:\n${this._formatFallbackSchedules(schedules, role)}`,
      };
    }

    if (recentSchedules.length) {
      const schedules = this._dedupeSchedules(recentSchedules).slice(-5);
      return {
        reply: `${prefix}\n\nHiện chưa có ${scheduleLabel} sắp tới. Các buổi gần đây nhất:\n${this._formatFallbackSchedules(schedules, role)}`,
      };
    }

    return {
      reply: `${prefix}\n\nKhông tìm thấy ${scheduleLabel} trong hệ thống.`,
    };
  }

  async _fallbackAdminChat(userMessage) {
    if (!this._isScheduleQuestion(userMessage)) return null;

    const today = startOfDay();
    const range = this._getFallbackDateRange(userMessage) || {
      label: "7 ngày tới",
      start: today,
      end: addDays(today, 7),
    };
    const filter = {
      date: { $gte: range.start, $lt: range.end },
      status: { $ne: "cancelled" },
    };

    const [total, schedules] = await Promise.all([
      Schedule.countDocuments(filter),
      Schedule.find(filter)
        .populate("classId", "className")
        .populate("teacherId", "fullName")
        .populate("roomId", "name location")
        .sort({ date: 1, startTime: 1 })
        .limit(10),
    ]);

    const prefix =
      "Gemini đang vượt quota, mình trả lời nhanh từ dữ liệu lịch trong hệ thống.";

    if (!total) {
      return {
        reply: `${prefix}\n\nKhông có lịch học ${range.label}.`,
      };
    }

    const moreText =
      total > schedules.length
        ? `\n\nCòn ${total - schedules.length} lịch khác. Bạn có thể lọc thêm trong màn Schedule.`
        : "";

    return {
      reply: `${prefix}\n\nCó ${total} lịch học ${range.label}:\n${this._formatFallbackSchedules(schedules, "admin")}${moreText}`,
    };
  }

  _buildStudentTeacherPrompt(role, contextData) {
    const todayStr = new Date().toLocaleDateString("vi-VN", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    let contextText;
    if (role === "student") {
      const { student, upcomingSchedules, recentSchedules } = contextData;
      contextText = `Học sinh: ${student.fullName} | Mã: ${student.studentCode} | Cấp độ: ${student.level}

Lịch học sắp tới (60 ngày tới):
${this._formatSchedules(upcomingSchedules)}

Lịch học gần đây (30 ngày qua):
${this._formatSchedules(recentSchedules)}`;
    } else {
      const { teacher, upcomingSchedules, recentSchedules } = contextData;
      contextText = `Giáo viên: ${teacher.fullName} | Mã: ${teacher.teacherCode}

Lịch giảng dạy sắp tới (60 ngày tới):
${this._formatSchedules(upcomingSchedules)}

Lịch giảng dạy gần đây (30 ngày qua):
${this._formatSchedules(recentSchedules)}`;
    }

    return `Bạn là trợ lý AI của Apollo English, hỗ trợ ${role === "student" ? "học sinh" : "giáo viên"} tra cứu lịch học.

Ngày hôm nay: ${todayStr}

DỮ LIỆU LỊCH HỌC:
${contextText}

HƯỚNG DẪN:
- Trả lời bằng tiếng Việt, thân thiện và súc tích
- Chỉ dùng dữ liệu lịch học được cung cấp ở trên để trả lời
- Nếu câu hỏi nằm ngoài phạm vi lịch học, hãy từ chối lịch sự
- Khi trả lời về ngày/giờ, luôn hiển thị thứ trong tuần`;
  }

  // ─── Admin tool executors ────────────────────────────────────────────────────

  async _execTool(name, args) {
    const lim = Math.min(args.limit || 10, 50);

    switch (name) {
      case "searchStudents": {
        const filter = {};
        if (args.search)
          filter.$or = [
            { fullName: { $regex: args.search, $options: "i" } },
            { studentCode: { $regex: args.search, $options: "i" } },
            { email: { $regex: args.search, $options: "i" } },
          ];
        if (args.level) filter.level = args.level;
        if (args.status) filter.status = args.status;

        const docs = await Student.find(filter).limit(lim).lean();
        return {
          total: await Student.countDocuments(filter),
          returned: docs.length,
          students: docs.map((s) => ({
            code: s.studentCode,
            name: s.fullName,
            level: s.level,
            status: s.status,
            email: s.email,
            phone: s.phone,
          })),
        };
      }

      case "searchTeachers": {
        const filter = {};
        if (args.search)
          filter.$or = [
            { fullName: { $regex: args.search, $options: "i" } },
            { teacherCode: { $regex: args.search, $options: "i" } },
          ];
        if (args.status) filter.status = args.status;

        const docs = await Teacher.find(filter).limit(lim).lean();
        return {
          total: await Teacher.countDocuments(filter),
          returned: docs.length,
          teachers: docs.map((t) => ({
            code: t.teacherCode,
            name: t.fullName,
            specialization: t.specialization,
            experience: `${t.yearsOfExperience} năm`,
            status: t.status,
            email: t.email,
          })),
        };
      }

      case "searchClasses": {
        const filter = {};
        if (args.search)
          filter.className = { $regex: args.search, $options: "i" };
        if (args.status) filter.status = args.status;

        if (args.teacherName) {
          const teachers = await Teacher.find({
            fullName: { $regex: args.teacherName, $options: "i" },
          }).select("_id");
          filter.teacherId = { $in: teachers.map((t) => t._id) };
        }
        if (args.level) {
          const cs = await Course.find({ level: args.level }).select("_id");
          filter.courseId = { $in: cs.map((c) => c._id) };
        }

        const docs = await Class.find(filter)
          .populate("teacherId", "fullName")
          .populate("courseId", "name level")
          .populate("roomId", "name")
          .limit(lim)
          .lean();

        return {
          total: await Class.countDocuments(filter),
          returned: docs.length,
          classes: docs.map((c) => ({
            name: c.className,
            status: c.status,
            teacher: c.teacherId?.fullName,
            course: c.courseId?.name,
            level: c.courseId?.level,
            room: c.roomId?.name,
            students: `${c.currentStudents}/${c.maxStudents}`,
            startDate: c.startDate?.toISOString().slice(0, 10),
            endDate: c.endDate?.toISOString().slice(0, 10),
          })),
        };
      }

      case "getClassDetails": {
        const cls = await Class.findOne({
          className: { $regex: args.className, $options: "i" },
        })
          .populate("teacherId", "fullName teacherCode phone email")
          .populate("courseId", "name level price duration_weeks")
          .populate("roomId", "name location capacity")
          .lean();

        if (!cls) return { error: `Không tìm thấy lớp "${args.className}"` };

        const [enrollments, schedules] = await Promise.all([
          ClassStudent.find({ classId: cls._id, enrollmentStatus: "active" })
            .populate("studentId", "fullName studentCode level phone email")
            .limit(30)
            .lean(),
          Schedule.find({ classId: cls._id })
            .sort({ date: 1 })
            .limit(10)
            .lean(),
        ]);

        return {
          class: {
            name: cls.className,
            status: cls.status,
            teacher: `${cls.teacherId?.fullName} (${cls.teacherId?.teacherCode}) | ${cls.teacherId?.email}`,
            course: `${cls.courseId?.name} | Cấp độ: ${cls.courseId?.level} | Học phí: ${cls.courseId?.price?.toLocaleString("vi-VN")}đ`,
            room: `${cls.roomId?.name} | ${cls.roomId?.location} | Sức chứa: ${cls.roomId?.capacity}`,
            students: `${cls.currentStudents}/${cls.maxStudents}`,
            startDate: cls.startDate?.toISOString().slice(0, 10),
            endDate: cls.endDate?.toISOString().slice(0, 10),
          },
          enrolledStudents: enrollments.map((e) => ({
            code: e.studentId?.studentCode,
            name: e.studentId?.fullName,
            level: e.studentId?.level,
            phone: e.studentId?.phone,
          })),
          schedules: schedules.map((s) => ({
            session: s.sessionNumber,
            date: s.date?.toISOString().slice(0, 10),
            time: `${s.startTime}–${s.endTime}`,
            topic: s.topic,
            status: s.status,
          })),
        };
      }

      case "searchRooms": {
        const filter = {};
        if (args.search) filter.name = { $regex: args.search, $options: "i" };
        if (args.status) filter.status = args.status;

        const docs = await Room.find(filter).limit(lim).lean();

        let schedulesByRoom = {};
        if (args.date) {
          const d = new Date(args.date);
          const nextDay = new Date(d.getTime() + 86400000);
          const scheds = await Schedule.find({
            date: { $gte: d, $lt: nextDay },
          })
            .populate("classId", "className")
            .populate("teacherId", "fullName")
            .lean();
          for (const s of scheds) {
            const rid = s.roomId?.toString();
            if (!rid) continue;
            if (!schedulesByRoom[rid]) schedulesByRoom[rid] = [];
            schedulesByRoom[rid].push(
              `${s.startTime}–${s.endTime} | ${s.classId?.className} | GV: ${s.teacherId?.fullName}`,
            );
          }
        }

        return {
          total: await Room.countDocuments(filter),
          returned: docs.length,
          rooms: docs.map((r) => ({
            name: r.name,
            capacity: r.capacity,
            location: r.location,
            facilities: r.facilities?.join(", "),
            status: r.status,
            ...(args.date && {
              schedules: schedulesByRoom[r._id.toString()] || ["Trống"],
            }),
          })),
        };
      }

      case "searchSchedules": {
        const filter = {};
        const lim2 = Math.min(args.limit || 20, 50);

        if (args.date) {
          const d = new Date(args.date);
          filter.date = { $gte: d, $lt: new Date(d.getTime() + 86400000) };
        } else if (args.startDate || args.endDate) {
          filter.date = {};
          if (args.startDate) filter.date.$gte = new Date(args.startDate);
          if (args.endDate) filter.date.$lte = new Date(args.endDate);
        }
        if (args.status) filter.status = args.status;

        if (args.teacherName) {
          const ts = await Teacher.find({
            fullName: { $regex: args.teacherName, $options: "i" },
          }).select("_id");
          filter.teacherId = { $in: ts.map((t) => t._id) };
        }
        if (args.roomName) {
          const room = await Room.findOne({
            name: { $regex: args.roomName, $options: "i" },
          });
          if (room) filter.roomId = room._id;
        }
        if (args.className) {
          const cls = await Class.findOne({
            className: { $regex: args.className, $options: "i" },
          });
          if (cls) filter.classId = cls._id;
        }

        const docs = await Schedule.find(filter)
          .populate("classId", "className")
          .populate("teacherId", "fullName")
          .populate("roomId", "name")
          .sort({ date: 1 })
          .limit(lim2)
          .lean();

        return {
          total: await Schedule.countDocuments(filter),
          returned: docs.length,
          schedules: docs.map((s) => ({
            date: s.date?.toISOString().slice(0, 10),
            time: `${s.startTime}–${s.endTime}`,
            class: s.classId?.className,
            teacher: s.teacherId?.fullName,
            room: s.roomId?.name,
            topic: s.topic,
            status: s.status,
          })),
        };
      }

      case "getStatistics": {
        const entities = args.entities || [
          "students",
          "teachers",
          "classes",
          "rooms",
          "schedules",
        ];
        const stats = {};
        const queries = [];

        if (entities.includes("students")) {
          queries.push(
            Student.countDocuments({}).then((n) => {
              stats.totalStudents = n;
            }),
            Student.countDocuments({ status: "active" }).then((n) => {
              stats.activeStudents = n;
            }),
          );
        }
        if (entities.includes("teachers")) {
          queries.push(
            Teacher.countDocuments({}).then((n) => {
              stats.totalTeachers = n;
            }),
            Teacher.countDocuments({ status: "active" }).then((n) => {
              stats.activeTeachers = n;
            }),
          );
        }
        if (entities.includes("classes")) {
          queries.push(
            Class.countDocuments({}).then((n) => {
              stats.totalClasses = n;
            }),
            Class.countDocuments({ status: "ongoing" }).then((n) => {
              stats.ongoingClasses = n;
            }),
            Class.countDocuments({ status: "upcoming" }).then((n) => {
              stats.upcomingClasses = n;
            }),
          );
        }
        if (entities.includes("rooms")) {
          queries.push(
            Room.countDocuments({}).then((n) => {
              stats.totalRooms = n;
            }),
            Room.countDocuments({ status: "available" }).then((n) => {
              stats.availableRooms = n;
            }),
          );
        }
        if (entities.includes("schedules")) {
          const now = new Date();
          queries.push(
            Schedule.countDocuments({
              status: "scheduled",
              date: { $gte: now },
            }).then((n) => {
              stats.upcomingSchedules = n;
            }),
            Schedule.countDocuments({ status: "completed" }).then((n) => {
              stats.completedSchedules = n;
            }),
          );
        }

        await Promise.all(queries);
        return stats;
      }

      default:
        return { error: `Hàm không xác định: ${name}` };
    }
  }

  // ─── Retry helper for rate limit errors ─────────────────────────────────────

  async _withRetry(fn, maxRetries = 2) {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (err) {
        const isDailyQuota = this._isDailyQuotaError(err);
        const isRateLimit = this._isRateLimitError(err);
        const isOverloaded = this._isOverloadedError(err);

        if (isDailyQuota) {
          throw createAiError(
            "GEMINI_DAILY_QUOTA_EXCEEDED",
            "Đã vượt giới hạn quota ngày của Gemini API. Nếu vừa đổi key, hãy đảm bảo key thuộc project còn quota và backend đã được restart.",
            429,
          );
        }

        if ((isRateLimit || isOverloaded) && attempt < maxRetries) {
          // Extract retry delay from error message if available, fallback to 3s
          const match = err.message?.match(/retryDelay.*?(\d+)s/);
          const delay = match ? parseInt(match[1]) * 1000 : 3000;
          logger.warn(
            `Gemini rate limit, retrying in ${delay}ms (attempt ${attempt + 1}/${maxRetries})`,
          );
          await new Promise((r) => setTimeout(r, delay));
          continue;
        }

        if (isRateLimit) {
          throw createAiError(
            "GEMINI_RATE_LIMITED",
            "Gemini API đang bị giới hạn tần suất. Vui lòng thử lại sau ít phút.",
            429,
          );
        }
        throw err;
      }
    }
  }

  // ─── Admin agentic RAG chat ──────────────────────────────────────────────────

  async _adminChat(userMessage, history = []) {
    const todayStr = new Date().toLocaleDateString("vi-VN", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const systemInstruction = `Bạn là trợ lý quản lý thông minh của trung tâm Anh ngữ Apollo English.
Ngày hôm nay: ${todayStr}

Bạn có thể tra cứu dữ liệu thực từ hệ thống bằng các công cụ được cung cấp.
Hãy chủ động gọi công cụ phù hợp để lấy thông tin chính xác trước khi trả lời.

HƯỚNG DẪN:
- Trả lời bằng tiếng Việt, rõ ràng và có cấu trúc
- Dùng danh sách, bảng hoặc tiêu đề để trình bày khi cần
- Nếu kết quả nhiều, tóm tắt và gợi ý cách lọc thêm
- Với câu hỏi thống kê, luôn gọi getStatistics trước`;

    try {
      const contents = this._buildContents(userMessage, history);
      let response = await this._generateContent({
        contents,
        systemInstruction,
        tools: ADMIN_TOOLS,
      });

      // Tool calling loop — Gemini calls functions until it has enough data
      let iterations = 0;
      while (iterations < 5) {
        const calls = response.functionCalls || [];
        if (!calls.length) break;

        iterations++;
        logger.info(
          `Admin RAG: tool call iteration ${iterations}, functions: ${calls.map((c) => c.name).join(", ")}`,
        );

        const modelContent = response.candidates?.[0]?.content;
        if (modelContent) contents.push(modelContent);

        const toolResultParts = await Promise.all(
          calls.map(async (fc) => ({
            functionResponse: {
              name: fc.name,
              ...(fc.id ? { id: fc.id } : {}),
              response: await this._execTool(fc.name, fc.args || {}),
            },
          })),
        );

        contents.push({
          role: "user",
          parts: toolResultParts,
        });

        response = await this._generateContent({
          contents,
          systemInstruction,
          tools: ADMIN_TOOLS,
        });
      }

      return { reply: this._getResponseText(response) };
    } catch (error) {
      if (
        this._isDailyQuotaError(error) ||
        error.code === "GEMINI_RATE_LIMITED"
      ) {
        const fallback = await this._fallbackAdminChat(userMessage);
        if (fallback) return fallback;
      }
      throw error;
    }
  }

  // ─── Public chat entry point ─────────────────────────────────────────────────

  async chat(userId, role, userMessage, history = []) {
    logger.info(
      `RAG AI chat: userId=${userId} role=${role} message="${userMessage.slice(0, 80)}"`,
    );

    if (role === "admin" || role === "staff") {
      return this._adminChat(userMessage, history);
    }

    let contextData;
    if (role === "student") {
      contextData = await this._getStudentContext(userId);
      if (!contextData)
        return {
          reply:
            "Không tìm thấy hồ sơ học sinh. Vui lòng liên hệ quản trị viên.",
        };
    } else if (role === "teacher") {
      contextData = await this._getTeacherContext(userId);
      if (!contextData)
        return {
          reply:
            "Không tìm thấy hồ sơ giáo viên. Vui lòng liên hệ quản trị viên.",
        };
    } else {
      return { reply: "Vai trò không hợp lệ." };
    }

    const systemInstruction = this._buildStudentTeacherPrompt(
      role,
      contextData,
    );
    const contents = this._buildContents(userMessage, history);

    try {
      const response = await this._generateContent({
        contents,
        systemInstruction,
      });
      return { reply: this._getResponseText(response) };
    } catch (error) {
      if (
        this._isDailyQuotaError(error) ||
        error.code === "GEMINI_RATE_LIMITED"
      ) {
        const fallback = this._fallbackStudentTeacherChat(
          role,
          contextData,
          userMessage,
        );
        if (fallback) return fallback;
      }
      throw error;
    }
  }
}

module.exports = new RagService();
