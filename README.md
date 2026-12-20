# Beslenme Takip

[**Canlı demoyu aç**](https://nutritiontracking-ochre.vercel.app/) · [Haftalık analiz](docs/screenshots/week.png) · [Mobil web görünümü](docs/screenshots/mobile-web.png) · [Test rehberi](TESTING.md)

[![CI](https://github.com/Mertsaglm/Nutrition_Tracking/actions/workflows/ci.yml/badge.svg)](https://github.com/Mertsaglm/Nutrition_Tracking/actions/workflows/ci.yml)

Türkçe bir beslenme günlüğü. Bir tabaktaki besinleri gramla seçebilir, günlük enerji ve makro toplamlarını inceleyebilir ve yedi günlük eğilimi görebilirsin. Next.js ve Expo uygulamaları aynı TypeScript hesaplama motorunu kullanıyor.

[![Günlük enerji, makrolar ve üç örnek tabak](docs/screenshots/journal.png)](https://nutritiontracking-ochre.vercel.app/)

## Bir dakikada dene

1. [Günlüğü aç](https://nutritiontracking-ochre.vercel.app/). Kahvaltıya dokunup porsiyonu %50'ye indir. Örnek kahvaltı 460 kcal'den 230 kcal'ye düşer. Günün yeni toplamını görüp değişikliği uygula.
2. **Öğün ekle** ile katalogda `tavuk gogus` ara. 125,5 g yaz ve yanına başka bir besin ekle. Toplamlar yazarken değişir.
3. **Haftalık analiz** ekranında proteini seç. Bir güne dokunarak öğünleri incele veya yedi günlük tabloyu CSV olarak indir.

Demo, örnek bir hafta ve sabit hedeflerle tarayıcı belleğinde çalışır. Üyelik gerektirmez. Yenileyince başlangıç verilerine döner. Ekrandaki değerler örnektir ve kişisel beslenme önerisi içermez.

## Uygulama nasıl çalışıyor?

| Özellik | Uygulama kararı |
| --- | --- |
| [Besin kataloğu](packages/core/src/nutrition/food-db.ts) | 379 kaydın 100 gramlık değerleri miktara göre ölçeklenir. Türkçe karakterlerle veya sadeleştirilmiş yazımla arama yapılabilir. Web'de çoklu seçim, mobilde 50–200 g arasında dört porsiyon seçeneği bulunur. |
| [Öğün kaydı](apps/web/components/MealLogger.tsx) | Oturum açan kullanıcı katalogdan kayıt yapabilir veya serbest metinle Gemini'den tahmin isteyebilir. Katalog yolu AI çağrısı yapmaz. |
| [Haftalık analiz](apps/web/components/WeekInsights.tsx) | Web'de yedi gün tek bir tarih aralığı sorgusuyla yüklenir. Kayıtsız günler ortalamaya dahil edilmez. CSV'de bu günlerin besin değerleri boş kalır. Karşılaştırma güncel hedefle yapılır. |
| [Kişisel plan](packages/core/src/nutrition/calculator.ts) | Mifflin–St Jeor ve aktivite katsayısıyla enerji tahmini yapılır. Hedefe göre makro dağılımı hesaplanır. |
| [Veri katmanı](supabase/schema.sql) | Supabase Auth, PostgreSQL ve satır düzeyinde erişim politikaları kullanılır. Gün sınırı cihazın yerel tarihine göre belirlenir. |

Katalog değerleri [veri dosyasındaki](packages/core/src/data/nutrition-db.json) kaynaklardan gelir. Hazırlama biçimi, marka ve çiğ veya pişmiş ağırlık sonuçları etkileyebilir. AI ile üretilen değerler tahminidir. AI analizi seçildiğinde girilen açıklama sunucu üzerinden Gemini'ye gönderilir.

## Yerel kurulum

Node.js 22 ve npm ile depo kökünde çalıştır.

```bash
npm ci
npm run web
```

[localhost:3000](http://localhost:3000) üzerindeki örnek günlüğü aç. Hesap özellikleri ve tam üretim derlemesi için aşağıdaki Supabase ayarlarını tamamla.

1. Yeni bir Supabase projesinde [şemayı](supabase/schema.sql) SQL Editor ile uygula.
2. [Web örneğini](apps/web/.env.example) `apps/web/.env.local` olarak kopyala. `NEXT_PUBLIC_SUPABASE_URL` ve `NEXT_PUBLIC_SUPABASE_ANON_KEY` değerlerini doldur. AI özellikleri için `GEMINI_API_KEY` yalnızca web sunucusunda tutulur.
3. Mobil için [mobil örneğini](apps/mobile/.env.example) `apps/mobile/.env` olarak kopyala. Supabase bilgilerini ve `EXPO_PUBLIC_API_URL` değerini gir. Fiziksel cihazda web sunucusunun ağ üzerinden erişilebilir adresini kullan.
4. Ortam değişkenlerini değiştirdikten sonra web sunucusunu yeniden başlat. Expo için ayrı terminalde `npm run mobile` çalıştır.

Vercel'de kök dizin `apps/web` olarak ayarlanır. Monorepo içindeki ortak paketlerin derlemeye dahil edilmesi ve web ortam değişkenlerinin tanımlanması gerekir.

## Doğrulama

```bash
npm run verify         # Tüm çalışma alanlarında tip kontrolü ve Vitest
npm run build          # Next.js üretim derlemesi
npm run test:coverage  # Kapsam raporu
```

[GitHub Actions](.github/workflows/ci.yml) her ana dal güncellemesinde ve pull request'te tip kontrolü, web lint, testler ve web derlemesini çalıştırır. [Arayüz testleri](apps/web/tests/ui) porsiyon önizlemesini, AI çağrısı olmadan kaydı ve başarısız silme sonrası toplamların geri gelmesini kapsar. [Mimari testler](tests/guards) istemci ve sunucu sınırlarını, tarih işlemlerini ve SQL ile TypeScript uyumunu denetler.

Geliştirme ve test çalışmalarında yapay zekâ araçlarından yararlanıldı. Uygulama içinde Gemini, oturum gerektiren analiz ve örnek plan uçlarında kullanılır.

MIT · Mert Sağlam
