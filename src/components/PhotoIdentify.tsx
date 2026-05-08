import { useEffect, useRef, useState } from "react";
import { normalizeIngredient } from "../lib/normalize";

type Props = {
  existing: string[];
  onAddMany: (items: string[]) => void;
};

type Stage = "idle" | "previewing" | "uploading" | "review" | "error";

const MAX_BYTES = 6 * 1024 * 1024;

export function PhotoIdentify({ existing, onAddMany }: Props) {
  const [stage, setStage] = useState<Stage>("idle");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [detected, setDetected] = useState<string[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const reset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setDetected([]);
    setSelected(new Set());
    setError(null);
    setStage("idle");
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("That file doesn't look like an image.");
      setStage("error");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("That image is over 6 MB. Try a smaller photo.");
      setStage("error");
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setError(null);
    setStage("uploading");

    try {
      const form = new FormData();
      form.append("image", file);
      const resp = await fetch("/api/identify-ingredients", {
        method: "POST",
        body: form,
      });

      if (!resp.ok) {
        let message = "Something went wrong. Please try again.";
        try {
          const data = (await resp.json()) as { error?: string };
          if (data.error) message = data.error;
        } catch {
          // ignore
        }
        setError(message);
        setStage("error");
        return;
      }

      const data = (await resp.json()) as { ingredients?: string[] };
      const items = (data.ingredients ?? [])
        .map((i) => i.trim())
        .filter(Boolean);

      const existingNorm = new Set(existing.map(normalizeIngredient));
      const fresh: string[] = [];
      const seen = new Set<string>();
      for (const item of items) {
        const norm = normalizeIngredient(item);
        if (!norm || existingNorm.has(norm) || seen.has(norm)) continue;
        seen.add(norm);
        fresh.push(item);
      }

      if (fresh.length === 0) {
        setError(
          items.length > 0
            ? "Looks like everything in that photo is already in your pantry."
            : "Couldn't make out any plant-based ingredients in that photo. Try better lighting or a closer shot."
        );
        setStage("error");
        return;
      }

      setDetected(fresh);
      setSelected(new Set(fresh));
      setStage("review");
    } catch (err) {
      console.error(err);
      setError(
        "Couldn't reach the server. Check your connection and try again."
      );
      setStage("error");
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setStage("previewing");
      void handleFile(file);
    }
  };

  const toggle = (item: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(item)) next.delete(item);
      else next.add(item);
      return next;
    });
  };

  const confirm = () => {
    const chosen = detected.filter((i) => selected.has(i));
    if (chosen.length > 0) onAddMany(chosen);
    reset();
  };

  const isWorking = stage === "uploading" || stage === "previewing";

  return (
    <div className="mt-4 rounded-2xl border border-cream-200 bg-cream-50/70 p-4">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-terracotta-100 text-lg"
        >
          📸
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-leaf-900">
            Snap your fridge or pantry
          </p>
          <p className="mt-0.5 text-xs text-leaf-600">
            We'll spot the ingredients for you. Faster than typing them all in.
          </p>

          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={onFileChange}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onFileChange}
          />

          {stage === "idle" && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="btn-warm text-sm"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
                Take a photo
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-2xl border border-cream-300 bg-white px-4 py-3 text-sm font-medium text-terracotta-700 transition hover:bg-cream-100"
              >
                Upload from library
              </button>
            </div>
          )}

          {(stage === "previewing" || stage === "uploading") && previewUrl && (
            <div className="mt-3 flex items-center gap-3">
              <img
                src={previewUrl}
                alt="Preview"
                className="h-20 w-20 rounded-xl object-cover ring-1 ring-cream-200"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-terracotta-500 border-t-transparent"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-medium text-leaf-800">
                    Looking at your ingredients…
                  </p>
                </div>
                <button
                  type="button"
                  onClick={reset}
                  disabled={isWorking}
                  className="mt-1 text-xs text-leaf-500 underline-offset-2 hover:underline disabled:opacity-60"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {stage === "review" && (
            <div className="mt-3">
              {previewUrl && (
                <div className="mb-3 flex items-center gap-3">
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="h-14 w-14 rounded-xl object-cover ring-1 ring-cream-200"
                  />
                  <p className="text-sm text-leaf-800">
                    Found <span className="font-semibold">{detected.length}</span>{" "}
                    {detected.length === 1 ? "ingredient" : "ingredients"} —
                    tap to confirm.
                  </p>
                </div>
              )}
              <div className="flex flex-wrap gap-1.5">
                {detected.map((item) => {
                  const on = selected.has(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggle(item)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                        on
                          ? "bg-leaf-600 text-white shadow-soft"
                          : "bg-white text-leaf-600 ring-1 ring-leaf-200 hover:bg-leaf-50"
                      }`}
                      aria-pressed={on}
                    >
                      {on ? "✓ " : "+ "}
                      {item}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={confirm}
                  disabled={selected.size === 0}
                  className="btn-primary text-sm"
                >
                  Add {selected.size > 0 ? `${selected.size} ` : ""}to pantry
                </button>
                <button
                  type="button"
                  onClick={reset}
                  className="btn-ghost text-sm"
                >
                  Discard
                </button>
              </div>
            </div>
          )}

          {stage === "error" && (
            <div className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 ring-1 ring-amber-200">
              <p className="text-sm text-amber-900">{error}</p>
              <button
                type="button"
                onClick={reset}
                className="mt-2 text-xs font-semibold text-amber-800 underline-offset-2 hover:underline"
              >
                Try again
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
