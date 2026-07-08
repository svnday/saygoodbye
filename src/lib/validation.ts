import { z } from "zod";
import type { LetterDestination, LetterType } from "@/lib/types";

export const maxTextLength = 4000;
export const maxRecipientLength = 100;
export const maxAudioBytes = 15 * 1024 * 1024;
export const maxAudioSeconds = 200;

export const destinationSchema = z.enum(["wall", "nowhere"]);
export const letterTypeSchema = z.enum(["text", "voice"]);

export function cleanOptionalString(value: FormDataEntryValue | null, limit: number) {
  if (typeof value !== "string") {
    return null;
  }

  const cleaned = value.trim();
  return cleaned.length > 0 ? cleaned.slice(0, limit) : null;
}

export function parseDestination(value: FormDataEntryValue | null): LetterDestination {
  const parsed = destinationSchema.safeParse(value);

  if (!parsed.success) {
    throw new Error("Choose where this should be sent.");
  }

  return parsed.data;
}

export function parseLetterType(value: FormDataEntryValue | null): LetterType {
  const parsed = letterTypeSchema.safeParse(value);

  if (!parsed.success) {
    throw new Error("Choose whether this is a written or voice letter.");
  }

  return parsed.data;
}

export function parseDuration(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || value.trim() === "") {
    return null;
  }

  const duration = Math.round(Number(value));

  if (!Number.isFinite(duration) || duration < 0 || duration > maxAudioSeconds) {
    throw new Error("Voice messages must be under 3 minutes and 20 seconds.");
  }

  return duration;
}
