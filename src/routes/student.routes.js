import { Router } from "express";
import * as ctrl from "../controllers/student.controller.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  createStudentSchema,
  updateStudentSchema,
  listStudentsQuerySchema,
} from "../validators/student.js";

const r = Router();

r.use(authenticate);

r.get("/", validate({ query: listStudentsQuerySchema }), ctrl.list);
r.get("/:id", ctrl.get);
r.post(
  "/",
  authorize("ADMIN"),
  validate({ body: createStudentSchema }),
  ctrl.create
);
r.patch(
  "/:id",
  authorize("ADMIN"),
  validate({ body: updateStudentSchema }),
  ctrl.update
);
r.delete("/:id", authorize("ADMIN"), ctrl.remove);

export default r;
