// An error whose message is safe to show the user.
export class UserError extends Error {}

// Shared return type for form server actions driven by useActionState.
export type FormState = { error?: string; ok?: boolean };

export function posInt(v: FormDataEntryValue | null, field: string): number {
  const x = Number(String(v ?? "").trim());
  if (!Number.isInteger(x) || x < 1) throw new UserError(`${field} must be a whole number of 1 or more.`);
  return x;
}

export function nonNeg(v: FormDataEntryValue | null, field: string, fallback?: number): number {
  const s = String(v ?? "").trim();
  if (s === "" && fallback !== undefined) return fallback;
  const x = Number(s);
  if (!Number.isFinite(x) || x < 0) throw new UserError(`${field} must be 0 or more.`);
  return x;
}

// Optional non-negative number: empty input means "not set".
export function optNonNeg(v: FormDataEntryValue | null, field: string): number | null {
  const s = String(v ?? "").trim();
  if (s === "") return null;
  return nonNeg(s, field);
}
