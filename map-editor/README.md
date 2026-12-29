# Harita editörü

`map-editor/index.html` dosyasına çift tıkla. Kurulum ve internet gerekmez; Chrome ya da Edge önerilir
("Oyuna ekle" yalnız bunlarda çalışır). Klasör `basic-strike` içinde kalmalı: editör oyunun kendi dokularını,
temalarını ve yürüme kurallarını kullanır.

## Kısa yol

1. **Haritalar** → var olan bir haritayı seç ya da **Yeni harita** kur.
2. Soldan parça seç, haritaya tıkla ya da sürükleyerek çiz. Sağdaki **Seçim** sekmesinden ölçü, malzeme ve rengi değiştir.
3. **Yürüyerek dene** ile oyuncu gibi gez.
4. **Botlar** sekmesinde yolları ve (bombalı haritada) taktikleri üret.
5. **Denetim** sekmesindeki hataları gider.
6. **Dışa aktar** → JS olarak indir, kopyala ya da **Oyuna ekle**.

Her değişiklik bu tarayıcıda taslak olarak saklanır. Tarayıcı verilerini silersen taslaklar da gider; kalıcı kopya için JS indir.

## İçe ve dışa aktarma

- **İçe:** `JS içe aktar` düğmesi ya da dosyayı pencereye bırakmak. Elle yazılmış harita dosyaları da açılır.
  Dosya açılırken içindeki kod çalıştırılır; yalnız güvendiğin dosyaları aç.
- **Dışa:** Çıkan dosya tek başına çalışan normal bir oyun haritasıdır. Elle düzenleyip yeniden açabilirsin.
  Editör dosyayı baştan yazdığı için elle eklediğin yorumlar ve döngüler korunmaz; döngünün kurduğu kasalar tek tek nesne olur.
- **Oyuna ekle:** `basic-strike` klasörünü seçmeni ister. `maps/`, `index.html`, `maps-list.js` ve istersen
  `previews/` güncellenir. Üzerine yazılan dosyaların eskisi `_yedek/harita-editoru/` altındadır.

## Tuşlar

| Tuş | İş |
| --- | --- |
| Sol tık / sürükle | Seç, taşı; boş yerde kutuyla seç |
| Sağ tuş ya da boşluk + sürükle, tekerlek | Kaydır, yakınlaş |
| Shift + tık · Ctrl + tık | Seçime ekle · gruptan tek parça seç |
| Alt + sürükle · Ctrl+D | Kopyala |
| Oklar · Page Up / Down | Taşı · yükselt, alçalt |
| R · Del | 90° döndür · sil |
| Ctrl+Z / Y / C / V / A / G | Geri al, yinele, kopyala, yapıştır, hepsini seç, grupla |
| V · O · X · M · F | Seç · oda çiz · oda kes · ölç · sığdır |
| 3B görünüşte WASD, Q/E | Kamerayı gezdir (Shift hızlı) |

## Oyunun sınırları

- Odalar tam metre ölçülerindedir. Oda olmayan her yer duvardır.
- Rampa yalnız kuzey-güney yönünde olur; tırmanılan merdiven yalnız doğuya ya da batıya bakar. Doğu-batı çıkışı için basamak kullan.
- Botlar rampa, basamak ve merdiven çıkmaz. Yollarını düz zeminden geçir.
- Her takıma bir üs ve en az bir bot yolu gerekir. Bombalı casual için A ve B bölgesi ile taktikler de gerekir.
- Fabrika ve depo süsleri (kapı, kepenk, pencere) duvar çizgisinin üstüne konur; duvarları "bütün duvarlar" parçası giydirir.
- Lego parçaları kendi renklerini yalnız "Lego sahası" temasında alır.

## Dosyalar

| Dosya | İçinde ne var |
| --- | --- |
| `maps-list.js` | Editörün açılışta gösterdiği oyun haritaları |
| `js/types.js` | Paletteki parçalar ve alanları |
| `js/composites.js` | Rampa, basamak, platform gibi hazır yapılar (haritaya kopyalanan kod) |
| `js/import.js`, `js/export.js` | Harita dosyasını okuma ve yazma |
| `js/bots.js` | Yol, doğuş ve taktik üretme; denetim |
| `js/shapes.js`, `js/state.js` | Taşıma, döndürme, kesme; seçim, geri alma, taslaklar |
| `js/view2d.js`, `js/view3d.js` | Üstten ve 3B görünüş |
| `js/panels.js`, `js/main.js`, `js/install.js` | Paneller; pencereler ve kısayollar; oyuna ekleme |
