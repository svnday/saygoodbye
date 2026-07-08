"use client";

import { useEffect, useState } from "react";
import type { AdminLetter, LetterStatus } from "@/lib/types";

export function AdminClient() {
  const [password, setPassword] = useState("");
  const [letters, setLetters] = useState<AdminLetter[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadQueue();
  }, []);

  async function loadQueue() {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/admin/letters", { cache: "no-store" });
      const payload = (await response.json().catch(() => null)) as {
        letters?: AdminLetter[];
        error?: string;
      } | null;

      if (response.status === 401) {
        setIsAuthenticated(false);
        setLetters([]);
        return;
      }

      if (!response.ok) {
        throw new Error(payload?.error ?? "The queue could not be loaded.");
      }

      setIsAuthenticated(true);
      setLetters(payload?.letters ?? []);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "The queue could not be loaded.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });

    if (!response.ok) {
      setError("Invalid password.");
      return;
    }

    setPassword("");
    await loadQueue();
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setIsAuthenticated(false);
    setLetters([]);
  }

  async function reviewLetter(
    id: string,
    status: Extract<LetterStatus, "approved" | "rejected">,
  ) {
    setError(null);

    const response = await fetch(`/api/admin/letters/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const payload = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;

    if (!response.ok) {
      setError(payload?.error ?? "The letter could not be reviewed.");
      return;
    }

    setLetters((current) => current.filter((letter) => letter.id !== id));
  }

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 py-10 sm:px-8">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-neutral-500">Admin</p>
          <h1 className="mt-2 text-3xl font-semibold text-neutral-950 sm:text-5xl">
            Moderation queue
          </h1>
        </div>
        {isAuthenticated ? (
          <button className="secondary-button" onClick={logout} type="button">
            Log out
          </button>
        ) : null}
      </div>

      {!isAuthenticated && !isLoading ? (
        <form
          className="max-w-md rounded-lg border border-black/10 bg-white p-5 shadow-sm"
          onSubmit={login}
        >
          <label className="block text-sm font-medium text-neutral-700">
            Password
            <input
              className="mt-2 w-full rounded-lg border border-black/10 px-4 py-3 outline-none transition focus:border-neutral-500"
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              value={password}
            />
          </label>
          <button className="primary-button mt-4" type="submit">
            Enter
          </button>
          <p className="mt-4 text-xs leading-5 text-neutral-500">
            Local development password defaults to admin unless ADMIN_PASSWORD
            is set.
          </p>
        </form>
      ) : null}

      {error ? (
        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      {isAuthenticated ? (
        <div className="grid gap-4">
          {letters.length === 0 ? (
            <div className="rounded-lg border border-black/10 bg-white p-8 text-center text-neutral-600">
              Nothing is waiting for review.
            </div>
          ) : null}

          {letters.map((letter) => (
            <article
              className="rounded-lg border border-black/10 bg-white p-5 shadow-sm"
              key={letter.id}
            >
              <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-neutral-500">
                    {letter.recipientName ? `To ${letter.recipientName}` : "Untitled"}
                  </p>
                  <h2 className="mt-1 text-lg font-semibold text-neutral-950">
                    {letter.type === "voice" ? "Voice note" : "Written letter"}
                  </h2>
                </div>
                <p className="text-xs text-neutral-500">
                  {new Date(letter.createdAt).toLocaleString()}
                </p>
              </div>

              {letter.type === "text" ? (
                <p className="handwriting-display whitespace-pre-wrap rounded-lg bg-neutral-50 p-4 text-[1.35rem] leading-8 text-stone-900">
                  {letter.contentText}
                </p>
              ) : (
                <audio className="w-full" controls src={letter.audioUrl ?? ""}>
                  <track kind="captions" />
                </audio>
              )}

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  className="primary-button"
                  onClick={() => reviewLetter(letter.id, "approved")}
                  type="button"
                >
                  Approve
                </button>
                <button
                  className="secondary-button"
                  onClick={() => reviewLetter(letter.id, "rejected")}
                  type="button"
                >
                  Reject
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  );
}
