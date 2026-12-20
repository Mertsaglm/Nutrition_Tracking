import { CircleCheck, Droplet, Egg, Flame, Target, Wheat } from 'lucide-react'
import type { NutritionData } from '@nutrition/core'
import s from '@/app/journal.module.css'
const num = (value: number) => Math.round(value).toLocaleString('tr-TR')
export const macros = [
  { key: 'protein', title: 'Protein', icon: Egg, color: '#c5ed84' },
  { key: 'carbs', title: 'Karbonhidrat', icon: Wheat, color: '#ffbd76' },
  { key: 'fat', title: 'Yağ', icon: Droplet, color: '#a8c8ff' },
] as const
export default function Energy({ total, target }: { total: NutritionData; target: NutritionData }) {
  const ratio = target.calories > 0 ? total.calories / target.calories : 0
  const left = target.calories - total.calories
  return (
    <section className={s.summary} aria-label="Günlük besin değerleri">
      <svg className={s.waves} aria-hidden="true" viewBox="0 0 600 300" preserveAspectRatio="none">
        {Array.from({ length: 24 }, (_, i) => (
          <path
            key={i}
            d={`M -50 ${110 + i * 9} Q 105 ${500 + i * 6} 320 ${250 + i * 5} T 655 ${-30 + i * 14}`}
          />
        ))}
      </svg>
      <div className={s.energy}>
        <div className={s.ring}>
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <circle cx="100" cy="100" r="91" stroke="#376052" />
            <circle
              cx="100"
              cy="100"
              r="91"
              stroke="#c5ed84"
              pathLength="100"
              strokeDasharray={Math.min(ratio * 100, 100) + ' 100'}
              strokeLinecap="round"
              transform="rotate(-90 100 100)"
            />
          </svg>
          <Flame size={23} fill="#c5ed84" stroke="#c5ed84" />
          <strong>{num(total.calories)}</strong>
          <span>kcal alındı</span>
        </div>
        <div className={s.stats}>
          <div>
            <Target /> Günlük hedef
          </div>
          <b>
            {num(target.calories)} <small>kcal</small>
          </b>
          <div>
            <CircleCheck /> {left >= 0 ? 'Kalan' : 'Hedefin üzerinde'}
          </div>
          <b>
            {num(Math.abs(left))} <small>kcal</small>
          </b>
        </div>
      </div>
      <div className={s.macros}>
        {macros.map(({ key, title, color, icon: Icon }) => (
          <div key={key}>
            <div className={s.label}>
              <Icon size={18} color={color} />
              {title}
              <span>
                <b>{num(total[key])}</b> / {target[key]} g
              </span>
            </div>
            <div className={s.bar}>
              <div
                style={{
                  background: color,
                  width:
                    target[key] > 0 ? Math.min(100, (total[key] / target[key]) * 100) : 0 + '%',
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
