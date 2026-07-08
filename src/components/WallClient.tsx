"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import type { PublicLetter } from "@/lib/types";

export function WallClient() {
  const [letters, setLetters] = useState<PublicLetter[]>([]);
  const [selectedLetter, setSelectedLetter] = useState<PublicLetter | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    fetch("/api/wall")
      .then(async (response) => {
        const payload = (await response.json()) as {
          letters?: PublicLetter[];
          error?: string;
        };

        if (!response.ok) {
          throw new Error(payload.error ?? "The wall could not be loaded.");
        }

        if (mounted) {
          setLetters(payload.letters ?? []);
        }
      })
      .catch((loadError) => {
        if (mounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "The wall could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (mounted) {
          setIsLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  const placedLetters = useMemo(() => {
    return letters.map((letter, index) => ({
      letter,
      rotation: seededNumber(letter.id, -7, 7),
      offset: seededNumber(`${letter.id}-${index}`, -6, 6),
    }));
  }, [letters]);

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 py-10 sm:px-8">
      <div className="mb-8 max-w-2xl">
        <p className="text-sm text-neutral-500">The wall</p>
        <h1 className="mt-2 text-3xl font-semibold text-neutral-950 sm:text-5xl">
          Envelopes left behind.
        </h1>
        <p className="mt-4 text-neutral-600">
          Open one envelope at a time. Every letter here has been reviewed before
          becoming public.
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div className="h-36 animate-pulse rounded-lg bg-neutral-200" key={index} />
          ))}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      {!isLoading && !error && letters.length === 0 ? (
        <div className="rounded-lg border border-black/10 bg-white p-8 text-center text-neutral-600">
          No letters have been approved for the wall yet.
        </div>
      ) : null}

      <div className="wall-grid">
        {placedLetters.map(({ letter, rotation, offset }) => (
          <motion.button
            className="envelope-card"
            key={letter.id}
            onClick={() => setSelectedLetter(letter)}
            style={{ rotate: rotation, translateY: offset }}
            type="button"
            whileHover={{ y: -6, rotate: rotation / 2 }}
          >
            <span className="pin" />
            <span className="envelope-mini" />
            <span className="mt-4 block text-sm font-medium text-neutral-950">
              {letter.recipientName ? `To ${letter.recipientName}` : "Untitled"}
            </span>
            <span className="mt-1 block text-xs text-neutral-500">
              {letter.type === "voice" ? "Voice note" : "Letter"}
            </span>
          </motion.button>
        ))}
      </div>

      <AnimatePresence>
        {selectedLetter ? (
          <motion.div
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-30 flex items-center justify-center bg-white/85 px-5 py-8 backdrop-blur-sm"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
          >
            <motion.article
              animate={{ opacity: 1, scale: 1, rotateX: 0 }}
              className="max-h-[86vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-black/10 bg-white p-6 shadow-xl sm:p-8"
              exit={{ opacity: 0, scale: 0.92, rotateX: -24 }}
              initial={{ opacity: 0, scale: 0.92, rotateX: -24 }}
              transition={{ duration: 0.28 }}
            >
              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-neutral-500">
                    {selectedLetter.recipientName
                      ? `To ${selectedLetter.recipientName}`
                      : "Untitled"}
                  </p>
                  <h2 className="mt-1 text-2xl font-semibold text-neutral-950">
                    Opened letter
                  </h2>
                </div>
                <button
                  className="text-button"
                  onClick={() => setSelectedLetter(null)}
                  type="button"
                >
                  Close
                </button>
              </div>

              {selectedLetter.type === "text" ? (
                <p className="handwriting-display whitespace-pre-wrap text-[1.45rem] leading-9 text-stone-900">
                  {selectedLetter.contentText}
                </p>
              ) : (
                <div className="rounded-lg bg-neutral-100 p-4">
                  <p className="mb-3 text-sm text-neutral-600">
                    Voice note
                    {selectedLetter.audioDurationSeconds
                      ? `, ${formatSeconds(selectedLetter.audioDurationSeconds)}`
                      : ""}
                  </p>
                  <audio className="w-full" controls src={selectedLetter.audioUrl ?? ""}>
                    <track kind="captions" />
                  </audio>
                </div>
              )}
            </motion.article>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}

function seededNumber(seed: string, min: number, max: number) {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 9973;
  }

  return min + (hash / 9973) * (max - min);
}

function formatSeconds(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}
