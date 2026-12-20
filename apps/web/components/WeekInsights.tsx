'use client'

import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { tr } from 'date-fns/locale/tr'
import { Download } from 'lucide-react'
import { sumNutrition, type MealEntry, type NutritionData } from '@nutrition/core'
import styles from './WeekInsights.module.css'

export interface WeekDay {
  date: string
  meals: MealEntry[]
}

const METRICS = [
  { key: 'calories', title: 'Kalori', unit: 'kcal' },
  { key: 'protein', title: 'Protein', unit: 'g' },
  { key: 'carbs', title: 'Karbonhidrat', unit: 'g' },
  { key: 'fat', title: 'Yağ', unit: 'g' },
] as const

const number = (value: number) => Math.round(value).toLocaleString('tr-TR')
const shortDate = (date: string) => format(parseISO(date), 'd MMM', { locale: tr })

export function weekCsv(days: WeekDay[], target: NutritionData) {
  const headers = [
    'Tarih',
    'Öğün sayısı',
    ...METRICS.map((m) => m.title + ' (' + m.unit + ')'),
    ...METRICS.map((m) => m.title + ' hedefi (' + m.unit + ')'),
  ]
  return [
    headers.join(';'),
    ...days.map(({ date, meals }) => {
      const totals = sumNutrition(meals)
      return [
        date,
        meals.length,
        ...METRICS.map(({ key }) =>
          meals.length
            ? Number(totals[key].toFixed(2)).toLocaleString('tr-TR', { useGrouping: false })
            : ''
        ),
        ...METRICS.map(({ key }) => target[key]),
      ].join(';')
    }),
  ].join('\r\n')
}

function exportCsv(days: WeekDay[], target: NutritionData) {
  const url = URL.createObjectURL(
    new Blob(['\uFEFF', weekCsv(days, target)], { type: 'text/csv;charset=utf-8' })
  )
  const link = document.createElement('a')
  link.href = url
  link.download = 'beslenme-' + (days[days.length - 1]?.date ?? 'hafta') + '.csv'
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

export default function WeekInsights({ days, target }: { days: WeekDay[]; target: NutritionData }) {
  const [metricKey, setMetricKey] = useState<keyof NutritionData>('calories')
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const metric = METRICS.find((m) => m.key === metricKey)!
  const entries = days.map((day) => ({ ...day, total: sumNutrition(day.meals) }))
  const logged = entries.filter((day) => day.meals.length > 0)
  const selected = entries.find((day) => day.date === selectedDate) ?? entries[entries.length - 1]
  const goal = target[metricKey]
  const average = logged.length
    ? logged.reduce((total, day) => total + day.total[metricKey], 0) / logged.length
    : null
  const upper = Math.max(goal, ...entries.map((day) => day.total[metricKey]), 1) * 1.12

  return (
    <section className={styles.card} aria-label="Haftalık beslenme">
      <div className={styles.heading}>
        <div>
          <h2>Haftalık beslenme</h2>
          <p>
            {entries.length
              ? shortDate(entries[0].date) + ' – ' + shortDate(entries[entries.length - 1].date)
              : 'Son 7 gün'}
          </p>
        </div>
        <button
          type="button"
          className={styles.download}
          onClick={() => exportCsv(days, target)}
          disabled={!days.length}
        >
          <Download size={16} aria-hidden="true" /> CSV indir
        </button>
      </div>
      <div className={styles.metrics} role="group" aria-label="Besin ölçütü">
        {METRICS.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={metricKey === item.key}
            onClick={() => setMetricKey(item.key)}
          >
            {item.title}
          </button>
        ))}
      </div>
      <div className={styles.summary}>
        <div>
          <p>Günlük ortalama</p>
          <strong>
            {average === null ? '—' : number(average)} {metric.unit}
          </strong>
        </div>
        <div>
          <p>Kayıtlı gün</p>
          <strong>
            {logged.length}
            <small> / {days.length}</small>
          </strong>
        </div>
        <div>
          <p>Güncel hedef</p>
          <strong>{goal > 0 ? number(goal) + ' ' + metric.unit : '—'}</strong>
        </div>
      </div>
      <div className={styles.chart} role="group" aria-label={metric.title + ' günlük grafiği'}>
        <div className={styles.plot}>
          {goal > 0 && (
            <div
              className={styles.goalLine}
              style={{ bottom: (goal / upper) * 100 + '%' }}
              aria-hidden="true"
            >
              <span>Hedef</span>
            </div>
          )}
          {entries.map((day) => {
            const isLogged = day.meals.length > 0
            const isSelected = selected?.date === day.date
            const value = day.total[metricKey]
            return (
              <button
                key={day.date}
                type="button"
                aria-pressed={isSelected}
                aria-label={
                  format(parseISO(day.date), 'd MMMM yyyy', { locale: tr }) +
                  ', ' +
                  (isLogged ? number(value) + ' ' + metric.unit : 'Kayıt yok')
                }
                className={styles.column}
                onClick={() => setSelectedDate(day.date)}
              >
                <span className={styles.barZone}>
                  <span
                    className={isLogged ? styles.bar : styles.emptyBar}
                    style={{ height: isLogged ? Math.max(2, (value / upper) * 100) + '%' : '5px' }}
                  >
                    {isLogged && <span className={styles.value}>{number(value)}</span>}
                  </span>
                </span>
                <span className={styles.dayName}>
                  {format(parseISO(day.date), 'EEE', { locale: tr })}
                </span>
                <span className={styles.dayDate}>
                  {format(parseISO(day.date), 'd', { locale: tr })}
                </span>
              </button>
            )
          })}
        </div>
        <p className={styles.chartNote}>Ortalama yalnızca öğün kaydı olan günlerden hesaplanır.</p>
      </div>
      {selected && (
        <div className={styles.details} aria-live="polite">
          <div className={styles.detailHeading}>
            <h3>{format(parseISO(selected.date), 'd MMMM EEEE', { locale: tr })}</h3>
            <span>{selected.meals.length} öğün</span>
          </div>
          {selected.meals.length ? (
            <>
              <dl className={styles.detailValues}>
                {METRICS.map((item) => (
                  <div key={item.key}>
                    <dt>{item.title}</dt>
                    <dd>
                      {number(selected.total[item.key])} <small>{item.unit}</small>
                    </dd>
                  </div>
                ))}
              </dl>
              <ul className={styles.meals}>
                {selected.meals.map((meal) => (
                  <li key={meal.id}>
                    <span>
                      <strong>{meal.mealType}</strong>
                      <small>{meal.description}</small>
                    </span>
                    <span>
                      {number(meal.totalNutrition[metricKey])} {metric.unit}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className={styles.noData}>Bu gün için kayıtlı öğün bulunmuyor.</p>
          )}
        </div>
      )}
    </section>
  )
}
