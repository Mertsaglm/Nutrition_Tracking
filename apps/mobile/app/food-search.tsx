import { useState, useMemo } from 'react'
import {
  View, Text, TextInput, StyleSheet, FlatList,
  TouchableOpacity, Modal
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { THEME } from '@nutrition/tokens'
import { catalogFoodItem, searchCatalogFoods, type CatalogFood } from '@nutrition/core'

/**
 * Kategori anahtarı → kullanıcıya gösterilen etiket.
 * Anahtarlar `packages/core/src/data/nutrition-db.json` içindeki kategori
 * adlarıyla BİREBİR aynı olmalıdır; eşleşmeyen anahtar ekranda ham hâliyle
 * ("bakliyat_kuru" gibi) görünür. Guard testi bunu doğrular.
 */
const CATEGORY_LABELS: Record<string, string> = {
  etler_kirmizi: '🥩 Kırmızı Et',
  kanatlilar: '🍗 Kanatlı',
  av_hayvanlari: '🦌 Av Hayvanları',
  baliklar: '🐟 Balık',
  deniz_urunleri: '🦐 Deniz Ürünleri',
  yumurta: '🥚 Yumurta',
  sut_urunleri: '🥛 Süt Ürünleri',
  peynirler: '🧀 Peynir',
  yogurt_urunleri: '🍶 Yoğurt Ürünleri',
  tahillar: '🌾 Tahıllar',
  makarna_urunleri: '🍝 Makarna & Erişte',
  ekmek_urunleri: '🍞 Ekmek',
  sebzeler: '🥦 Sebze',
  sebzeler_devam: '🥬 Sebze (devamı)',
  mantar_mantarlar: '🍄 Mantar',
  pancar_turp: '🥕 Pancar & Turp',
  enginar_bamya: '🌿 Enginar & Bamya',
  bakliyat_kuru: '🫘 Bakliyat',
  meyveler: '🍎 Meyve',
  meyveler_devam: '🍇 Meyve (devamı)',
  kuruyemis: '🥜 Kuruyemiş',
  yaglar: '🫙 Yağ',
  tatlilar_sekerler: '🍰 Tatlı & Şeker',
  et_urunleri: '🥓 Et Ürünleri',
  sakatat: '🫀 Sakatat',
  icecekler: '🥤 İçecek',
  cesniler_baharatlar: '🧂 Çeşni & Baharat',
  diger_besinler: '🍽️ Diğer',
}

const ALL_FOODS = searchCatalogFoods('')

const CATEGORIES = ['Tümü', ...Object.keys(CATEGORY_LABELS).filter(k =>
  ALL_FOODS.some(f => f.category === k)
)]

export default function FoodSearchScreen() {
  const [query, setQuery] = useState('')
  const [selectedCat, setSelectedCat] = useState('Tümü')
  const [selected, setSelected] = useState<CatalogFood | null>(null)
  const [grams, setGrams] = useState(100)
  const nutrition = selected ? catalogFoodItem(selected, grams).nutrition : null
  const filtered = useMemo(() =>
    searchCatalogFoods(query).filter(food => selectedCat === 'Tümü' || food.category === selectedCat)
  , [query, selectedCat])

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Besin Arama</Text>
        <Text style={styles.count}>{ALL_FOODS.length} besin</Text>
      </View>

      {/* Arama */}
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Besin ara... (dana kıyma, yoğurt...)"
          placeholderTextColor={THEME.colors.textMuted}
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery('')} style={styles.clearBtn}>
            <Text style={styles.clearBtnText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Kategori Seçici */}
      <FlatList
        data={CATEGORIES}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={c => c}
        contentContainerStyle={styles.catList}
        renderItem={({ item: cat }) => (
          <TouchableOpacity
            style={[styles.catChip, selectedCat === cat && styles.catChipActive]}
            onPress={() => setSelectedCat(cat)}
          >
            <Text style={[styles.catChipText, selectedCat === cat && styles.catChipTextActive]}>
              {cat === 'Tümü' ? '🌐 Tümü' : CATEGORY_LABELS[cat] || cat}
            </Text>
          </TouchableOpacity>
        )}
      />

      {/* Sonuç sayısı */}
      <Text style={styles.resultCount}>
        {`${filtered.length} sonuç`}
        {query ? ` — "${query}"` : ''}
      </Text>

      {/* Liste */}
      <FlatList
        data={filtered}
        keyExtractor={f => f.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        renderItem={({ item: food }) => (
          <TouchableOpacity style={styles.foodRow} onPress={() => { setGrams(100); setSelected(food) }} activeOpacity={0.7}>
            <View style={styles.foodLeft}>
              <Text style={styles.foodName}>{food.name}</Text>
              <Text style={styles.foodCat}>{CATEGORY_LABELS[food.category] || food.category}</Text>
            </View>
            <View style={styles.foodRight}>
              <Text style={styles.foodCal}>{food.per100g.calories} kcal</Text>
              <Text style={styles.foodPer}>/ 100g</Text>
            </View>
          </TouchableOpacity>
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🔍</Text>
            <Text style={styles.emptyText}>Sonuç bulunamadı</Text>
          </View>
        }
      />

      {/* Detay Modal */}
      <Modal visible={!!selected} onRequestClose={() => setSelected(null)} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selected && nutrition && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{selected.name}</Text>
                  <TouchableOpacity onPress={() => setSelected(null)}>
                    <Text style={styles.modalClose}>✕</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.modalCat}>{CATEGORY_LABELS[selected.category] || selected.category}</Text>
                <Text style={styles.modalPer}>Porsiyona göre besin değerleri</Text>
                <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 4, marginBottom: 12 }}>
                  {[50, 100, 150, 200].map(g => (
                    <TouchableOpacity key={g} accessibilityRole="button" accessibilityState={{selected:grams===g}} style={[styles.catChip,grams===g && styles.catChipActive]} onPress={()=>setGrams(g)}>
                      <Text style={[styles.catChipText,grams===g && styles.catChipTextActive]}>{g} g</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.modalGrid}>
                  <ModalStat label="Kalori" value={nutrition.calories} unit="kcal" color={THEME.colors.accent} />
                  <ModalStat label="Protein" value={nutrition.protein} unit="g" color={THEME.colors.protein} />
                  <ModalStat label="Karb" value={nutrition.carbs} unit="g" color={THEME.colors.carbs} />
                  <ModalStat label="Yağ" value={nutrition.fat} unit="g" color={THEME.colors.fat} />
                </View>

                {/* Makro Dağılım Çubuğu */}
                {(nutrition.protein + nutrition.carbs + nutrition.fat) > 0 && (
                  <View style={styles.macroBar}>
                    <View style={[styles.macroSeg, { flex: nutrition.protein, backgroundColor: THEME.colors.protein }]} />
                    <View style={[styles.macroSeg, { flex: nutrition.carbs, backgroundColor: THEME.colors.carbs }]} />
                    <View style={[styles.macroSeg, { flex: nutrition.fat, backgroundColor: THEME.colors.fat }]} />
                  </View>
                )}
                <View style={styles.macroLegend}>
                  <Text style={[styles.legendDot, { color: THEME.colors.protein }]}>● P</Text>
                  <Text style={[styles.legendDot, { color: THEME.colors.carbs }]}>● K</Text>
                  <Text style={[styles.legendDot, { color: THEME.colors.fat }]}>● Y</Text>
                </View>

                <TouchableOpacity style={styles.closeModalBtn} onPress={() => setSelected(null)}>
                  <Text style={styles.closeModalBtnText}>Kapat</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

function ModalStat({ label, value, unit, color }: { label: string; value: number; unit: string; color: string }) {
  return (
    <View style={[mStyles.stat, { borderColor: color + '40' }]}>
      <Text style={[mStyles.val, { color }]}>{value.toLocaleString('tr-TR',{maximumFractionDigits:1})}</Text>
      <Text style={mStyles.unit}>{unit}</Text>
      <Text style={mStyles.label}>{label}</Text>
    </View>
  )
}

const mStyles = StyleSheet.create({
  stat: {
    flex: 1, alignItems: 'center', padding: 12,
    backgroundColor: THEME.colors.bg, borderRadius: 12, borderWidth: 1
  },
  val: { fontSize: 22, fontWeight: '700' },
  unit: { fontSize: 11, color: THEME.colors.textMuted },
  label: { fontSize: 11, color: THEME.colors.textSecondary, marginTop: 2 },
})

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, paddingBottom: 8 },
  backBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: THEME.colors.bgCard, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  backBtnText: { color: THEME.colors.textSecondary, fontSize: 14 },
  title: { flex: 1, fontSize: 22, fontWeight: '700', color: THEME.colors.text },
  count: { fontSize: 12, color: THEME.colors.textMuted },

  searchRow: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 12 },
  searchInput: {
    flex: 1, backgroundColor: THEME.colors.bgCard,
    borderRadius: 12, padding: 12, paddingRight: 40,
    color: THEME.colors.text, fontSize: 15,
    borderWidth: 1, borderColor: THEME.colors.border
  },
  clearBtn: { position: 'absolute', right: 12, top: 0, bottom: 0, justifyContent: 'center' },
  clearBtnText: { color: THEME.colors.textMuted, fontSize: 14 },

  catList: { paddingHorizontal: 16, gap: 8, paddingBottom: 8 },
  catChip: {
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 18, backgroundColor: THEME.colors.bgCard,
    borderWidth: 1, borderColor: THEME.colors.border
  },
  catChipActive: { backgroundColor: `${THEME.colors.primary}20`, borderColor: THEME.colors.primary },
  catChipText: { color: THEME.colors.textSecondary, fontSize: 12 },
  catChipTextActive: { color: THEME.colors.primary, fontWeight: '600' },

  resultCount: { fontSize: 12, color: THEME.colors.textMuted, paddingHorizontal: 16, marginBottom: 8 },
  listContent: { paddingHorizontal: 16 },
  foodRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingVertical: 12
  },
  foodLeft: { flex: 1 },
  foodName: { fontSize: 14, color: THEME.colors.text, fontWeight: '500' },
  foodCat: { fontSize: 11, color: THEME.colors.textMuted, marginTop: 2 },
  foodRight: { alignItems: 'flex-end' },
  foodCal: { fontSize: 15, fontWeight: '700', color: THEME.colors.accent },
  foodPer: { fontSize: 10, color: THEME.colors.textMuted },
  separator: { height: 1, backgroundColor: THEME.colors.border },
  empty: { paddingVertical: 60, alignItems: 'center' },
  emptyEmoji: { fontSize: 40, marginBottom: 8 },
  emptyText: { fontSize: 15, color: THEME.colors.textSecondary },

  modalOverlay: { flex: 1, backgroundColor: '#000000cc', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: THEME.colors.bgCard,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, paddingBottom: 40,
    borderTopWidth: 1, borderColor: THEME.colors.border
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: THEME.colors.text, flex: 1 },
  modalClose: { fontSize: 18, color: THEME.colors.textSecondary, padding: 4 },
  modalCat: { fontSize: 13, color: THEME.colors.textMuted, marginBottom: 16 },
  modalPer: { fontSize: 12, color: THEME.colors.textSecondary, marginBottom: 12 },
  modalGrid: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  macroBar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', marginBottom: 6 },
  macroSeg: { height: 8 },
  macroLegend: { flexDirection: 'row', gap: 16, marginBottom: 20 },
  legendDot: { fontSize: 12 },
  closeModalBtn: {
    borderWidth: 1, borderColor: THEME.colors.border,
    borderRadius: 12, padding: 14, alignItems: 'center'
  },
  closeModalBtnText: { color: THEME.colors.textSecondary, fontSize: 15 },
})
