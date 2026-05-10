import { ZodError } from "zod";
import { badRequest } from "../utils/httpError.js";

/**
 * Validate req.body / req.query / req.params with a Zod schema.
 * Usage: router.post("/", validate({ body: someSchema }), handler)
 */
export function validate(schemas) {
  return (req, _res, next) => {
    try {
      if (schemas.body) req.body = schemas.body.parse(req.body);
      if (schemas.query) req.query = schemas.query.parse(req.query);
      if (schemas.params) req.params = schemas.params.parse(req.params);
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        return next(badRequest("Validation failed", err.flatten()));
      }
      next(err);
    }
  };
}
