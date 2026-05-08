# Pantry — Plant-based Recipe Finder

Tell Pantry what's in your kitchen — or **snap a photo of your fridge** — and
get plant-based recipes you can actually make tonight. Now with installable
PWA support, an AI-powered photo ingredient scanner, and a roster of cozy
Latin and Asian recipes alongside the originals.

## Features

- **Type ingredients as chips** — autocompletes against a built-in pantry list
- **Smart matching** — handles plurals, synonyms (e.g. _scallion_ ≈ _green
  onion_, _tamari_ ≈ _soy sauce_, _gochujang_ ≈ _Korean chili paste_), and
  assumes basic staples like oil/salt/pepper/water
- **Photo identification** — take or upload a photo and the app reads the
  ingredients out for you (powered by OpenAI vision; optional, see below)
- **45+ plant-based recipes** — Mexican, Latino, Chinese, Korean, Thai,
  Japanese, Vietnamese, plus the originals
- **Ranked results** — recipes you can fully make first, then ones that are
  just 1–2 ingredients away
- **Filter and sort** — by best match or fastest cook time, by missing count,
  and by saved favorites
- **Favorites + shopping list** — save recipes; missing ingredients across
  saved recipes auto-collect into a single checkable shopping list
- **Recipe detail view** — full ingredients (with checks for what you have)
  and step-by-step instructions
- **Install to home screen** — fully working PWA with offline support
- **Local persistence** — pantry, favorites, and shopping list survive
  refreshes via `localStorage`

## Stack

- Vite + React 18 + TypeScript + Tailwind CSS (frontend)
- Express + Multer + OpenAI SDK (Node.js server, runs on Render)
- `vite-plugin-pwa` for the manifest, service worker, and install prompt
- Curated, plant-based recipe dataset in `src/data/recipes.ts` (no DB required)

## Running locally

```bash
npm install

# Frontend dev server (Vite, http://localhost:5173)
npm run dev

# In another terminal — Express server (http://localhost:3001)
# Required for the photo upload feature
npm run dev:server

# Or run both at once
npm run dev:all
```

For photo identification you need an OpenAI API key. Copy `.env.example` to
`.env` and paste in your key:

```bash
cp .env.example .env
# edit .env and set OPENAI_API_KEY=sk-...
```

If `OPENAI_API_KEY` is unset, everything else still works — the photo button
just shows a friendly "not configured yet" message.

## Build for production

```bash
npm run build
npm start
```

`npm start` boots the Express server which serves both `/api/*` and the
built static frontend from `dist/` on the same port.

## Deploy to Render

The repo includes a `render.yaml` blueprint, so the easiest path is:

1. Push your code to GitHub (this repo is already wired to
   `SarahUPUW/SarahsAIProject`).
2. In Render, click **New +** → **Blueprint**, then select your
   `SarahsAIProject` repo. Render auto-detects `render.yaml` and creates a
   single Web Service called `pantry` on the free plan.
3. In the Render dashboard for that service, open **Environment** and set
   **`OPENAI_API_KEY`** to your real OpenAI key. (`render.yaml` declares it
   with `sync: false` so it stays out of git.)
4. Click **Apply** / **Deploy**. Render will run
   `npm install && npm run build` and then `npm start`.
5. When the build succeeds, open the live URL — you'll see the Pantry app.
   The first load installs the service worker; on Android Chrome you'll get
   a native "Install app" prompt, on iOS Safari use **Share → Add to Home
   Screen**.

The free Render plan sleeps after ~15 minutes of inactivity and may take
30–60 seconds to wake up on the first request.

### Without an OpenAI key

The photo upload button gracefully falls back: the API returns a 503 with a
friendly message and the chips/typing flow keeps working. So it's safe to
deploy without a key first and add one later.

## Project structure

```
.
├── render.yaml                # Render Blueprint (Web Service)
├── server/
│   └── index.ts               # Express + multer + OpenAI vision API
├── src/
│   ├── components/
│   │   ├── IngredientInput.tsx
│   │   ├── PhotoIdentify.tsx  # Camera/upload + preview + confirm chips
│   │   ├── RecipeCard.tsx
│   │   ├── RecipeDetail.tsx
│   │   ├── ShoppingList.tsx
│   │   └── HeartButton.tsx
│   ├── data/recipes.ts        # 45+ plant-based recipes
│   ├── lib/
│   │   ├── normalize.ts       # Ingredient string normalization
│   │   ├── match.ts           # Ranking + autocomplete list
│   │   └── favorites.ts
│   ├── types.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css              # Tailwind + design tokens
├── public/
│   ├── leaf.svg
│   └── icons/
│       ├── icon.svg           # PWA icon
│       └── icon-maskable.svg  # PWA maskable icon
├── index.html                 # PWA meta tags + theme color
├── vite.config.ts             # Vite + PWA plugin + /api proxy
├── tailwind.config.js
└── package.json
```

## Adding new recipes

Open `src/data/recipes.ts` and add an entry to `RECIPES`. Every recipe needs:

- `id` (unique slug), `title`, `description`, `emoji`, `minutes`, `servings`
- `tags` — free-form, e.g. `"weeknight"`, `"asian-thai"`, `"mexican"`
- `ingredients[]` — each with `name`, optional `amount`, and `optional: true`
  for things you can leave out
- `staples[]` — pantry basics not asked of the user (oil, salt, etc.)
- `steps[]` — step-by-step instructions

If you introduce a new ingredient, also add a synonym entry in
`src/lib/normalize.ts` and (optionally) a row to `COMMON_INGREDIENTS` in
`src/lib/match.ts` so it shows up in the autocomplete.

Use `optional: true` liberally — it makes a recipe match more pantries.
