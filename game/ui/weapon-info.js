/* BASIC-STRIKE · Menüdeki silah bilgileri
   Silah kartlarındaki etiket, açıklama, çubuk ve resimler. Gerçek hasar değerleri weapons/ klasöründedir. */
'use strict';

var WEAPON_TAGS = { rifle: txt('BİRİNCİL · TÜFEK'), pistol: txt('YEDEK · SUSTURUCULU TABANCA'), glock: txt('YEDEK · TABANCA'), sniper: txt('BİRİNCİL · KESKİN NİŞANCI'),
  rifle2: txt('BİRİNCİL · TÜFEK'), pistol2: txt('YEDEK · AĞIR TABANCA') };
var WEAPON_NOTES = {
  rifle: txt('Dengeli hasar ve yüksek atış hızı. Orta mesafede seri ateş için ideal; uzun mesafede kısa aralıklarla ateş et.'),
  pistol: txt('Susturuculu ve isabetli tabanca. Sesi yalnız yakından duyulur, namlu alevi çıkmaz; şarjörü küçüktür, mermini say.'),
  glock: txt('20 mermilik hafif tabanca. Mermi başına hasarı düşük, atışı hızlı; koşarken en az saçılan silahtır.'),
  sniper: txt('Tek isabetle öldüren ağır keskin nişancı. Ateş sonrası sürgü animasyonu oynar ve otomatik olarak yeniden dürbünlenir.'),
  rifle2: txt('AK-47\'den daha isabetli, daha yumuşak geri tepmeli tüfek. Orta-uzun mesafede kısa serilerle parlaktır.'),
  pistol2: txt('Ağır tabanca: kafaya 1, zırhsız gövdeye 2, zırhlıya 3 mermi yeter. Geri tepmesi yüksektir; her atış arasında nişanı toparla.')
};
// silah kartı çubukları: [hasar, atış hızı, isabet, kontrol] (%)
var WEAPON_BARS = {
  rifle: [74, 86, 62, 58],
  pistol: [45, 55, 78, 64],
  glock: [40, 62, 68, 70],
  sniper: [100, 12, 96, 18],
  rifle2: [68, 92, 70, 66],
  pistol2: [88, 38, 60, 30]
};
var WEAPON_IMAGES = {
  rifle: 'previews/weapons/ak47.png?v=20270104e',
  sniper: 'previews/weapons/awp.png?v=20270104e',
  rifle2: 'previews/weapons/m4a4.png?v=20270104e',
  pistol: 'previews/weapons/usps.png?v=20270104e',
  glock: 'previews/weapons/glock.png?v=20270104e',
  pistol2: 'previews/weapons/deagle.png?v=20270104e'
};
