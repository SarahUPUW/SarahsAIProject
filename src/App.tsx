import { useEffect, useMemo, useState } from "react";
import { IngredientInput } from "./components/IngredientInput";
import { RecipeCard } from "./components/RecipeCard";
import { RecipeDetail } from "./components/RecipeDetail";
import { ShoppingList } from "./components/ShoppingList";
import { RECIPES } from "./data/recipes";
import { rankRecipes } from "./lib/match";
import { normalizeIngredient } from "./lib/normalize";
import { useFavorites } from "./lib/favorites";

const STORAGE_KEY = "pantry.ingredients.v1";

type SortMode = "best" | "fastest";

function App() {
  const [ingredients, setIngredients] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw) as string[];
    } catch {
      // ignore
    }
    return [];
  });
  const [openRecipeId, setOpenRecipeId] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>("best");
  const [maxMissing, setMaxMissing] = useState<number>(99);
  const [favoritesOnly, setFavoritesOnly] = useState<boolean>(false);
  const [showShoppingList, setShowShoppingList] = useState<boolean>(false);
  const { favorites, isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ingredients));
    } catch {
      // ignore
    }
  }, [ingredients]);

  const handleAdd = (raw: string) => {
    const norm = normalizeIngredient(raw);
    if (!norm) return;
    if (ingredients.some((i) => normalizeIngredient(i) === norm)) return;
    setIngredients((prev) => [...prev, raw.trim()]);
  };

  const handleAddMany = (items: string[]) => {
    setIngredients((prev) => {
      const seen = new Set(prev.map(normalizeIngredient));
      const next = [...prev];
      for (const raw of items) {
        const norm = normalizeIngredient(raw);
        if (!norm || seen.has(norm)) continue;
        seen.add(norm);
        next.push(raw.trim());
      }
      return next;
    });
  };

  const handleRemove = (raw: string) => {
    const norm = normalizeIngredient(raw);
    setIngredients((prev) =>
      prev.filter((i) => normalizeIngredient(i) !== norm)
    );
  };

  const handleClear = () => setIngredients([]);

  const matches = useMemo(() => {
    const ranked = rankRecipes(RECIPES, ingredients);
    let filtered = ranked.filter((m) => m.missing.length <= maxMissing);
    if (favoritesOnly) {
      filtered = filtered.filter((m) => favorites.includes(m.recipe.id));
    }
    if (sortMode === "fastest") {
      return [...filtered].sort((a, b) => {
        if (a.recipe.minutes !== b.recipe.minutes)
          return a.recipe.minutes - b.recipe.minutes;
        return b.score - a.score;
      });
    }
    return filtered;
  }, [ingredients, sortMode, maxMissing, favoritesOnly, favorites]);

  const openMatch = useMemo(
    () =>
      openRecipeId
        ? matches.find((m) => m.recipe.id === openRecipeId) ??
          rankRecipes(RECIPES, ingredients).find(
            (m) => m.recipe.id === openRecipeId
          )
        : null,
    [openRecipeId, matches, ingredients]
  );

  const favoriteRecipes = useMemo(
    () => RECIPES.filter((r) => favorites.includes(r.id)),
    [favorites]
  );

  const readyCount = matches.filter((m) => m.missing.length === 0).length;
  const oneAwayCount = matches.filter((m) => m.missing.length === 1).length;

  const headline =
    favoritesOnly && matches.length > 0
      ? `${matches.length} favorite${matches.length === 1 ? "" : "s"}`
      : readyCount > 0
        ? `${readyCount} recipe${readyCount === 1 ? "" : "s"} ready to cook`
        : oneAwayCount > 0
          ? `${oneAwayCount} recipe${oneAwayCount === 1 ? "" : "s"} just 1 ingredient away`
          : `${matches.length} recipe${matches.length === 1 ? "" : "s"} matched`;

  return (
    <div className="min-h-screen pb-20">
      <header className="mx-auto max-w-5xl px-5 pb-2 pt-8 sm:px-6 sm:pt-14">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-leaf-500 to-leaf-700 text-white shadow-warm ring-1 ring-leaf-700/30"
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M11 20A7 7 0 0 1 4 13c0-5 4-9 9-9a9 9 0 0 1 7 3c-1 6-5 12-9 13Z" />
              <path d="M5 19c4-7 9-10 14-11" />
            </svg>
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta-600">
              Pantry
            </p>
            <h1 className="text-3xl font-semibold text-leaf-900 sm:text-4xl">
              What can I make tonight?
            </h1>
          </div>
        </div>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-leaf-700">
          Tell me what's in your kitchen — or snap a photo — and I'll find{" "}
          <span className="font-semibold">plant-based recipes</span> you can
          actually make tonight, no last-minute grocery run required.
        </p>
      </header>

      <main className="mx-auto mt-8 grid max-w-5xl gap-6 px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <IngredientInput
            ingredients={ingredients}
            onAdd={handleAdd}
            onAddMany={handleAddMany}
            onRemove={handleRemove}
            onClear={handleClear}
          />

          {favorites.length > 0 && (
            <div className="card">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-leaf-700">
                  Saved recipes
                </h2>
                <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-600 ring-1 ring-rose-200">
                  {favorites.length}
                </span>
              </div>
              <p className="mt-1 text-xs text-leaf-600">
                We've collected the missing ingredients from all your saved
                recipes into a single shopping list.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowShoppingList(true)}
                  className="btn-primary text-sm"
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
                    <circle cx="9" cy="21" r="1" />
                    <circle cx="20" cy="21" r="1" />
                    <path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" />
                  </svg>
                  Shopping list
                </button>
                <button
                  type="button"
                  onClick={() => setFavoritesOnly((v) => !v)}
                  className={`rounded-2xl px-3 py-2 text-sm font-medium transition ${
                    favoritesOnly
                      ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
                      : "text-leaf-700 hover:bg-leaf-100"
                  }`}
                >
                  {favoritesOnly ? "Showing favorites" : "Show favorites only"}
                </button>
              </div>
            </div>
          )}

          {ingredients.length > 0 && (
            <div className="card">
              <h2 className="text-sm font-semibold text-leaf-700">Filters</h2>
              <div className="mt-3 space-y-3 text-sm">
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-leaf-500">
                    Sort by
                  </p>
                  <div className="flex gap-2">
                    {(
                      [
                        { id: "best", label: "Best match" },
                        { id: "fastest", label: "Fastest" },
                      ] as { id: SortMode; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSortMode(opt.id)}
                        className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                          sortMode === opt.id
                            ? "bg-leaf-600 text-white"
                            : "bg-leaf-100 text-leaf-700 hover:bg-leaf-200"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-leaf-500">
                    Show recipes that are…
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { v: 0, label: "Ready to cook" },
                      { v: 1, label: "1 ingredient away" },
                      { v: 2, label: "2 away" },
                      { v: 99, label: "All" },
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        onClick={() => setMaxMissing(opt.v)}
                        className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                          maxMissing === opt.v
                            ? "bg-leaf-600 text-white"
                            : "bg-leaf-100 text-leaf-700 hover:bg-leaf-200"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </aside>

        <section>
          {ingredients.length === 0 && !favoritesOnly ? (
            <div className="card flex flex-col items-center gap-3 py-14 text-center">
              <span className="text-5xl" aria-hidden="true">
                🥬
              </span>
              <h2 className="text-xl font-semibold text-leaf-900">
                Add a few ingredients to get started
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-leaf-700">
                The more you add, the smarter the suggestions. Pantry assumes
                you have salt, pepper, oil, and water — no need to type those.
              </p>
            </div>
          ) : matches.length === 0 ? (
            <div className="card flex flex-col items-center gap-3 py-14 text-center">
              <span className="text-5xl" aria-hidden="true">
                {favoritesOnly ? "💚" : "🤔"}
              </span>
              <h2 className="text-xl font-semibold text-leaf-900">
                {favoritesOnly
                  ? "No favorites match these filters"
                  : "No matches yet"}
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-leaf-700">
                {favoritesOnly
                  ? "Try turning off 'Show favorites only' or adding more ingredients to your pantry."
                  : "Try loosening the filter to \"All\" or adding more ingredients — even staples like rice, pasta, or beans unlock a lot of recipes."}
              </p>
            </div>
          ) : (
            <>
              <div className="mb-4 flex items-baseline justify-between gap-3">
                <h2 className="text-lg font-semibold text-leaf-900">
                  {headline}
                </h2>
                <p className="text-xs text-leaf-500">
                  {matches.length} total
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {matches.map((m) => (
                  <RecipeCard
                    key={m.recipe.id}
                    match={m}
                    onOpen={(id) => setOpenRecipeId(id)}
                    isFavorite={isFavorite(m.recipe.id)}
                    onToggleFavorite={toggleFavorite}
                  />
                ))}
              </div>
            </>
          )}
        </section>
      </main>

      {openMatch && (
        <RecipeDetail
          match={openMatch}
          pantry={ingredients}
          onClose={() => setOpenRecipeId(null)}
          isFavorite={isFavorite(openMatch.recipe.id)}
          onToggleFavorite={toggleFavorite}
        />
      )}

      {showShoppingList && (
        <ShoppingList
          recipes={favoriteRecipes}
          pantry={ingredients}
          onClose={() => setShowShoppingList(false)}
        />
      )}

      <footer className="mx-auto mt-16 max-w-5xl px-6 text-center text-xs text-leaf-500">
        Made for plant-based weeknights. Recipes assume basic pantry staples
        (oil, salt, pepper, water).
      </footer>
    </div>
  );
}

export default App;
