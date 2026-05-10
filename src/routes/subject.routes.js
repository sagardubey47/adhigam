import { Router } from "express";
import { z } from "zod";
import { prisma } from "../utils/prisma.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const r = Router();
r.use(authenticate);

const createSchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1),
  classId: z.string().cuid().optional(),
});
const updateSchema = createSchema.partial();

r.get("/", async (req, res) => {
  const where = req.query.classId ? { classId: String(req.query.classId) } : {};
  const items = await prisma.subject.findMany({
    where,
    include: {
      schoolClass: true,
      _count: { select: { teachers: true, exams: true } },
    },
    orderBy: { name: "asc" },
  });
  res.json(items);
});

r.post(
  "/",
  authorize("ADMIN"),
  validate({ body: createSchema }),
  async (req, res) => {
    res.status(201).json(await prisma.subject.create({ data: req.body }));
  }
);

r.patch(
  "/:id",
  authorize("ADMIN"),
  validate({ body: updateSchema }),
  async (req, res) => {
    res.json(
      await prisma.subject.update({ where: { id: req.params.id }, data: req.body })
    );
  }
);

r.delete("/:id", authorize("ADMIN"), async (req, res) => {
  await prisma.subject.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

export default r;
