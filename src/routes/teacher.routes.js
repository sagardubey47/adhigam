import { Router } from "express";
import * as ctrl from "../controllers/teacher.controller.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  createTeacherSchema,
  updateTeacherSchema,
  listTeachersQuerySchema,
} from "../validators/teacher.js";

const r = Router();

r.use(authenticate);

r.get("/", validate({ query: listTeachersQuerySchema }), ctrl.list);
r.get("/:id", ctrl.get);
r.post("/", authorize("ADMIN"), validate({ body: createTeacherSchema }), ctrl.create);
r.patch("/:id", authorize("ADMIN"), validate({ body: updateTeacherSchema }), ctrl.update);
r.delete("/:id", authorize("ADMIN"), ctrl.remove);

export default r;
