import { z } from "zod";

const statusEnum = z.enum(["PRESENT", "ABSENT", "LATE", "EXCUSED"]);

export const markAttendanceSchema = z.object({
  classId: z.string().cuid(),
  date: z.string(), // ISO date "YYYY-MM-DD" or full ISO
  entries: z
    .array(
      z.object({
        studentId: z.string().cuid(),
        status: statusEnum,
        remark: z.string().optional(),
      })
    )
    .min(1),
});

export const listAttendanceQuerySchema = z.object({
  classId: z.string().cuid().optional(),
  studentId: z.string().cuid().optional(),
  from: z.string().optional(), // YYYY-MM-DD
  to: z.string().optional(),
  date: z.string().optional(),
});
