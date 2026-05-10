import * as svc from "../services/auth.service.js";

export async function register(req, res) {
  const result = await svc.register(req.body);
  res.status(201).json(result);
}

export async function login(req, res) {
  const result = await svc.login(req.body);
  res.json(result);
}

export async function me(req, res) {
  const user = await svc.me(req.user.id);
  res.json(user);
}
