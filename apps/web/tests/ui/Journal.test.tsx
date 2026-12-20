import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { sumNutrition } from '@nutrition/core'
import { sampleWeek, scaleMeal } from '@/lib/journal'
import Home from '@/app/page'

describe('Örnek günlük', () => {
  it('yıl sınırını yerel tarihle geçer ve porsiyonu asıl kaydı değiştirmeden hesaplar', () => {
    const days = sampleWeek(new Date(2027, 0, 1, 0, 10))
    expect(days[0].date).toBe('2026-12-26')
    expect(days[6].date).toBe('2027-01-01')
    const meal = days[6].meals[0]
    const half = scaleMeal(meal, 0.5)
    expect(half.foods[0].amount).toBe(35)
    expect(half.totalNutrition.protein).toBeCloseTo(meal.totalNutrition.protein / 2)
    expect(sumNutrition(days[6].meals).calories).toBeCloseTo(1582, 0)
    expect(() => scaleMeal(meal, 0)).toThrow()
  })
  it('porsiyon önizlemesini iptal eder, silme sonrası demoyu sıfırlar', () => {
    render(<Home />)
    const open = () => fireEvent.click(screen.getByText('Avokadolu yumurtalı tost'))
    open()
    fireEvent.change(screen.getByRole('slider'), { target: { value: '50' } })
    expect(within(screen.getByRole('dialog')).getByText('230 kcal')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Kapat' }))
    expect(screen.getByText('460 kcal')).toBeInTheDocument()
    open()
    fireEvent.click(screen.getByText('Sil'))
    fireEvent.click(screen.getByText('Silmeyi onayla'))
    expect(screen.queryByText('460 kcal')).not.toBeInTheDocument()
    fireEvent.click(screen.getByText('Demoyu sıfırla'))
    expect(screen.getByText('460 kcal')).toBeInTheDocument()
  })
})
