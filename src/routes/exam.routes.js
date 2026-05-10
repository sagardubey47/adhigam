import { Router } from "express";
import { z } from "zod";
import { prisma } from "../utils/prisma.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const r = Router();
r.use(authenticate);

const createExamSchema = z.object({
  title: z.string().min(1),
  classId: z.string().cuid(),
  subjectId: z.string().cuid(),
  totalMarks: z.number().int().positive(),
  passMarks: z.number().int().nonnegative(),
  examDate: z.string().datetime(),
  authorId: z.string().cuid().optional(),
});

const gradeSchema = z.object({
  examId: z.string().cuid(),
  entries: z
    .array(
      z.object({
        studentId: z.string().cuid(),
        marks: z.number(),
        remark: z.string().optional(),
      })
    )
    .min(1),
});

r.get("/", async (req, res) => {
  const { classId, subjectId } = req.query;
  const where = {
    ...(classId ? { classId: String(classId) } : {}),
    ...(subjectId ? { subjectId: String(subjectId) } : {}),
  };
  const items = await prisma.exam.findMany({
    where,
    include: { subject: true, schoolClass: true, _count: { select: { grades: true } } },
    orderBy: { examDate: "desc" },
  });
  res.json(items);
});

r.get("/:id", async (req, res) => {
  const exam = await prisma.exam.findUnique({
    where: { id: req.params.id },
    include: {
      subject: true,
      schoolClass: true,
      grades: {
        include: { student: { include: { user: { select: { name: true } } } } },
      },
    },
  });
  res.json(exam);
});

r.post(
  "/",
  authorize("ADMIN", "TEACHER"),
  validate({ body: createExamSchema }),
  async (req, res) => {
    const { examDate, ...rest } = req.body;
    // If caller is a TEACHER and didn't specify authorId, attach their teacher id
    if (!rest.authorId && req.user.role === "TEACHER") {
      const teacher = await prisma.teacher.findUnique({
        where: { userId: req.user.id },
        select: { id: true },
      });
      if (teacher) rest.authorId = teacher.id;
    }
    res.status(201).json(
      await prisma.exam.create({
        data: { ...rest, examDate: new Date(examDate) },
      })
    );
  }
);

r.post(
  "/grades",
  authorize("ADMIN", "TEACHER"),
  validate({ body: gradeSchema }),
  async (req, res) => {
    const { examId, entries } = req.body;
    const ops = entries.map((e) =>
      prisma.grade.upsert({
        where: { examId_studentId: { examId, studentId: e.studentId } },
        create: { examId, ...e },
        update: { marks: e.marks, remark: e.remark },
      })
    );
    const result = await prisma.$transaction(ops);
    res.status(201).json({ ok: true, count: result.length });
  }
);

r.delete("/:id", authorize("ADMIN"), async (req, res) => {
  await prisma.exam.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

export default r;
