"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useMemo, useState } from "react";
import { HandwritingField } from "@/components/HandwritingField";
import { SendAnimation } from "@/components/SendAnimation";
import { VoiceRecorder } from "@/components/VoiceRecorder";
import type { LetterDestination, LetterType } from "@/lib/types";

type Stage = "idle" | "compose" | "choosing" | "sending" | "sent";

export function ComposeExperience() {
  const [stage, setStage] = useState<Stage>("idle");
  const [mode, setMode] = useState<LetterType>("text");
  const [recipientName, setRecipientName] = useState("");
  const [contentText, setContentText] = useState("");
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioDurationSeconds, setAudioDurationSeconds] = useState<number | null>(
    null,
  );
  const [destination, setDestination] = useState<LetterDestination | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canSend = useMemo(() => {
    return mode === "text" ? contentText.trim().length > 0 : Boolean(audioBlob);
  }, [audioBlob, contentText, mode]);

  function begin(nextMode: LetterType) {
    setMode(nextMode);
    setStage("compose");
    setError(null);
  }

  function reset() {
    setStage("idle");
    setRecipientName("");
    setContentText("");
    setAudioBlob(null);
    setAudioDurationSeconds(null);
    setDestination(null);
    setMessage(null);
    setError(null);
  }

  async function submitLetter(nextDestination: LetterDestination) {
    setDestination(nextDestination);
    setStage("sending");
    setError(null);

    const formData = new FormData();
    formData.set("type", mode);
    formData.set("destination", nextDestination);
    formData.set("recipientName", recipientName);

    if (mode === "text") {
      formData.set("contentText", contentText);
    } else if (audioBlob) {
      formData.set("audioDurationSeconds", String(audioDurationSeconds ?? ""));
      formData.set("audio", audioBlob, `voice-note.${audioExtension(audioBlob.type)}`);
    }

    try {
      const response = await fetch("/api/letters", {
        method: "POST",
        body: formData,
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        throw new Error(payload?.error ?? "The letter could not be sent.");
      }

      window.setTimeout(() => {
        setMessage(
          nextDestination === "wall"
            ? "Your letter is in the review queue. If approved, it will appear on the wall soon."
            : "Your letter was sent into nowhere.",
        );
        setStage("sent");
      }, 950);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "The letter could not be sent.",
      );
      setStage("compose");
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 py-10 sm:px-8">
      <div className="mb-8 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm text-neutral-500">Anonymous letters and voice notes</p>
          <h1 className="mt-2 text-3xl font-semibold text-neutral-950 sm:text-5xl">
            Say what never got said.
          </h1>
        </div>
        <Link className="secondary-button hidden sm:inline-flex" href="/wall">
          Visit the wall
        </Link>
      </div>

      <AnimatePresence mode="wait">
        {stage === "idle" ? (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-1 items-center justify-center"
            exit={{ opacity: 0, y: -12 }}
            initial={{ opacity: 0, y: 12 }}
            key="idle"
          >
            <div className="w-full max-w-xl text-center">
              <p className="mx-auto mb-8 max-w-md text-balance text-neutral-600">
                Write a letter or leave a voice message for someone you can no
                longer speak to. Send it privately, or submit it to the wall for
                review.
              </p>
              <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
                <button className="start-button" onClick={() => begin("text")} type="button">
                  Start writing
                </button>
                <button className="secondary-button" onClick={() => begin("voice")} type="button">
                  Record a voice note
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}

        {stage === "compose" || stage === "choosing" ? (
          <motion.div
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="mx-auto w-full max-w-3xl"
            exit={{ opacity: 0, scale: 0.98, y: 16 }}
            initial={{ opacity: 0, scale: 0.82, y: 40 }}
            key="compose"
            transition={{ duration: 0.45, ease: "easeOut" }}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="rounded-lg border border-black/10 bg-white p-1">
                <button
                  className={`segmented-button ${mode === "text" ? "is-active" : ""}`}
                  onClick={() => setMode("text")}
                  type="button"
                >
                  Write
                </button>
                <button
                  className={`segmented-button ${mode === "voice" ? "is-active" : ""}`}
                  onClick={() => setMode("voice")}
                  type="button"
                >
                  Record
                </button>
              </div>
              <button className="text-button" onClick={reset} type="button">
                Start over
              </button>
            </div>

            <motion.div className="paper-shell" layout>
              <label className="mb-4 block text-sm font-medium text-neutral-700">
                To
                <input
                  className="mt-2 w-full rounded-lg border border-black/10 bg-white px-4 py-3 text-base outline-none transition focus:border-neutral-500"
                  maxLength={100}
                  onChange={(event) => setRecipientName(event.target.value)}
                  placeholder="Optional"
                  value={recipientName}
                />
              </label>

              {mode === "text" ? (
                <HandwritingField onChange={setContentText} value={contentText} />
              ) : (
                <VoiceRecorder
                  audioBlob={audioBlob}
                  durationSeconds={audioDurationSeconds}
                  onRecordingComplete={(blob, duration) => {
                    setAudioBlob(blob);
                    setAudioDurationSeconds(duration);
                  }}
                />
              )}

              {error ? <p className="mt-4 text-sm text-red-700">{error}</p> : null}

              <div className="mt-6 flex justify-end">
                <button
                  className="primary-button"
                  disabled={!canSend}
                  onClick={() => setStage("choosing")}
                  type="button"
                >
                  Send
                </button>
              </div>
            </motion.div>

            <AnimatePresence>
              {stage === "choosing" ? (
                <motion.div
                  animate={{ opacity: 1 }}
                  className="fixed inset-0 z-30 flex items-center justify-center bg-white/80 px-5 backdrop-blur-sm"
                  exit={{ opacity: 0 }}
                  initial={{ opacity: 0 }}
                >
                  <motion.div
                    animate={{ y: 0, opacity: 1 }}
                    className="w-full max-w-md rounded-lg border border-black/10 bg-white p-6 shadow-xl"
                    exit={{ y: 16, opacity: 0 }}
                    initial={{ y: 16, opacity: 0 }}
                  >
                    <h2 className="text-xl font-semibold text-neutral-950">
                      Where should it go?
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-neutral-600">
                      Letters sent to the wall wait for review before anyone else
                      can read them. Letters sent nowhere are stored privately.
                    </p>
                    <div className="mt-6 grid gap-3">
                      <button
                        className="primary-button justify-center"
                        onClick={() => submitLetter("wall")}
                        type="button"
                      >
                        Send to the wall
                      </button>
                      <button
                        className="secondary-button justify-center"
                        onClick={() => submitLetter("nowhere")}
                        type="button"
                      >
                        Send into nowhere
                      </button>
                      <button
                        className="text-button justify-center"
                        onClick={() => setStage("compose")}
                        type="button"
                      >
                        Keep editing
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </motion.div>
        ) : null}

        {stage === "sent" ? (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center text-center"
            exit={{ opacity: 0, y: -16 }}
            initial={{ opacity: 0, y: 16 }}
            key="sent"
          >
            <div className="mb-6 h-28 w-40 rounded-lg border border-black/15 bg-white shadow-sm envelope-static" />
            <h2 className="text-2xl font-semibold text-neutral-950">Sent</h2>
            <p className="mt-3 text-neutral-600">{message}</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button className="primary-button" onClick={reset} type="button">
                Write another
              </button>
              {destination === "wall" ? (
                <Link className="secondary-button" href="/wall">
                  Visit the wall
                </Link>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {stage === "sending" ? <SendAnimation /> : null}
    </section>
  );
}

function audioExtension(mimeType: string) {
  if (mimeType.includes("ogg")) {
    return "ogg";
  }

  if (mimeType.includes("mp4")) {
    return "m4a";
  }

  return "webm";
}
