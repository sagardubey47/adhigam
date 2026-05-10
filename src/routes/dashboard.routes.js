import { Router } from "express";
import { prisma } from "../utils/prisma.js";
import { authenticate } from "../middleware/auth.js";
import dayjs from "dayjs";

const r = Router();
r.use(authenticate);

/**
 * Role-aware summary.
 * ADMIN   → counts across the school
 * TEACHER → their classes + today's attendance snapshot
 * STUDENT → their own attendance & upcoming exams
 * PARENT  → their children's quick stats
 */
r.get("/summary", async (req, res) => {
  const { role, id: userId } = req.user;

  if (role === "ADMIN") {
    const [students, teachers, classes, announcements] = await Promise.all([
      prisma.student.count(),
      prisma.teacher.count(),
      prisma.schoolClass.count(),
      prisma.announcement.count(),
    ]);
    const today = dayjs().startOf("day").toDate();
    const presentToday = await prisma.attendance.count({
      where: { date: today, status: "PRESENT" },
    });
    return res.json({
      role,
      counts: { students, teachers, classes, announcements, presentToday },
    });
  }

  if (role === "TEACHER") {
    const teacher = await prisma.teacher.findUnique({
      where: { userId },
      include: { classTeacherOf: true, subjects: true },
    });
    const today = dayjs().startOf("day").toDate();
    const attendanceToday = await prisma.attendance.count({
      where: {
        date: today,
        classId: { in: teacher?.classTeacherOf.map((c) => c.id) ?? [] },
      },
    });
    return res.json({
      role,
      teacher,
      attendanceToday,
    });
  }

  if (role === "STUDENT") {
    const student = await prisma.student.findUnique({
      where: { userId },
      include: { schoolClass: true },
    });
    if (!student) return res.json({ role });
    const [attendance, upcomingExams, pendingFees] = await Promise.all([
      prisma.attendance.groupBy({
        by: ["status"],
        where: { studentId: student.id },
        _count: { _all: true },
      }),
      prisma.exam.findMany({
        where: {
          classId: student.classId ?? undefined,
          examDate: { gte: new Date() },
        },
        orderBy: { examDate: "asc" },
        take: 5,
      }),
      prisma.feePayment.findMany({
        where: { studentId: student.id, status: { in: ["PENDING", "PARTIAL", "OVERDUE"] } },
        include: { feeStructure: true },
      }),
    ]);
    return res.json({ role, student, attendance, upcomingExams, pendingFees });
  }

  if (role === "PARENT") {
    const parent = await prisma.parent.findUnique({
      where: { userId },
      include: { children: { include: { schoolClass: true } } },
    });
    return res.json({ role, parent });
  }

  res.json({ role });
});

export default r;
