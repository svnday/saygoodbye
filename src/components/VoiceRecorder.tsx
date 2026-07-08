"use client";

import { useEffect, useRef, useState } from "react";

type VoiceRecorderProps = {
  audioBlob: Blob | null;
  durationSeconds: number | null;
  onRecordingComplete: (blob: Blob | null, durationSeconds: number | null) => void;
};

export function VoiceRecorder({
  audioBlob,
  durationSeconds,
  onRecordingComplete,
}: VoiceRecorderProps) {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef<number | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isRecording) {
      return;
    }

    const timer = window.setInterval(() => {
      if (startedAtRef.current) {
        setRecordingSeconds(
          Math.floor((Date.now() - startedAtRef.current) / 1000),
        );
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [isRecording]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function startRecording() {
    setError(null);
    onRecordingComplete(null, null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Voice recording is not available in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      startedAtRef.current = Date.now();
      setRecordingSeconds(0);

      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "";
      const recorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined,
      );

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const duration = startedAtRef.current
          ? Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000))
          : null;
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });

        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        startedAtRef.current = null;
        onRecordingComplete(blob, duration);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setError("Microphone permission was not granted.");
    }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;
    setIsRecording(false);
  }

  function clearRecording() {
    onRecordingComplete(null, null);
    setRecordingSeconds(0);
  }

  const playbackUrl = audioBlob ? URL.createObjectURL(audioBlob) : null;

  return (
    <div className="rounded-lg border border-black/10 bg-white p-5 shadow-sm">
      <div className="flex min-h-24 items-center justify-between gap-4 rounded-lg bg-neutral-100 px-4 py-3">
        <div className="flex items-center gap-3">
          <span
            className={`size-3 rounded-full ${
              isRecording ? "animate-pulse bg-red-500" : "bg-neutral-400"
            }`}
          />
          <div>
            <p className="text-sm font-medium text-neutral-950">
              {isRecording ? "Recording" : audioBlob ? "Voice note ready" : "Voice note"}
            </p>
            <p className="text-xs text-neutral-500">
              {isRecording
                ? formatSeconds(recordingSeconds)
                : durationSeconds
                  ? formatSeconds(durationSeconds)
                  : "Tap record when you are ready."}
            </p>
          </div>
        </div>
        <div className="flex h-12 items-center gap-1">
          {Array.from({ length: 18 }).map((_, index) => (
            <span
              className={`w-1 rounded-full bg-neutral-950/70 ${
                isRecording ? "animate-wave" : ""
              }`}
              key={index}
              style={{
                height: `${10 + ((index * 13) % 28)}px`,
                animationDelay: `${index * 45}ms`,
              }}
            />
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        {isRecording ? (
          <button className="primary-button" onClick={stopRecording} type="button">
            Stop
          </button>
        ) : (
          <button className="primary-button" onClick={startRecording} type="button">
            Record
          </button>
        )}
        {audioBlob ? (
          <button className="secondary-button" onClick={clearRecording} type="button">
            Clear
          </button>
        ) : null}
      </div>

      {playbackUrl ? (
        <audio className="mt-4 w-full" controls src={playbackUrl}>
          <track kind="captions" />
        </audio>
      ) : null}

      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
    </div>
  );
}

function formatSeconds(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}
