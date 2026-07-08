export type LetterType = "text" | "voice";

export type LetterDestination = "wall" | "nowhere";

export type LetterStatus = "pending" | "approved" | "rejected";

export type LetterSubmissionResult = {
  id: string;
  destination: LetterDestination;
  status: LetterStatus;
};

export type PublicLetter = {
  id: string;
  type: LetterType;
  recipientName: string | null;
  contentText: string | null;
  audioDurationSeconds: number | null;
  createdAt: string;
  audioUrl: string | null;
};

export type AdminLetter = PublicLetter & {
  destination: LetterDestination;
  status: LetterStatus;
};

export type AudioPayload = {
  bytes: Uint8Array;
  mimeType: string;
};
