import { Router } from "express";
import { z } from "zod";
import { prisma } from "../utils/prisma.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const r = Router();
r.use(authenticate);

const daySchema = z.enum(["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"]);

const createSchema = z.object({
  classId: z.string().cuid(),
  subjectId: z.string().cuid(),
  teacherId: z.string().cuid().optional(),
  day: daySchema,
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  room: z.string().optional(),
});
const updateSchema = createSchema.partial();

r.get("/", async (req, res) => {
  const { classId, teacherId } = req.query;
  const where = {
    ...(classId ? { classId: String(classId) } : {}),
    ...(teacherId ? { teacherId: String(teacherId) } : {}),
  };
  const items = await prisma.timetableSlot.findMany({
    where,
    include: {
      subject: true,
      teacher: { include: { user: { select: { name: true } } } },
      schoolClass: true,
    },
    orderBy: [{ day: "asc" }, { startTime: "asc" }],
  });
  res.json(items);
});

r.post("/", authorize("ADMIN"), validate({ body: createSchema }), async (req, res) => {
  res.status(201).json(await prisma.timetableSlot.create({ data: req.body }));
});

r.patch("/:id", authorize("ADMIN"), validate({ body: updateSchema }), async (req, res) => {
  res.json(await prisma.timetableSlot.update({ where: { id: req.params.id }, data: req.body }));
});

r.delete("/:id", authorize("ADMIN"), async (req, res) => {
  await prisma.timetableSlot.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

export default r;
