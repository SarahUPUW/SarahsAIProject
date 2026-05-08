import type { Recipe, RecipeMatch } from "../types";
import { normalizeIngredient } from "./normalize";

function ingredientNames(recipe: Recipe) {
  return recipe.ingredients.map((i) => ({
    raw: i.name,
    normalized: normalizeIngredient(i.name),
    optional: !!i.optional,
  }));
}

export function rankRecipes(
  recipes: Recipe[],
  pantry: string[]
): RecipeMatch[] {
  const pantrySet = new Set(
    pantry.map((p) => normalizeIngredient(p)).filter(Boolean)
  );

  const ranked = recipes.map((recipe) => {
    const items = ingredientNames(recipe);
    const required = items.filter((i) => !i.optional);
    const optional = items.filter((i) => i.optional);

    const matched: string[] = [];
    const missing: string[] = [];
    const optionalMissing: string[] = [];

    for (const item of required) {
      if (pantrySet.has(item.normalized)) matched.push(item.raw);
      else missing.push(item.raw);
    }
    for (const item of optional) {
      if (pantrySet.has(item.normalized)) matched.push(item.raw);
      else optionalMissing.push(item.raw);
    }

    // Score: fraction of required ingredients you have, with a small bonus
    // for matching optional ingredients. Recipes you can fully make come
    // out on top; recipes with one missing core ingredient still rank well.
    const requiredCount = Math.max(required.length, 1);
    const requiredMatched = matched.filter((m) =>
      required.some((r) => r.raw === m)
    ).length;
    const optionalMatched = matched.length - requiredMatched;
    const baseScore = requiredMatched / requiredCount;
    const optionalBonus =
      optional.length > 0 ? 0.15 * (optionalMatched / optional.length) : 0;
    const fullMatchBonus = requiredMatched === required.length ? 0.05 : 0;
    const score = baseScore + optionalBonus + fullMatchBonus;

    return {
      recipe,
      matched,
      missing,
      optionalMissing,
      score,
    } satisfies RecipeMatch;
  });

  return ranked
    .filter((m) => pantry.length === 0 || m.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.missing.length !== b.missing.length)
        return a.missing.length - b.missing.length;
      return a.recipe.minutes - b.recipe.minutes;
    });
}

export const COMMON_INGREDIENTS = [
  // Proteins & beans
  "chickpeas",
  "black beans",
  "white beans",
  "pinto beans",
  "lentils",
  "red lentils",
  "tofu",
  "silken tofu",
  "tempeh",
  "jackfruit",
  // Grains & noodles
  "rice",
  "pasta",
  "noodles",
  "rice noodles",
  "rice vermicelli",
  "sweet potato noodles",
  "fideo",
  "oats",
  "quinoa",
  "bread",
  "tortillas",
  "bao buns",
  "hominy",
  // Aromatics & vegetables
  "onion",
  "red onion",
  "garlic",
  "ginger",
  "lemon",
  "lime",
  "tomato",
  "diced tomatoes",
  "carrot",
  "celery",
  "bell pepper",
  "poblano peppers",
  "jalapeño",
  "thai chiles",
  "broccoli",
  "cauliflower",
  "spinach",
  "kale",
  "lettuce",
  "cabbage",
  "cucumber",
  "avocado",
  "potato",
  "sweet potato",
  "mushrooms",
  "zucchini",
  "corn",
  "peas",
  "bean sprouts",
  "radish",
  "scallion",
  "cilantro",
  "basil",
  "thai basil",
  "mint",
  // Pantry / sauces / spices
  "coconut milk",
  "peanut butter",
  "peanuts",
  "tahini",
  "walnuts",
  "cashews",
  "soy sauce",
  "miso paste",
  "hoisin sauce",
  "rice vinegar",
  "sesame oil",
  "sesame seeds",
  "vegan fish sauce",
  "vegan oyster sauce",
  "tamarind paste",
  "green curry paste",
  "gochujang",
  "doubanjiang",
  "sambal oelek",
  "vegan kimchi",
  "salsa verde",
  "chipotle in adobo",
  "dried chiles",
  "masa harina",
  "vegetable broth",
  "olive oil",
  "maple syrup",
  "vegan mayo",
  "vegan cheese",
  "vegan cotija",
  "vegan sour cream",
  "nutritional yeast",
  "salsa",
  "bbq sauce",
  "cornstarch",
  "breadcrumbs",
  "nori",
  "wakame",
  "kombu",
  "sichuan peppercorns",
  // Spices & herbs
  "cumin",
  "paprika",
  "smoked paprika",
  "chili powder",
  "curry powder",
  "italian seasoning",
  "red pepper flakes",
  "cinnamon",
  "oregano",
  "thyme",
  "dill",
  "everything bagel seasoning",
  // Sweet / breakfast
  "berries",
  "banana",
  "plant milk",
];
