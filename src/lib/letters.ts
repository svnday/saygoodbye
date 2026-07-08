import type {
  AdminLetter,
  AudioPayload,
  LetterDestination,
  LetterStatus,
  LetterSubmissionResult,
  LetterType,
  PublicLetter,
} from "@/lib/types";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

const voiceBucket = "voice-letters";

type CreateLetterInput = {
  type: LetterType;
  destination: LetterDestination;
  recipientName: string | null;
  contentText: string | null;
  audioBytes: Uint8Array | null;
  audioMimeType: string | null;
  audioDurationSeconds: number | null;
};

type DevLetter = {
  id: string;
  type: LetterType;
  destination: LetterDestination;
  status: LetterStatus;
  recipientName: string | null;
  contentText: string | null;
  audioBytes: Uint8Array | null;
  audioMimeType: string | null;
  audioDurationSeconds: number | null;
  createdAt: string;
  reviewedAt: string | null;
};

type LetterRow = {
  id: string;
  type: LetterType;
  destination?: LetterDestination;
  status?: LetterStatus;
  recipient_name: string | null;
  content_text: string | null;
  audio_path?: string | null;
  audio_mime_type?: string | null;
  audio_duration_seconds: number | null;
  created_at: string;
};

const globalStore = globalThis as typeof globalThis & {
  __sayGoodbyeLetters?: DevLetter[];
};

function seedDevLetters(): DevLetter[] {
  const now = Date.now();

  return [
    {
      id: "demo-letter-1",
      type: "text",
      destination: "wall",
      status: "approved",
      recipientName: "the person I was then",
      contentText:
        "I kept waiting for the right moment to say this cleanly. It never came, so I am leaving it here instead: thank you for carrying me as far as you could.",
      audioBytes: null,
      audioMimeType: null,
      audioDurationSeconds: null,
      createdAt: new Date(now - 1000 * 60 * 60 * 3).toISOString(),
      reviewedAt: new Date(now - 1000 * 60 * 30).toISOString(),
    },
    {
      id: "demo-letter-2",
      type: "text",
      destination: "wall",
      status: "pending",
      recipientName: "Dad",
      contentText:
        "I wish I had asked more questions. I hope some part of this still reaches you.",
      audioBytes: null,
      audioMimeType: null,
      audioDurationSeconds: null,
      createdAt: new Date(now - 1000 * 60 * 50).toISOString(),
      reviewedAt: null,
    },
  ];
}

function getDevStore() {
  globalStore.__sayGoodbyeLetters ??= seedDevLetters();
  return globalStore.__sayGoodbyeLetters;
}

function publicAudioUrl(letter: { id: string; type: LetterType }) {
  return letter.type === "voice" ? `/api/letters/${letter.id}/audio` : null;
}

function mapPublicLetter(row: LetterRow): PublicLetter {
  return {
    id: row.id,
    type: row.type,
    recipientName: row.recipient_name,
    contentText: row.content_text,
    audioDurationSeconds: row.audio_duration_seconds,
    createdAt: row.created_at,
    audioUrl: publicAudioUrl(row),
  };
}

function mapAdminLetter(row: LetterRow): AdminLetter {
  return {
    ...mapPublicLetter(row),
    destination: row.destination ?? "wall",
    status: row.status ?? "pending",
  };
}

function mapDevLetter(letter: DevLetter): LetterRow {
  return {
    id: letter.id,
    type: letter.type,
    destination: letter.destination,
    status: letter.status,
    recipient_name: letter.recipientName,
    content_text: letter.contentText,
    audio_duration_seconds: letter.audioDurationSeconds,
    created_at: letter.createdAt,
  };
}

function extensionFromMime(mimeType: string | null) {
  if (mimeType?.includes("ogg")) {
    return "ogg";
  }

  if (mimeType?.includes("mp4") || mimeType?.includes("m4a")) {
    return "m4a";
  }

  return "webm";
}

export async function createLetter(
  input: CreateLetterInput,
): Promise<LetterSubmissionResult> {
  if (!isSupabaseConfigured) {
    const id = crypto.randomUUID();
    const status = input.destination === "wall" ? "pending" : "approved";

    getDevStore().unshift({
      id,
      type: input.type,
      destination: input.destination,
      status,
      recipientName: input.recipientName,
      contentText: input.contentText,
      audioBytes: input.audioBytes,
      audioMimeType: input.audioMimeType,
      audioDurationSeconds: input.audioDurationSeconds,
      createdAt: new Date().toISOString(),
      reviewedAt: input.destination === "nowhere" ? new Date().toISOString() : null,
    });

    return { id, destination: input.destination, status };
  }

  const supabase = getSupabaseAdmin();

  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const id = crypto.randomUUID();
  let audioPath: string | null = null;

  if (input.type === "voice") {
    if (!input.audioBytes || !input.audioMimeType) {
      throw new Error("A voice letter requires audio.");
    }

    audioPath = `voice/${id}.${extensionFromMime(input.audioMimeType)}`;
    const upload = await supabase.storage
      .from(voiceBucket)
      .upload(audioPath, input.audioBytes, {
        contentType: input.audioMimeType,
        upsert: false,
      });

    if (upload.error) {
      throw upload.error;
    }
  }

  const insert = await supabase
    .from("letters")
    .insert({
      id,
      type: input.type,
      destination: input.destination,
      recipient_name: input.recipientName,
      content_text: input.contentText,
      audio_path: audioPath,
      audio_mime_type: input.audioMimeType,
      audio_duration_seconds: input.audioDurationSeconds,
    })
    .select("id,destination,status")
    .single();

  if (insert.error) {
    throw insert.error;
  }

  return insert.data as LetterSubmissionResult;
}

export async function listPublicLetters(): Promise<PublicLetter[]> {
  if (!isSupabaseConfigured) {
    return getDevStore()
      .filter((letter) => letter.destination === "wall" && letter.status === "approved")
      .map(mapDevLetter)
      .map(mapPublicLetter);
  }

  const supabase = getSupabaseAdmin();

  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const query = await supabase
    .from("letters")
    .select(
      "id,type,recipient_name,content_text,audio_duration_seconds,created_at",
    )
    .eq("destination", "wall")
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .limit(80);

  if (query.error) {
    throw query.error;
  }

  return (query.data as LetterRow[]).map(mapPublicLetter);
}

export async function listPendingLetters(): Promise<AdminLetter[]> {
  if (!isSupabaseConfigured) {
    return getDevStore()
      .filter((letter) => letter.destination === "wall" && letter.status === "pending")
      .map(mapDevLetter)
      .map(mapAdminLetter);
  }

  const supabase = getSupabaseAdmin();

  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const query = await supabase
    .from("letters")
    .select(
      "id,type,destination,status,recipient_name,content_text,audio_duration_seconds,created_at",
    )
    .eq("destination", "wall")
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(100);

  if (query.error) {
    throw query.error;
  }

  return (query.data as LetterRow[]).map(mapAdminLetter);
}

export async function moderateLetter(id: string, status: Extract<LetterStatus, "approved" | "rejected">) {
  if (!isSupabaseConfigured) {
    const letter = getDevStore().find((item) => item.id === id);

    if (!letter) {
      return null;
    }

    letter.status = status;
    letter.reviewedAt = new Date().toISOString();
    return mapAdminLetter(mapDevLetter(letter));
  }

  const supabase = getSupabaseAdmin();

  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const update = await supabase
    .from("letters")
    .update({
      status,
      reviewed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("destination", "wall")
    .eq("status", "pending")
    .select(
      "id,type,destination,status,recipient_name,content_text,audio_duration_seconds,created_at",
    )
    .single();

  if (update.error) {
    throw update.error;
  }

  return mapAdminLetter(update.data as LetterRow);
}

export async function getLetterAudio(
  id: string,
  adminAccess: boolean,
): Promise<AudioPayload | null> {
  if (!isSupabaseConfigured) {
    const letter = getDevStore().find((item) => item.id === id);

    if (
      !letter ||
      letter.type !== "voice" ||
      !letter.audioBytes ||
      (!adminAccess && (letter.destination !== "wall" || letter.status !== "approved"))
    ) {
      return null;
    }

    return {
      bytes: letter.audioBytes,
      mimeType: letter.audioMimeType ?? "audio/webm",
    };
  }

  const supabase = getSupabaseAdmin();

  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const query = await supabase
    .from("letters")
    .select("id,type,destination,status,audio_path,audio_mime_type")
    .eq("id", id)
    .single();

  if (query.error || !query.data) {
    return null;
  }

  const letter = query.data as LetterRow;

  if (
    letter.type !== "voice" ||
    !letter.audio_path ||
    (!adminAccess && (letter.destination !== "wall" || letter.status !== "approved"))
  ) {
    return null;
  }

  const download = await supabase.storage.from(voiceBucket).download(letter.audio_path);

  if (download.error) {
    throw download.error;
  }

  return {
    bytes: new Uint8Array(await download.data.arrayBuffer()),
    mimeType: letter.audio_mime_type ?? "audio/webm",
  };
}
