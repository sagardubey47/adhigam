import { Router } from "express";
import * as ctrl from "../controllers/attendance.controller.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  markAttendanceSchema,
  listAttendanceQuerySchema,
} from "../validators/attendance.js";

const r = Router();

r.use(authenticate);

r.get("/", validate({ query: listAttendanceQuerySchema }), ctrl.list);
r.post(
  "/",
  authorize("ADMIN", "TEACHER"),
  validate({ body: markAttendanceSchema }),
  ctrl.mark
);
r.get("/student/:studentId/summary", ctrl.studentSummary);

export default r;
