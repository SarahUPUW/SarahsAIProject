import { useEffect, useMemo, useState } from "react";
import type { Recipe } from "../types";
import { normalizeIngredient } from "../lib/normalize";

type Props = {
  recipes: Recipe[];
  pantry: string[];
  onClose: () => void;
};

type AggregatedItem = {
  display: string;
  recipes: { id: string; title: string; amount?: string; optional: boolean }[];
};

const STORAGE_KEY = "pantry.checked.v1";

function aggregate(
  recipes: Recipe[],
  pantry: string[]
): AggregatedItem[] {
  const pantrySet = new Set(pantry.map(normalizeIngredient));
  const map = new Map<string, AggregatedItem>();

  for (const recipe of recipes) {
    for (const ing of recipe.ingredients) {
      const normalized = normalizeIngredient(ing.name);
      if (!normalized || pantrySet.has(normalized)) continue;
      const existing = map.get(normalized);
      const entry = {
        id: recipe.id,
        title: recipe.title,
        amount: ing.amount,
        optional: !!ing.optional,
      };
      if (existing) {
        existing.recipes.push(entry);
      } else {
        map.set(normalized, {
          display: ing.name,
          recipes: [entry],
        });
      }
    }
  }

  // Required items first (anything that is required by at least one recipe),
  // then by how many recipes need it (descending), then alphabetical.
  return Array.from(map.values()).sort((a, b) => {
    const aRequired = a.recipes.some((r) => !r.optional);
    const bRequired = b.recipes.some((r) => !r.optional);
    if (aRequired !== bRequired) return aRequired ? -1 : 1;
    if (b.recipes.length !== a.recipes.length)
      return b.recipes.length - a.recipes.length;
    return a.display.localeCompare(b.display);
  });
}

export function ShoppingList({ recipes, pantry, onClose }: Props) {
  const items = useMemo(() => aggregate(recipes, pantry), [recipes, pantry]);

  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw) as Record<string, boolean>;
    } catch {
      // ignore
    }
    return {};
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(checked));
    } catch {
      // ignore
    }
  }, [checked]);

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

  const toggle = (key: string) =>
    setChecked((prev) => ({ ...prev, [key]: !prev[key] }));

  const reset = () => setChecked({});

  const copyToClipboard = async () => {
    const lines = items.map((item) => {
      const required = item.recipes.some((r) => !r.optional);
      const tag = required ? "" : " (optional)";
      return `- ${item.display}${tag}`;
    });
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
    } catch {
      // ignore
    }
  };

  const checkedCount = items.filter((i) => checked[i.display]).length;
  const requiredCount = items.filter((i) =>
    i.recipes.some((r) => !r.optional)
  ).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shopping-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-leaf-900/40 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-leaf-100 bg-white/95 px-6 py-4 backdrop-blur">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-leaf-100 text-xl">
              🛒
            </span>
            <div>
              <h2
                id="shopping-title"
                className="text-xl font-semibold leading-tight text-leaf-900"
              >
                Shopping list
              </h2>
              <p className="text-xs text-leaf-500">
                {items.length === 0
                  ? "All set — nothing to buy"
                  : `${requiredCount} required · ${items.length - requiredCount} optional`}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close shopping list"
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

        <div className="px-6 py-5">
          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <span className="text-5xl">🌿</span>
              <p className="text-base font-semibold text-leaf-900">
                You already have everything you need.
              </p>
              <p className="max-w-sm text-sm text-leaf-700">
                Save more recipes to your favorites and missing ingredients
                will collect here.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-4 flex items-center justify-between gap-3">
                <p className="text-sm text-leaf-700">
                  {checkedCount}/{items.length} in cart
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={copyToClipboard}
                    className="btn-ghost"
                  >
                    Copy
                  </button>
                  <button type="button" onClick={reset} className="btn-ghost">
                    Reset
                  </button>
                </div>
              </div>
              <ul className="space-y-2">
                {items.map((item) => {
                  const required = item.recipes.some((r) => !r.optional);
                  const isChecked = !!checked[item.display];
                  return (
                    <li key={item.display}>
                      <label
                        className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 transition ${
                          isChecked
                            ? "border-leaf-200 bg-leaf-50 text-leaf-500"
                            : "border-leaf-100 bg-white hover:border-leaf-300"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggle(item.display)}
                          className="mt-1 h-4 w-4 cursor-pointer rounded border-leaf-300 text-leaf-600 focus:ring-leaf-500"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-sm font-semibold ${
                                isChecked ? "line-through" : "text-leaf-900"
                              }`}
                            >
                              {item.display}
                            </span>
                            {!required && (
                              <span className="rounded-full bg-leaf-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-leaf-600">
                                optional
                              </span>
                            )}
                            {item.recipes.length > 1 && (
                              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800 ring-1 ring-amber-200">
                                ×{item.recipes.length}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-leaf-600">
                            For {item.recipes.map((r) => r.title).join(", ")}
                          </p>
                        </div>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
