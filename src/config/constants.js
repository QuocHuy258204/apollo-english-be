const ROLES = {
  ADMIN: 'admin',
  TEACHER: 'teacher',
  STAFF: 'staff',
  STUDENT: 'student',
};

const USER_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  SUSPENDED: 'suspended',
};

const STUDENT_STATUS = {
  ACTIVE: 'active',
  PAUSED: 'paused',
  GRADUATED: 'graduated',
  DROPPED: 'dropped',
};

const CLASS_STATUS = {
  UPCOMING: 'upcoming',
  ONGOING: 'ongoing',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
};

const ENROLLMENT_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  ENROLLED: 'enrolled',
  COMPLETED: 'completed',
};

const LEVELS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

const SCORE_TYPES = {
  MIDTERM: 'midterm',
  FINAL: 'final',
  HOMEWORK: 'homework',
  PARTICIPATION: 'participation',
};

const ATTENDANCE_STATUS = {
  PRESENT: 'present',
  ABSENT: 'absent',
  LATE: 'late',
  EXCUSED: 'excused',
};

module.exports = {
  ROLES,
  USER_STATUS,
  STUDENT_STATUS,
  CLASS_STATUS,
  ENROLLMENT_STATUS,
  LEVELS,
  SCORE_TYPES,
  ATTENDANCE_STATUS,
};
