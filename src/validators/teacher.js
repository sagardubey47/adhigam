import { z } from "zod";

export const createTeacherSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).default("changeme123"),
  name: z.string().min(1).max(120),
  phone: z.string().optional(),
  employeeCode: z.string().min(1).max(40),
  qualification: z.string().optional(),
  subjectIds: z.array(z.string().cuid()).optional(),
});

export const updateTeacherSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  phone: z.string().optional(),
  qualification: z.string().optional(),
  subjectIds: z.array(z.string().cuid()).optional(),
});

export const listTeachersQuerySchema = z.object({
  q: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
