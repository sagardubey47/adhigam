import { prisma } from "../utils/prisma.js";
import dayjs from "dayjs";

function toDay(value) {
  // Normalize to midnight UTC so (studentId, date) is stable per-day.
  const d = dayjs(value);
  if (!d.isValid()) throw new Error("Invalid date");
  return d.startOf("day").toDate();
}

/**
 * Mark attendance for a class on a given date (upsert per student).
 */
export async function mark({ classId, date, entries }, markedByUserId) {
  const day = toDay(date);

  // Find teacher profile of the marker (if any) — optional attribution.
  const teacher = markedByUserId
    ? await prisma.teacher.findUnique({ where: { userId: markedByUserId } })
    : null;

  const ops = entries.map((e) =>
    prisma.attendance.upsert({
      where: { studentId_date: { studentId: e.studentId, date: day } },
      create: {
        studentId: e.studentId,
        classId,
        date: day,
        status: e.status,
        remark: e.remark,
        markedById: teacher?.id,
      },
      update: {
        status: e.status,
        remark: e.remark,
        markedById: teacher?.id,
        classId,
      },
    })
  );

  return prisma.$transaction(ops);
}

export async function list(query) {
  const { classId, studentId, from, to, date } = query;
  const where = {
    ...(classId ? { classId } : {}),
    ...(studentId ? { studentId } : {}),
  };
  if (date) {
    where.date = toDay(date);
  } else if (from || to) {
    where.date = {};
    if (from) where.date.gte = toDay(from);
    if (to) where.date.lte = toDay(to);
  }

  return prisma.attendance.findMany({
    where,
    include: {
      student: { include: { user: { select: { id: true, name: true } } } },
    },
    orderBy: [{ date: "desc" }, { studentId: "asc" }],
    take: 500,
  });
}

/**
 * Summary: counts grouped by status for a student (useful for dashboards).
 */
export async function summaryForStudent(studentId) {
  const rows = await prisma.attendance.groupBy({
    by: ["status"],
    where: { studentId },
    _count: { _all: true },
  });
  return Object.fromEntries(rows.map((r) => [r.status, r._count._all]));
}
