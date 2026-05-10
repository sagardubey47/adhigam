import { Router } from "express";
import * as ctrl from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { loginSchema, registerSchema } from "../validators/auth.js";

const r = Router();

r.post("/register", validate({ body: registerSchema }), ctrl.register);
r.post("/login", validate({ body: loginSchema }), ctrl.login);
r.get("/me", authenticate, ctrl.me);

export default r;
