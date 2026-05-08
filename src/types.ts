export type RecipeIngredient = {
  name: string;
  amount?: string;
  optional?: boolean;
};

export type Recipe = {
  id: string;
  title: string;
  description: string;
  emoji: string;
  minutes: number;
  servings: number;
  tags: string[];
  ingredients: RecipeIngredient[];
  staples: string[];
  steps: string[];
};

export type RecipeMatch = {
  recipe: Recipe;
  matched: string[];
  missing: string[];
  optionalMissing: string[];
  score: number;
};
