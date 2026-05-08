import type { RecipeMatch } from "../types";
import { HeartButton } from "./HeartButton";

type Props = {
  match: RecipeMatch;
  onOpen: (id: string) => void;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
};

export function RecipeCard({
  match,
  onOpen,
  isFavorite,
  onToggleFavorite,
}: Props) {
  const { recipe, missing, optionalMissing } = match;
  const required = recipe.ingredients.filter((i) => !i.optional);
  const haveCount = required.length - missing.length;
  const ratio = haveCount / Math.max(required.length, 1);
  const status =
    missing.length === 0
      ? "Ready to cook"
      : missing.length === 1
        ? "1 ingredient away"
        : `${missing.length} ingredients away`;

  const statusColor =
    missing.length === 0
      ? "bg-leaf-600 text-white"
      : missing.length === 1
        ? "bg-amber-100 text-amber-800 ring-1 ring-amber-200"
        : "bg-leaf-100 text-leaf-700 ring-1 ring-leaf-200";

  return (
    <button
      onClick={() => onOpen(recipe.id)}
      className="card group flex w-full flex-col gap-4 text-left transition hover:-translate-y-0.5 hover:border-leaf-300 hover:shadow-lg"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-leaf-100 text-2xl"
            aria-hidden="true"
          >
            {recipe.emoji}
          </span>
          <div>
            <h3 className="text-lg font-semibold leading-tight text-leaf-900">
              {recipe.title}
            </h3>
            <p className="mt-0.5 text-xs uppercase tracking-wide text-leaf-500">
              {recipe.minutes} min · serves {recipe.servings}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${statusColor}`}
          >
            {status}
          </span>
          <HeartButton
            active={isFavorite}
            onToggle={() => onToggleFavorite(recipe.id)}
          />
        </div>
      </div>

      <p className="text-sm leading-relaxed text-leaf-700">
        {recipe.description}
      </p>

      <div className="flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-leaf-100">
          <div
            className="h-full bg-leaf-500 transition-all"
            style={{ width: `${Math.round(ratio * 100)}%` }}
          />
        </div>
        <span className="text-xs font-medium text-leaf-600">
          {haveCount}/{required.length}
        </span>
      </div>

      {missing.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-leaf-500">
            You'll need
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {missing.map((m) => (
              <span
                key={m}
                className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 ring-1 ring-amber-200"
              >
                {m}
              </span>
            ))}
          </div>
        </div>
      )}

      {missing.length === 0 && optionalMissing.length > 0 && (
        <p className="text-xs text-leaf-600">
          Even better with: {optionalMissing.slice(0, 3).join(", ")}
          {optionalMissing.length > 3 ? "…" : ""}
        </p>
      )}
    </button>
  );
}
