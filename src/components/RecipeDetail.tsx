import { useEffect } from "react";
import type { RecipeMatch } from "../types";
import { normalizeIngredient } from "../lib/normalize";
import { HeartButton } from "./HeartButton";

type Props = {
  match: RecipeMatch;
  pantry: string[];
  onClose: () => void;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
};

export function RecipeDetail({
  match,
  pantry,
  onClose,
  isFavorite,
  onToggleFavorite,
}: Props) {
  const { recipe, missing } = match;
  const pantrySet = new Set(pantry.map(normalizeIngredient));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-leaf-900/40 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-leaf-100 bg-white/95 px-6 py-4 backdrop-blur">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-leaf-100 text-xl">
              {recipe.emoji}
            </span>
            <div>
              <h2
                id="recipe-title"
                className="text-xl font-semibold leading-tight text-leaf-900"
              >
                {recipe.title}
              </h2>
              <p className="text-xs uppercase tracking-wide text-leaf-500">
                {recipe.minutes} min · serves {recipe.servings}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <HeartButton
              active={isFavorite}
              onToggle={() => onToggleFavorite(recipe.id)}
            />
            <button
              type="button"
              aria-label="Close recipe"
              onClick={onClose}
              className="rounded-full p-2 text-leaf-600 transition hover:bg-leaf-100"
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        <div className="px-6 py-5">
          <p className="text-base leading-relaxed text-leaf-700">
            {recipe.description}
          </p>

          {recipe.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {recipe.tags.map((t) => (
                <span key={t} className="chip text-xs">
                  {t}
                </span>
              ))}
            </div>
          )}

          {missing.length > 0 && (
            <div className="mt-5 rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200">
              <p className="text-sm font-semibold text-amber-900">
                You'll need {missing.length} more{" "}
                {missing.length === 1 ? "ingredient" : "ingredients"}:
              </p>
              <p className="mt-1 text-sm text-amber-800">
                {missing.join(", ")}
              </p>
            </div>
          )}

          <div className="mt-6 grid gap-6 sm:grid-cols-[1fr_2fr]">
            <section>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-leaf-500">
                Ingredients
              </h3>
              <ul className="mt-3 space-y-2">
                {recipe.ingredients.map((ing) => {
                  const have = pantrySet.has(normalizeIngredient(ing.name));
                  return (
                    <li
                      key={ing.name}
                      className="flex items-start gap-2 text-sm text-leaf-800"
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                          have
                            ? "bg-leaf-500 text-white"
                            : "bg-leaf-100 text-leaf-400"
                        }`}
                        aria-hidden="true"
                      >
                        {have ? "✓" : ""}
                      </span>
                      <span>
                        <span className="font-medium">{ing.name}</span>
                        {ing.amount ? (
                          <span className="text-leaf-600"> — {ing.amount}</span>
                        ) : null}
                        {ing.optional ? (
                          <span className="text-leaf-500"> (optional)</span>
                        ) : null}
                      </span>
                    </li>
                  );
                })}
              </ul>
              {recipe.staples.length > 0 && (
                <p className="mt-3 text-xs text-leaf-500">
                  Pantry basics assumed: {recipe.staples.join(", ")}.
                </p>
              )}
            </section>

            <section>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-leaf-500">
                Steps
              </h3>
              <ol className="mt-3 space-y-3">
                {recipe.steps.map((step, i) => (
                  <li
                    key={i}
                    className="flex gap-3 text-sm leading-relaxed text-leaf-800"
                  >
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-leaf-600 text-xs font-bold text-white">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
