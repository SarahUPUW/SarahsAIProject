import path from "node:path";
import { fileURLToPath } from "node:url";
import express, { type NextFunction, type Request, type Response } from "express";
import multer from "multer";
import OpenAI from "openai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 3001);
const NODE_ENV = process.env.NODE_ENV ?? "development";
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const VISION_MODEL = process.env.OPENAI_VISION_MODEL ?? "gpt-4o-mini";

// Resolve the dist/ directory we serve in production. server is compiled
// with tsx at runtime so __dirname here points to server/. We want
// "<repo>/dist".
const DIST_DIR = path.resolve(__dirname, "..", "dist");

const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));

// ── In-memory rate limiter (20 requests / minute / IP) ───────────────
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 20;
const hits = new Map<string, { count: number; reset: number }>();

function rateLimit(req: Request, res: Response, next: NextFunction) {
  const ip = (req.headers["x-forwarded-for"]?.toString().split(",")[0] ?? req.ip ?? "unknown").trim();
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.reset < now) {
    hits.set(ip, { count: 1, reset: now + RATE_WINDOW_MS });
    return next();
  }
  if (entry.count >= RATE_MAX) {
    const retryAfter = Math.max(1, Math.ceil((entry.reset - now) / 1000));
    res.setHeader("Retry-After", retryAfter);
    res.status(429).json({
      error: "Too many requests. Please wait a moment and try again.",
      retryAfter,
    });
    return;
  }
  entry.count += 1;
  next();
}

// Periodic cleanup so the map doesn't grow forever.
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of hits) {
    if (entry.reset < now) hits.delete(ip);
  }
}, RATE_WINDOW_MS).unref?.();

// ── Photo identification endpoint ────────────────────────────────────
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024 },
});

const SYSTEM_PROMPT = `You are an ingredient-spotter for a plant-based recipe finder.
Look at the photo and list every distinct edible ingredient you can clearly see — fruits, vegetables, legumes, grains, herbs, sauces, condiments, packaged foods. Use simple, lowercase, singular shopping-list names (e.g. "tomato", "chickpeas", "soy sauce"), not brand names or descriptions.

Skip:
- meat, poultry, seafood, eggs, dairy (the app is plant-based)
- generic pantry staples that don't help match recipes (water, salt, pepper, plain oil)
- anything you aren't pretty sure about

Return STRICT JSON only (no prose, no code fences) in this shape:
{ "ingredients": ["item one", "item two", ...] }
Limit to ~12 of the most useful items. If the photo doesn't show food, return { "ingredients": [] }.`;

app.post(
  "/api/identify-ingredients",
  rateLimit,
  upload.single("image"),
  async (req: Request, res: Response) => {
    if (!OPENAI_API_KEY) {
      res.status(503).json({
        error:
          "Photo identification isn't configured yet. Add an OPENAI_API_KEY environment variable on the server (e.g. in your Render dashboard) to enable this feature.",
      });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: "No image was uploaded." });
      return;
    }

    const mime = req.file.mimetype || "image/jpeg";
    const base64 = req.file.buffer.toString("base64");
    const dataUrl = `data:${mime};base64,${base64}`;

    try {
      const client = new OpenAI({ apiKey: OPENAI_API_KEY });
      const completion = await client.chat.completions.create({
        model: VISION_MODEL,
        temperature: 0.1,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "List the plant-based ingredients you can identify in this photo. Return JSON only.",
              },
              { type: "image_url", image_url: { url: dataUrl } },
            ],
          },
        ],
      });

      const raw = completion.choices[0]?.message?.content ?? "{}";
      let parsed: { ingredients?: unknown };
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = {};
      }

      const items = Array.isArray(parsed.ingredients)
        ? (parsed.ingredients as unknown[])
            .map((i) => (typeof i === "string" ? i.trim().toLowerCase() : ""))
            .filter((i) => i.length > 0 && i.length < 60)
        : [];

      const seen = new Set<string>();
      const ingredients = items.filter((i) => {
        if (seen.has(i)) return false;
        seen.add(i);
        return true;
      });

      res.json({ ingredients });
    } catch (err) {
      console.error("[identify-ingredients] OpenAI error", err);
      res.status(502).json({
        error:
          "Couldn't read that photo right now. Try again in a moment, or just type the ingredients in.",
      });
    }
  }
);

// Multer/file-size error handler — runs only for /api/* routes.
app.use(
  "/api",
  (err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? "That image is too large. Please pick one under 6 MB."
          : "Upload failed. Please try again.";
      res.status(400).json({ error: message });
      return;
    }
    next(err);
  }
);

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    photoIdConfigured: Boolean(OPENAI_API_KEY),
    env: NODE_ENV,
  });
});

// ── Static SPA in production ─────────────────────────────────────────
if (NODE_ENV === "production") {
  app.use(express.static(DIST_DIR));
  app.get(/^(?!\/api\/).*/, (_req, res) => {
    res.sendFile(path.join(DIST_DIR, "index.html"));
  });
}

app.listen(PORT, () => {
  console.log(`[pantry] server listening on http://localhost:${PORT} (${NODE_ENV})`);
  if (!OPENAI_API_KEY) {
    console.log("[pantry] OPENAI_API_KEY is not set — /api/identify-ingredients will return 503.");
  }
});
