export const MealType = {
  BREAKFAST: 'Breakfast',
  LUNCH: 'Lunch',
  DINNER: 'Dinner',
  SNACK: 'Snacks'
} as const;

export type MealType = (typeof MealType)[keyof typeof MealType];

export interface FoodItem {
  id: string;
  name: string;
  calories: number;
  protein: number;
}

export interface LogEntry {
  id: string;
  date: string;
  mealType: MealType;
  foodId: string;
  quantity: number;
}

export interface DailySummary {
  date: string;
  caloriesBurned: number;
  logs: LogEntry[];
}