import "server-only";
import { ZodError } from "zod";
import { BookingError } from "@/lib/booking/rules";
import { ForbiddenError, UnauthenticatedError } from "@/lib/auth/session";

/**
 * Server action result. `error` is a message key under "errors" in the
 * message files, so the client always shows it in the user's language.
 */
export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string>; values?: Record<string, string | number> };

export class UserFacingError extends Error {
  constructor(
    public key: string,
    public values?: Record<string, string | number>,
  ) {
    super(key);
  }
}

export function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

export function fail(error: string, values?: Record<string, string | number>): ActionResult<never> {
  return { ok: false, error, values };
}

export async function runAction<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (err) {
    return toFailure(err);
  }
}

export function toFailure(err: unknown): ActionResult<never> {
  if (err instanceof BookingError) return { ok: false, error: `booking.${err.code}` };
  if (err instanceof ForbiddenError) return { ok: false, error: "forbidden" };
  if (err instanceof UnauthenticatedError) return { ok: false, error: "unauthenticated" };
  if (err instanceof UserFacingError) return { ok: false, error: err.key, values: err.values };
  if (err instanceof ZodError) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of err.issues) {
      const path = issue.path.join(".");
      if (path && !fieldErrors[path]) fieldErrors[path] = issue.message;
    }
    return { ok: false, error: "validation", fieldErrors };
  }
  // Next.js uses thrown errors for redirect()/notFound(); let those propagate.
  if (err && typeof err === "object" && "digest" in err && typeof (err as { digest: unknown }).digest === "string") {
    const digest = (err as { digest: string }).digest;
    if (digest.startsWith("NEXT_REDIRECT") || digest.startsWith("NEXT_HTTP_ERROR") || digest === "NEXT_NOT_FOUND") throw err;
  }
  console.error("[action] unexpected error", err);
  return { ok: false, error: "unexpected" };
}
