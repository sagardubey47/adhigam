import bcrypt from "bcryptjs";
import { prisma } from "../utils/prisma.js";
import { notFound } from "../utils/httpError.js";

const studentInclude = {
  user: { select: { id: true, email: true, name: true, phone: true } },
  schoolClass: true,
  parent: {
    include: { user: { select: { id: true, name: true, email: true } } },
  },
};

export async function list({ q, classId, page, pageSize }) {
  const where = {
    AND: [
      classId ? { classId } : {},
      q
        ? {
            OR: [
              { admissionNo: { contains: q, mode: "insensitive" } },
              { rollNo: { contains: q, mode: "insensitive" } },
              { user: { name: { contains: q, mode: "insensitive" } } },
              { user: { email: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {},
    ],
  };

  const [items, total] = await Promise.all([
    prisma.student.findMany({
      where,
      include: studentInclude,
      orderBy: { admittedOn: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.student.count({ where }),
  ]);

  return { items, total, page, pageSize };
}

export async function getById(id) {
  const student = await prisma.student.findUnique({
    where: { id },
    include: studentInclude,
  });
  if (!student) throw notFound("Student not found");
  return student;
}

export async function create(input) {
  const {
    email,
    password,
    name,
    phone,
    admissionNo,
    rollNo,
    dateOfBirth,
    gender,
    address,
    classId,
    parentId,
  } = input;

  const passwordHash = await bcrypt.hash(password, 10);

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { email, passwordHash, name, phone, role: "STUDENT" },
    });
    return tx.student.create({
      data: {
        userId: user.id,
        admissionNo,
        rollNo,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
        gender,
        address,
        classId,
        parentId,
      },
      include: studentInclude,
    });
  });
}

export async function update(id, input) {
  const { name, phone, ...studentFields } = input;

  return prisma.$transaction(async (tx) => {
    const existing = await tx.student.findUnique({ where: { id } });
    if (!existing) throw notFound("Student not found");

    if (name !== undefined || phone !== undefined) {
      await tx.user.update({
        where: { id: existing.userId },
        data: { name, phone },
      });
    }

    return tx.student.update({
      where: { id },
      data: {
        ...studentFields,
        dateOfBirth: studentFields.dateOfBirth
          ? new Date(studentFields.dateOfBirth)
          : undefined,
      },
      include: studentInclude,
    });
  });
}

export async function remove(id) {
  const student = await prisma.student.findUnique({ where: { id } });
  if (!student) throw notFound("Student not found");
  // Cascade: deleting the user cascades to student.
  await prisma.user.delete({ where: { id: student.userId } });
  return { ok: true };
}
