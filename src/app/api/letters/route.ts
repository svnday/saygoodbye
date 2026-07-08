import { createLetter } from "@/lib/letters";
import {
  cleanOptionalString,
  maxAudioBytes,
  maxRecipientLength,
  maxTextLength,
  parseDestination,
  parseDuration,
  parseLetterType,
} from "@/lib/validation";

export const runtime = "nodejs";

const allowedAudioTypes = new Set(["audio/webm", "audio/mp4", "audio/ogg"]);

function jsonError(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const type = parseLetterType(formData.get("type"));
    const destination = parseDestination(formData.get("destination"));
    const recipientName = cleanOptionalString(
      formData.get("recipientName"),
      maxRecipientLength,
    );
    const audioDurationSeconds = parseDuration(formData.get("audioDurationSeconds"));

    if (type === "text") {
      const contentText = cleanOptionalString(formData.get("contentText"), maxTextLength);

      if (!contentText) {
        return jsonError("Write something before sending.");
      }

      const letter = await createLetter({
        type,
        destination,
        recipientName,
        contentText,
        audioBytes: null,
        audioMimeType: null,
        audioDurationSeconds: null,
      });

      return Response.json({ letter }, { status: 201 });
    }

    const audio = formData.get("audio");

    if (!(audio instanceof File) || audio.size === 0) {
      return jsonError("Record a voice message before sending.");
    }

    if (audio.size > maxAudioBytes) {
      return jsonError("Voice messages must be 15MB or smaller.");
    }

    if (audio.type && !allowedAudioTypes.has(audio.type)) {
      return jsonError("Use a webm, mp4, or ogg voice recording.");
    }

    const letter = await createLetter({
      type,
      destination,
      recipientName,
      contentText: null,
      audioBytes: new Uint8Array(await audio.arrayBuffer()),
      audioMimeType: audio.type || "audio/webm",
      audioDurationSeconds,
    });

    return Response.json({ letter }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "The letter could not be sent.";
    return jsonError(message, 500);
  }
}
