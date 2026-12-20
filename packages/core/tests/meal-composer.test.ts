import { describe, expect, it } from 'vitest'
import { allFoods, catalogFoodItem, searchCatalogFoods, sumFoodNutrition } from '@nutrition/core'

describe('Besin kataloğuyla öğün oluşturma', () => {
  it('katalogdaki tüm kayıtları benzersiz kimlikleriyle sunar', () => {
    const foods = searchCatalogFoods('')
    expect(foods.length).toBe(
      Object.values(allFoods()).reduce((sum, category) => sum + Object.keys(category).length, 0)
    )
    expect(new Set(foods.map((food) => food.id)).size).toBe(foods.length)
  })

  it.each(['TAVUK GÖĞSÜ', 'tavuk gogus', 'tavuk göğüs'])(
    'Türkçe aramayı destekler: %s',
    (query) => {
      expect(searchCatalogFoods(query)[0].id).toBe('kanatlilar/tavuk_gogus')
    }
  )

  it('eşleşme yoksa boş liste döner', () => {
    expect(searchCatalogFoods('xxxxxxxx')).toEqual([])
  })

  it('gramları katalogdaki 100 g değerlerinden ölçekler ve öğünü toplar', () => {
    const chicken = searchCatalogFoods('tavuk göğsü')[0]
    const banana = searchCatalogFoods('muz')[0]
    const chickenItem = catalogFoodItem(chicken, 125.5)
    const bananaItem = catalogFoodItem(banana, 80)
    expect(chickenItem).toMatchObject({ name: 'Tavuk göğsü', amount: 125.5, unit: 'g' })
    expect(chickenItem.nutrition.calories).toBeCloseTo(130.52)
    expect(chickenItem.nutrition.protein).toBeCloseTo(28.865)
    const total = sumFoodNutrition([chickenItem, bananaItem])
    expect(total.calories).toBeCloseTo(130.52 + banana.per100g.calories * 0.8)
    expect(total.protein).toBeCloseTo(28.865 + banana.per100g.protein * 0.8)
    expect(total.carbs).toBeCloseTo(banana.per100g.carbs * 0.8)
    expect(total.fat).toBeCloseTo(1.255 + banana.per100g.fat * 0.8)
    expect(chicken.per100g).toEqual(allFoods().kanatlilar.tavuk_gogus)
  })

  it.each([0, -1, Infinity, NaN])('geçersiz miktarı reddeder: %s', (amount) => {
    expect(() => catalogFoodItem(searchCatalogFoods('muz')[0], amount)).toThrow(RangeError)
  })
})
