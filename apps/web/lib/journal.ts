import { subDays, set } from 'date-fns'
import {
  catalogFoodItem,
  searchCatalogFoods,
  sumFoodNutrition,
  toLocalDateStr,
  type MealEntry,
} from '@nutrition/core'

export const target = { calories: 2100, protein: 130, carbs: 237, fat: 70 }
const recipes = [
  {
    mealType: 'Kahvaltı',
    hour: 8,
    minute: 30,
    description: 'Avokadolu yumurtalı tost',
    ingredients: { avokado: 70, bugday_ekmegi: 80, tavuk_yumurta_tam: 80, domates: 75 },
  },
  {
    mealType: 'Öğle',
    hour: 13,
    minute: 0,
    description: 'Izgara tavuk ve bulgur',
    ingredients: { tavuk_gogus: 180, bulgur: 85, domates: 90, zeytinyagi: 10 },
  },
  {
    mealType: 'Akşam',
    hour: 19,
    minute: 15,
    description: 'Fırında somon ve sebzeler',
    ingredients: { somon: 160, brokoli: 125, patates: 190, zeytinyagi: 8 },
  },
]
const catalog = new Map(searchCatalogFoods('').map((food) => [food.id.split('/')[1], food]))

export function sampleWeek(today: Date) {
  return [1.18, 0.87, 1.29, 1.05, 1.22, 0.94, 1].map((factor, index) => {
    const day = subDays(today, 6 - index)
    const date = toLocalDateStr(day)
    const meals: MealEntry[] = recipes.map(({ ingredients, hour, minute, ...recipe }) => {
      const foods = Object.entries(ingredients).map(([key, grams]) =>
        catalogFoodItem(catalog.get(key)!, Math.round(grams * factor))
      )
      return {
        ...recipe,
        foods,
        id: date + '-' + hour,
        totalNutrition: sumFoodNutrition(foods),
        timestamp: set(day, { hours: hour, minutes: minute, seconds: 0, milliseconds: 0 }),
      }
    })
    return { date, meals }
  })
}

export function scaleMeal(meal: MealEntry, ratio: number): MealEntry {
  if (!Number.isFinite(ratio) || ratio <= 0) throw new RangeError('Geçersiz porsiyon')
  const foods = meal.foods.map((food) => {
    const { calories, protein, carbs, fat } = food.nutrition
    return {
      ...food,
      amount: food.amount * ratio,
      nutrition: {
        calories: calories * ratio,
        protein: protein * ratio,
        carbs: carbs * ratio,
        fat: fat * ratio,
      },
    }
  })
  return { ...meal, foods, totalNutrition: sumFoodNutrition(foods) }
}
