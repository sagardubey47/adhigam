import { Router } from "express";
import { z } from "zod";
import { prisma } from "../utils/prisma.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const r = Router();
r.use(authenticate);

const createSchema = z.object({
  name: z.string().min(1),
  section: z.string().min(1),
  academicYear: z.string().min(4),
  classTeacherId: z.string().cuid().optional(),
});
const updateSchema = createSchema.partial();

r.get("/", async (_req, res) => {
  const items = await prisma.schoolClass.findMany({
    include: {
      classTeacher: { include: { user: { select: { name: true } } } },
      _count: { select: { students: true, subjects: true } },
    },
    orderBy: [{ academicYear: "desc" }, { name: "asc" }, { section: "asc" }],
  });
  res.json(items);
});

r.get("/:id", async (req, res) => {
  const item = await prisma.schoolClass.findUnique({
    where: { id: req.params.id },
    include: {
      classTeacher: { include: { user: true } },
      students: { include: { user: { select: { name: true, email: true } } } },
      subjects: true,
    },
  });
  res.json(item);
});

r.post("/", authorize("ADMIN"), validate({ body: createSchema }), async (req, res) => {
  const created = await prisma.schoolClass.create({ data: req.body });
  res.status(201).json(created);
});

r.patch("/:id", authorize("ADMIN"), validate({ body: updateSchema }), async (req, res) => {
  const updated = await prisma.schoolClass.update({ where: { id: req.params.id }, data: req.body });
  res.json(updated);
});

r.delete("/:id", authorize("ADMIN"), async (req, res) => {
  await prisma.schoolClass.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

export default r;
