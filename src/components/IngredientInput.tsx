import { useMemo, useRef, useState } from "react";
import { COMMON_INGREDIENTS } from "../lib/match";
import { normalizeIngredient } from "../lib/normalize";
import { PhotoIdentify } from "./PhotoIdentify";

type Props = {
  ingredients: string[];
  onAdd: (ingredient: string) => void;
  onAddMany?: (ingredients: string[]) => void;
  onRemove: (ingredient: string) => void;
  onClear: () => void;
};

export function IngredientInput({
  ingredients,
  onAdd,
  onAddMany,
  onRemove,
  onClear,
}: Props) {
  const [value, setValue] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const normalizedSet = useMemo(
    () => new Set(ingredients.map(normalizeIngredient)),
    [ingredients]
  );

  const suggestions = useMemo(() => {
    const v = value.trim().toLowerCase();
    if (!v) return [];
    return COMMON_INGREDIENTS.filter((c) => {
      if (normalizedSet.has(normalizeIngredient(c))) return false;
      return c.toLowerCase().includes(v);
    }).slice(0, 6);
  }, [value, normalizedSet]);

  const submit = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setValue("");
    setActiveIndex(0);
    inputRef.current?.focus();
  };

  const handleKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      if (suggestions.length > 0) submit(suggestions[activeIndex] ?? value);
      else submit(value);
    } else if (e.key === "ArrowDown" && suggestions.length > 0) {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp" && suggestions.length > 0) {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + suggestions.length) % suggestions.length);
    } else if (
      e.key === "Backspace" &&
      value === "" &&
      ingredients.length > 0
    ) {
      onRemove(ingredients[ingredients.length - 1]);
    } else if (e.key === "Escape") {
      setValue("");
    }
  };

  return (
    <div className="card">
      <label className="block text-sm font-semibold text-leaf-700">
        What's in your kitchen?
      </label>
      <p className="mt-1 text-sm text-leaf-600">
        Type ingredients and press <kbd className="rounded bg-leaf-100 px-1.5 py-0.5 text-xs">Enter</kbd>.
        We'll find plant-based recipes you can actually make.
      </p>

      <div className="relative mt-4">
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleKey}
          placeholder="e.g. chickpeas, garlic, spinach…"
          className="input-soft pr-24"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
        <button
          type="button"
          onClick={() => submit(value)}
          disabled={!value.trim()}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xl bg-leaf-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-leaf-700 disabled:opacity-50"
        >
          Add
        </button>

        {suggestions.length > 0 && (
          <ul className="absolute left-0 right-0 top-full z-10 mt-2 overflow-hidden rounded-2xl border border-leaf-200 bg-white shadow-soft">
            {suggestions.map((s, i) => (
              <li
                key={s}
                onMouseDown={(e) => {
                  e.preventDefault();
                  submit(s);
                }}
                onMouseEnter={() => setActiveIndex(i)}
                className={`cursor-pointer px-4 py-2 text-sm transition ${
                  i === activeIndex
                    ? "bg-leaf-100 text-leaf-900"
                    : "text-leaf-700"
                }`}
              >
                {s}
              </li>
            ))}
          </ul>
        )}
      </div>

      <PhotoIdentify
        existing={ingredients}
        onAddMany={(items) => {
          if (onAddMany) onAddMany(items);
          else for (const i of items) onAdd(i);
        }}
      />

      {ingredients.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {ingredients.map((ing) => (
            <button
              key={ing}
              type="button"
              onClick={() => onRemove(ing)}
              className="chip-removable"
              aria-label={`Remove ${ing}`}
              title="Click to remove"
            >
              <span>{ing}</span>
              <span aria-hidden="true" className="text-leaf-600">
                ×
              </span>
            </button>
          ))}
          <button
            type="button"
            onClick={onClear}
            className="btn-ghost ml-auto"
          >
            Clear all
          </button>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          {[
            "chickpeas",
            "garlic",
            "lemon",
            "spinach",
            "rice",
            "pasta",
            "tofu",
            "coconut milk",
          ].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => submit(s)}
              className="chip-removable"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
