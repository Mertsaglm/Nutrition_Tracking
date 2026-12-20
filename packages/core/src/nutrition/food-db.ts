// ============================================================================
// Besin veritabanı erişimi + "akıllı" besin seçimi
// Amaç: ~380 besinlik DB'yi her AI prompt'una gömmek yerine, kullanıcının
// açıklamasıyla eşleşen ~40 besini seçip göndermek (hız + maliyet + doğruluk).
// ============================================================================
import rawDb from '../data/nutrition-db.json'
import { EMPTY_NUTRITION } from '../config'
import type { FoodItem, NutritionData } from '../types'

export interface FoodMacros {
  protein: number
  carbs: number
  fat: number
  calories: number
  cholesterol?: number
  fiber?: number
}

interface RawDb {
  metadata: unknown
  daily_targets: unknown
  meal_schedule: unknown
  foods: Record<string, Record<string, FoodMacros>>
}

const db = rawDb as unknown as RawDb

/** Türkçe karakterleri sadeleştirip küçük harfe indirger. */
function normalize(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

interface FlatFood {
  /** Kullanıcı dostu etiket, ör. "tavuk gogus". */
  label: string
  category: string
  tokens: string[]
  macros: FoodMacros
}

/** DB'yi düz bir listeye çevirir (bir kez, modül yüklenirken). */
const FLAT_FOODS: FlatFood[] = Object.entries(db.foods).flatMap(([category, foods]) =>
  Object.entries(foods).map(([key, macros]) => {
    const label = key.replace(/_/g, ' ')
    return {
      label,
      category,
      tokens: normalize(label)
        .split(' ')
        .filter((t) => t.length >= 3),
      macros,
    }
  })
)

/** AI'ın her zaman görmesi gereken temel/sık besinler. */
const COMMON_KEYS = [
  'tavuk_gogus',
  // NOT: veritabanındaki anahtar `tavuk_yumurta_tam`; kısa "yumurta" anahtarı yok.
  'tavuk_yumurta_tam',
  'ekmek_beyaz',
  'bugday_ekmegi',
  'pirinc',
  'pilav',
  'bulgur',
  'makarna',
  'mercimek',
  'nohut',
  'inek_sutu_yagli',
  'yogurt_yagli',
  'beyaz_peynir_yagli',
  'zeytinyagi',
  'muz',
  'elma',
  'yulaf',
]

export type FoodSelection = Record<string, FoodMacros>

/**
 * Açıklamayla eşleşen besinleri seçer. Eşleşen kelime sayısına göre puanlar,
 * en iyi `limit` tanesini döner ve sık besinleri her zaman ekler.
 */
export function selectRelevantFoods(description: string, limit = 40): FoodSelection {
  const descTokens = new Set(
    normalize(description)
      .split(' ')
      .filter((t) => t.length >= 3)
  )

  const scored = FLAT_FOODS.map((food) => {
    let score = 0
    for (const token of food.tokens) {
      for (const dt of descTokens) {
        if (dt === token || dt.includes(token) || token.includes(dt)) {
          score += 1
          break
        }
      }
    }
    return { food, score }
  }).filter((s) => s.score > 0)

  scored.sort((a, b) => b.score - a.score)

  const selection: FoodSelection = {}
  for (const { food } of scored.slice(0, limit)) {
    selection[food.label] = food.macros
  }

  // Sık besinleri garanti et
  for (const key of COMMON_KEYS) {
    const label = key.replace(/_/g, ' ')
    if (selection[label]) continue
    const found = FLAT_FOODS.find((f) => f.label === label)
    if (found) selection[label] = found.macros
  }

  return selection
}

/** Ham DB'ye tam erişim (gerekirse). */
export function allFoods(): Record<string, Record<string, FoodMacros>> {
  return db.foods
}

/** Katalogdaki bir besin, gram başına hesaplama için sabit kimliğiyle. */
export interface CatalogFood {
  id: string
  name: string
  category: string
  per100g: FoodMacros
}

const TURKISH_WORDS: Record<string, string> = {
  gogus: 'göğsü',
  kiyma: 'kıyma',
  yagli: 'yağlı',
  yagsiz: 'yağsız',
  sigir: 'sığır',
  koyun: 'koyun',
  keci: 'keçi',
  butun: 'bütün',
  cigeri: 'ciğeri',
  ordek: 'ördek',
  bildircin: 'bıldırcın',
  guvercin: 'güvercin',
  tavsan: 'tavşan',
  balik: 'balık',
  kilic: 'kılıç',
  istakoz: 'ıstakoz',
  istiridye: 'istiridye',
  yengec: 'yengeç',
  sari: 'sarı',
  beyaz: 'beyaz',
  sutu: 'sütü',
  sut: 'süt',
  yarim: 'yarım',
  kasar: 'kaşar',
  cokelek: 'çökelek',
  yogurt: 'yoğurt',
  bugday: 'buğday',
  ekmegi: 'ekmeği',
  pilavi: 'pilavı',
  cavdar: 'çavdar',
  misir: 'mısır',
  haslanmis: 'haşlanmış',
  pirinc: 'pirinç',
  nisasta: 'nişasta',
  eriste: 'erişte',
  sehriye: 'şehriye',
  acili: 'acılı',
  tatli: 'tatlı',
  sandvic: 'sandviç',
  boreklik: 'böreklik',
  yesil: 'yeşil',
  salatalik: 'salatalık',
  soyulmus: 'soyulmuş',
  soyulmamis: 'soyulmamış',
  ispanak: 'ıspanak',
  havuc: 'havuç',
  sarimsak: 'sarımsak',
  bas: 'baş',
  kirmizi: 'kırmızı',
  kurutulmus: 'kurutulmuş',
  patlican: 'patlıcan',
  kis: 'kış',
  bruksel: 'Brüksel',
  lahanasi: 'lahanası',
  pirasa: 'pırasa',
  pazi: 'pazı',
  maydonoz: 'maydanoz',
  hindibag: 'hindiba',
  ebegumeci: 'ebegümeci',
  madimak: 'madımak',
  salgam: 'şalgam',
  elmasi: 'elması',
  kuskonmaz: 'kuşkonmaz',
  ic: 'iç',
  borulce: 'börülce',
  cilek: 'çilek',
  visne: 'vişne',
  seftali: 'şeftali',
  kayisi: 'kayısı',
  murdum: 'mürdüm',
  uzum: 'üzüm',
  bogurtlen: 'böğürtlen',
  findik: 'fındık',
  fistik: 'fıstık',
  fistigi: 'fıstığı',
  sam: 'Şam',
  cam: 'çam',
  cekirdegi: 'çekirdeği',
  kavrulmus: 'kavrulmuş',
  zeytinyagi: 'zeytinyağı',
  ayciçegi: 'ayçiçeği',
  yagi: 'yağı',
  hashas: 'haşhaş',
  misirozu: 'mısırözü',
  yag: 'yağ',
  yerfistigi: 'yer fıstığı',
  tereyagi: 'tereyağı',
  kahvaltilik: 'kahvaltılık',
  icyagi: 'iç yağı',
  seker: 'şeker',
  sekeri: 'şekeri',
  recel: 'reçel',
  helvasi: 'helvası',
  cikolata: 'çikolata',
  sekerli: 'şekerli',
  sekersiz: 'şekersiz',
  fistikli: 'fıstıklı',
  sutlu: 'sütlü',
  pastirma: 'pastırma',
  cemenli: 'çemenli',
  cemensiz: 'çemensiz',
  akciger: 'akciğer',
  bobrek: 'böbrek',
  iskembe: 'işkembe',
  karaciger: 'karaciğer',
  yurek: 'yürek',
  adacayi: 'adaçayı',
  sarap: 'şarap',
  cin: 'cin',
  ihlamur: 'ıhlamur',
  yapragi: 'yaprağı',
  cevizi: 'cevizi',
  kabartma: 'kabartma',
  kus: 'kuş',
  uzumu: 'üzümü',
  tarcin: 'tarçın',
  zerdecal: 'zerdeçal',
  yas: 'yaş',
  tursu: 'turşu',
}

function foodLabel(key: string): string {
  const label = key
    .split('_')
    .map((word) => TURKISH_WORDS[word] ?? word)
    .join(' ')
  return label.charAt(0).toLocaleUpperCase('tr-TR') + label.slice(1)
}

const CATALOG_FOODS: CatalogFood[] = Object.entries(db.foods).flatMap(([category, foods]) =>
  Object.entries(foods).map(([key, macros]) => ({
    id: category + '/' + key,
    name: foodLabel(key),
    category,
    per100g: macros,
  }))
)

/** Katalog araması: Türkçe ve ASCII yazım, birden çok sözcük, sık kullanılan besinler. */
export function searchCatalogFoods(query: string): CatalogFood[] {
  const term = normalize(query)
  if (!term) {
    const popular = CATALOG_FOODS.filter((food) => COMMON_KEYS.includes(food.id.split('/')[1]))
    return [...popular, ...CATALOG_FOODS.filter((food) => !popular.includes(food))]
  }
  const tokens = term.split(' ')
  return CATALOG_FOODS.map((food) => {
    const name = normalize(food.name)
    const key = normalize(food.id.split('/')[1].replace(/_/g, ' '))
    const matches = tokens.every((token) => name.includes(token) || key.includes(token))
    return {
      food,
      score: matches
        ? name === term || key === term
          ? 3
          : name.startsWith(term) || key.startsWith(term)
            ? 2
            : 1
        : 0,
    }
  })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ food }) => food)
}

/** Tüm değerler katalogda 100 g başına verilmiştir. */
export function catalogFoodItem(food: CatalogFood, grams: number): FoodItem {
  if (!Number.isFinite(grams) || grams <= 0) throw new RangeError('Geçerli bir gram miktarı gir')
  const { calories, protein, carbs, fat } = food.per100g
  const ratio = grams / 100
  return {
    name: food.name,
    amount: grams,
    unit: 'g',
    nutrition: {
      calories: calories * ratio,
      protein: protein * ratio,
      carbs: carbs * ratio,
      fat: fat * ratio,
    },
  }
}

/** Besinlerin ölçeklenmiş besin değerlerini, yuvarlama yapmadan topla. */
export function sumFoodNutrition(foods: FoodItem[]): NutritionData {
  return foods.reduce(
    (total, food) => ({
      calories: total.calories + food.nutrition.calories,
      protein: total.protein + food.nutrition.protein,
      carbs: total.carbs + food.nutrition.carbs,
      fat: total.fat + food.nutrition.fat,
    }),
    { ...EMPTY_NUTRITION }
  )
}
