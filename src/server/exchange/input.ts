import { InputError } from "../http";

export function text(value: unknown, max: number, label: string): string;
export function text(value: unknown, max: number, label: string, optional: true): string | null;
export function text(value: unknown, max: number, label: string, optional = false) {
  if (optional && (value === undefined || value === null)) return null;
  if (typeof value !== "string" || value.includes("\0"))
    throw new InputError(`Enter a valid ${label}.`);
  const trimmed = value.trim();
  if (!trimmed && optional) return null;
  if (!trimmed || trimmed.length > max)
    throw new InputError(`Enter a ${label} between 1 and ${max} characters.`);
  return trimmed;
}

export function exchangeDate(value: unknown) {
  const clean = text(value, 10, "exchange date", true);
  if (!clean) return null;
  const parsed = new Date(clean + "T00:00:00Z");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(clean) ||
    !Number.isFinite(parsed.valueOf()) ||
    parsed.toISOString().slice(0, 10) !== clean
  )
    throw new InputError("Enter a valid exchange date.");
  return clean;
}
