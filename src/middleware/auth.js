import { verifyToken } from "../utils/jwt.js";
import { unauthorized, forbidden } from "../utils/httpError.js";
import { prisma } from "../utils/prisma.js";

export async function authenticate(req, _res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) throw unauthorized("Missing token");

    const payload = verifyToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, role: true, isActive: true },
    });
    if (!user || !user.isActive) throw unauthorized("Invalid token");

    req.user = user;
    next();
  } catch (err) {
    next(err.name === "JsonWebTokenError" ? unauthorized("Invalid token") : err);
  }
}

export function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role))
      return next(forbidden("Insufficient permissions"));
    next();
  };
}
