'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { format, parseISO } from 'date-fns'
import { tr } from 'date-fns/locale/tr'
import {
  ArrowUpRight,
  ChartNoAxesCombined,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  NotebookText,
  Plus,
  RotateCcw,
  Trash2,
  Utensils,
  X,
} from 'lucide-react'
import { sumNutrition, type MealEntry } from '@nutrition/core'
import { Logo } from '@/components/ui/Logo'
import Energy, { macros } from '@/components/Energy'
import MealComposer from '@/components/MealComposer'
import WeekInsights from '@/components/WeekInsights'
import { sampleWeek, scaleMeal, target } from '@/lib/journal'
import s from './journal.module.css'

const num = (value: number) => Math.round(value).toLocaleString('tr-TR')
const plates: Record<string, string> = { Kahvaltı: 'breakfast', Öğle: 'lunch', Akşam: 'dinner' }

function Portion({
  meal,
  close,
  save,
  dayTotal,
}: {
  meal: MealEntry
  close: () => void
  save: (item: MealEntry | null) => void
  dayTotal: number
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [percent, setPercent] = useState(100)
  const [confirm, setConfirm] = useState(false)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  const scaled = scaleMeal(meal, percent / 100)
  return (
    <dialog ref={ref} onCancel={close} aria-labelledby="portion-title" className={s.dialog}>
      <div className={s.row}>
        <strong>
          {meal.mealType} · {format(meal.timestamp, 'HH:mm')}
        </strong>
        <button aria-label="Kapat" onClick={close}>
          <X size={20} />
        </button>
      </div>
      <h2 id="portion-title">{meal.description}</h2>
      {scaled.foods.map((food, i) => (
        <div key={i} className={s.ingredient}>
          <span>{food.name}</span>
          <span>{food.amount.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} g</span>
          <b>{num(food.nutrition.calories)} kcal</b>
        </div>
      ))}
      <label className={s.row}>
        Porsiyon <b>%{percent}</b>
        <input
          aria-label="Porsiyon yüzdesi"
          type="range"
          min="25"
          max="200"
          step="5"
          value={percent}
          onChange={(e) => setPercent(Number(e.target.value))}
        />
      </label>
      <div className={s.preview}>
        <div className={s.row}>
          Öğün <b>{num(scaled.totalNutrition.calories)} kcal</b>
        </div>
        <div className={s.row}>
          Gün toplamı{' '}
          <b>
            {num(dayTotal - meal.totalNutrition.calories + scaled.totalNutrition.calories)} kcal
          </b>
        </div>
        <p>
          {macros
            .map((m) => num(scaled.totalNutrition[m.key]) + ' g ' + m.title.toLocaleLowerCase('tr'))
            .join(' · ')}
        </p>
      </div>
      <div className={s.row}>
        <button className={s.remove} onClick={() => (confirm ? save(null) : setConfirm(true))}>
          <Trash2 size={16} />
          {confirm ? 'Silmeyi onayla' : 'Sil'}
        </button>
        <button className={s.primary} onClick={() => (confirm ? setConfirm(false) : save(scaled))}>
          {confirm ? 'Vazgeç' : 'Uygula'}
        </button>
      </div>
    </dialog>
  )
}

export default function Home() {
  const [days, setDays] = useState<ReturnType<typeof sampleWeek>>([])
  const [index, setIndex] = useState(6)
  const [weekly, setWeekly] = useState(false)
  const [adding, setAdding] = useState(false)
  const [selected, setSelected] = useState<MealEntry | null>(null)
  const [changed, setChanged] = useState(false)
  useEffect(() => setDays(sampleWeek(new Date())), [])
  const day = days[index]
  function update(meals: MealEntry[]) {
    setDays(days.map((d, i) => (i === index ? { ...d, meals } : d)))
    setSelected(null)
    setChanged(true)
  }
  return (
    <div className={s.shell}>
      <header className={s.header}>
        <div className={s.wrap}>
          <Logo />
          <nav>
            <button aria-pressed={!weekly} onClick={() => setWeekly(false)}>
              <NotebookText />
              Günlük
            </button>
            <button aria-pressed={weekly} onClick={() => setWeekly(true)}>
              <ChartNoAxesCombined />
              Haftalık analiz
            </button>
          </nav>
          <div className={s.account}>
            <Link href="/auth/login">Giriş yap</Link>
            <Link href="/auth/signup">
              Kayıt ol <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>
      </header>
      <main className={s.wrap}>
        <div className={s.heading}>
          <h1>{weekly ? 'Haftalık analiz' : 'Beslenme günlüğü'}</h1>
          <span className={s.badge}>Demo</span>
          {!weekly && day && (
            <div className={s.calendar}>
              <button disabled={!index} aria-label="Önceki gün" onClick={() => setIndex(index - 1)}>
                <ChevronLeft />
              </button>
              <span>
                <CalendarDays />
                {index === 6 ? 'Bugün, ' : ''}
                {format(parseISO(day.date), index === 6 ? 'd MMMM' : 'd MMMM EEE', { locale: tr })}
              </span>
              <button
                disabled={index === 6}
                aria-label="Sonraki gün"
                onClick={() => setIndex(index + 1)}
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </div>
        {!day ? (
          <p role="status">Günlük hazırlanıyor…</p>
        ) : weekly ? (
          <WeekInsights days={days} target={target} />
        ) : (
          <>
            <Energy target={target} total={sumNutrition(day.meals)} />
            <div className={s.mealHeading}>
              <h2>Öğünlerim</h2>
              <button className={s.primary} onClick={() => setAdding(true)}>
                <Plus size={18} />
                Öğün ekle
              </button>
            </div>
            <div className={s.cards}>
              {day.meals.map((meal) => (
                <button className={s.card} key={meal.id} onClick={() => setSelected(meal)}>
                  <div className={s.picture} data-plate={plates[meal.mealType]}>
                    {meal.id.startsWith('local-') ? (
                      <Utensils size={54} />
                    ) : (
                      <Image
                        priority
                        src={'/plates/' + plates[meal.mealType] + '.svg'}
                        width={190}
                        height={190}
                        alt=""
                      />
                    )}
                    <span>{format(meal.timestamp, 'HH:mm')}</span>
                  </div>
                  <div className={s.caption}>
                    <div className={s.row}>
                      <strong>{meal.mealType}</strong>
                      <b>{num(meal.totalNutrition.calories)} kcal</b>
                    </div>
                    <div className={s.row}>
                      <span>{meal.description}</span>
                      <ArrowUpRight size={18} />
                    </div>
                  </div>
                </button>
              ))}
            </div>
            {!day.meals.length && <p>Bu gün için öğün yok. İlk öğününü ekleyebilirsin.</p>}
            {selected && (
              <Portion
                meal={selected}
                dayTotal={sumNutrition(day.meals).calories}
                close={() => setSelected(null)}
                save={(item) =>
                  update(
                    day.meals.flatMap((m) => (m.id !== selected.id ? [m] : item ? [item] : []))
                  )
                }
              />
            )}
            {adding && (
              <MealComposer
                onClose={() => setAdding(false)}
                onSave={async (entry) => {
                  const stamp = parseISO(day.date)
                  stamp.setHours(entry.timestamp.getHours(), entry.timestamp.getMinutes())
                  update(
                    [
                      ...day.meals,
                      {
                        ...entry,
                        timestamp: stamp,
                        id: 'local-' + crypto.randomUUID(),
                        description: entry.foods.map((f) => f.name).join(', '),
                      },
                    ].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
                  )
                }}
              />
            )}
          </>
        )}
        <footer className={s.foot}>
          <span>Örnek verilerle deniyorsun. Değişiklikler sayfa yenilenince sıfırlanır.</span>
          {changed ? (
            <button
              onClick={() => {
                setDays(sampleWeek(new Date()))
                setChanged(false)
              }}
            >
              <RotateCcw size={15} />
              Demoyu sıfırla
            </button>
          ) : (
            <Link href="/auth/signup">
              Kendi planını oluştur <ArrowUpRight size={16} />
            </Link>
          )}
        </footer>
      </main>
    </div>
  )
}
