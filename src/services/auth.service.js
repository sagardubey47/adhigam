import bcrypt from "bcryptjs";
import { prisma } from "../utils/prisma.js";
import { signToken } from "../utils/jwt.js";
import { conflict, unauthorized } from "../utils/httpError.js";

export async function register({ email, password, name, role, phone }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw conflict("Email already registered");

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { email, passwordHash, name, role, phone },
    select: { id: true, email: true, name: true, role: true },
  });
  return { user, token: signToken({ sub: user.id, role: user.role }) };
}

export async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.isActive) throw unauthorized("Invalid credentials");
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) throw unauthorized("Invalid credentials");

  const { passwordHash, ...safe } = user;
  return { user: safe, token: signToken({ sub: user.id, role: user.role }) };
}

export async function me(userId) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      phone: true,
      teacher: true,
      student: { include: { schoolClass: true } },
      parent: { include: { children: true } },
    },
  });
}
