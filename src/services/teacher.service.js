import bcrypt from "bcryptjs";
import { prisma } from "../utils/prisma.js";
import { notFound } from "../utils/httpError.js";

const teacherInclude = {
  user: { select: { id: true, email: true, name: true, phone: true } },
  subjects: true,
  classTeacherOf: true,
};

export async function list({ q, page, pageSize }) {
  const where = q
    ? {
        OR: [
          { employeeCode: { contains: q, mode: "insensitive" } },
          { user: { name: { contains: q, mode: "insensitive" } } },
          { user: { email: { contains: q, mode: "insensitive" } } },
        ],
      }
    : {};

  const [items, total] = await Promise.all([
    prisma.teacher.findMany({
      where,
      include: teacherInclude,
      orderBy: { joinedOn: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.teacher.count({ where }),
  ]);
  return { items, total, page, pageSize };
}

export async function getById(id) {
  const t = await prisma.teacher.findUnique({ where: { id }, include: teacherInclude });
  if (!t) throw notFound("Teacher not found");
  return t;
}

export async function create(input) {
  const { email, password, name, phone, employeeCode, qualification, subjectIds } = input;
  const passwordHash = await bcrypt.hash(password, 10);

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { email, passwordHash, name, phone, role: "TEACHER" },
    });
    return tx.teacher.create({
      data: {
        userId: user.id,
        employeeCode,
        qualification,
        subjects: subjectIds ? { connect: subjectIds.map((id) => ({ id })) } : undefined,
      },
      include: teacherInclude,
    });
  });
}

export async function update(id, input) {
  const { name, phone, qualification, subjectIds } = input;

  return prisma.$transaction(async (tx) => {
    const existing = await tx.teacher.findUnique({ where: { id } });
    if (!existing) throw notFound("Teacher not found");

    if (name !== undefined || phone !== undefined) {
      await tx.user.update({
        where: { id: existing.userId },
        data: { name, phone },
      });
    }

    return tx.teacher.update({
      where: { id },
      data: {
        qualification,
        subjects: subjectIds
          ? { set: subjectIds.map((sid) => ({ id: sid })) }
          : undefined,
      },
      include: teacherInclude,
    });
  });
}

export async function remove(id) {
  const t = await prisma.teacher.findUnique({ where: { id } });
  if (!t) throw notFound("Teacher not found");
  await prisma.user.delete({ where: { id: t.userId } });
  return { ok: true };
}
