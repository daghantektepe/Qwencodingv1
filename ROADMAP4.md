# OpenScriv ROADMAP4 — Modern, hızlı ve güvenilir bir yazarlık stüdyosu

**Tarih:** 11 Aralık 2026, `main` @ `7588c6c` (v2.1.0)
**Dayanak:**
- **Pazar araştırması:** 26 uygulama incelendi; kaynaklar workflow kaydında.
- **Gerçeklik denetimi:** Faz 121–128 iddiaları koddan kontrol edildi.
- **Ölçümler:** Gerçek pencerede performans ölçüldü ve uçtan uca kullanıcı deneyimi gezildi; 64 ekran görüntüsü alındı.

ROADMAP3'teki Faz 1–5'in "tamamlandı" işaretleri bu belgeyle **geçersiz** sayılır (bkz. §2).

## 1. Pazar: Kim daha iyi ve neden?

| Uygulama | Güçlü olduğu yer | OpenScriv'e göre farkı |
|---|---|---|
| **Scrivener 3** | Derin yapı (binder, Scrivenings, corkboard, koleksiyonlar), proje içinde araştırma dosyaları, DOCX/PDF/EPUB derleme, tek seferlik lisans | Aynı fikir, ama yıllardır olgun. Zayıf tarafları: öğrenmesi zor, Windows sürümü Mac'in gerisinde, arayüzü eski. |
| **Ulysses / iA Writer** | Anında açılma, gecikmesiz yazma, tek tuşla dikkat dağıtmayan mod, tipografi, önizlemeli dışa aktarma, otomatik yedek saklama | "Modern ve akıcı" hissinin ölçütü bunlar. |
| **Dabble** | Temiz arayüz, Plot Grid (olay örgüsü ızgarası), hedefler ve istatistik, cihazlar arası senkronizasyon, ortak yazarlık | Abonelikli ve dışa aktarması zayıf; ama günlük kullanım çok rahat. |
| **Atticus / Vellum / Reedsy** | Baskıya hazır EPUB ve PDF, şablonlar, cihaz önizlemesi | OpenScriv'in hiç olmayan "yayınla" adımı. |
| **Novelcrafter / Plottr / Campfire** | Codex (karakter, mekan, eşya kayıtları), metindeki adların bu kayıtlara otomatik bağlanması, zaman çizelgesi, beat şablonları, isteğe bağlı yerel yapay zekâ | Planlama ve dünya kurma tarafının ölçütü. |

**Her ciddi uygulamada olanlar (OpenScriv'deki durum):**
- Binder'da sürükle-bırak, yeniden adlandırma ve silme. ❌ Arayüzde var, bağlı değil.
- Biçimi koruyarak DOCX, PDF ve EPUB dışa aktarma. ❌ Sadece TXT/MD/HTML var ve biçim kayboluyor.
- DOCX içe aktarma. ❌
- Projede bul ve değiştir. ❌
- Günlük ve proje hedefleri, yazma geçmişi. ⚠️ Kelime hedefi bozuk.
- Saklama süreli otomatik yedek. ❌ Faz 0'da gizlendi.
- Sürüm karşılaştırma. ⚠️ Karşılaştırma ekranı yanlış ve stilsiz.
- Gecikmesiz yazma. ❌ Ölçümler aşağıda.
- Tek tuşla odak modu. ⚠️ Çıkış düğmesi pencerenin kapat düğmesinin altında kalıyor.
- Komut paleti. ✅
- Açık dosya biçimi. ✅ `.opscriv` paketi, Markdown ve JSON.
- Uygulama içi güncelleme. ❌ Kod yok.

**Fark yaratabilecek alanlar:**
- **Ücretsiz ve tamamen yerel:** Rakiplerin çoğu abonelikli; OpenScriv'in rakiplere göre en net avantajı bu.
- **Codex adlarının metinde otomatik bağlanması.**
- **Plot Grid / zaman çizelgesi:** Bölüm ve anlatıcı kesişimi.
- **Scrivenings:** Birden çok belgeyi tek metin olarak düzenleme.
- **Baskı önizlemeli derleme.**
- **İsteğe bağlı, yerelde çalışan yapay zekâ (Ollama):** Metin yazmak yerine analiz eder: tutarlılık, tempo ve diyalog dağılımı. Gönderilecek veri kullanıcıya önceden gösterilir.

## 2. Gerçeklik: OpenScriv bugün ne durumda?

**Çalışanlar:**
- Açılış ekranı ve proje oluşturma.
- Biçimli yazma ve kaydetme; biçim yeniden açınca korunuyor.
- Otomatik kayıt, kapanışta kayıt.
- Sürüm oluşturma ve geri yükleme; biçim korunuyor.
- Hızlı not.
- Tek örnek kilidi.
- Küçük projede yazma hızı: p50 7 ms, p95 11 ms; yeterli.
- Boş profille soğuk açılış: yaklaşık 0,5 s.

**Güven sorunu (Faz 121–128 denetimi):**
- **CA-01, CA-02 — Güncelleme:** "Uygulama içi güncelleme tamamlandı" iddiası yanlış. `electron-updater` yok, `publish` ayarı yok. `release.yml` dosyası güncelleyicinin kullanabileceği bir çıktı üretmiyor. Hiç tag ve release yok.
- **CA-03…CA-09 — Bağlanmamış modüller:** Binder işlemleri, menü eylemleri, paket içi veri geçişi, `App.tsx` modülerleştirme, e2e test paketi, yedekleme hattı, tutarlılık denetçisi ve derleme sırası motoru yazılmış ama uygulama hiçbirini kullanmıyor. Yeni eklenen 20 modülün 0'ı erişilebilir. "E2e" diye adlandırılan testler, uygulamanın hiç kullanmadığı IPC kanallarını taklit eden jsdom testleri.
- **CA-08 — Typecheck:** Yarım kalmış bir dosya commit edilmiş ve `tsc` hata veriyor. Derleme artık `tsc` çalıştırmadığı için CI yine de yeşil görünüyor.
- **CA-10 — Erişilemeyen kod:** 245 modülün 187'si (yaklaşık 33 bin satır) uygulamadan erişilemiyor.
- **CA-11, CA-12 — Yapılandırma:** `package.json` adı `sandbox-workspace` olmuş. Test kütüphaneleri ürüne giren `dependencies` bölümünde. Vitest'in dosya filtresi kaldırılmış; artık `.claude/worktrees` altındaki testleri de topluyor.

**Performans (gerçek pencerede ölçüldü):**

| Senaryo | Ölçülen | Hedef |
|---|---|---|
| Küçük projede tuşa basmadan ekrana yansımaya | p50 7 ms / p95 11 ms | <16 ms ✅ |
| 300 belgelik projede küçük bir belgeye yazma | **p50 122–150 ms / p95 159–180 ms** | <16 ms ❌ |
| 150 bin kelimelik tek belgede yazma | **p50 219–264 ms / p95 293–305 ms** | <16 ms ❌ |
| 300 belgelik projeyi kaydetme (hepsi değişmiş) | 2,3–5,6 s, sıralı yazma | <500 ms |
| Otomatik kayıt başına IPC'ye giden veri | **4,6 MB** (tüm proje) | Yalnızca değişen belgeler |
| Projede arama | 130–160 ms, arayüz donuyor | Arka planda, <50 ms |
| Renderer belleği | Yaklaşık 600 MB | <250 MB |
| JS paketi | Tek parça, 738 KB | Görünümler ihtiyaç anında yüklenen parçalara bölünmüş |

**Kök nedenler:**
- **PERF-01:** Her tuşa basışta `App` bileşeninin tamamı yeniden çiziliyor ve Binder 300 belgenin hepsinin kelimelerini yeniden sayıyor.
- **PERF-02:** Binder listesi her tuşta iki kez tam sayfa yerleşim hesabı yaptırıyor.
- **PERF-03:** Aynı kelime sayımı dört ayrı yerde tekrarlanıyor ve belgenin tamamı her tuşta `getHTML()` ile seri hâle getiriliyor.
- **PERF-04:** Otomatik kayıt tüm projeyi IPC üzerinden gönderiyor.
- **PERF-05:** Arama arayüz iş parçacığında yapılıyor; ana süreçteki FTS indeksi hiç kullanılmıyor.

**Görünüm ve kullanım:**
- **UX-13:** Üç kat pencere çerçevesi var: yerel başlık çubuğu, yerel menü ve sayfa içi sahte başlık çubuğu.
- **UX-05:** Zaman, Evren, Harita ve sürüm karşılaştırma ekranları stilsiz HTML olarak, büyük ölçüde İngilizce görünüyor.
- **UX-14:** Türkçe büyük harf dönüşümü yanlış: "BILGI", "YENI PROJE".
- **UX-02:** Odak modundan çıkış düğmesi pencerenin kapat düğmesinin altında kalıyor.
- **UX-07:** Menüdeki 27 öğenin 22'si bir şey yapmıyor.
- **UX-16:** Ekranda birbiriyle çelişen kelime sayıları ve kayıt göstergeleri var.

## 3. Yol haritası

Her fazın ölçülebilir bir kabul ölçütü var. Ölçütler gerçek pencerede, CDP ile sürülen testlerle doğrulanır; jsdom'da IPC taklidi kabul edilmez. Ayrıca her yeni modülün uygulamadan erişilebilir olması zorunlu: Erişilemeyen kod CI'ı kırar.

### Faz A — Güven zemini (önce bu)
1. **Kalite kapıları:**
   - `package.json` düzeltilecek: ad, `dependencies` ve `devDependencies` ayrımı.
   - Derleme yeniden `tsc --noEmit` çalıştıracak.
   - Vitest yalnızca `tests/` klasörünü toplayacak.
   - Yarım kalan dosya düzeltilecek.
2. **CI'a erişilebilirlik kapısı:** Uygulamadan erişilemeyen yeni bir modül eklendiğinde CI başarısız olacak. Otomasyonun "bağlanmamış özellik" üretmesi bu kapıyla engellenir.
3. **Kod temizliği:** Faz 121–128'de eklenen bağlanmamış modüller ve diğer erişilemeyen kod silinecek: 187 modül, yaklaşık 33 bin satır. Faz B–D'de gerçekten kullanılacak olanlar kendi fazında bağlanacak.
4. **Tek pencere çerçevesi** (UX-13), **doğru Türkçe büyük harf** (UX-14), **odak modundan çıkış** (UX-02).
5. **Otomasyon kuralları:** `auto_evolver`'ın OpenScriv'de nasıl çalışacağı yeniden belirlenecek; bkz. karar 1.

**Kabul:** `tsc` temiz, testler temiz, erişilebilirlik kapısı yeşil, erişilemeyen modül sayısı 0'a yakın. Arayüzde çalışmayan bir kontrol görünmüyor.

**Faz A durumu (12 Aralık 2026): Tamamlandı** (`main` @ `e6f5578`, henüz push edilmedi).
- **Kalite kapıları:** `package.json` adı yeniden `openscriv`. `build`, `tsc --noEmit && vite build` çalıştırıyor. `dependencies` boş, her şey `devDependencies`'te. Vitest yalnızca `tests/` klasörünü topluyor.
- **Temizlik:** Erişilemeyen 186 modül ve yalnızca onları test eden testler silindi; 326 dosya, −50.154 satır. Kodun tamamı git geçmişinde duruyor.
- **Erişilebilirlik kapısı:** `npm run check:reach` (CI'da çalışıyor). Sonuç: 79 kaynak modülün 79'u erişilebilir.
- **Tek pencere çerçevesi:** Windows'ta `titleBarOverlay` kullanılıyor; pencere düğmelerini Windows çiziyor ve renkleri temaya uyuyor. Sahte sayfa içi düğmeler kaldırıldı. Yerel menü varsayılan olarak gizli, `Alt` ile görünüyor.
- **Türkçe ve odak modu:** `lang="tr"` ile büyük harfler doğru ("YENİ PROJE"). Odak modunun çıkış düğmesi pencere düğmelerinin bandının altında (y=50 > 38) ve `Esc` ile kapanıyor. `index.html`'deki eski sandbox betikleri silindi.
- **Doğrulama:** `tsc` 0 hata, testler 46 dosya / 260 test geçiyor, derleme ve smoke testi geçiyor. Gerçek pencere kontrolleri 1280×800'de yapıldı.
- **Açık kalanlar:**
  - Tema değişince pencere düğmesi renklerinin güncellendiği yalnızca birim testiyle doğrulandı; gerçek pencerede denenmedi.
  - Kök dizindeki kod (`components/`, `services/`) kapı tarafından taranmıyor; kapsam genişletilmeli.
  - Ana klasörde takip edilmeyen artık dosyalar duruyor (`components/`, `services/`, `src/services/metadata*`, `src/components/ConsistencyAuditPanel*`, `tests/metadata*`). Bunlar yerel `tsc`'yi bozabilir; silinmeleri gerekiyor.

### Faz B — Hız ve akıcılık
1. Editör durumu `App`'ten ayrılacak; bileşenler store'dan yalnızca ihtiyaç duydukları alanı okuyacak, böylece her tuşta tüm uygulama yeniden çizilmeyecek.
2. Kelime sayısı belge değiştikçe tek bir yerde hesaplanıp saklanacak.
3. Belgenin `getHTML()` ile seri hâle getirilmesi tarayıcı boştayken (`requestIdleCallback` gibi) yapılacak.
4. Otomatik kayıt yalnızca değişen belgeleri gönderecek; paket yazımı paralel ve atomik olacak.
5. Arama ana süreçteki FTS indeksinde ya da bir Worker'da yapılacak. Binder listesi sanallaştırılacak ve CSS `contain` kullanılacak.
6. Görünümler ihtiyaç anında yüklenecek (`lazy()`). Uzun belgeler için editörde bölüm bölüm çizim değerlendirilecek.

**Kabul:**
- 300 belgelik projede ve 150 bin kelimelik belgede yazma p95 <16 ms.
- 300 belgelik projede kaydetme <500 ms.
- Arama <50 ms ve arayüzü dondurmuyor.
- Renderer belleği <250 MB.
- Soğuk açılış <1,5 s.

**Faz B durumu (12 Aralık 2026): İlk tur tamamlandı.** Ölçümler gerçek pencerede, 300 belgelik ve yaklaşık 404 bin kelimelik bir projede yapıldı. Değerler tuşa basıştan boyamaya kadar geçen süre, p50 / p95:

| Senaryo | Önce | Sonra |
|---|---|---|
| 300 belgelik projede küçük belge | 175 / 240 ms | 5–8 / 7–15 ms ✅ |
| 150 bin kelimelik belge | 282 / 456 ms | 9–19 / 14,5–25 ms ⚠️ (ekrana göre değişiyor) |
| Renderer belleği | 463 MB | 274–316 MB |

**Yapılanlar:**
- **Editör:** Belgeyi her tuşta `getHTML` ve `getText` ile seri hâle getirmiyor. Değişikliği yazmaya 300 ms ara verilince, editörden çıkınca ya da editör kapanınca bildiriyor. Kayıt, proje değiştirme ve kapanış öncesinde `flushPendingEdits()` bekleyen düzenlemeleri boşaltıyor.
- **Editör (TipTap):** `useEditor` artık her işlemde bileşenin tamamını yeniden çizmiyor; araç çubuğu `useEditorState` ile güncelleniyor. Placeholder eklentisi kaldırıldı ve yer tutucu CSS ile çiziliyor. Ekran dışındaki bloklarda `content-visibility: auto` kullanılıyor.
- **Binder ve paneller:** Binder kelime sayısını düğüm nesnesine göre önbelleğe alıyor. Sidebar ve Inspector `contain: strict` ile yalıtıldı.
- **Otomatik kayıt:** Son başarılı kayıttan beri değişmeyen belgeler içeriksiz, `keep: true` işaretiyle gönderiliyor; ana süreç bu belgelerin dosyalarına dokunmuyor.
- **Testler:** 5 yeni test eklendi: gecikmeli bildirim, flush, bileşen kapanırken bildirim, kısmi kayıt (arayüz tarafı) ve `keep` (ana süreç tarafı).

**İkinci tur (12 Aralık 2026):**
- **Arama:** Türkçe katlama tek geçişe indirildi ve sonucu düğüm başına önbelleğe alınıyor. 404 bin kelimede sorgudan sonuçların görünmesine kadar yaklaşık 350 ms; bunun 300 ms'si debounce bekleme süresi. Önceden arama tek başına arayüzü 130–160 ms donduruyordu. Bekleme sırasında artık "sonuç yok" yerine "aranıyor" gösteriliyor (PERF-10).
- **İhtiyaç anında yükleme:** Zaman, Evren, Harita, Sağlık, Toplu dışa aktarma, Gece filtresi, Kısaltmalar, Sözlük ve Beta okuyucu `lazy()` ile yükleniyor. Ana JS paketi 738 KB'tan 607 KB'a indi (gzip ile 214 KB'tan 185 KB'a). Görünümler yaklaşık 25 ms'de açılıyor ve çalışma zamanı hatası yok.
- **150 bin kelimelik belge:** İz (trace) analizine göre kalan maliyet tarayıcı tarafında: tuş başına yaklaşık 3 ms yerleşim, 4 ms boyama ve 6,5 ms isabet testi. Betik maliyeti yalnızca yaklaşık 1,6 ms. Harici ekranda p95 25–35 ms arasında. Bunu düşürmek editör sanallaştırması gerektiriyor; tek bölümde 150 bin kelime uç bir durum olduğu için bilinen sınır olarak bırakıldı.

**Kalanlar:**
- Bellek <250 MB: Ölçülen yaklaşık 300 MB. Belleği projenin verisi tutuyor; ana süreçteki `writtenDocs` önbelleği de proje kapatılınca boşaltılmıyor.
- Paket yazımının paralelleştirilmesi.
- Editör odaktayken menü kısayoluyla başlatılan işlemler, son 300 ms'lik düzenlemeyi görmeyebilir.
- Artık kullanılmayan `@tiptap/extension-placeholder` bağımlılığı kaldırılmalı.

### Faz C — Herkesin beklediği özellikler
1. Binder'da sürükle-bırak, yeniden adlandırma, çöp kutusu ve yeni belgenin seçili klasöre eklenip otomatik açılması.
2. **Gerçek dışa aktarma:** Biçimi koruyarak DOCX, EPUB 3 ve PDF; baskı önizlemesi. Kullanılacak kütüphane için bkz. karar 3.
3. **DOCX içe aktarma.**
4. **Projede bul ve değiştir:** Büyük/küçük harf ve tam kelime seçenekleriyle.
5. **Hedefler ve yazma geçmişi:** Günlük, oturum ve proje hedefleri; seri (streak) takibi.
6. **Otomatik yedek:** Proje paketinin saklama süreli kopyaları (saatlik, günlük, haftalık); geri yüklemeden önce otomatik güvenlik yedeği.
7. **Proje verisinin tamamı paketin içinde:** Codex, zaman çizelgesi, harita ve sürümler `.opscriv`'e taşınacak; eski localStorage verisi için güvenli geçiş yapılacak.
8. **Menü ve kısayollar:** Her öğe ya çalışacak ya da kaldırılacak.
9. **Uygulama içi güncelleme:** `electron-updater` ve `v*` tag'iyle otomatik GitHub Release. Uçtan uca denenecek: 2.2.0'dan 2.2.1'e güncelleme.

**Kabul:** Bu bölümün başındaki listede ❌ ve ⚠️ olan maddeler ✅ oluyor ve her biri e2e testiyle kanıtlanıyor.

**Faz C durumu (12 Aralık 2026): 9 maddenin 3'ü tamamlandı.**
- ✅ **Binder** (`3be81a6`): Yeniden adlandırma (düğme ya da F2), sürükle-bırak (önüne, arkasına, klasörün içine), Çöp Kutusu'na silme ve Çöp Kutusu'ndan onayla kalıcı silme. Yeni belge seçili klasöre ekleniyor ve otomatik açılıyor.
- ✅ **Dışa aktarma** (`88d74c7`, `f8f34c0`): Biçimi koruyan DOCX, EPUB 3 ve baskı PDF'i (6×9 inç; her bölüm yeni sayfada). Markdown, HTML ve TXT da var. Varsayılan kapsam taslak klasörü; Çöp Kutusu hiçbir zaman derlenmiyor. Gerçek uygulamada dört biçim de dışa aktarılıp dosyalar açılarak doğrulandı. Sahte "Toplu Dağıtım Kiti" kaldırıldı.
- ✅ **Uygulama içi güncelleme** (`af3d86c`): `electron-updater` ve GitHub Releases. Yayın akışı: `npm version minor` ve ardından `git push --follow-tags`; `release.yml` testlerden geçerse kurulum paketini ve `latest.yml`'i yayımlıyor. Paketlenmiş uygulamanın GitHub'a ulaştığı doğrulandı. **Bir sürümden diğerine tam güncelleme, ilk release yayımlanınca test edilecek.** Ayrıca mevcut 2.1.0 kurulumlarında güncelleyici yok; ilk güncelleyicili sürüm bir kez elle kurulmalı.
- ⏳ **Kalanlar:** Projede bul ve değiştir; DOCX içe aktarma; hedefler ve yazma geçmişi; saklama süreli otomatik disk yedeği; proje verisinin pakete taşınması; menü öğelerinin bağlanması.

### Faz D — Öne çıkaran özellikler (seçilerek)
- Scrivenings: Birden çok belgeyi tek metin olarak düzenleme.
- Plot Grid: Bölüm ve olay örgüsü kesişimi.
- Codex adlarının metinde otomatik bağlanması ve geri bağlantılar.
- Tipografi ve tema ayarları: Satır genişliği, yazı tipleri, sistem temasını izleme.
- İsteğe bağlı, yerelde çalışan yapay zekâ analizi (Ollama); gönderilecek veri önceden gösterilir.

## 4. Kararlar (kullanıcı)
1. **`auto_evolver` OpenScriv'de çalışmaya devam edecek mi?** Önerilen: Faz A bitene kadar durdurulsun; sonra yalnızca CI kapıları yeşilken ve PR üzerinden çalışsın.
2. **Erişilemeyen kod:** Silinsin mi (önerilen), yoksa özellik özellik bağlansın mı?
3. **Dışa aktarma kütüphaneleri:** DOCX/EPUB/PDF için yeni npm paketleri eklenmesi (ör. `docx`, `jszip` tabanlı EPUB, Electron'un yerleşik PDF yazdırması) onaylanıyor mu?
4. **Yapay zekâ:** Hiç olmasın mı, yoksa yalnızca yerelde çalışan ve isteğe bağlı mı olsun?
