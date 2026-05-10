import { Router } from "express";
import { z } from "zod";
import { prisma } from "../utils/prisma.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const r = Router();
r.use(authenticate);

const structureSchema = z.object({
  classId: z.string().cuid(),
  label: z.string().min(1),
  amount: z.number().positive(),
  dueDate: z.string().datetime(),
});

const paymentSchema = z.object({
  studentId: z.string().cuid(),
  feeStructureId: z.string().cuid(),
  amountPaid: z.number().nonnegative(),
  status: z.enum(["PENDING", "PAID", "PARTIAL", "OVERDUE", "WAIVED"]).default("PAID"),
  method: z.string().optional(),
  referenceNo: z.string().optional(),
  note: z.string().optional(),
  paidOn: z.string().datetime().optional(),
});

// --- Fee structures (per class) ---
r.get("/structures", async (req, res) => {
  const where = req.query.classId ? { classId: String(req.query.classId) } : {};
  res.json(
    await prisma.feeStructure.findMany({
      where,
      include: { schoolClass: true },
      orderBy: { dueDate: "asc" },
    })
  );
});

r.post(
  "/structures",
  authorize("ADMIN"),
  validate({ body: structureSchema }),
  async (req, res) => {
    const { dueDate, ...rest } = req.body;
    res.status(201).json(
      await prisma.feeStructure.create({ data: { ...rest, dueDate: new Date(dueDate) } })
    );
  }
);

// --- Payments ---
r.get("/payments", async (req, res) => {
  const { studentId, status } = req.query;
  const where = {
    ...(studentId ? { studentId: String(studentId) } : {}),
    ...(status ? { status: String(status) } : {}),
  };
  res.json(
    await prisma.feePayment.findMany({
      where,
      include: {
        feeStructure: true,
        student: { include: { user: { select: { name: true } } } },
      },
      orderBy: { createdAt: "desc" },
    })
  );
});

r.post(
  "/payments",
  authorize("ADMIN"),
  validate({ body: paymentSchema }),
  async (req, res) => {
    const { paidOn, ...rest } = req.body;
    res.status(201).json(
      await prisma.feePayment.create({
        data: { ...rest, paidOn: paidOn ? new Date(paidOn) : new Date() },
      })
    );
  }
);

r.patch("/payments/:id", authorize("ADMIN"), async (req, res) => {
  res.json(await prisma.feePayment.update({ where: { id: req.params.id }, data: req.body }));
});

export default r;
