'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Search, Plus, X, Trash2, Check, Loader2 } from 'lucide-react'
import {
  catalogFoodItem,
  searchCatalogFoods,
  selectMealTypes,
  sumFoodNutrition,
  type CatalogFood,
  type MealEntry,
} from '@nutrition/core'
import styles from './MealComposer.module.css'

interface Props {
  onSave: (entry: MealEntry) => Promise<void>
  onClose: () => void
  initialMeal?: string
  userMealCount?: number
}

type DraftItem = { food: CatalogFood; grams: string }
const numberLabel = (value: number) => value.toLocaleString('tr-TR', { maximumFractionDigits: 1 })
function parseGrams(value: string) {
  const decimal = value.trim().replace(',', '.')
  return /^\d+(?:\.\d*)?$|^\.\d+$/.test(decimal) ? Number(decimal) : NaN
}
function validGrams(value: string) {
  const grams = parseGrams(value)
  return Number.isFinite(grams) && grams > 0 && grams <= 10000
}

export default function MealComposer({ onSave, onClose, initialMeal, userMealCount = 3 }: Props) {
  const titleId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const saving = useRef(false)
  const mealTypes = useMemo(() => selectMealTypes(userMealCount), [userMealCount])
  const [selectedMeal, setSelectedMeal] = useState(
    () => mealTypes.find((m) => m.name === initialMeal)?.name ?? mealTypes[0].name
  )
  const [query, setQuery] = useState('')
  const [items, setItems] = useState<DraftItem[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const results = useMemo(() => searchCatalogFoods(query), [query])
  const amountsValid = items.length > 0 && items.every((item) => validGrams(item.grams))
  const foods = items
    .filter((item) => validGrams(item.grams))
    .map((item) => catalogFoodItem(item.food, parseGrams(item.grams)))
  const totals = sumFoodNutrition(foods)
  const exceedsLimit = [totals.protein, totals.carbs, totals.fat].some((value) => value >= 9999.995)
  const valid = amountsValid && !exceedsLimit

  useEffect(() => {
    const element = dialog.current
    if (element && !element.open) element.showModal()
    return () => {
      if (element?.open) element.close()
    }
  }, [])

  function addFood(food: CatalogFood) {
    setItems((current) =>
      current.some((item) => item.food.id === food.id)
        ? current
        : [...current, { food, grams: '100' }]
    )
  }

  async function save() {
    if (!valid || saving.current) return
    saving.current = true
    setBusy(true)
    setError('')
    try {
      await onSave({
        id: '',
        mealType: selectedMeal,
        description: foods.map((food) => `${food.name} (${numberLabel(food.amount)} g)`).join(', '),
        foods,
        totalNutrition: totals,
        timestamp: new Date(),
      })
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Öğün kaydedilemedi. Tekrar deneyin.')
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}
    >
      <header className={styles.header}>
        <div>
          <h2 id={titleId}>Öğününü oluştur</h2>
          <p>Besinleri seç, miktarlarını gir ve makrolarını takip et.</p>
        </div>
        <button
          type="button"
          className={styles.iconButton}
          aria-label="Kapat"
          onClick={onClose}
          disabled={busy}
        >
          <X size={22} />
        </button>
      </header>
      <div className={styles.content}>
        <div className={styles.section}>
          <label className={styles.label} htmlFor={titleId + '-meal'}>
            Öğün türü
          </label>
          <select
            id={titleId + '-meal'}
            className={styles.select}
            value={selectedMeal}
            onChange={(event) => setSelectedMeal(event.target.value)}
            disabled={busy}
          >
            {mealTypes.map((meal) => (
              <option key={meal.name} value={meal.name}>
                {meal.name}
              </option>
            ))}
          </select>
          <label className={styles.label} htmlFor={titleId + '-search'}>
            Besin ara
          </label>
          <div className={styles.search}>
            <Search size={19} aria-hidden="true" />
            <input
              id={titleId + '-search'}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Örn. tavuk, yoğurt, pilav"
              autoComplete="off"
              disabled={busy}
            />
            {query && (
              <button
                type="button"
                className={styles.iconButton}
                aria-label="Aramayı temizle"
                onClick={() => setQuery('')}
                disabled={busy}
              >
                <X size={16} />
              </button>
            )}
          </div>
          <p className={styles.meta}>
            {query ? `${results.length} sonuç` : 'Sık kullanılan besinler ve tüm katalog'} · 100 g
            başına
          </p>
          <ul className={styles.results} aria-label="Besin sonuçları">
            {results.map((food) => {
              const added = items.some((item) => item.food.id === food.id)
              return (
                <li key={food.id}>
                  <button
                    className={styles.foodOption}
                    onClick={() => addFood(food)}
                    disabled={busy || added}
                    type="button"
                    aria-label={added ? `${food.name} eklendi` : `${food.name} ekle`}
                  >
                    <span>
                      <strong>{food.name}</strong>
                      <small>
                        {numberLabel(food.per100g.calories)} kcal ·{' '}
                        {numberLabel(food.per100g.protein)} g protein
                      </small>
                    </span>
                    <span className={styles.addIcon}>
                      {added ? <Check size={17} /> : <Plus size={17} />}
                    </span>
                  </button>
                </li>
              )
            })}
            {!results.length && (
              <li className={styles.empty}>Aramanla eşleşen bir besin bulunamadı.</li>
            )}
          </ul>
        </div>
        <section className={styles.section}>
          <div className={styles.sectionHeading}>
            <h3>Seçtiğin besinler</h3>
            <span>{items.length} besin</span>
          </div>
          {!items.length && (
            <div className={styles.emptySelected}>
              <Plus size={25} />
              <strong>Öğününe bir besin ekle</strong>
              <span>Eklediklerin burada görünecek.</span>
            </div>
          )}
          <ul className={styles.selected}>
            {items.map((item) => {
              const amountValid = validGrams(item.grams)
              const calories = amountValid
                ? catalogFoodItem(item.food, parseGrams(item.grams)).nutrition.calories
                : null
              return (
                <li key={item.food.id} className={styles.selectedRow}>
                  <div className={styles.selectedName}>
                    <strong>{item.food.name}</strong>
                    <small>
                      {calories === null
                        ? '0–10.000 g arasında pozitif miktar gir'
                        : `${numberLabel(calories)} kcal`}
                    </small>
                  </div>
                  <label className={styles.grams}>
                    <input
                      aria-label={`${item.food.name} gram miktarı`}
                      aria-invalid={!amountValid}
                      value={item.grams}
                      inputMode="decimal"
                      onChange={(event) =>
                        setItems((current) =>
                          current.map((row) =>
                            row.food.id === item.food.id
                              ? { ...row, grams: event.target.value }
                              : row
                          )
                        )
                      }
                      disabled={busy}
                    />
                    <span>g</span>
                  </label>
                  <button
                    type="button"
                    className={styles.remove}
                    aria-label={`${item.food.name} kaldır`}
                    onClick={() =>
                      setItems((current) => current.filter((row) => row.food.id !== item.food.id))
                    }
                    disabled={busy}
                  >
                    <Trash2 size={16} />
                  </button>
                </li>
              )
            })}
          </ul>
          <div className={styles.summary} aria-live="polite">
            <h3>Öğün toplamı</h3>
            <div className={styles.calories}>
              {numberLabel(totals.calories)} <span>kcal</span>
            </div>
            <div className={styles.macros}>
              <div>
                <span>Protein</span>
                <strong>{numberLabel(totals.protein)} g</strong>
              </div>
              <div>
                <span>Karbonhidrat</span>
                <strong>{numberLabel(totals.carbs)} g</strong>
              </div>
              <div>
                <span>Yağ</span>
                <strong>{numberLabel(totals.fat)} g</strong>
              </div>
            </div>
          </div>
          <p className={styles.meta}>
            Değerler besin veri tabanındaki 100 g miktarından hesaplanır.
          </p>
        </section>
      </div>
      <footer className={styles.footer}>
        {exceedsLimit && (
          <p role="alert" className={styles.error}>
            Öğün kayıt sınırını aşıyor. Miktarı azalt.
          </p>
        )}
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        <button type="button" className={styles.secondary} onClick={onClose} disabled={busy}>
          Vazgeç
        </button>
        <button type="button" className={styles.primary} onClick={save} disabled={!valid || busy}>
          {busy ? <Loader2 size={18} className={styles.spin} /> : <Check size={18} />}
          {busy ? 'Kaydediliyor…' : 'Öğünü kaydet'}
        </button>
      </footer>
    </dialog>
  )
}
