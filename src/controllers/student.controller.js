import * as svc from "../services/student.service.js";

export async function list(req, res) {
  res.json(await svc.list(req.query));
}
export async function get(req, res) {
  res.json(await svc.getById(req.params.id));
}
export async function create(req, res) {
  res.status(201).json(await svc.create(req.body));
}
export async function update(req, res) {
  res.json(await svc.update(req.params.id, req.body));
}
export async function remove(req, res) {
  res.json(await svc.remove(req.params.id));
}
