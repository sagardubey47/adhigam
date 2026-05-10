import * as svc from "../services/attendance.service.js";

export async function mark(req, res) {
  const result = await svc.mark(req.body, req.user.id);
  res.status(201).json({ ok: true, count: result.length });
}
export async function list(req, res) {
  res.json(await svc.list(req.query));
}
export async function studentSummary(req, res) {
  res.json(await svc.summaryForStudent(req.params.studentId));
}
