import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import type { MealEntry } from '@nutrition/core'
import WeekInsights, { weekCsv } from '@/components/WeekInsights'

const meal: MealEntry = {
  id: 'breakfast',
  mealType: 'Kahvaltı',
  description: 'Yumurta',
  foods: [],
  totalNutrition: { calories: 500, protein: 25, carbs: 50, fat: 20 },
  timestamp: new Date(2026, 11, 19),
}
const days = [
  { date: '2026-12-19', meals: [meal] },
  { date: '2026-12-20', meals: [] },
]
const target = { calories: 2000, protein: 100, carbs: 200, fat: 60 }

describe('haftalık beslenme', () => {
  it('kayıtsız günleri ortalamadan çıkarır ve ölçüt değiştirir', () => {
    render(<WeekInsights days={days} target={target} />)
    expect(screen.getByText('500 kcal')).toBeInTheDocument()
    expect(screen.getByText('Bu gün için kayıtlı öğün bulunmuyor.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Protein' }))
    expect(screen.getByText('25 g')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '19 Aralık 2026, 25 g' }))
    expect(screen.getByText('Yumurta')).toBeInTheDocument()
  })

  it('CSV günlük özetinde kayıtsız günlerin makroları boş bırakılır', () => {
    expect(weekCsv(days, target)).toContain('2026-12-19;1;500;25;50;20;2000;100;200;60')
    expect(weekCsv(days, target)).toContain('2026-12-20;0;;;;;2000;100;200;60')
  })
})
