import { z } from "zod";

export const createStudentSchema = z.object({
  // User fields (we create the student's User record too)
  email: z.string().email(),
  password: z.string().min(6).default("changeme123"),
  name: z.string().min(1).max(120),
  phone: z.string().optional(),

  // Student fields
  admissionNo: z.string().min(1).max(40),
  rollNo: z.string().optional(),
  dateOfBirth: z.string().datetime().optional().or(z.string().length(0)).optional(),
  gender: z.string().optional(),
  address: z.string().optional(),
  classId: z.string().cuid().optional(),
  parentId: z.string().cuid().optional(),
});

export const updateStudentSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  phone: z.string().optional(),
  rollNo: z.string().optional(),
  dateOfBirth: z.string().datetime().optional(),
  gender: z.string().optional(),
  address: z.string().optional(),
  classId: z.string().cuid().nullable().optional(),
  parentId: z.string().cuid().nullable().optional(),
});

export const listStudentsQuerySchema = z.object({
  q: z.string().optional(),
  classId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
