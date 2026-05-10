import { Router } from "express";
import { z } from "zod";
import { prisma } from "../utils/prisma.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const r = Router();
r.use(authenticate);

const audienceEnum = z.enum(["ALL", "TEACHERS", "STUDENTS", "PARENTS"]);

const createSchema = z.object({
  title: z.string().min(1),
  body: z.string().min(1),
  audience: audienceEnum.default("ALL"),
});
const updateSchema = createSchema.partial();

r.get("/", async (req, res) => {
  const { role } = req.user;
  // Filter by role-relevant audience
  const audienceFilter =
    role === "ADMIN"
      ? {}
      : { OR: [{ audience: "ALL" }, { audience: `${role}S` }] };

  const items = await prisma.announcement.findMany({
    where: audienceFilter,
    include: { author: { select: { id: true, name: true, role: true } } },
    orderBy: { publishedAt: "desc" },
    take: 100,
  });
  res.json(items);
});

r.post(
  "/",
  authorize("ADMIN", "TEACHER"),
  validate({ body: createSchema }),
  async (req, res) => {
    res.status(201).json(
      await prisma.announcement.create({
        data: { ...req.body, authorId: req.user.id },
      })
    );
  }
);

r.patch(
  "/:id",
  authorize("ADMIN"),
  validate({ body: updateSchema }),
  async (req, res) => {
    res.json(
      await prisma.announcement.update({ where: { id: req.params.id }, data: req.body })
    );
  }
);

r.delete("/:id", authorize("ADMIN"), async (req, res) => {
  await prisma.announcement.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

export default r;
