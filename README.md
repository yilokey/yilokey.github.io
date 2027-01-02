# BASIC-STRIKE — r7

Tarayıcıda çalışan, **tamamen çevrimdışı** bir FPS demosu. three.js r128
projede gömülü; haritalar, silahlar, botlar, dokular ve sesler çalışma anında
prosedürel olarak üretilir. Kurulum, derleme veya internet bağlantısı gerekmez.
Aynı ağdaki bilgisayarlar **LAN eşler arası** maç yapabilir (kod kopyala-yapıştır
yeterlidir; sunucu yoktur). İnternet varsa **tek kodla bağlanma** modu da hazır:
oda açanın 6 haneli kodunu yazan herkes aynı lobiye katılabilir; lobi kalabalık
olabilir (ana makine + birden fazla katılımcı).

## Çalıştırma

`index.html` dosyasına çift tıkla. Bu kadar.

- Oyun `file://` üzerinden açılmaya hazırdır; `libs/three.min.js` klasörde durur.
- İstersen VS Code Live Server gibi basit bir sunucuyla da açabilirsin.
- Ayarlar ve oyuncu adı `localStorage` içinde (`dust2-settings-r7`) saklanır.

## Dosya düzeni

Her dosyanın ilk satırlarında ne işe yaradığı yazar.

| Klasör | İçinde ne var |
| --- | --- |
| `index.html` | Menü ve ekran öğeleri, en altta yüklenen dosyaların listesi |
| `favicon.ico` | Tarayıcı sekmesindeki BS simgesi (`index.html` ile aynı yerde durmalı) |
| `maps/` | Her harita ayrı dosya; `maps/parts/` ortak parçalar (ev, çeşme, rampa…; `snow_parts.js` Ayaz'ın vagonu, peronu, karlı çatıları, dağları; `dust_parts.js` Kervan'ın kapısı, revakı, havuzu, rüzgâr kulesi, tezgâhı, bölge bayrağı, sarmaşığı, güneş huzmesi, bina cepheleri, duvar renkleri en üstte `ZONES`; `facade_parts.js` köy evlerinin penceresi, kapısı, cumbası, çatısı ve renkleri `PAL`; `arena_parts.js` Kaldrix'in fabrikası; `depot_parts.js` Redline'ın deposu) |
| `weapons/` | Her silah ayrı dosya: hasar, şarjör, geri tepme ve model |
| `sounds/` | Sesler: silah, arayüz, oyuncu, bomba, tur (`synth.js` sesi hesaplar, `engine.js` çalar) |
| `textures/` | Duvar, zemin, kasa, silah ve efekt dokuları (`desert.js` Kervan'ın sıvası, taşı, kumu, tahtası, tabelası, bölge boyası; `water.js` su; `snow.js` kar) |
| `css/` | Ekranların görünümü |
| `previews/` | Harita ve silah resimleri |
| `game/player/` | Oyuncu: hız, zıplama, doğuş, hasar alma, ölünce izleme |
| `game/weapons/` | Ateş etme, şarjör değiştirme, dürbün, kollar, bıçak hareketleri, yere bırakılan silahlar |
| `game/grenades/` | Sis, flaş, HE: modelleri, elde tutuş ve atış, uçuş, patlama |
| `game/character/` | Asker: gövde, kıyafet, eller, duruş ve yürüyüş, elindeki silah, ragdoll |
| `game/bots/` | Botlar: zorluk, yol bulma, savaş, casual taktikleri ve alışverişi |
| `game/match/` | Skor, maç sonu, asist, 1v1 turları; casual: turlar, para, bomba |
| `game/multiplayer/` | Oda, bağlantı, eşzamanlama |
| `game/ui/` | Menü, lobi, isim ekranı, silah menüsü, HUD, skor tablosu, ayarlar, sohbet |
| `game/world/` | Harita motoru: çarpışma, görüş hattı, tema, mini harita |
| `game/effects/` | Kan, toz, mermi izi, suya sıkınca fışkıran su, namlu alevi, patlama |
| `game/input/` | Klavye, fare ve tuş atamaları |
| `game/dev/` | Geliştirici konsolu ve `window.__dust2` |
| `game/core/` | Oyun döngüsü, sahne, varsayılan değerler |
| `map-editor/` | Harita editörü (`map-editor/index.html`, çift tıkla): harita kurma, düzenleme, JS alma ve verme. Oyun bunu yüklemez |
| `libs/` | three.js (dokunma) |

### Neyi nereden değiştiririm?

| Değiştirmek istediğin | Dosya |
| --- | --- |
| Silah hasarı, atış hızı, şarjör, geri tepme | `weapons/` içindeki silah, en alttaki `def` (`dmg` zırhlıya giden hasar, `helmDmg` kasklı kafaya giden) |
| Şarjör değiştirme süresi | `weapons/` içindeki silah: `reloadFast` (şarjörde mermi varken), `reloadTime` (silah boşken) |
| Pompalı: misket sayısı, dağılması, pompa ve fişek süresi | `weapons/nova.js` → `def` içinde `pellets`, `cone`, `bolt`; `reload` içinde `shell` (`each` bir fişeğin süresi). Kuralları `game/weapons/shell-reload.js` |
| Silahın hareket halinde sekmesi | `weapons/` içindeki silah, `def` satırında `moveSpread` (küçükse az seker); taşırken yürüme hızı `speedMul` |
| Şarjör değiştirirken elin yeri ve adımların zamanı | `weapons/` içindeki silah, `reload` satırları (`t` zamanlar, `mag` şarjörü tutan el, `cock` / `bolt` silahı kuran el) |
| Şarjör değiştirirken silahın elde duruşu | `game/weapons/reload-view.js` → `RELOAD_VIEW` |
| Silahı ele alınca kurma | Kuralı ve sesi `game/weapons/draw-cock.js`; anları ve elin yeri silahın kendi dosyasında, `reload` içindeki `draw` satırı (satır silinirse o silah kurulmaz) |
| Şarjör kuralları (mermi ne zaman dolar, yarıda kesilince ne olur) | `game/weapons/reload.js` |
| Rakibin şarjör sesinin duyulduğu uzaklık (15 m) | `game/character/soldier-reload.js` → `RELOAD_HEAR` |
| Yere düşen şarjörün ve boş fişeğin kalma süresi (14 sn) | `game/effects/dropped-mags.js` → `DROP_LIFE` |
| Ateş edince fırlayan kovan: boyu, çıktığı yer, hızı | `weapons/…` → silahın `casing` satırı |
| Kovanların yerde kalma süresi (10 sn), en çok sayısı, göründüğü uzaklık | `game/effects/casings.js` → `CASE_LIFE`, `CASE_MAX`, `CASE_FAR` |
| Nova'nın boş fişeği: çıktığı yer ve fırlama hızı | `game/effects/dropped-mags.js` → `HULL_PORT`, `HULL_THROW`; pompanın neresinde çıktığı `game/weapons/shell-reload.js` → `PUMP_SND` içinde `eject` |
| Silahın ateş, şarjör ve kurma sesi | `sounds/weapons.js` → `GUN_SND` (silah başına), `STAGE_SND` (şarjörün adımları), USP-S'in atışı `quietShot` |
| Menü ve lobi sesleri | `sounds/ui.js` → `UI_SND`; hangi düğme hangisini çalar: `uiKind` |
| Tur başı, tur sonu, bomba kuruldu sesleri | `sounds/round.js` |
| Eski ve yeni sesleri yan yana dinlemek | `ses-dinle.html` (çift tıkla; oyun bunu kullanmaz, silinebilir) |
| Silahı susturuculu yapmak (kısık ses, namlu alevi yok) | `weapons/` içindeki silah, `def` satırına `silenced: true` |
| Casual: tur süresi (2 dk), tur başı bekleme (8 sn), maçı alan tur seçenekleri | `game/match/rounds.js` → `ROUND_TIME`, `ROUND_FREEZE`, `ROUND_GOALS` |
| Casual: bir haritaya özel tur başı bekleme (AWP Lego ve Redline 3 sn) | `maps/` içindeki harita, `casual` satırı → `freeze` |
| Casual: ısınma (30 sn, herkes bağlanınca 12 sn) | `game/match/warmup.js` → `WARM_TIME`, `WARM_READY` |
| Flaşın kör etme süresi (3,5 sn) | `game/grenades/flash.js` → `FLASH_TIME` |
| 1v1: tur başı bekleme (2 sn) | `game/match/duel.js` → `DUEL_WAIT` |
| Satın alınanın iadesi | `game/match/refund.js` |
| Ölünce yere düşen bakış: eğikliği, yüksekliği | `game/player/death-view.js` → `DEATH_ROLL`, `DEATH_EYE`; casual'da izlemeye geçme süresi `spectate.js` → `SPEC_WAIT` |
| Ölünce izleme: göz ve dışarıdan görüntü | `game/player/spectate-view.js` (kimi izlediğin `spectate.js`) |
| Maçta taraf değiştirme ve izleyicilik (kurallar) | `game/match/sides.js`; `M` ekranı `game/ui/side-menu.js`, görünüşü `css/side-menu.css` |
| Mini harita: boyut, yakınlık, rakibin görünme süresi | `game/world/minimap.js` → `RADAR`, `radar.k`, `RADAR_FADE` |
| Ölünce botun kontrolünü alma | `game/player/control.js` |
| Merdivene tırmanma hızı ve hissi | `game/player/climb.js` → `CLIMB_UP`, `CLIMB_DOWN` |
| "Emin misin" pencereleri (lobiye dönme, harita değişme) | `game/ui/sure-dialog.js` |
| Casual: silah, zırh ve bomba fiyatları, hangi takım ne alabilir | `game/match/money.js` → `SHOP` |
| Casual: tur ve öldürme parası | `game/match/money.js` → `CASH_…` satırları |
| Casual: bombanın süresi (40 sn), kurma (3 sn), imha (kitsiz 10 sn, kitle 6 sn), patlama gücü | `game/match/bomb.js` → `BOMB_TIME`, `PLANT_TIME`, `DEFUSE_TIME`, `DEFUSE_KIT`, `BOMB_R`, `BOMB_DMG` |
| Casual: turun oyuncusu (MVP) kime verilir | `game/match/mvp.js` → `mvpPick` |
| C4'ün modeli, elde ve sırtta duruşu | `game/grenades/bomb-view.js` (`C4_REST`, `C4_WORK`), sırttaki yeri `game/match/bomb.js` → `bombTick` |
| Maç sonu ekranı | `game/ui/match-end.js`, görünüşü `css/match-end.css` |
| Oyunun İngilizcesi | `game/ui/language-en.js` (sol Türkçe, sağ İngilizce); çalışması `game/ui/language.js` |
| Casual: haritada bomba ve para var mı | `maps/` içindeki harita, `casual` satırı (satır yoksa casual oynanmaz) |
| Casual: bomba bölgeleri, botların yolları ve tuttuğu yerler | `maps/kervan.js` → `sites`, `tactics` |
| Casual: botların planları | `game/bots/tactics.js` (çatışma `casual-bot.js`, alışveriş `bot-shop.js`) |
| Zırhı kalmayana giden fazla hasar (%50) | `game/player/damage.js` → `BARE_MUL` |
| Kaskın ve zırhın ne kadar koruduğu, zırhın aşınması | `game/player/damage.js` → `splitHit` |
| Yerdeki silahı alma uzaklığı, kalma süresi | `game/weapons/dropped-guns.js` → `GUN_REACH`, `GUN_LIFE_DM` |
| Ölüm maçında botların gezme hızı | `game/bots/update.js` → `ROAM_SPEED` |
| Silah menüsünün süresi (15 sn), doğuş bölgesinin genişliği | `game/ui/buy-menu.js` → `BUY_TIME`, `buyRadius` |
| Açılış ekranı: en az kalma süresi (0,8 sn), yazıları | `game/ui/boot-screen.js` → `BOOT_MIN`, `BOOT_STEPS` (görünüş `css/loading.css`) |
| Maç yükleme ekranı: süresi (3 sn), ipuçları | `game/ui/match-loading.js` → `LOAD_MIN`, `LOAD_TIPS` (görünüş `css/loading.css`) |
| Süre dolunca verilen silahlar | `maps/` içindeki harita, `buy` satırı |
| Silah menüsündeki resimler | `game/ui/weapon-info.js`, dosyaları `previews/weapons/` |
| Envanter ekranı, ajan ve bıçak listesi | `game/ui/inventory.js`, ajanlar `game/character/agents.js` → `AGENT_IDS`, bıçaklar `game/weapons/knife-looks.js` → `KNIFE_LOOKS`, görünüşü `css/inventory.css` |
| Ayarlar ekranının bölümleri | `index.html` → `data-pane="settings"` içindeki `setpart` blokları (bölüm sırası `subbtn` düğmeleri), görünüşü `css/settings.css` |
| Ana menüdeki 3B sahne: kamera uzaklığı, dönüş hızı | `game/ui/menu-scene.js` → `MENU_DIST`, `MENU_TURN` |
| Logo (açılış, isim ekranı ve menüde aynı çizim) | `index.html` → `logoArt` |
| Menü yazılarının büyük ekranda büyümesi | `game/core/resize.js` |
| Ana menüde askerin durduğu yer | `maps/` içindeki harita, `menu: [x, z]` satırı (yoksa oyun açık bir yer seçer) |
| Grafik kalitesi: Düşük / Orta / Yüksek ne yapar, gölge ayrıntısı, en düşük çözünürlük | `game/core/video.js` → `VIDEO_SETS`, `SHADOW_SETS`, `SCALE_MIN` |
| Tam ekranda tarayıcıya gitmeyen tuşlar | `game/core/fullscreen.js` → `FULL_KEYS` |
| İlk FPS sınırı (ekranın Hz değeri) | `game/ui/settings.js` → `fpsFromScreen`; seçilebilen değerler aynı dosyada `FPS_STEPS` |
| Zıplarken silahın, kasaya çıkarken gözün yumuşaklığı | `game/weapons/view-clips.js` → `RUN_POSE_RATE`, `game/player/movement.js` → `STEP_EASE_RATE` |
| Oyuncuların birbirine çarpması: hangi modda kim engel, ne kadar yaklaşılır | `game/player/bodies.js` → `bodySolid`, `BODY_GAP` |
| Ana menüdeki lobi sohbeti: maçtaki hangi yazıların lobide de görüneceği, panelin boyu | `game/ui/lobby-chat.js` → `lobbyChatWants`; görünüşü `css/lobby-chat.css` |
| Oynarken sohbet yazısının arkasındaki gölge | `css/hud.css` → `#chatlog:not(.open) .chatline` |
| Dost ateşi kuralı | `game/match/score.js` → `canHurt`; konsol komutu `friendlyfire` |
| Ayarlardan gizlenebilen oyun içi yazılar | `game/ui/hud-options.js`; başta hangisinin açık olduğu `game/core/state.js` → `hudShow` |
| OYNA ekranındaki maç ayarları | `index.html` (`setup`), çalışması `game/ui/rules.js`, görünüşü `css/lobby.css` |
| Yürüme hızı, zıplama, doğuş koruması süresi | `game/player/player.js` |
| Bunnyhop: en yüksek hız, zamanlamanın ne kadar sıkı olduğu, havada hızlanma | `game/player/player.js` → `HOP_MAX`, `HOP_EARLY`, `HOP_GRACE`, `HOP_RUB`, `HOP_WAIT`, `AIR_ACCEL`; hesabı `game/player/movement.js` → `airMove` |
| Tekerleğin silah sırası, bomba tuşunun sırası | `game/weapons/handling.js` → `WHEEL_SLOTS`, `NADE_ORDER`; tekerleğin hassaslığı `game/input/mouse.js` → `WHEEL_NOTCH` |
| Bot hasarı ve isabeti | `game/bots/difficulty.js` |
| Botların görüş açısı, tepki süresi, hangi sesi kaç metreden duyduğu | `game/bots/senses.js` → `BOT_FOV`, `BOT_REACT`, `BOT_STEP_HEAR`, `BOT_RELOAD_HEAR` |
| Botların nişanı: dönüş hızı, nişanın oturma süresi, titremesi, yön değiştirene uyma gecikmesi | `game/bots/aim.js` → `BOT_AIM`; tepki süresi `game/bots/senses.js` → `BOT_REACT` |
| Fare hassasiyetinin en azı ve en çoğu | `game/core/state.js` → `SENS_MIN`, `SENS_MAX` |
| Fareyi çevirince silahın ne kadar geride kaldığı | `game/weapons/viewmodel-motion.js` → `SWAY_MAX`, `SWAY_RATE` |
| Ateşten sonra nişanın geri inme hızı ve beklemesi | `game/weapons/recoil.js` → `RECOIL_BACK`, `RECOIL_WAIT` |
| Dururken ilk merminin sapması | `game/weapons/handling.js` → `STILL_SPREAD` |
| Silahın ateşten sonra dinlenme süresi | `game/weapons/recoil.js` → `HEAT_COOL` |
| AWP'nin ateşten sonra kurulma süresi | `game/weapons/scope.js` → `AWP_BOLT_TIME`; `weapons/awp.js` içindeki `rpm` de buna uymalı (60 / süre) |
| Deagle'ın elde şahlanması | `weapons/deagle.js` → `rise` (silah), `kickUp` (nişan) |
| Ani dönme süzgecinin ayarı | `game/input/mouse.js` → `LOOK_JUMP`, `LOOK_FIT` |
| Botun ne zaman şarjör değiştirdiği | `game/bots/ammo.js` → `BOT_TOPUP`, `BOT_CALM`; pompalıyı doldururken kaç fişekte bırakıp ateş ettiği `BOT_SHELLS` |
| Botun hafif taramalı ve pompalıyı ne sıklıkta aldığı | `game/bots/bot-shop.js` → `cheap` (tüfeğe parası yetmeyen takım), `light` (serbest haritalar), `botLightGun` (pompalı payı) |
| Bot isimleri | `game/bots/bot-list.js` |
| Asker renkleri: kamuflaj, yelek, kask, eldiven | `game/character/cloth.js` → `SOLDIER_LOOK` |
| Eldivenin şekli (askerlerde `far` ile sade hâli çizilir) | `game/character/hands.js` → `buildHandGeometry` |
| Profil simgeleri: kurt, kartal, yılan... (hepsi kodda çizilir) | `game/ui/avatars.js` → `AVATARS` |
| Sohbetin maçtan maça temizlenmesi | `game/ui/chat.js` → `chatNewMatch` |
| Ajanların modeli ve renkleri | `game/character/agents.js` (seçim ve kayıt: `agent-looks.js`) |
| Hangi takım saldırır, hangisi savunur | `game/core/state.js` → `ATTACK`, `DEFEND`; doğuş yerleri harita dosyasındadır |
| Vurulanın ne kadar savrulduğu (silaha göre), düşme hızı | `game/character/ragdoll.js` → `RAG_PUSH`, `RAG_GRAV` |
| Elin silahı nereden tuttuğu | `weapons/` içindeki silah, `hold` satırları |
| Silahın yuvarlak hatlı ve pahlı parçaları (AK-47, Deagle, AWP dürbünü) | `weapons/` içindeki silah, `loft`, `slabX`, `slabZ`, `turn` ve `lens` satırları (tanımları `game/weapons/materials.js`) |
| Silahın ahşabı, çeliği, kabza kauçuğu ve dürbün camı | `textures/weapons.js` → `woodTex`, `blueSteelTex`, `satinSteelTex`, `rubberTex`, `lensTex` |
| Gez ve arpacık | `weapons/` içindeki silah, `build` içinde "gez" ve "arpacık" yazan satırlar (mat siyah rengi `game/weapons/materials.js` → `matteMat`) |
| Askerin eğilmesi, çömelme yüksekliği, adım boyu | `game/character/pose.js` → `AIM_LEAN`, `CROUCH_DROP`, `gaitLength` |
| Haritada kasa, duvar, doğuş yeri, bot yolu | `map-editor/index.html` ya da `maps/` içindeki harita |
| Gökyüzü, sis, güneş rengi | `game/world/themes.js` |
| İlk açılıştaki harita, bot sayısı, hedef, süre | `game/core/state.js` |
| Tuşlar | Oyunda **Ayarlar → Kontroller**. Varsayılanlar `game/input/bindings.js` → `BINDS`, tuşun yaptığı iş `game/input/actions.js`, ekranı `game/ui/controls.js` |
| Bomba sayısı | `nades` değerleri: `game/grenades/grenades.js` ve `game/player/spawn.js` (ikisi aynı olsun) |
| Bombanın atılış hızı | `game/grenades/grenades.js` → `NADE_SPEED` |
| El bombasının hasarı ve etki alanı | `game/grenades/he.js` → `HE_DMG`, `HE_FULL`, `HE_R` |
| Bombanın sekmesi, patlama süresi | `game/grenades/flight.js` → `NADE_FUSE`, `stepNade` |
| Bombayı tutuş, pim çekme, kol hareketi | `game/grenades/grenade-view.js` → `NADE_CLIPS` |
| Bombaların modeli ve boyası | `game/grenades/nade-models.js`, `textures/nades.js` |
| Kar yağışı (tane sayısı, hız) | `game/effects/snowfall.js`; hangi temada yağacağı `game/world/themes.js` → `snow: true` |
| Ayak sesinin zemini (kar, tahta) | harita dosyasında `surface`, sesi `sounds/player.js` |
| Mermi izleri (duvar, tahta, metal): boyu, kaç biçimi olduğu, en çok kaç iz durduğu | `game/effects/decals.js` → `HOLES`, `HOLE_KINDS`, `DECAL_MAX`; çizimi ve renkleri `textures/effects.js` → `plasterHole`, `woodHole`, `metalHole` |
| Suya sıkınca çıkan su: yüksekliği, damla sayısı, halkası | `game/effects/water.js` → `splashAt`, `JET_TIME`, `RING_TIME`; suyun görünüşü `textures/water.js`, sesi `sounds/player.js` → `playSplash`. Harita parçasında su `'water'` ile çizilir |
| Kervan'ın bomba bölgesi boyası ve bayrağı | `textures/desert.js` → `siteMarkTexture`, `bannerTexture`; yerleri `maps/kervan.js` → `D.site`, `D.banner` |
| Merminin değdiği yerin tahta mı, metal mi, su mu sayıldığı | `game/effects/surfaces.js` → `surfaceOf`; harita parçasında boyalı metal `'steel'` ile çizilir |
| Patlama görüntüsü, sisin süresi | `game/effects/blast.js`, `game/grenades/smoke.js` → `SMOKE_TIME` |
| Bıçağın elde duruşu, savurma, saplama ve çevirme | `game/weapons/knife-motion.js` → klasik `KNIFE_IDLE`, `KNIFE_CLIPS`; karambit `CLAW_IDLE`, `CLAW_CLIPS`, parmakta dönüşün süresi ve tur sayısı `CLAW_TWIRL`, boştaki sol el `CLAW_LEFT` |
| Bıçakların modeli | `weapons/knife.js`, `weapons/karambit.js` (hasar ve hız ikisi için de `knife.js` içindedir) |
| Oda kurma penceresi ve çok oyunculu ekranı | `game/multiplayer/room-dialog.js` (pencere), `game/multiplayer/room-view.js` (açık oda), görünüş `css/room.css` |
| Oda sahibi kopunca kaç saniye beklendiği (15 sn) | `game/multiplayer/state.js` → `MP_WAIT_S` (işleyişi `game/multiplayer/comeback.js`) |
| Dönünce oyuncuları toplamak için en çok kaç saniye durulduğu (8 sn) | `game/multiplayer/state.js` → `MP_HOLD_S` |
| Saniyede kaç konum paketi gittiği (60) | `game/multiplayer/packets.js` → `NET_HZ` |
| Rakiplerin ekranda akıcı yürümesi | `game/multiplayer/smooth.js` |
| Vuruş kontrolü: ne kadar geriye bakılır, ne kadar sapma hoş görülür | `game/multiplayer/hit-check.js` → `HIT_BACK`, `HIT_PAD`, `HIT_EYE`, `HIT_RATE_MS`, `HIT_AMMO`; açma kapama: `hitcheck` komutu |
| Yazı boyutları (bütün ekranlar bu yedisini kullanır) | `css/base.css` → `--t1` … `--t7` |
| Yeşil, yalnız ana düğmede (OYNA, DEVAM ET) | `css/theme-cs2.css` → `--go`; düğme türleri `css/buttons.css` |
| Renkler, kutular | Ana menü `css/menu.css` ve `css/lobby.css`, silah menüsü `css/buy-menu.css`, diğerleri `css/` (değişiklik görünmüyorsa `css/theme-cs2.css`, en son o yüklenir) |
| Öldürme akışındaki silah ve vuruş ikonları | `game/ui/feed-icons.js` (satırın düzeni `game/ui/killfeed.js`, renkleri `css/hud.css`; bıçakta ikonun adı bıçağın model kimliğidir: `knife`, `karambit`) |
| Konsol komutu | `game/dev/commands.js` → `COMMANDS` (pencere `game/dev/console.js`, görünüş `css/console.css`) |

### Yeni harita eklemek

En kolayı `map-editor/index.html`: haritayı çiz, **Dışa aktar → Oyuna ekle** de; aşağıdaki adımları
kendisi yapar (ayrıntı `map-editor/README.md`). Elle eklemek için:

1. `maps/kaldrix.js` dosyasını kopyala (ör. `maps/yeni.js`). En alttaki
   `M.kaldrix` adını `M.yeni` yap; `name`, `desc`, doğuşlar ve yolları düzenle.
   `buy` satırı, oyuncu silah seçmezse hangi takıma ne verileceğini söyler;
   silersen mavi M4A4, kırmızı AK-47 alır (ikisi de USP-S ile).
2. `index.html` altındaki "Haritalar" grubuna `maps/yeni.js` satırını ekle.
3. `index.html` içinde bir `mcard` düğmesini kopyala, `data-map="yeni"` yap.
4. `previews/` klasörüne `yeni.jpg` (kart) ve `yeni_hero.jpg` (sabit arka plan ve maç
   yükleme ekranı) koy.

### Yeni silah eklemek

1. `weapons/m4a4.js` dosyasını kopyala (ör. `weapons/yeni.js`). `W.rifle2` ve
   `def` içindeki `id` değerini `yeni` yap, `name` ve değerleri düzenle.
   `hold` satırları ellerin yerini söyler: `right` ve `left` içinde `at` tutulan
   nokta, `f` parmakların, `p` avucun baktığı yön; `butt` omza dayanan uç.
   `pose` elin şekli (`game/character/hands.js`): `rail` düz köşeli el kundağı,
   `wood` yuvarlak el kundağı, `pump` pompa, `post` dik ön kabza.
   Asker ve senin ellerin aynı satırları kullanır. `reload` satırları da şarjör
   değiştirirken ellerin yerini ve zamanını söyler.
2. `index.html` altındaki "Silahlar" grubuna `weapons/yeni.js` satırını ekle.
3. `game/weapons/arsenal.js`: `WEAPON_ORDER` listesinin **sonuna** `'yeni'`
   ekle (araya ekleme, sıra numaraları kayar). Yeni numara 10 olur; uzun silahsa
   `RIFLE_SLOTS`, tabancaysa `PISTOL_SLOTS` listesine 10 yaz. Maçtaki silah
   menüsü bu listelerden kendiliğinden oluşur.
4. `game/weapons/handling.js`: `VALID_HELD_ITEMS` içine `yeni: 1` ekle.
   Çok oyunculu için `game/multiplayer/packets.js` içindeki `NET_ITEMS` listesinin sonuna
   da `'yeni'` ekle ve `NET_VER` sayısını bir artır.
5. `game/ui/weapon-info.js`: `WEAPON_IMAGES` listesine `yeni` satırı ekle; resmi
   `previews/weapons/` klasörüne koy.
6. İsteğe bağlı: öldürme akışındaki ikon `game/ui/feed-icons.js` (eklemezsen
   silahın adı yazılır), ateş sesi `sounds/weapons.js`. Eklemezsen AK-47 gibi olur.
   Askerlerin elindeki model bu dosyadan kendiliğinden yapılır.

### Dikkat edilecekler

- Yeni bir dosya, `index.html` altındaki listeye yazılmadan çalışmaz. Listedeki
  sıra önemlidir; yeni satırı kendi grubunun sonuna ekle.
- `game/`, `sounds/` ve `textures/` dosyaları birbirinin fonksiyonlarını görür.
  Aynı fonksiyon adını iki dosyada kullanma; sonra yüklenen öncekini ezer.
- Bir dosya eksikse ya da hatalıysa açılış ekranı hangi dosya olduğunu yazar.
  Ayrıntı için tarayıcıda `F12` → Console: hatanın satırı da yazar.
- **Yeni yazı eklerken** `txt('Türkçe yazı')` yaz, İngilizcesini `game/ui/language-en.js` içine ekle; eklenmezse
  İngilizce oynayan da Türkçesini görür. Araya giren sayı ya da ad için `txt('{0} tur kazanan', sayı)`, öbür
  oyunculara giden yazı için `txtNet(...)` kullanılır.
- `_yedek/` içindeki zip dosyaları eski sürümlerdir: `ayirma-oncesi` tek parça
  hâli, `buy-menu-oncesi` silah menüsünden önceki, `yeni-menu-oncesi` 3B sahneli
  ana menüden önceki, `yeni-karakter-oncesi` yeni asker modeli ve ragdoll'dan
  önceki, `glock-oncesi` Glock-18 ve USP-S'ten önceki, `oda-ekrani-oncesi`
  yeni oda kurma ekranından önceki, `kopma-oncesi` oda sahibini bekleme
  özelliğinden önceki, `bicak-bomba-oncesi` yeni bıçak ve bombalardan önceki, `killfeed-oncesi`
  yeni öldürme akışı ikonlarından önceki, `tus-konsol-oncesi` tuş değiştirme ve yeni
  konsoldan önceki, `gez-arpacik-oncesi` yeni gez ve arpacıklardan önceki,
  `fps-ayari-oncesi` FPS sınırı ve yazı gizleme ayarından önceki, `sarjor-oncesi`
  yeni şarjör değiştirme ve botların mermisinden önceki,
  `oteki-oyuncular-oncesi` öteki oyuncuların mermi izi ve AWP sürgüsü eklenmeden önceki,
  `fare-oncesi` ham fare girişi ve yeni hassasiyet sınırından önceki,
  `ilk-mermi-oncesi` ateşten sonra nişanın geri inmesinden önceki,
  `deagle-awp-oncesi` uzun gövdeli Deagle ve beklemesiz AWP'den önceki,
  `esc-oncesi` `Esc` ve fare kilidi düzeltmesinden önceki,
  `ag60-oncesi` saniyede 60 konum paketinden önceki,
  `yumusak-oncesi` yumuşak zıplama, dost ateşi komutu ve ekrana göre FPS'ten önceki,
  `yukleme-oncesi` açılış ve maç yükleme ekranlarından önceki,
  `casual-oncesi` casual modu, para, bomba ve yeni Dust II'den önceki,
  `bot-kontrol-oncesi` bot kontrolü, iade, imha kiti ve 1v1 modundan önceki,
  `ingilizce-mvp-oncesi` İngilizce, MVP, elde taşınan bomba ve yeni maç sonu ekranından önceki,
  `ses-oncesi` yeni silah ve arayüz seslerinden önceki,
  `dust2-gorunum-oncesi` Dust II'nin yeni cephelerinden ve dokularından önceki,
  `harita-kurallari-oncesi` Kaldrix küçülmeden ve haritalar ortak görsel kurallara geçmeden önceki,
  `kervan-oncesi` Dust II Flat kaldırılıp yerine Kervan gelmeden önceki,
  `kervan-duzeltme-oncesi` Kervan'ın havada duran tabela ve bezleri düzelmeden, su fışkırması eklenmeden önceki,
  `ayaz-oncesi` karlı harita Ayaz eklenmeden önceki,
  `hasar-oncesi` zırhlı ve zırhsız hasar değerlerinden önceki,
  `arayuz-oncesi` sadeleşen arayüzden önceki,
  `izleme-oncesi` izlerken dürbün ve sabit bakıştan önceki,
  `isinma-oncesi` ısınma, yeni flaş ve sisten önceki,
  `ak-oncesi` yeni AK-47 modelinden önceki,
  `deagle-oncesi` yeni Deagle ve AWP'nin camlı dürbününden önceki,
  `karambit-oncesi` karambit, envanter ve bölümlü ayarlar ekranından önceki,
  `karambit-tutus-oncesi` karambitin yeni tutuşundan önceki,
  `ajan-oncesi` ajanlardan ve bomba rollerinin yer değiştirmesinden (kırmızı kurar, mavi imha eder) önceki,
  `bicak-inceleme-oncesi` bıçağa bakarken bileğin düzeltilmesinden önceki hâli,
  `block-oncesi` oyuncuların birbirinin içinden geçebildiği hâli,
  `yeni-silahlar-oncesi` MP9, MAC-10 ve Nova eklenmeden önceki hâli.
  `_yedek/ak-eski/` yalnız eski AK'nin, `_yedek/deagle-awp-eski/` eski Deagle ve AWP'nin,
  `_yedek/tabanca-tutus-eski/` küçük kabzalı Deagle'ın ve eski tabanca tutuşlarının,
  `_yedek/sohbet-eski/` oynarken koyu kutulu sohbetin, `_yedek/el-bombasi-eski/` zırhın yarıya
  indirdiği el bombasının, `_yedek/oldurme-listesi-eski/` bomba adını karşı dilde yazan öldürme
  listesinin, `_yedek/hayalet-oyuncu-eski/` canı 0,3 kalan oyuncunun karşıda ölü göründüğü hasar
  hesabının, `_yedek/sis-silah-eski/` tabanı kesik duran sisin ve ölenin iki silah düşürdüğü
  hâlin, `_yedek/grafik-ayari-oncesi/` grafik kalitesi ve tam ekran ayarlarından önceki hâlin,
  `_yedek/silah-cekme-eski/` silah ele alınınca kurma hareketi eklenmeden önceki,
  `_yedek/kurma-bekleme-eski/` kurma bitmeden ateş edilebildiği hâlin,
  `_yedek/bot-duyu-eski/` duvarın arkasını bilen eski botların,
  `_yedek/ana-menu-eski/` yeni logodan ve rakip yok uyarısından önceki ana menünün,
  `_yedek/lobi-sohbeti-oncesi/` ana menüde sohbet yokken olan hâlin,
  `_yedek/vurus-kontrol-oncesi/` vuruş kontrolünden önceki hâlin dosyalarıdır.
  `_yedek/bot-nisan-eski/` nişanı hedefe yapışan eski botların,
  `_yedek/olum-bakisi-eski/` ölünce ayakta kalan eski kameranın,
  `_yedek/yeni-mac-eski/` konukta da YENİ MAÇ düğmesi olan maç sonunun,
  `_yedek/mermi-izi-eski/` duvarda düz kahverengi kare bırakan eski mermi izinin,
  `_yedek/mermi-izi-tek-eski/` tahtada ve metalde de duvar izi bırakan hâlin,
  `_yedek/mermi-izi-siva-eski/` duvar izi çatlaksız, sıvası kopmuş delik olan hâlin dosyalarıdır.
  `_yedek/mac10-ses-eski/` MAC-10'un ilk ateş kaydıdır (Uzi serisi).
  `_yedek/kovan-oncesi/` ateş edince kovan görünmeyen, yalnız sesi duyulan hâlin dosyalarıdır.
  `_yedek/karambit-ikon-oncesi/` karambitle vuruşta klasik bıçak ikonu çıkan, kendi bombasıyla
  ölenin öldürme akışında yazmadığı hâlin dosyalarıdır.
  `_yedek/tabanca-1/` tabancanın `1`'de, uzun silahın `2`'de olduğu hâlin,
  `_yedek/bhop-kolay/` bunnyhop'un `Space` ile de yapılabildiği, bıçağın `1`'de olduğu hâlin,
  `_yedek/tekerlek-bhop-oncesi/` tekerlekle silah geçişinden, yeni rakam sırasından ve bunnyhop'tan
  önceki hâlin dosyalarıdır.
  `_yedek/slop-eski/` emoji profil simgelerinin, kutu kutu ayar ekranlarının, eski USP-S'in ve boru parmaklı
  eldivenlerin olduğu hâlin dosyalarıdır.
  Oyun bunları kullanmaz.
- Envanterdeki ajan resimleri `previews/agents/` içindedir; `konsept/ajanlar/index.html?envanter=1` sayfası onları
  çizer. Aynı klasördeki konsept sayfası ajanları döndürerek gösterir ve oyunun kendi modellerini kullanır.
- Silah menüsündeki resimler `previews/weapons/` içindeki PNG dosyalarıdır; modeli
  değiştirirsen resim kendiliğinden değişmez.

## Yükleme ekranları

- **Oyun açılırken:** logo ve ilerleme çizgisi. Çizgi yüklenen dosyalara göre
  ilerler; menü hazır olunca açılır.
- **Maça girerken ve maçta harita değişince:** haritanın resmi, adı, takımın, maçın
  kuralları ve bir ipucu. Bu sırada hasar almazsın; silah menüsünün 15 saniyesi
  ekran kapanınca başlar. Çok oyunculuda herkes kendi ekranını görür, kimse
  kimseyi beklemez.
- Yeniden doğunca, tur değişince ve kopan maça dönünce çıkmaz.

## Lobi

Oyunu ilk kez açan oyuncudan önce **isim** istenir (2–16 karakter); isim
girilmeden menüye geçilmez. İsim kaydedilir, sonraki açılışlarda sorulmaz.

Açılışta maç otomatik başlamaz; önce ana menü gelir. Arkada seçili harita 3B
döner, önünde takımının renginde bir asker durur; harita, takım veya bıçak
değişince sahne de değişir. Bölümler soldadır:

- **OYNA:** Üstteki düğmelerden modu (**Ölüm Maçı**, **Casual** ya da **1v1**), kartlardan haritayı seç: Kervan (çöl kasabası), Ayaz (karlı istasyon), Aim Redline (depo),
  AWP Lego 2, Köy, Kaldrix (tuğla fabrikası). 1v1 modunda yalnız 1v1 haritaları (Banana 1v1) çıkar.
  Maç ayarları haritaların altındadır: bot sayısı, bot seviyesi; ölüm maçında
  öldürme hedefi ve süre (∞ sınırsız), casual'da maçı alan tur sayısı (8 / 13 / 20 / 30 / 50, başta 13). Bot sayısı 0–15
  arasıdır; oyunu ilk kez açanda 0'dır. Toplam takım mevcudu 15'i geçemez; kendi takımında en fazla 14 bot
  olabilir (15. kişi sensin), karşı takımda 15 bot olabilir. 1v1'de bot sayısı görünmez.
- **ENVANTER:** Mavi ve kırmızı takım için **ayrı ayrı** ajanın: mavide Klasik, **Kalkan, Poyraz, Derin, Devre**;
  kırmızıda Klasik, **Akrep, Kor, Zehir, Balyoz**. Hangi takımdaysan o takımın ajanı olursun; devre arasında taraf
  değişince ajanın da değişir. Yalnız görünüştür: can, hız ve isabet yerleri aynıdır. Ekrandaki kolların ve çok
  oyunculuda öbür oyuncuların gördüğü asker de değişir; botlar klasik askerdir. Tıkladığın ajan sağda durur.
  Altında maçta taşıyacağın bıçak: **Klasik Bıçak** (başta seçili) ya da **Karambit**. Yalnız görünüşü
  değişir; hasar, hız ve menzil aynıdır. Seçim kaydedilir, maçın ortasında da değişir, öbür oyuncular da
  seçtiğin bıçağı görür. Silahlar maçta seçilir (aşağıda "Silah menüsü").
- **ÇOK OYUNCULU:** Oda açma ve odaya katılma (aşağıda "Çok Oyunculu").
- **AYARLAR:** beş bölümdür, **Genel** açık gelir:
  - **Geliştirici:** sınırsız şarjör, ölümsüzlük ve geliştirici konsolu. İlk ikisi varsayılan olarak
    **kapalıdır**; çok oyunculuda yalnızca **lobi sahibi** açabilir.
  - **Genel:** dil (Türkçe / English; ilk açılışta sistemin dili Türkçeyse Türkçe, değilse İngilizce gelir),
    ses, mini harita ve oyun içi yazılar.
  - **Görüntü:** ekran (pencereli / tam ekran), parlaklık, görüş açısı (FOV, 60-95, varsayılan 65°), grafik
    kalitesi (aşağıda), FPS sınırları, **Kar yağışı** (karlı
    haritalarda yağan karı kapatır) ve **Sabit arka plan** (menüde 3B sahne yerine haritanın resmi görünür,
    zayıf bilgisayarı yormaz).
  - **Fare ve nişan:** fare hassasiyeti, ham fare girişi, nişan çizgisi (renk / boyut / kalınlık / boşluk /
    nokta / harekette açılma).
  - **Kontroller:** bütün tuşlar (aşağıda "Kontroller").
- **Takım:** Sağ alttaki düğmelerden Mavi Takım veya Kırmızı Takım
  (bomba haritalarında kırmızı saldırır, mavi savunur).
- **Profil:** Sol alttaki adına tıkla; adını buradan değiştirirsin. Ad; profil,
  skor tablosu, öldürme akışı ve çok oyunculu maçta görünür. Boş bırakılamaz;
  çok kısa yazarsan eski adın kalır.

**FPS sınırı** (Ayarlar → Görüntü): oyun ve lobi için ayrı ayrı 30–400. Oyun ilk açıldığında
ikisi de ekranının Hz değerine ayarlanır (en az 60, en çok 400); sonra yalnız sen değiştirirsin.
Ekranın 144 Hz ise en akıcı görüntü 144'te olur; üstünü seçersen sayı artar
ama ekran saniyede 144 kareden fazlasını gösteremez. Atış hızı ve zıplama her
FPS'te aynıdır.

**Grafik kalitesi** (Ayarlar → Görüntü) yalnız kendi bilgisayarını etkiler, herkes **Yüksek** ile başlar:

| Hazır ayar | Gölgeler | Kenar yumuşatma |
| --- | --- | --- |
| **Düşük** | Basit: haritanın gölgesi bir kez çizilir, askerlerin altında yuvarlak gölge olur | Kapalı |
| **Orta** | Orta: gerçek gölge, daha az ayrıntı | Açık |
| **Yüksek** | Yüksek: yumuşak ve ayrıntılı | Açık |

Gölge ve kenar yumuşatma ayrı ayrı da seçilir. Kenar yumuşatma ancak sayfa yenilenince değişir.
**Çözünürlük ölçeği** (%70–100) oyunu daha az noktayla çizer; yazılar, nişangah ve menü net kalır. Sis ve flaş
her kalitede aynıdır. Tek fark: Basit gölgede köşeden uzanan asker gölgesi görünmez.

**Tam ekran:** tarayıcı buna yalnız bir tıklamayla izin verir; ayar açıksa ilk tıklamada geçilir. Chrome ve Edge'de
(site https ise) tam ekrandayken `Ctrl+W` sekmeyi kapatmaz, `Esc` menüyü açar; tam ekrandan çıkmak için `Esc` basılı
tutulur. Öbür tarayıcılarda `Esc` tam ekrandan da çıkarır, oyuna dönünce yeniden geçilir.

**Oyun içi yazılar** (Ayarlar → Genel): başta yalnız FPS, ping ve bölge adı görünür. Takım adı, tuş
yardımı, harita ve öldürme sayısı buradan açılır; **HEPSİNİ GİZLE** hepsini kapatır.
Can, mermi, skor ve mini harita her zaman görünür. **MİNİ HARİTA** başta sabittir, okun döner; anahtarı açılırsa harita baktığın yöne döner.

Ayarlar anında uygulanır ve kaydedilir. Maçtayken de `Esc` ile aynı ekrana girilir.

`OYNA` düğmesi maçı başlatır. Karşı takım boşsa üstünde uyarı çıkar, **5v5 bot ekle** iki takımı beşer kişiye
tamamlar. Çok Oyunculu bölümünde odaya girmeden `OYNA` görünmez. Casual'da bombalı haritaların kartında **Bomba** yazar. Oyun sırasında `Esc` menüyü açar; oyun çok
oyunculu olduğu için **durmaz**, botlar ve maç saati arka planda devam eder.
Yeniden `Esc` ya da `DEVAM ET` ile menü kapanır, `LOBİYE DÖN` ile maç sıfırlanır.

Maç sürerken **LOBİYE DÖN**'e basınca ya da haritayı değiştirince oyun önce sorar.

## Kontroller

Bütün tuşlar ana menüdeki **Ayarlar → Kontroller** bölümünden değişir (`Esc` hariç):

- Tuşun üstüne tıkla, açılan pencerede yeni tuşa bas. Fare düğmeleri ve tekerlek
  de olur; her işe ikinci bir tuş verilebilir.
- Bastığın tuş başka bir işteyse oradan alınır ve ekranda söylenir. **GERİ AL**
  son değişikliği, satırdaki **↺** o tuşu, **HEPSİNİ SIFIRLA** hepsini eski hâline
  getirir.
- Tuşlar kaydedilir; oyun içindeki yazılar da yeni tuşu gösterir.
- `F12`, Windows tuşu ve `AltGr` verilemez. Silah menüsündeki rakamlar sabittir.

**Bunnyhop:** zıplayınca hız kaybolmaz, `W` bırakılsa da sürer. Zıplamayı
tekerleğe verip yere değdiği anda (en çok 20 ms önce) çeviren hızını korur; geciken ya da erken çeviren
yavaşlar. `Space` ve öbür tuşlarla hız korunmaz. Havada yalnız `A`
ya da `D` basılıyken fareyi aynı yana çevirmek hızlandırır; zıplarken hız en çok 6,6 m/sn olur (koşma 4,7).

Varsayılan tuşlar:

| Tuş | İşlev |
| --- | --- |
| `W A S D` | Yürü |
| `W` / `S` (merdiven) | Tırman / in. Tuşu bırakınca tutunur, aşağı bakarak `W` indirir, `Space` merdivenden iter |
| `Fare` | Etrafa bak (tıklayınca imleç kilitlenir) |
| `Sol tık` | Ateş (AK-47, M4A4, MP9 ve MAC-10 tam otomatik; tabancalar, AWP ve Nova tek tek); bıçakta **savurma (35)**; bombada **uzağa at** |
| `Tekerlek` | Silahlar arasında geç: uzun silah → tabanca → bıçak → flaş → sis → el bombası → C4 (aşağı sonraki, yukarı önceki) |
| `1` | Uzun silah (tüfek, hafif taramalı, pompalı) |
| `2` | Tabanca |
| `3` | Bıçak |
| `4` | Bombalar: her basışta sıradaki (flaş → sis → el bombası) |
| `5` | C4 sendeyse **ele al**; bölgede `Sol tık` basılı tutunca kurar |
| `6` `7` `8` | Flaş / Sis / HE bombasını **ele al** (aynı tuş: bırak) |
| `B` | Silah menüsü (yalnızca kendi doğuş bölgende; casual'da tur başında) |
| `G` | Elindeki silahı yere bırak; C4 ya da bıçak elindeyken C4'ü bırak |
| `Q` | Son kullandığın iki silah arasında geç; öncekisi artık yoksa elindeki başka silaha geçer |
| `E` | Yerdeki silahı al; casual'da basılı tutunca bomba kur / imha et. Ölüyken izlediğin botun kontrolünü al |
| `F` | Bıçak elindeyken bıçağı çevir: karambit parmakta döner, klasik bıçağın iki yüzü görünür |
| `Tab` (basılı) | Skor tablosunu göster |
| `M` | **Taraf seç:** mavi, kırmızı ya da izleyici (`1` `2` `3` ya da fare; `M` / `Esc` kapatır) |
| `R` | Şarjör değiştir (mermi bitmeden değiştirmek daha hızlıdır); pompalıda fişek doldur, `Sol tık` yarıda keser |
| `Ctrl` (basılı) | Eğil: alçal, yavaşla, isabeti artır. İzlerken: göz / dışarıdan görüntü |
| `Sağ tık` | AWP dürbünü (**1x → 2x → çık**); bıçakta **saplama (75, 2 kat yavaş)**; bombada **yakına at** |
| `Space` | Zıpla (basılı tutsan da her basışta bir kez). Ayarlardan tekerleğe de verilebilir |
| `Shift` | Sessiz / yavaş yürü |
| `U` | **Takım sohbeti** yaz (`Enter` gönder / boşsa kapat, `Esc` iptal) |
| `Y` | **Herkese açık sohbet** yaz (`Enter` gönder / boşsa kapat, `Esc` iptal) |
| `Esc` | Oynarken menüyü aç / kapat (oyun durmaz). Konsol, sohbet, silah menüsü ya da taraf seçme ekranı açıksa yalnız onu kapatır |

Aynı silahı yeniden
seçmek kaldırma animasyonunu tekrar oynatmaz.

### Taraf değiştirme ve izleyici

Oynarken `M` ile seçilir. Bulunduğun tarafı seçersen hiçbir şey değişmez.

- **Ölüm maçı:** karşı tarafın bölgesinde hemen, dolu canla doğarsın; öldürme sayıların kalır.
- **Casual:** sıradaki turda geçersin. İzleyiciyken tur başı beklemesinde seçersen hemen girersin.
- **1v1:** bota karşı oynarken bot öbür tarafa geçer. İki kişi oynarken yalnız boş tarafa geçilir.
- **İzleyici** her modda hemen olunur: silahın ve bomba yere düşer, takımda sayılmazsın, botlar seni görmez.
  İki takımdaki herkesi gözünden ya da dışarıdan izlersin (sol / sağ tık kişi, `Ctrl` görüntü) ve mini haritada
  herkesi görürsün. İzleyicinin takım yazısını yalnız izleyiciler okur.
- İzleyiciler skor tablosunun en altında yazar. Lobiye dönülünce herkes yeniden takımındadır.
- Konsoldan: `team blue`, `team red`, `team spec`.

### Oyuna dönünce fare

Menü, konsol, sohbet ya da silah menüsü kapanınca fare kendiliğinden kilitlenir. Tarayıcı,
`Esc` ile çözülen kilidi yaklaşık 1,3 saniye geri vermez; o sırada oyun beklemez, etrafa
bakabilir ve ateş edebilirsin. Menüde uzun süre hiçbir şeye dokunmadan durduysan kilit,
bastığın ilk tuşla ya da tıklamayla gelir. Ayarı: `game/input/mouse.js` → `LOCK_COOL`.

### İmleç kilidi engellenirse

Bazı gömülü tarayıcılar fare kilidini reddeder. Oyun otomatik olarak
**sürükleme moduna** geçer:

- **Sağ tuşu basılı tutup sürükle:** etrafa bak.
- **Sağ tık (sürüklemeden):** AWP dürbününü değiştir.
- **Sol tık:** ateş et.

### Tarayıcı tuşları ve Ctrl+W

Oyun sırasında `Space`/okların sayfa kaydırması, `Tab`, `Backspace`, `'` `/`,
`F1`/`F3`/`F5`/`F7`, `Ctrl+S/O/P` ve `Ctrl+tekerlek` gibi kısayollar engellenir.

`Ctrl+W`, `Ctrl+T`, `Ctrl+N` tarayıcı tarafından ayrılmış kısayollardır; bir web
sayfası bunları gerçekten iptal edemez. Bu yüzden maç sürerken sayfadan
ayrılmak istendiğinde tarayıcının **“sayfadan ayrılmak istiyor musunuz?”**
onay penceresi devreye girer. Eğilirken yanlışlıkla oluyorsa **Eğil** tuşunu
Ayarlar → Kontroller bölümünden değiştir (örneğin `C`).

## Casual modu

Turlu takım maçı. **OYNA** ekranındaki **Casual** düğmesiyle seçilir.

- Maç **ısınmayla** başlar: en çok 30 saniye, odadaki herkes bağlanınca 12 saniyeye iner (zaten azsa kaldığı yerden
  sürer). Isınmada ölünce hemen doğarsın, silahlar serbesttir, skor sayılmaz. Bitince her şey sıfırlanır ve ilk tur başlar.
- Isınmaya yetişemeyen ya da maça sonradan gelen, tur başı beklemesindeyse hemen oynar; tur sürüyorsa takımını izler,
  sıradaki turda doğar.
- Ölünce bakış karakterin gözünden, vurulduğu yöne göre yere düşer; yattığın yerden fareyle etrafa bakarsın (her modda).
- Ölen, tur bitene kadar doğmaz; 3 saniye sonra ya da tıklayınca ayaktaki takım arkadaşlarını onların gözünden izler (sol tık
  sonraki, sağ tık önceki, `Ctrl` dışarıdan görüntü). Gözünden izlerken bakış sabittir ve AWP dürbünü de görünür. Turu kazanan takım bir puan alır.
- İzlediğin takım arkadaşı **bot** ise `E` ile kontrolünü alırsın: canı, silahı ve bombasıyla
  oynarsın. Öldürme, ölüm ve para **botun hanesine** yazılır; yeni turda kendi askerinle doğarsın.
- **8, 13, 20, 30 ya da 50 tur kazanan** maçı alır (başta 13). Yarıda **taraflar değişir**: herkes renk
  değiştirir, puanlar takımla birlikte gider, para sıfırlanır.
- Tur başında 8 saniye (ilk turda ve taraflar değişince 14; AWP Lego 2 ve Aim Redline'da hep 3)
  kimse yürüyemez, ateş edemez; bu sırada silah alınır. Tur 2 dakika (Köy'de 2,5) sürer. Doğuş koruması yoktur.
- Takım değiştirmek istersen sıradaki turda geçersin.
- Ayakta kimse kalmazsa (tek başınayken ölmek dahil) sıradaki tura geçilir.
- **MVP:** her turun sonunda bir kişi yıldız alır: bombayı imha eden, bombası patlayan, yoksa kazanan takımda o turda en
  çok öldüren. Yıldız sayısı skor tablosunda ve maç sonu ekranında görünür; botu kontrol ederken yıldız botun olur.

| Harita | Amaç | Silahlar |
| --- | --- | --- |
| **Kervan**, **Ayaz** | Bomba kurma ve imha | Parayla |
| **Köy** | Karşı takımı bitirmek | Parayla |
| **Aim Redline**, **Kaldrix** | Karşı takımı bitirmek | Serbest |
| **AWP Lego 2** | Karşı takımı bitirmek | Sabit (AWP + Deagle), silah menüsü yok |
| **Banana 1v1** | Casual yok, **1v1** modunda oynanır | Serbest |

Süre dolunca: bomba haritalarında savunan takım, diğerlerinde ayakta daha çok kişisi olan takım kazanır.

### Bomba (Kervan ve Ayaz)

- **Kırmızı** saldırır, **mavi** savunur. Bomba her tur kırmızı takımdan birine verilir; sırtında
  görünür, taşıyan ölünce düşer, üstünden geçen kırmızı oyuncu alır.
- `5` ile ele alınır, elindeyken sırtında görünmez. **A** ya da **B** bölgesinde `E` (bomba elindeyse `Sol tık` da olur)
  3 saniye basılı tutunca kurulur, 40 saniye sonra patlar.
- Mavi, bombanın yanında `E` tuşunu 10 saniye, **imha kiti** varsa 6 saniye basılı tutarak imha eder. Kurarken ve imha
  ederken eğilir, ateş edemezsin; tuşu bırakırsan iş baştan başlar.
- Bomba kurulduysa kırmızıların hepsi ölse de tur bitmez: mavi bombayı imha etmek zorundadır.
- Patlama 22 metreye kadar yakar, duvar korumaz.

### Para

- Herkes **$800** ile başlar, en çok $16000 birikir.
- Turu kazanana $3250 (bombayla kazanana $3500), kaybedene $1400; üst üste kaybettikçe
  $3400'e kadar artar.
- Öldürme $300 (AWP $100, bıçak $1500), bomba kurma ya da imha $300. Bombayı kurup kaybeden
  kırmızı takım kişi başı $800 daha alır.
- Turu sağ bitirenin silahları, zırhı ve bombaları kalır, mermisi dolar (tabancasını
  attıysa, tüfeği olsa da, takımının tabancası verilir); ölen yalnız
  tabancayla başlar.

| Alınan | Fiyat | Kim alabilir |
| --- | --- | --- |
| AK-47 | $2700 | kırmızı |
| M4A4 | $3100 | mavi |
| AWP | $4750 | herkes |
| MP9 | $1250 | mavi |
| MAC-10 | $1050 | kırmızı |
| Nova (pompalı) | $1300 | herkes |
| Glock-18 | $200 | kırmızı (tur başında bedava gelir) |
| USP-S | $200 | mavi (tur başında bedava gelir) |
| Deagle | $700 | herkes |
| Zırh | $650 | herkes |
| Zırh + kask | $1000 (zırhın doluysa kask $350) | herkes |
| El bombası / flaş (en çok 2) / sis | $300 / $200 / $300 | herkes |
| İmha kiti (bomba haritaları) | $400 | mavi |

- Satın alma kendi doğuş bölgende, tur başladıktan 20 saniye sonrasına kadar olur.
- **İade:** aynı turda aldığın şeyi, satın alma süresi bitmeden menüdeki **İADE** düğmesiyle (ya da
  sağ tıkla) geri verip parasının tamamını alırsın. Ateş ettiğin silah, attığın bomba ve hasar almış
  zırh iade edilmez.
- Zırh gövdeyi korur. **Kask yoksa kafa korunmaz.** El bombasına karşı korumaz: dibindeki
  bombadan 90 can gider, hasar uzaklaştıkça azalır ve 7,8 metrede biter.
- Karşı takımın silahını satın alamazsın ama yerden alabilirsin.

## Takımlar, doğuş ve puan

Buradaki doğuş kuralları ölüm maçı içindir; casual'ın kuralları yukarıda.

- İki takım vardır: **mavi** ve **kırmızı**. Her takımın kendi doğuş noktaları
  vardır; oyuncu seçtiği takımın doğuşunda başlar.
- Ölen oyuncu ve botlar **5 saniye** sonra **kendi takımlarının doğuş
  noktasında** yeniden doğar. Cesetler öldükleri yerde **4 saniye** kaldıktan
  sonra tamamen silinir; doğuş anında ölüm yerinde anlık bir kopya görünmez.
- Yeniden doğuşta **3 saniye doğuş koruması** vardır; bu sürede hasar almazsın
  ve HUD'da koruma sayacı görünür.
- Ölümde **kart/pencere açılmaz**; yalnızca alttaki **5 sn** geri sayımı görünür
  ve süre dolunca otomatik doğarsın. Doğuşta silah menüsünden en son seçtiğin
  silahlar **dolu şarjör + yedek** ile eline gelir.
- **Tab** tuşunu basılı tutunca takım skorları, oyuncu/bot adları, öldürme,
  ölüm, K/D, **ping** ve can bilgilerini içeren skor tablosu açılır; ölenin adının yanında ÖLÜ yazar.
  Casual'da MVP yıldızları da bu tablodadır.
  Çok oyunculuda sayıları ana makine tutar, herkes aynı tabloyu görür.
- **Maç sonu ekranı:** sonuç, skor, maçın oyuncusu, en çok MVP alan, en çok öldüren ve asist yapan, iki takımın tablosu.
  Çok oyunculuda **YENİ MAÇ** düğmesi yalnız oda sahibindedir; o başlatınca konuklar kendiliğinden girer.
- **Killfeed:** sağ üstte kimin kimi **hangi silahla** vurduğu, silahın
  siluetiyle gösterilir. Yanındaki simgeler: kuru kafa **kafadan**, üstü çizili
  dürbün **dürbünsüz** (AWP), bulut **sisin içinden**, üstü çizili göz **kör
  hâlde** vuruş. Senin öldürdüklerin sarı, öldüğün satır kırmızı görünür.
- Düşmanı vurunca nişan çizgisinde işaret çıkmaz; isabet sesi ve kan görünür.
- **Can görünürlüğü:** oyun sırasında yalnızca **kendi takımının** can/zırh
  barlarını görürsün; rakip oyuncu ve botların canı gizlidir (skor tablosunda
  da `—` olarak görünür).
- **Dost ateşi kapalıdır:** ne sen ne de botlar kendi takımına hasar verebilir.
  Botlar hedef seçerken de dost takımı hiç hedeflemez.
- **Oyuncular iç içe giremez:** casual'da takım arkadaşı da rakip de engeldir, 1v1'de rakip engeldir.
  Ölüm maçında yalnız rakip engeldir, takım arkadaşının içinden geçilir. Yandan sürtünen oyuncu
  kayarak geçer, birinin başında durulabilir, ölüler engel olmaz. Casual'da yolunu kapatan takım
  arkadaşı bot kenara çekilir. Gecikme yüzünden iç içe görünen iki oyuncu yavaşça ayrılır.
- **Dost ateşi yalnız konsoldan açılır:** `friendlyfire 1` (kısası `ff 1`). Mermi, bıçak ve el
  bombası takım arkadaşına tam hasar verir, bot mermileri de öyle. Takım arkadaşını öldüren bir
  öldürme kaybeder, takım puanı değişmez. Çok oyunculuda oda sahibi açar, herkese duyurulur.
  Kaydedilmez: oyun yeniden açılınca kapalıdır.
- Üst ortada skor ve süre (kendi takımının altı çizili), sol üstte bulunduğun bölge, **FPS ve kendi
  ping'in**, sağ altta mermi ve elindeki bombalar görünür. Zırhın yoksa zırh göstergesi çıkmaz.
- **Mini harita:** seninle birlikte kayar; ayarlardan açılırsa baktığın yöne döner. Takım arkadaşların baktıkları yönle görünür,
  uzaktakiler kenara yapışır, düşenin yerinde kısa süre çarpı kalır. Rakip yalnız **sen ya da bir takım arkadaşın onu
  görüyorken** görünür, gözden kaybolunca solar. Sis, bomba bölgeleri (A, B) ve doğuşların rengi de çizilir;
  takım adı yazmaz.

## Silahlar ve ekipman

### Silah menüsü

- Maça girince menü kendiliğinden açılır; **15 saniye** içinde bir uzun silah ve bir
  tabanca seçersin (`1`–`9` tuşları ya da fare; paralı menüde `0`, `Q` ve `E` de kart seçer). Bu sırada hasar almazsın.
- Süre dolarsa seçmediğin silahı oyun verir: **harita ve takıma göre**. Örneğin
  Kervan'da ve Ayaz'da mavi M4A4, kırmızı AK-47; Köy'de M4A4 + Deagle; Banana 1v1'de iki
  tarafa da AK-47 + Deagle.
- Maç sırasında **kendi takımının doğuş bölgesinde** `B` ile menüyü açıp silahını
  değiştirirsin; aldığın silah dolu gelir. Silahlar ücretsizdir. Bölgeden
  çıkınca, ölünce ya da `B` / `Esc` ile menü kapanır.
- Seçimin yeniden doğunca da geçerlidir; yeni maçta menü tekrar açılır.
- AWP Lego 2 haritasında silahlar sabittir (**AWP, Deagle**, bıçak ve bombalar); menü açılmaz.
- Casual'da paralı haritalarda aynı menüde fiyatlar, zırh, kask ve bombalar da vardır
  (yukarıda "Para").

### Silah bırakma ve alma

- `G` elindeki silahı içindeki mermiyle öne atar. Yanındayken `E` ile yerdekini alırsın; o
  türden silahın varsa eskisi yere düşer. O türden silahın yoksa üstünden geçmek yeter.
- Casual'da ölenin silahı da düşer ve tur bitene kadar kalır; ölüm maçında yerdeki silah 25
  saniye sonra kaybolur.

Üzerinde bir uzun silah ve bir tabanca taşırsın. Slotlar: `1` uzun silah, `2` tabanca, `3` bıçak,
`4` bombalar, `5` C4. **Şarjör boşalınca yedek mermi varsa otomatik olarak
şarjör değiştirilir**; AWP'de bu, sürgü hareketi bittikten, Nova'da pompa çekildikten sonra olur.

### Silahı ele alma

- Silah değiştirince ya da yerden tüfek alınca silah önce **kurulur**, kurma bitmeden ateş edilmez:
  AK-47 0,80 sn, M4A4 0,78 sn, AWP 0,96 sn, MP9 0,70 sn, MAC-10 ve Nova 0,72 sn, tabancalar 0,70 sn. Botlar da bekler.
- AWP'de kurarken basılan dürbün, kurma bitince açılır.
- Doğduğunda silah kurulu gelir. Bıçak ve bombalarda kurma yoktur.

### Şarjör değiştirme

- **Şarjörde mermi varsa** yalnız şarjör değişir. **Silah boşsa** ayrıca kurulur ve
  yarım saniye kadar daha uzun sürer:

| Silah | Mermi varken | Silah boşken | Boşken nasıl kurulur |
| --- | --- | --- | --- |
| AK-47 | 1,9 sn | 2,4 sn | Sol el sağdaki kurma kolunu çeker |
| M4A4 | 2,1 sn | 2,6 sn | Sol el yandaki mandala vurur |
| AWP | 2,4 sn | 3,0 sn | Sağ el sürgüyü çevirip çeker |
| MP9 | 1,75 sn | 2,25 sn | Sol el arkadaki kolu çeker |
| MAC-10 | 1,75 sn | 2,3 sn | Sol el üstteki topuzu çeker |
| USP-S | 1,65 sn | 2,1 sn | Geride kalan sürgü öne kapanır |
| Glock-18 | 1,55 sn | 2,0 sn | Geride kalan sürgü öne kapanır |
| Deagle | 1,8 sn | 2,3 sn | Geride kalan sürgü öne kapanır |

- **Nova'nın şarjörü yoktur, fişekler tek tek dolar:** her biri yarım saniye sürer ve yerine oturduğu an
  sayılır. Tek fişek yaklaşık 1 sn, boş silahı 7 fişekle doldurup pompalamak 4,5 sn. Doldururken ateşe
  basarsan işi yarıda keser ve ateş eder; silah boşalmışsa önce pompayı çeker.
- Eski şarjör yere düşer, sol el yenisini takar. **Mermi, şarjör yerine oturunca dolar.**
- Şarjör oturmadan silah değiştirirsen mermi dolmaz. Oturduktan sonra ama silah
  kurulmadan değiştirirsen mermi durur; silahı yeniden eline alınca kurarsın.
- Öteki oyuncuların ve botların şarjör değiştirmesi görünür, 15 metreden yakındaysa
  duyulur.

### Silahlar ve bombalar

- **AK-47:** Çok yönlü tam otomatik tüfek; dengeli hasar ve şarjör.
- **USP-S:** Susturuculu tabanca, 12 mermi. Sesi yalnızca yaklaşık 22 metreye kadar
  duyulur (öteki silahlar 55 m) ve namlu alevi çıkmaz.
- **Glock-18:** Hafif tabanca, 20 mermi ve 80 yedek. Hasarı en düşük, ama
  tabancaların en hızlısı ve hareket halinde en bağışlayıcısı.
- **AWP:** Tek atışlık keskin nişancı; **gövde ve kafa tek atış**, **bacak ve
  ayak 85 hasar** (zırhı deler). Koşarken neredeyse hiç isabet etmez, dürbün
  döngüsü 1x → 2x → çık. Her atıştan sonra silah 1,2 saniyede kurulur, dürbün kendiliğinden
  açılır ve açıldığı an yeniden sıkabilirsin.
- **M4A4:** Tam otomatik tüfek; AK-47'ye rakip, daha kontrollü geri tepme.
- **MP9** (mavi) ve **MAC-10** (kırmızı): Hafif taramalı, 30 mermi ve 90 yedek. Zırhlı gövdeye **15**, kasklı
  kafaya **40**, kasksız kafaya **80**. Tüfeklerden hızlı atar (dakikada 857 ve 800), az teper, koşarken az seker
  ve taşıyanı **%10 hızlı** yürütür. MP9 biraz daha isabetli ve seri, MAC-10 daha ucuzdur.
- **Nova:** İki takımın da alabildiği pompalı, 7 fişek ve 30 yedek. Bir fişek 8 misket atar, misket başına zırhlı
  gövdeye **5**: hepsi değerse **40**. Sekiz misketin hepsi kafaya değerse kask olsa da öldürür; bu yaklaşık 3 metreye
  kadar olur, uzaklaştıkça misketler dağılır. Her atıştan sonra pompa 0,8 saniyede çekilir, taşıyan %5 hızlı yürür.
  Pompa geri gelince boş fişek sağdan fırlar, yere düşer ve 14 saniye kalır; botlarda ve öteki oyuncularda da görünür.
- **Deagle:** Yarı otomatik ağır tabanca; kafaya tek atış potansiyeli,
  güçlü geri tepme: her atışta namlusu yukarı şahlanır.
- **Gez ve arpacık:** AK-47'de halka korumalı arpacık ve U çentikli gez, M4A4'te
  üçgen arpacık kulesi ve delikli gez, tabancalarda çentikli gez ve beyaz
  noktalı arpacık (Glock-18'in gezinde beyaz U). Yalnızca görünüştür; isabeti
  değiştirmez.
- **Bıçak (3):** Yakın mesafe (2 m) silahı; şarjörsüz ve sınırsız. Sol tık bir
  sağdan bir soldan savurur, sağ tık saplar; duvara değerse iz bırakır.
  **Sol tık 35 hasar ve hızlı**, **sağ tık 75 hasar ama 2 kat yavaş**. Hedefin
  arkasındaysan sol tık **50**, sağ tık **tek atış** yapar. Normal yürüyüşten
  **%20 hızlıdır**; tabanca taşırken **%10 hızlı**, tüfekte mevcut hızda
  hareket edersin. Envanterden **karambit** seçilebilir: avuç yere bakar, işaret parmağı
  halkada, pençe sağdadır; sol el açık durur; hasarı, hızı ve menzili klasik bıçakla aynıdır.
- **Bombalar (`4` sırayla, ya da `6` / `7` / `8`):** Tuşa basmak bombayı **atmaz, ele alır**.
  Fareye basınca pim çekilir, basılı tuttukça bomba elde bekler, **bırakınca
  atılır**: **sol tık uzağa**, **sağ tık alttan yakına**, ikisi birden orta
  mesafeye. Beklerken silah değiştirirsen atmaktan vazgeçersin. Bomba duvardan
  ve kasadan seker, kasanın üstünde kalabilir. Koşarken atınca biraz daha uzağa
  gider.
- **Sis:** yere oturunca duman çıkarır ve 16 saniye görüşü keser; botlar dumanın içinden
  ateş edemez. Aynı anda en fazla 3 sis aktif olur. Duman yere yayılır, kasanın üstünde patlarsa yanındaki
  zemine kadar iner. İçine girince 2,7 metreden ötesi görünmez, kenara gelince açılır
  (`game/grenades/smoke.js` → `SMOKE_VEIL`).
- **Flaş:** patladığında **görüş açısında olan** ve arada engel bulunmayan herkesi
  (botlar dahil) tam kör eder, nişanın tam üstünde olması gerekmez; **etki yarıçapı 156 m'dir** (eski
  değerin 3 katı). **Arkasını dönen veya arada duvar olan etkilenmez.**
- **HE:** alan hasarı verir; dost ateşi kapalıyken takım arkadaşına
  zarar vermez, kendi bomban seni yakar. HUD'daki ekipman
  sayacı (Sis / Flaş / HE) kalan bombaları gösterir.

## Fare

- **Hassasiyet** 0.01 ile 3 arasındadır; sürgüyle ya da yanındaki kutuya yazarak değişir.
  CS2'de 1.00 kullanan burada yaklaşık 0.17 yazar (CS2 değerini 5,7'ye böl).
- **Ham fare girişi** varsayılan açıktır: hareket doğrudan fareden okunur, Windows'un fare
  hızı ve ivme ayarı karışmaz. Kapatılırsa ya da tarayıcı desteklemezse (Firefox gibi)
  olağan yönteme dönülür. Değişiklik imleç bir sonraki kez kilitlenince geçerli olur.
- **Ani dönme süzgeci** her zaman çalışır: tarayıcının tek karede verdiği dev hareketi atar,
  gerçek hızlı savurmaya dokunmaz.

## Atış mekaniği

- Hitscan mermiler; kafa vuruşu ciddi hasar verir. Her silahın kendi hasarı,
  atış hızı, şarjörü ve hareket cezası vardır.
- **Can + zırh:** oyuncu ve botlar 100 can / 100 zırh ile başlar (casual'da paralı
  haritalarda zırh satın alınır). Zırh gövde hasarının yarısını, kask varsa kafa
  hasarının dörtte birini emer.
- **Hareket isabeti:** AWP koşarken neredeyse hiç isabet etmez; dürbünlüyken
  durmak gerekir. Hareket halinde en az Nova, MP9 ve MAC-10 seker, tabancalarda Glock-18. `Shift` cezayı
  azaltır, `Ctrl` ile eğilmek hem saçılmayı hem geri tepmeyi düşürür.
- **İlk mermi:** dururken atılan ilk mermi nişanın gösterdiği yere gider; seri ateşte
  mermiler saçılır, silah yarım saniye dinlenince yine isabetli olur. Yürüyünce, koşunca ve zıplayınca sapma büyür.
- **Geri tepme:** her atış nişanı yukarı iter. Ateşi kesince nişan yarım saniye içinde eski
  yerine iner, basılı tutup tararken inmez. Tepmeyi fareyle kendin indirdiysen o kadarı
  düşülür, nişan aşağı kaçmaz.
- Crosshair, nişan saçılmasına göre açılıp kapanır; dinamik seçeneği kapatılabilir.
- Silah animasyonları: ateş tepmesi, fare sallanması, koşarken silahın inmesi,
  nefes salınımı, **şarjör değiştirme** ve AWP'de her atıştan sonra sürgüyü çeken el. Aynı silaha geçişte
  kaldırma animasyonu oynamaz.
- Her silahın ateş beklemesi kendinedir: AWP ile ateş edip tabancaya geçince hemen
  sıkabilirsin, ama AWP'ye erken dönersen onun kalan süresini yine beklersin.
- Mermi, askerin iskeletine bağlı 15 vuruş kutusuna çarpar; kutular kol, bacak ve
  başla birlikte hareket eder.
- Namlu alevi namlu ucundan çıkar; iz mermisi, duvar izi ve toz parçacıkları vardır.
  Duvarda delikten çatlaklar yayılır, tahtada kıymık kalkar, metalde parlak kenarlı delik açılır; her birinin beş ayrı biçimi vardır. Haritada aynı anda en fazla 96 iz durur, yenisi gelince en eskisi silinir.
- **Çok oyunculuda** öteki oyuncuların mermi çizgisi çarptığı yerde biter, duvarda iz ve toz
  bırakır; botların çizgisi de herkeste görünür. AWP sıkan askerin (oyuncu ya da bot)
  her atıştan sonra sürgüyü çektiği görünür, 15 metreden yakındaysa duyulur.
- **MP9, MAC-10 ve Nova'nın ateşi, hafiflerin kurması ve şarjörü, Nova'nın pompası kayıttandır** (`sounds/kayit-mp9.js`, `kayit-mac10.js`, `kayit-nova.js`);
  ele alma, Nova'ya fişek takma ve yere düşen fişek sesleri şimdilik hesaplanır (`sounds/weapons.js`). Kaydını koymak için
  `sounds/kayit-glock.js` gibi bir `kayit-*.js` dosyası yapılır (16 bit, 44100 Hz, tek kanal) ve `index.html` içine
  `sounds/weapons.js`'ten sonra eklenir; yalnız yazdığın adlar değişir. Kimlikler: `smg` MP9, `smg2` MAC-10, `shotgun` Nova.
  - Ateş `at:smg`, `at:smg2`, `at:shotgun`; ele alma `eq:smg`, `eq:smg2`, `eq:shotgun`
  - Hafiflerin şarjörü `out:smg`, `insert:smg`, `seat:smg`; kurması `bolt:smg`, `boltSlam:smg` (MAC-10 için `smg2`)
  - Nova: fişeği alma `shellGrab:shotgun`, içeri itme `shellIn:shotgun`, pompa `pumpBack:shotgun` ve `pumpFwd:shotgun`, yere düşen fişek `hull`
    (fişek yere değdiği an çalar, kaydın başında boşluk olmasın)
- Öbür altı silahın ateş ve şarjör sesleriyle yere düşen kovanlar gerçek kayıttandır: `sounds/kayit-*.js`, her biri ayrı dosya
  (birini hesaplanan eski sesine döndürmek için `index.html` içinden o satırı sil). Kayıtların kendisi
  `sounds/kayitlar/` içinde durur, oyun onları okumaz. Öbür bütün sesler hesaplanır.
- Silah, şarjör, arayüz ve tur sesleri oyun açılırken hazırlanır; birden çok çeşidi olan ses art arda
  aynı çalmaz.
- **Ses kaynakları** (oyunu paylaşırken bu liste kalmalı). Sesler kesildi, yankıları ve düzeyleri değiştirildi:

  | Kayıt | Kullanıldığı yer | Kaynak | Lisans |
  | --- | --- | --- | --- |
  | `ak47.mp3` | AK-47; AWP, Deagle ve USP-S'in şarjörü; MP9 ve MAC-10'un kurması ve şarjörü | "AK47 SFX", Ken O'Brien, https://www.youtube.com/watch?v=Chc9JavHiCk | Creative Commons Atıf (CC BY) |
  | `m4a4.mp3` | M4A4 | "M4A1 Test (Riad's sounds version)", AlexBoi301, https://www.youtube.com/watch?v=dqdaoviXmj4 | Sayfada **Creative Commons lisansı görünmüyor**, ses de başkasına ait görünüyor ("Riad's sounds"). Paylaşmadan önce değiştir |
  | `awp.mp3` | AWP'nin ateşi ve sürgüsü | "Sniper Rifle M24 SFX", Ken O'Brien, https://www.youtube.com/watch?v=b7wuOX8-hT0 | Creative Commons Atıf (CC BY) |
  | `deagle.mp3` | Deagle'ın ateşi | "Desert Eagle Sound Effect No Copyright", BOT BUT OP (@menash_ff), https://www.youtube.com/watch?v=dG-_lCr3VX8 | Sayfada Creative Commons Atıf (CC BY) yazıyor, ama ses büyük ihtimalle **Free Fire oyunundan** alınmış. Paylaşmadan önce değiştir |
  | `glock.mp3` | Glock-18; Deagle ve USP-S'in sürgüsü; MP9 ve MAC-10'un kurması ve şarjörü | "9mm Pistol - Sound Effect [FREE DOWNLOAD]", SOUND EFFECTS (@soundeffectsaudio), https://www.youtube.com/watch?v=Zfwr7h1PGwg | Creative Commons Atıf (CC BY) |
  | `kovan.mp3` | Yere düşen kovanlar | "Shell Casings Sound Effects", EffectsLibrary, https://www.youtube.com/watch?v=IAby0wxBq-g | Creative Commons Atıf (CC BY) |
  | `usps.mp3` | USP-S'in ateşi | "Pistol Silencer Shot Sound", Copyright Free Library, https://www.youtube.com/watch?v=hotx-DoW-ms | Sayfada Creative Commons Atıf (CC BY) yazıyor, ama **asıl sahibi belirsiz**: kanal sesleri başka yerlerden topladığını söylüyor. Paylaşmadan önce değiştir |
  | `mp9.mp3` | MP9'un ateşi | "SMG Shot Sound", Copyright Free Library (@copyrightfree05), https://www.youtube.com/watch?v=1JqliuKPIFE | Sayfada Creative Commons Atıf (CC BY) yazıyor, ama **asıl sahibi belirsiz**: kanal sesleri başka yerlerden topladığını söylüyor. Paylaşmadan önce değiştir |
  | `mac10.mp3` | MAC-10'un ateşi | "MP5 SMG Gun, Royalty Free Sound Effects", Sound Effects (@soundeffects6829), https://www.youtube.com/watch?v=mDaSxv5xf4k | Creative Commons Atıf (CC BY); sesi kendisinin kaydedip kaydetmediği yazmıyor |
  | `nova.mp3` | Nova'nın ateşi ve pompası | "Shotgun Sound Effect", Free Sounds Library (@FreeSoundsLibrary), https://www.youtube.com/watch?v=Fp903e4_smM | Creative Commons Atıf (CC BY) |

- Silah, şarjör ve bomba sesleri geldiği yönden duyulur; uzaktaki ve arkandaki boğuklaşır.

## Botlar

- 0–15 arası bot seçilebilir; 15v15'e kadar (oyuncu dahil 30 kişi) çalışır.
- Asker modeli (bot, öteki oyuncular ve ana menü) 17 kemikli bir iskeletle
  hareket eder: takım renginde kamuflaj, yelek, kask, gözlük ve eldiven. Tüfeği
  omzuna dayar, tabancayı iki elle tutar; yürürken ayakları kaymaz, çömelince
  dizinin üstüne iner, şarjörü sol eliyle değiştirir.
- **Ragdoll:** ölen asker vurulduğu noktaya, merminin yönüne ve silahın gücüne
  göre düşer. Kafadan vurulan olduğu yere yığılır, göğsünden vurulan geriye,
  sırtından vurulan yüzüstü düşer, bacağından vurulanın o bacağı boşalır; el
  bombası savurur. Gövde duvara, kasaya ve rampaya çarpar, silahı elinden düşer.
  Çok oyunculuda herkes aynı yöne düştüğünü görür. Ceset 4 saniye sonra kaldırılır.
- Bütün haritayı gezerler: yolu **A\*** ile önceden hesaplar, kapılardan ve kasaların
  çevresinden dolanır, birbirlerinin içinden geçmezler. Görüş hattı, duvar, kasa ve sis
  kontrolüyle düşman ararlar.
- **Yerini bilmezler, öğrenirler** (bütün modlarda): bot rakibi yalnız kendi görürse, sesini duyarsa ya da
  arkadaşı haber verirse bilir.
  - Karşısındakini hemen, göz ucundakini, uzaktakini ve kıpırdamayanı daha geç fark eder; arkasını görmez.
    Görmediğine ateş etmez, köşeyi dönenin gerçek yerini izlemez.
  - Silah sesini, koşmayı (13 m), şarjör değiştirmeyi (13 m) ve bomba başındaki tuş seslerini (16 m) duyar. Duvar sesi
    kısar ve yeri yaklaşık anlaşılır. `Shift` ile yürürsen duymaz.
  - Duvara değil, rakibin çıkabileceği köşeye bakar; yürürken yanından geçtiği aralıklara göz atar.
- **Casual'da haritanın amacına göre oynarlar:**
  - Her takım tur başında bir plan seçer: hızlı giriş, iki yoldan aynı anda giriş, bir
    bölgede ses yapıp ötekine girme (aldatma), yayılıp bekleme… Tutmayan plan bir dahaki
    sefere daha az seçilir. Planı takım sohbetine yazarlar.
  - Kırmızı botlar bombayı taşır, kurar ve korur; düşen bombayı alır. Mavi botlar bölgeleri
    bölüşür, saldırılan yere yardıma koşar, bombayı imha eder.
  - Gördüğünü takımıyla paylaşır: haber yarım ile bir saniye sonra, yaklaşık bir yer olarak ulaşır; söyleyemeden ölürse gitmez.
  - Koşan birini duyunca durup köşeyi tutar, şarjör değiştirdiğini duyunca üstüne gidebilir, yakında rakip varken sessiz yürür.
  - Uzun süredir bakılmayan yerleri arar, arkadaşının düştüğü yere gider. Kalabalık girişte biri öbür yolda pusuda bekleyebilir.
  - Siper alır, az kişi kalınca açıkta dövüşmez; girmeden önce sis ve flaş atar.
  - Parasına göre alışveriş yapar, para yetmiyorsa biriktirir, yerden silah alır.
- **Ölüm maçında** düşman görünce baskı altında ateş eder, ağır hasar
  alınca **geri çekilip** siper arar, koridor ve kapı gibi dar geçitlerde
  **köşe tutar**; yüksek zorlukta hedefe doğru yan adım atarak (strafe)
  ateş eder.
- **Hafif taramalı ve pompalıyı da kullanırlar:** casual'da tüfeğe parası yetmeyen takım bazen bunları alır,
  parası yetince ya da yerde tüfek bulunca tüfeğe geçer; serbest haritalarda beş bottan biri bunlarla doğar.
- **Mermileri biter:** şarjör boşalınca, ya da ortalık sakinken yarıdan azı kaldıysa
  şarjör değiştirirler. Bu sırada ateş edemezler; Kolay dışındaki zorluklarda geri
  çekilirler. Yedek mermileri bitmez.
- Vurulunca düşerler; başlarının üstündeki can/zırh barları ve doğuş koruması
  çerçevesi durumlarını gösterir. 5 saniye sonra kendi doğuşlarında yeniden
  doğarlar.
- Takım arkadaşın olan botlar mini haritada hep görünür, rakip botlar yalnız görüldüklerinde.

## Çok Oyunculu

Ana menüdeki **ÇOK OYUNCULU** bölümünden **kalabalık maç** yapılır: bir ana makine
ve istediği kadar katılımcı aynı lobiye bağlanabilir. Bağlantı **WebRTC eşler
arasıdır**: hareket, atış ve skor verileri sunucudan geçmez, doğrudan akar.
Odaya 6 haneli kodla girilir; bunun için internet gerekir.

### Oda kodu ile bağlan

- **Ana makine:** ÇOK OYUNCULU bölümünde **ODA AÇ**'a bas. Açılan pencerede oda
  adını, şifreyi ve haritayı seç; ad ve şifre boş kalabilir. Kurallar OYNA
  ekranındaki maç ayarlarından gelir. **ODAYI AÇ** deyince 6 haneli oda kodu büyük
  yazıyla çıkar; **KODU KOPYALA** ile alıp arkadaşlarına gönder. Aynı kodu
  birden fazla arkadaşın kullanabilir. Oda açıkken harita ve kurallar
  yanlarındaki **Değiştir** ile değişir, **ODAYI KAPAT** odayı kapatır.
- **Lobi adı ve şifresi (isteğe bağlı):** Lobi adı yazarsan katılımcılar
  bağlanınca lobinin adını görür. Lobi şifresi yazarsan yalnızca şifreyi
  bilenler girebilir: katılımcı **KODLA BAĞLAN**'a bastıktan sonra oda
  şifreliyse ekrana şifre penceresi gelir ve şifre yazılmadan giriş yapılamaz;
  yanlış veya boş şifreyle bağlanan ana makine tarafından reddedilir ve
  bağlantısı kapatılır. Oda şifresizse şifre hiç sorulmaz, doğrudan lobiye
  girilir. Şifre yalnızca bağlantı sırasında doğrulanır; kaydedilmez.
- **Katılımcı:** kodu yazıp **KODLA BAĞLAN**'a bas; şifreliyse açılan
  pencerede şifreyi yaz. Bağlanınca **iki takım kartı** açılır; mavi veya
  kırmızıyı seçersin. Seçim ana makineye iletilir.
- **Takım dengeleme (isteğe bağlı):** ana makine bu ayarı açarsa yeni katılan,
  insan sayısı az olan takıma yerleştirilir ve kart seçimine göre gerekirse
  dengelenir. Kapalıyken herkes seçtiği takıma girer.
- **Lobi listesi:** ana makine tüm oyuncuları görür; yanlarındaki **KICK** ve
  **BAN** düğmeleriyle lobiden atabilir. **Banlanan aynı odaya geri giremez**;
  **atılan (kick) yeniden bağlanabilir**.
- **Takım değiştirme:** lobi listesinde her katılımcının satırında **MAVİ** ve
  **KIRMIZI** düğmeleri vardır. Ana makine buradan istediği katılımcının
  takımını atar; katılımcı da kendi satırındaki düğmelerle **veya sağ
  alttaki takım düğmelerinden** takım değişikliği isteyebilir. Seçili takım
  vurgulu görünür; dengeleme açıksa atama sayılara göre düzeltilir. Maç sürerken herkes `M` ile de taraf seçer ya da izleyici olur.
- **Yetkiler:** harita, bot sayıları, zorluk, öldürme hedefi, süre ve takım
  dengeleme ayarlarını **yalnızca ana makine** değiştirebilir. Katılımcılarda bu
  alanlar kilitlidir; maçı da ana makine başlatır.
- Kod internet üzerinden de çalışır: PeerJS buluşma sunucusu tarafları
  eşleştirir, veri yine doğrudan şifreli eşler arası akar. Kodu bilen odaya
  girebilir; ana makine şifre koyduysa şifreyi de bilmesi gerekir.
- **Sohbet:** `U` takım, `Y` herkes. Mesajlar ana makine üzerinden dağıtılır;
  takım mesajını yalnızca aynı takım görür, herkes mesajını tüm oyuncular görür.
  Yazarken oyun durmaz, hareket/ateş kilitlenir; mesajlar 8 saniye sonra
  sohbet geçmişinden silinir.
- **Lobi sohbeti:** odadayken ana menüde, sağdaki takım düğmelerinin üstünde durur; maç başlamadan da yazışılır.
  Kutudaki **HERKES** / **TAKIM** düğmesi mesajın kime gideceğini seçer. Envanterde ajan görünsün diye gizlenir.
  Maçta herkese yazılanlar lobiye dönünce de durur; takım yazıları ve tur bilgileri lobiye taşınmaz. Yeni odaya girince liste temizlenir.
- **Oda sahibi koparsa:** oyuncular hemen düşmez, ekranda geri sayım çıkar ve
  15 saniye beklenir. Beklerken herkes olduğu yerde durur: yürünmez, ateş edilmez,
  süre işlemez. Oda sahibi sekmeyi yanlışlıkla kapattıysa (Ctrl+W, F5)
  oyunu bu sürede yeniden açması yeter: aynı oda kodu, skor, süre, takımlar ve
  öldürme sayılarıyla maça döner, oyuncular kendiliğinden yeniden bağlanır.
  Herkes toplanıp oda sahibi DEVAM ET'e basınca (en geç 8 saniyede) maç sürer;
  oyuncular, botlar ve oda sahibi aynı yerde, aynı can ve mermiyle devam eder. 15 saniye geçerse oyuncular lobiye döner.
- Tarayıcının "ayrılmak istiyor musun" sorusunda vazgeçilirse kimse düşmez.
- Oda sahibi alt+tab yapınca maç diğer oyuncular için sürer; Esc de maçı
  durdurmaz. İkisinde de oda sahibinin askeri haritada durur ve vurulabilir.
- **ODAYI KAPAT** ve **OYUNDAN ÇIK** bilerek çıkıştır; oyuncular bekletilmez.
- Vuruşlar oda sahibine geliş sırasıyla işlenir: ölen birinin yoldaki mermisi sayılmaz, iki kişi birbirini
  aynı anda vurup öldüremez (atılmış el bombası yine patlar).
- Can yarımın altına inince oyuncu ölür (`game/player/damage.js` → `hpLeft`): ağda ve ekranda can tam sayıya
  yuvarlandığı için, yoksa bir ekranda ölü görünen oyuncu kendi ekranında oynamayı sürdürür.
- Kopan oyuncu aynı kodla dönerse takımı ve sayıları kaldığı yerden sürer.
- **Casual'da** turlara, paraya, bombaya ve yerdeki silahlara oda sahibi karar verir, herkes
  aynısını görür. Tur sürerken katılan oyuncu izler, sıradaki turda doğar. Kopup aynı turda
  dönen oyuncu canı, zırhı, parası ve yeriyle devam eder; oda sahibi dönünce tur, bomba ve
  para da kaldığı yerden sürer.
- Bot kontrolü çok oyunculuda da çalışır: kontrol eden koparsa bot kaldığı yerden kendi oynar.

### Ağ hızı

- Konumlar FPS'ten bağımsız olarak **saniyede 60 kez** gider (FPS 60'ın altındaysa her karede bir).
- İki kanal vardır: atış, isabet, ölüm, silah ve sohbet **güvenli** kanaldan, olduğu anda gider ve
  kaybolmaz. Konumlar **hızlı** kanaldan gider; kaybolan beklenmez, yenisi gelir.
- İsim, takım, öldürme ve skor yalnız değişince yollanır. Kimseye kendi konumu yollanmaz.
- Rakipler, gelen iki konumun arası doldurularak gösterilir; bağlantı kötüleşince gösterim
  kendiliğinden biraz geriden gelir, iyileşince toparlar.
- 4 kişi, 1 saat (ölçülen): oda sahibi toplam yaklaşık 190 MB, 6 botla 250 MB; diğerleri 65-85 MB.
- Odadaki herkeste **aynı oyun dosyaları** olmalıdır; farklı sürüm odaya alınmaz ve ekranda söylenir.
  Paket biçimini değiştirirsen `packets.js` → `NET_VER` sayısını artır.

### Vuruş kontrolü

- Herkese açık sunucular için. Normalde **kapalıdır**; arkadaş odalarında oynanış aynıdır.
- Oda sahibi konsola yazar: `hitcheck log` yalnız kaydeder, `hitcheck on` uymayan vuruşu saymaz,
  `hitcheck off` kapatır. `hitcheck report` kaç vuruşun neden uymadığını gösterir, `hitcheck reset` kaydı siler.
- Konuk vurduğu kişiyi, ateş ettiği yeri ve hedefi hangi anda gördüğünü yollar. Oda sahibi o ana dönüp bakar: hedef orada
  mıydı, arada duvar var mıydı, silah elinde miydi, atış hızı ve mermisi uygun muydu? `on` iken hasarı da kendisi hesaplar.
- En çok 250 ms geriye bakılır; ping'i yaklaşık 200'ün üstünde olanın hareketli hedefe bazı vuruşları sayılmaz.
- Yeni sunucuda önce `log` ile oynat. `report` dürüst oyuncularda uymayan vuruş göstermiyorsa `on` yap.
- Yakalamadıkları: aimbot, duvar arkasını gösteren hile, ışınlanma ve hız hilesi, el bombası hasarı.

### Maç kuralları

- Ana makine **yetkilidir:** harita, botlar, skor, lobi ayarları ve maç sonu ona
  aittir; katılımcılar bu ayarları değiştiremez. Ölümsüzlük ve sınırsız şarjör
  de yalnızca ana makinede açılabilir; katılımcılarda kilitli ve kapalıdır.
- **Ping:** her oyuncunun gidiş-dönüş süresi skor tablosunda, kendi ping'in ise
  oyun içinde FPS'in yanında canlı gösterilir.
- Her oyuncu kendi canını yönetir; hasar mesajları eşler arası gönderilir.
  Konuklar ana makinenin botlarını vurabilir; hasar ve öldürme kaydı ana
  makinede işlenir. Obje üstündeki oyuncuların yüksekliği de eşlere aktarılır.
- Ana makinenin botları konuğun ekranında **hayalet** olarak canlandırılır;
  konuk onlara vurabilir, hasar ana makineye iletilir ve skor işlenir.
- Ana makine **KICK** ile oyuncuyu atabilir (tekrar bağlanabilir) veya **BAN**
  ile yasaklayabilir (aynı odaya geri giremez).
- Skor, ölüm/öldürme akışı ve maç sonu kartı tüm istemcilerde senkron gider.

## Haritalar

| Harita | Özellik |
| --- | --- |
| **Kervan** | Vahanın çevresine kurulmuş çöl kervan kasabası (96 × 76 m), bomba imha. Kırmızı batıda, mavi doğuda doğar; doğuşlar birbirini görmez. **A Han**: açık avlu, iki yanı revaklı, ortasında yalak (batıdan Kervan Yolu ve Han Kapısı, güneyden Boyacılar, doğudan Han Arkası). **B Sarnıç**: sütunlu kapalı salon, tavanın ortası açık, güneş bomba bölgesine düşer (batıdan Su Yolu ve Kemer Altı, kuzeyden Hamam Arası, doğudan Sarnıç Arkası). Ortada palmiyeli havuzuyla Vaha ve her yerden görünen rüzgâr kulesi. Kuzey hattı uzun, güney hattı kapalı ve yakın mesafe; Halıcılar ve Çömlekçiler ortayı hatlara bağlar. Duvar nerede olduğunu söyler: kiremit Han (A), petrol mavisi Sarnıç (B), aşı boyası kırmızı taraf, kireç orta. Zemin düzdür. |
| **Ayaz** | Karlı bir istasyon kasabası (84 × 88 m), bomba imha. Kırmızı güneyde, mavi kuzeyde doğar; doğuşlar birbirini görmez. **A Peron**: açık, vagonlarla bölünmüş uzun görüş (güneyden Raylar, ortadan Bekleme Salonu, kuzeyden Bağlantı ve Ambar Arkası). **B Depo**: kapalı, yakın mesafe, direkler ve kazan (güneyden Tünel ve Fırın Sokağı, kuzeyden Bağlantı ve Depo Arkası). Ortada donmuş çeşmeli Meydan ve saat kulesi. Duvar nerede olduğunu söyler: kırmızı tuğla istasyon (A), tahta depo ve fırın (B), taş kömürlük, sıvalı evler orta. Kırmızının bölgelere koşusu 16-17, mavinin 8-9, A ile B arası 13 saniye. Kar yağar (ayarlardan kapanır), kaydırmaz; karda ve tahtada ayak sesi değişir, sis bombası karda seçilsin diye biraz gridir. |
| **Aim Redline** | Depo salonu: alt yarısı yeşil boyalı beyaz tuğla duvarlar, çelik direkler, demir çerçeveli pencereler, çelik makaslı ve ışıklıklı sac tavan, asma lambalar. Mavi ve kırmızı kepenk takımların tarafını gösterir; siperler tahta kasa, konteyner ve varildir. |
| **AWP Lego 2** | Lego kalesi arenası: altın üs, iki yönlü rampa, güvertede yürünebilir platform, tam ortada deliğin üzerinde dört kapılı kule, kemerli doğu-batı tüneli, rampaların korkulukları geçilmez, delikten güverteye çıkan ve dış cephelerdeki tırmanılabilir kırmızı merdivenler, mavi/kırmızı/yeşil baseplate doğuş alanları; **yalnızca AWP + Deagle** (bıçak ve bombalar dahil). |
| **Köy** | Büyük köy TDM haritası (~160 × 192 m): iki doğuşu bağlayan ana cadde, doğu/batı bulvarları, çarşı sokakları, çeşmeli merkez alanı, değirmen ve çan avluları, ahır ve meyve bahçesi. Ege köyü görünümünde: kireç ve krem sıva, taş zemin kat, tahta kepenk, cumba, kiremit çatı, arnavut kaldırımı. Her cephe birkaç eve bölünür, komşu evler birbirine benzemez. Çeşme, kuyu, araba, saman yığını, tezgâh, çit, bahçe ve yapıların hepsi çarpışmalıdır. Doğuşlar çapraz yanlarda ~171 m arayla durur; ana caddenin merkezinde iki ev ve yüksek saman yığınları doğuşlar arasındaki düz görüş hattını keser. Arka sokaklarla kuşatma rotaları açılır. |
| **Banana 1v1** | 2 kişilik muz sokağı düellosu: Inferno'nun Banana yolu; fıçılar ve kontrplak, kum torbaları, odun yığını, iki niş, üstte sandıklar. Çevrimdışı 1v1 bot, çok oyunculuda 1'e 1. Doğuş koruması yoktur; taraflardan biri ölünce tur yeniden başlar ve turlar ilerledikçe doğuş noktaları yer değiştirir. |
| **Kaldrix** | Terk edilmiş tuğla fabrikasının avlusu (44 × 58 m; eskisinin yarı ölçüsü): ortada iki yandan merdivenle çıkılan, altından iki tünel geçen kemerli tuğla köprü; beton bariyerler, kademeli platformlar, paletli tuğla istifleri, dekovil hattı ve vagonlar, kasa yığınları. Dışarıda testere çatılı fabrikalar, bacalar ve su kulesi. Takımlar kendi renkli kapısının önündeki beşer noktada başlar; doğuş noktaları birbirini görmez. |

Her harita kendi temasını, dokularını, doğuş noktalarını, bot rotalarını ve mini
haritasını getirir. Oyuncu ve bot doğuşları takıma göre ayrıdır.

### Haritaların görsel kuralları

Bütün haritalar aynı kurallara uyar; yeni harita ya da parça yaparken de bunlara bak.
AWP Lego 2 bilerek dışarıdadır, o oyuncak gibi görünür.

1. **Az renk.** Bir haritada bir ana duvar malzemesi, bir zemin, bir vurgu rengi olur (Kaldrix kırmızı
   tuğla, Redline yeşil boya, Köy kireç sıva). Saf beyaz ve doygun renk kullanılmaz.
2. **Takım renkleri** hep aynıdır: koyu mavi `0x3f6483`, kiremit kırmızısı `0x8c4634`. Yalnız takımın
   tarafını gösterir (kapı, kepenk, zemin çizgisi).
3. **Doku ölçüsü metreye bağlıdır.** Bir dokunun kapladığı alan `game/world/brush.js` → `BRUSH_TILE` içinde
   yazar; metre başına 200-260 piksel. Parça büyüyünce doku esnemez, tekrar eder.
4. **Yeni dokular tohumludur** (`dsSeed`): `Math.random` kullanılmaz, her açılışta aynı görüntü çıkar.
5. **Aynı kasa ve varil.** Tahta kasa ve boğumlu varil ortaktır (`game/world/materials.js` → `commonProps`).
   Tek istisna Banana'nın tahta fıçıları.
6. **Işık.** Tek yönlü sıcak güneş. Her cismin dibi koyulaşır, yere değen her şeyin altında yumuşak gölge
   vardır (`contact()`). Işıktan etkilenmeyen malzeme yalnız lamba ve pencere ışığında kullanılır.
7. **Boş yüzey kalmaz ama süs yığılmaz.** Uzun duvar 5-6 metrede bir bölünür (direk, ayak ya da ev sınırı).
   Yan yana iki bölme aynı olmaz. Her süsün bir işi vardır: kapı, pencere, boru, pano.
8. **Süs mermiyi tutmaz.** Ayrıntılı görüntü ayrı, merminin çarptığı sade kutu ayrıdır (`hitBox`); oyun
   bu yüzden hızlı kalır.

Parçalar görüntüyü `K.brush()` ile çizer; 3, 6 ve 8. kuralların çoğunu o kendiliğinden uygular.

### Eğik duvarlı harita

Haritalar `addRoom` ile 1 metrelik karelerden kurulur, duvarları düz açılıdır. Kıvrılan yol için `K.setMapLine(köşeler, yükseklikler)`
dış hattı köşe köşe verir (saat yönünde), `K.addSlant(x, z, dönüş, yarı en, yarı boy, y0, y1)` döndürülmüş siper koyar. Oyuncu ve botlar
eğik duvarda kayar; mermi, bomba, görüş ve mini harita da aynı hattı kullanır (`game/world/outline.js`). Örnek: `maps/banana_1v1.js`,
evleri ve siperleri `maps/parts/lane_parts.js`. Tanımına `outline: true` yazılır: harita
editörü eğik hattı düzenleyemediği için bu haritayı açmaz, dosyasından değiştirilir.

### Banana 1v1 tur kuralları

- OYNA ekranındaki **1v1** modunun haritasıdır.
- Her tur **2 saniye** beklemeyle başlar; bu sırada kimse yürüyemez, ateş edemez.
- Harita yalnızca **1'e 1** oynanır: çevrimdışı rakip bot sayısı 1'dir (dost bot
  yoktur), çok oyunculuda lobiye ikinci oyuncudan fazlası alınmaz ("Lobi dolu").
- Yerleşim Inferno'nun Banana yoludur (CS:GO'daki **am_banana** düellosunun yeri): ölçüler ve siperlerin yeri radar
  planından alındı, dokular oyunun kendisinin. Tek fark zeminin düz olmasıdır.
- Doğuşlar: **mavi üstte B girişinde**, **kırmızı altta**; her turda yer değişir. Doğuş koruması
  uygulanmaz.
- İki taraftan biri öldüğü anda tur biter; 2,6 saniye sonra yeni tur başlar,
  ölen/ölenler kendi doğuşlarına döner.
- Yeni tur temiz başlar: önceki turdan kalan bombalar, sis, mermi izleri ve flaş
  körlüğü iki oyuncuda da silinir.
- Her turda doğuşlar **yer değiştirir**: mavi takım bir sonraki turu kırmızı
  doğuşta, kırmızı takım mavi doğuşta başlatır.
- Öldürme hedefi/süre kuralları diğer haritalardaki gibi geçerlidir.

## Geliştirici konsolu

Ana menüde **Ayarlar → Geliştirici → Geliştirici konsolu** anahtarını aç; oyun içinde `"`
tuşuyla (1'in solundaki tuş, Ayarlar → Kontroller'den değişir) konsol açılır, aynı tuş ya
da `Esc` kapatır. Tek başına oynarken oyun durur; çok oyunculuda maç sürer,
yalnız sen durursun.

- Yazmaya başlayınca **öneriler** ve şu anki değerler çıkar. `Tab` tamamlar, `↓` ile
  seçilir, `Enter` çalıştırır. Kutu boşken `↑` eski komutları getirir; oyun
  kapansa da saklanır.
- `help` bütün komutları, `help map` tek komutu anlatır. Satıra tıklayınca komut
  kutuya yazılır. Birden çok komut `;` ile ayrılır: `god 1; give`.
- Değer yazmazsan şu anki değeri gösterir (`sens`). Yanlış yazılan komutta doğrusunu
  önerir. Türkçe adlar da olur: `harita`, `takım`, `zorluk`, `süre`, `ses`.
- Oyunda çıkan hatalar kırmızı satır olarak düşer; **KOPYALA** hepsini kopyalar.
- Çok oyunculuda maçı etkileyen komutları (`map`, `bots`, `mode`, `money`, `friendlyfire`, `god`, `noclip`, `tp`,
  `give`, `heal` …) yalnız oda sahibi kullanır.
- `mode dm|casual|1v1` modu, `rounds 8|13|20|30|50` maçı alan tur sayısını değiştirir.

| Bölüm | Komutlar |
| --- | --- |
| Ayarlar | `sens` `fov` `brightness` `volume` `crosshair` `keys` |
| Maç | `map` `team` `bots` `difficulty` `mode` `rounds` `killlimit` `timelimit` `friendlyfire` `hitcheck` `start` `restart` `endmatch` `stats` |
| Deneme | `god` `infammo` `noclip` `give` `money` `heal` `respawn` `kill` `pos` `tp` `scope` `spawnprotect` |
| Konsol | `help` `copy` `clear` `exit` |

## Teknik notlar

- Çarpışma ve hareket 1 m'lik ızgara (AABB) üzerinden yürür; haritalar
  `MAP_DEFS` tanımlarından dinamik olarak kurulur.
- three.js r128 yerel olarak gömülüdür. `libs/three.min.js` silinirse sayfa
  CDN'den yüklemeyi dener; normal kullanımda internet gerekmez.
- Geliştirici kancası `window.__dust2` açıktır: `player`, `keys`, `spread`,
  `updatePlayer`, `props`, `walkable`, `npcClear`, `scene`, `fire`, `reload`,
  `throwSmoke`, `cycleScope`, `setGod`, `setInf`, `damageTarget`, `npcInfo`,
  `mode`, `state`, `tick`, `mp` vb.
- Mini haritanın resmi harita yüklenirken çarpışma verisinden çizilir (`buildMinimap`); yeni haritada ayrıca bir şey yazmak
  gerekmez, harita dosyasındaki `miniLabels` satırı artık kullanılmaz.

## Sırada

- 5v5 bomba imha modu: casual'ın kuralları üstüne kurulur (`game/match/rounds.js`).
- Öbür oyuncuların ayak sesleri.
