/* HARİTA EDİTÖRÜ · Nesne türleri
   Haritaya konabilen her şeyin adı, alanları ve oyunda hangi komuta karşılık geldiği. Alanların sırası komutun sırasıdır.
   Oyuna yeni bir parça fonksiyonu eklersen (maps/parts/) buraya bir satır yazman yeter: palet, panel, içe ve dışa aktarma ondan çıkar. */
'use strict';

(function () {
  const T = MapEd.types = {};
  MapEd.cats = {
    room: ['Alan', '#8d9aa8'], cover: ['Siper ve yapı', '#d9a441'], village: ['Köy', '#7fb069'], street: ['Sokak', '#c98f6b'],
    desert: ['Çöl', '#d8b25c'], lego: ['Lego', '#e06c5a'], factory: ['Fabrika ve depo', '#b0664c'], ground: ['Zemin ve ışık', '#8f8fd0'], raw: ['Ham parça', '#7a838c'],
    game: ['Oyun', '#4aa3ff'], tactic: ['Bot taktiği', '#c07be0']
  };
  // alan: anahtar, etiket, tür, ilk değer, {opt: komutun kendi varsayılanı, sel: seçenekler}
  const f = (k, label, kind, def, o) => Object.assign({ k, label, kind, def }, o);
  const x = f('x', 'X', 'num', 0), z = f('z', 'Z', 'num', 0);
  const w = (v = 2) => f('w', 'En (X)', 'size', v), d = (v = 2) => f('d', 'Boy (Z)', 'size', v), h = (v = 1) => f('h', 'Yükseklik', 'size', v);
  const y0 = f('y0', 'Alt kenar (Y)', 'num', 0, { opt: 0 });
  const rot = f('rot', 'Dönüş', 'yaw', 0, { opt: 0 });
  const mat = (v, label = 'Malzeme') => f('mat', label, 'mat', v, { opt: null });
  const col = v => f('color', 'Renk', 'color', v);

  /* shape: rect köşeden (x,z,w,d) · crect ortadan · point tek nokta · len uzunluklu · seg iki uçlu · gate kapı · raw x0,x1,zA,zB
            path noktalar · look yer + baktığı yer · none yeri yok */
  function def(id, label, cat, shape, src, fn, fields, o) { T[id] = Object.assign({ id, label, cat, shape, src, fn, fields }, o); }
  const comp = (id, label, cat, shape, fields, o) => def(id, label, cat, shape, 'C', id, fields, o);

  def('room', 'Oda (yürünür alan)', 'room', 'rect', 'K', 'addRoom', [x, z, w(10), d(10), f('name', 'Bölge adı', 'text', 'Yeni Bölge')], { int: true, hint: 'Odaların dışı duvardır. Üst üste binen odalar birleşir. Yalnız tam metre.' });

  def('crate', 'Kasa / kutu', 'cover', 'rect', 'K', 'addCrate', [x, z, w(1.6), d(1.6), h(0.9), y0, mat(null)]);
  def('metal', 'Çelik konteyner', 'cover', 'rect', 'K', 'addMetalCrate', [x, z, w(2.6), d(2.6), h(2.3), y0]);
  def('wallbox', 'İç duvar', 'cover', 'rect', 'K', 'addCrate', [], { alias: 'crate', preset: { w: 4, d: 0.5, h: 3, mat: 'world:wall' } });
  def('block', 'Renkli blok', 'cover', 'rect', 'K', 'addBlock', [x, z, w(2), d(2), h(1), col(0x8f8a7a), y0]);
  def('barrel', 'Varil', 'cover', 'point', 'K', 'addBarrel', [x, z]);
  comp('opening', 'Kapılı / pencereli duvar', 'cover', 'rect', [x, z, w(6), d(0.5), h(3.4), f('at', 'Boşluğun başı', 'num', 2), f('open', 'Boşluk genişliği', 'size', 2), f('sill', 'Boşluğun altı', 'num', 0), f('top', 'Boşluğun üstü', 'num', 2.4), mat(null)], { hint: 'Kapı için alt 0. Pencere için altı 1 yap.' });
  comp('stairs', 'Basamak', 'cover', 'rect', [x, z, w(3), d(4), h(2), y0, f('n', 'Basamak sayısı', 'int', 5), f('dir', 'Yükseldiği yön', 'sel', 'n', { sel: { n: 'Kuzey', s: 'Güney', e: 'Doğu', w: 'Batı' } }), mat(null)], { hint: 'Basamak başına en çok 0,55 m çıkılır.' });
  comp('ramp', 'Rampa', 'cover', 'rect', [x, z, w(4), d(8), f('y0', 'Alçak uç (Y)', 'num', 0), f('y1', 'Yüksek uç (Y)', 'num', 2), f('dir', 'Yükseldiği yön', 'sel', -1, { sel: { '-1': 'Kuzey', 1: 'Güney' } }), f('rails', 'Korkuluk', 'bool', true), mat(null)], { hint: 'Motor yalnız kuzey-güney rampayı destekler. Doğu-batı için basamak kullan.' });
  comp('ladder', 'Merdiven (tırmanma)', 'cover', 'point', [x, z, f('y0', 'Alt (Y)', 'num', 0.15), f('y1', 'Üst (Y)', 'num', 3.2), f('dir', 'Baktığı yön', 'sel', 1, { sel: { 1: 'Doğu', '-1': 'Batı' } }), mat(null)], { hint: 'Duvarın 8 cm önüne koy. Yalnız doğuya ya da batıya bakar.' });
  comp('deck', 'Platform', 'cover', 'rect', [x, z, w(6), d(6), f('y', 'Üst yüzey (Y)', 'num', 2.8), f('th', 'Kalınlık', 'size', 0.4), f('legs', 'Ayaklar', 'bool', true), f('roof', 'Radarda gizle', 'bool', true), mat(null)]);
  comp('column', 'Yuvarlak sütun', 'cover', 'point', [x, z, f('r', 'Yarıçap', 'size', 0.45), h(3), y0, mat(null)]);

  def('v_house', 'Ev (uzak süs)', 'village', 'crect', 'village', 'house', [x, z, w(9), d(8), h(6.4), f('wall', 'Duvar rengi', 'colstr', '#d8cbb0'), f('roof', 'Çatı rengi', 'colstr', '#8a4b32')], { hint: 'Çarpışması yoktur, alanın dışına koy.' });
  def('v_sight', 'Taş ev (siper)', 'village', 'crect', 'village', 'villageSightBlock', [x, z, w(10), d(8), h(5.4)]);
  def('v_tree', 'Ağaç', 'village', 'point', 'village', 'tree', [x, z, f('s', 'Ölçek', 'size', 1, { opt: 1 })]);
  def('v_stall', 'Pazar tezgâhı', 'village', 'point', 'village', 'stall', [x, z, f('rot', 'Dönüş', 'yaw', 0), f('color', 'Tente rengi', 'color', 0xd0a03a)]);
  def('v_fountain', 'Çeşme', 'village', 'point', 'village', 'fountain', [x, z]);
  def('v_well', 'Kuyu', 'village', 'point', 'village', 'villageWell', [x, z]);
  def('v_hay', 'Saman yığını', 'village', 'point', 'village', 'villageHaystack', [x, z, f('s', 'Ölçek', 'size', 1, { opt: 1 })]);
  def('v_cart', 'At arabası', 'village', 'point', 'village', 'villageCart', [x, z, rot]);
  def('v_bench', 'Bank', 'village', 'point', 'village', 'villageBench', [x, z, rot]);
  def('v_fence', 'Çit', 'village', 'len', 'village', 'villageFence', [x, z, f('len', 'Uzunluk', 'size', 6), f('alongX', 'Doğu-batı uzansın', 'bool', true)], { thick: 0.28, mid: true });
  def('v_garden', 'Bahçe tarhı', 'village', 'rect', 'village', 'villageGarden', [x, z, w(4), d(1.6)]);
  def('v_lamp', 'Sokak lambası', 'village', 'point', 'village', 'villageLamp', [x, z]);
  def('v_planter', 'Saksı', 'village', 'point', 'village', 'villagePlanter', [x, z, rot]);
  def('v_mill', 'Yel değirmeni', 'village', 'point', 'village', 'villageWindmill', [x, z]);
  def('v_chapel', 'Şapel', 'village', 'point', 'village', 'villageChapel', [x, z]);
  def('v_barn', 'Ahır', 'village', 'point', 'village', 'villageBarn', [x, z]);

  def('b_pallet', 'Kum torbalı palet', 'street', 'point', 'banana', 'bananaPallet', [x, z, rot]);
  def('b_wall', 'Alçak taş duvar', 'street', 'len', 'banana', 'bananaLowWall', [x, z, f('len', 'Uzunluk', 'size', 3), f('alongX', 'Doğu-batı uzansın', 'bool', true), f('h', 'Yükseklik', 'size', 0.95, { opt: 1 })], { thick: 0.5 });
  def('b_pillar', 'Taş sütun', 'street', 'point', 'banana', 'bananaPillar', [x, z, f('h', 'Yükseklik', 'size', 2.4, { opt: 2.4 })]);
  def('b_lean', 'Duvara dayalı palet', 'street', 'point', 'banana', 'bananaLeanPallet', [x, z, rot]);
  def('b_laundry', 'Çamaşır ipi', 'street', 'seg', 'banana', 'bananaLaundry', [f('x1', 'X 1', 'num', -3), f('z1', 'Z 1', 'num', 0), f('x2', 'X 2', 'num', 3), f('z2', 'Z 2', 'num', 0), f('y', 'Yükseklik', 'num', 4.4)]);
  def('b_door', 'Ahşap kapı (süs)', 'street', 'point', 'banana', 'bananaBigDoor', [x, z, rot, f('dbl', 'Çift kanat', 'bool', true, { opt: false }), f('arch', 'Kemerli', 'bool', true, { opt: false })]);
  def('b_gate', 'Demir kapı (süs)', 'street', 'point', 'banana', 'bananaGate', [x, z, rot]);
  def('b_planter', 'Saksı (çarpışmasız)', 'street', 'point', 'village', 'bananaPlanter', [x, z, rot]);
  def('street', 'Köy cepheleri (bütün duvarlar)', 'street', 'none', 'street', 'bananaStreetScene', [], { post: true, once: true, hint: 'Duvarları pencere, kapı, balkon ve çatıyla kaplar.' });

  const leaf = (k, label) => f(k, label, 'sel', 0, { opt: 0, sel: { 0: 'Yok', shut: 'Kapalı', 1: 'Açık (+)', '-1': 'Açık (−)' } });
  def('d_gate', 'Kemerli kapı', 'desert', 'gate', 'dust', 'gate', [f('axis', 'Duvarın yönü', 'sel', 'x', { sel: { x: 'Doğu-batı', z: 'Kuzey-güney' } }), f('at', 'Duvarın yeri', 'num', 0), f('a', 'Duvar başı', 'num', -5), f('b', 'Duvar sonu', 'num', 5), f('o1', 'Açıklık başı', 'num', -2.1), f('o2', 'Açıklık sonu', 'num', 2.1), leaf('leaf1', 'Birinci kanat'), leaf('leaf2', 'İkinci kanat')], { hint: 'Kanat 1,85 m. 4,2 m açıklıkta biri kapalıyken geçiş kalır.' });
  def('d_roof', 'Tünel tavanı', 'desert', 'rect', 'dust', 'roof', [x, z, w(8), d(4), f('lamps', 'Lambalar [x, z]', 'json', [])]);
  def('d_car', 'Araba', 'desert', 'rect', 'dust', 'car', [x, z, w(4.2), d(1.9), col(0x55788a)]);
  def('d_bags', 'Kum torbaları', 'desert', 'rect', 'dust', 'sandbags', [x, z, w(2.8), d(0.7)]);
  def('d_sign', 'Duvar tabelası', 'desert', 'point', 'dust', 'sign', [f('ch', 'Harf', 'text', 'A'), x, f('y', 'Yükseklik', 'num', 3), z, f('nx', 'Baktığı yön X', 'num', 0), f('nz', 'Baktığı yön Z', 'num', 1), f('dir', 'Ok', 'sel', 0, { opt: 0, sel: { 0: 'Yok', 1: 'Sağa', '-1': 'Sola' } }), f('size', 'Boyut', 'size', 1.5, { opt: 1.5 })]);
  def('d_text', 'Zemin yazısı', 'desert', 'point', 'dust', 'groundText', [f('text', 'Yazı', 'text', 'SPAWN'), f('w', 'Genişlik', 'size', 8), x, z, rot]);
  def('d_house', 'Çöl binası (uzak süs)', 'desert', 'rect', 'dust', 'house', [x, z, w(12), d(10), h(8), f('mat', 'Sıva', 'sel', 'ochre', { sel: { ochre: 'Aşı', cream: 'Krem', yellow: 'Sarı' } }), f('o', 'Ek {"dome": 3}', 'json', null, { opt: null })], { post: true, hint: 'Altında yürünen yer varsa oyun bunu kurmaz.' });
  def('d_minaret', 'Kule', 'desert', 'point', 'dust', 'minaret', [x, z, h(13)], { post: true, bb: e => [1.4, e.h + 2.6] });
  def('d_palm', 'Palmiye', 'desert', 'point', 'dust', 'palm', [x, z, h(7), f('seed', 'Şekil no', 'num', 1)], { post: true, bb: e => [1.2, e.h + 1] });
  def('d_trims', 'Çöl duvar süsleri (bütün duvarlar)', 'desert', 'none', 'dust', 'trims', [f('rects', 'Penceresiz yerler [x0, z0, x1, z1]', 'json', []), f('code', 'Elle yazılmış kural', 'code', '')], { post: true, once: true, hint: 'Süpürgelik, korniş, pencere ve tente ekler.' });

  def('l_gold', 'Altın Lego blok', 'lego', 'rect', 'lego', 'goldBox', [x, z, w(4), d(4), f('y0', 'Alt kenar (Y)', 'num', 0), h(2)]);
  def('l_plate', 'Lego zemin plakası', 'lego', 'rect', 'lego', 'plateZone', [x, z, w(10), d(10), col(0x355fc4)]);
  def('l_ladx', 'Lego merdiven (doğu-batı yüzü)', 'lego', 'point', 'lego', 'ladderX', [x, z, f('y0', 'Alt (Y)', 'num', 0.15), f('y1', 'Üst (Y)', 'num', 3.2)], { hint: 'Yalnız görüntü. Tırmanmak için "Tırmanma alanı" ekle.' });
  def('l_ladz', 'Lego merdiven (kuzey-güney yüzü)', 'lego', 'point', 'lego', 'ladderZ', [z, x, f('y0', 'Alt (Y)', 'num', 0.15), f('y1', 'Üst (Y)', 'num', 3.2)]);
  def('l_arch', 'Lego tünel kemeri', 'lego', 'point', 'lego', 'archTrimX', [x], { hint: 'Hep z = 0 çevresinde, 6 m geniş.' });
  def('l_dark', 'Koyu tünel tavanı', 'lego', 'rect', 'lego', 'darkCeil', [x, z, w(6), d(6)]);

  const team = f('team', 'Takım', 'sel', 'blue', { sel: { blue: 'Mavi', red: 'Kırmızı' } }), len = v => f('len', 'Uzunluk', 'size', v), alongX = f('alongX', 'Doğu-batı uzansın', 'bool', true);
  const side = f('side', 'Hangi duvarda', 'sel', 'n', { sel: { n: 'Kuzey', s: 'Güney', w: 'Batı', e: 'Doğu' } });
  def('f_barrier', 'Beton bariyer', 'factory', 'len', 'arena', 'barrier', [x, z, len(4), alongX, f('h', 'Yükseklik', 'size', 0.95, { opt: 0.95 })], { thick: 0.7 });
  def('f_block', 'Beton blok', 'factory', 'rect', 'arena', 'block', [x, z, w(1.2), d(1.2), h(1.2)]);
  def('f_bricks', 'Tuğla istifi', 'factory', 'rect', 'arena', 'bricks', [x, z, w(2.3), d(2.3), h(2.1)]);
  def('f_wagon', 'Tuğla vagonu', 'factory', 'point', 'arena', 'wagon', [x, z]);
  def('f_track', 'Dar hat ray (süs)', 'factory', 'len', 'arena', 'track', [x, z, len(10), alongX], { thick: 0.8, mid: true });
  def('f_steps', 'Tuğla merdiven', 'factory', 'rect', 'arena', 'steps', [x, z, w(4.9), d(4), h(2.8), f('n', 'Basamak sayısı', 'int', 7), f('dir', 'İndiği yön', 'sel', 1, { sel: { 1: 'Batı', '-1': 'Doğu' } })], { hint: 'Basamak başına en çok 0,55 m çıkılır.' });
  def('f_bridge', 'Kemerli köprü', 'factory', 'rect', 'arena', 'bridge', [x, z, w(14), d(10), f('h', 'Üst yüzey (Y)', 'size', 2.8), f('legs', 'Ayaklar [x0, x1, z0, z1]', 'json', [[0, 1.6, 0, 10], [12.4, 14, 0, 10]]), f('arches', 'Kemerler [eksen, yer, baş, son, yön]', 'json', [['x', 0, 1.6, 12.4, -1], ['x', 10, 1.6, 12.4, 1]])], { hint: 'Ayak ve kemer ölçüleri köprünün kuzeybatı köşesinden sayılır.' });
  def('f_door', 'Fabrika kapısı (süs)', 'factory', 'point', 'arena', 'door', [x, z, f('w', 'En', 'size', 7), f('ns', 'Baktığı yön', 'sel', 1, { sel: { 1: 'Güney', '-1': 'Kuzey' } }), team], { hint: 'Duvar çizgisinin üstüne koy.' });
  def('f_zone', 'Boyalı doğuş alanı', 'factory', 'rect', 'arena', 'zone', [x, z, w(12), d(3.6), team]);
  def('f_yard', 'Fabrika cepheleri (bütün duvarlar)', 'factory', 'none', 'arena', 'yard', [], { post: true, once: true, hint: 'Duvarları tuğla ve pencereyle kaplar, dışarıya fabrikayı kurar.' });
  def('w_shutter', 'Kepenk kapı (süs)', 'factory', 'point', 'depot', 'shutter', [x, z, side, f('w', 'En', 'size', 4.4), h(3.6), f('team', 'Renk', 'sel', 'blue', { sel: { blue: 'Mavi', red: 'Kırmızı', '': 'Gri' } })], { hint: 'Duvar çizgisinin üstüne koy.' });
  def('w_pane', 'Demir pencere (süs)', 'factory', 'point', 'depot', 'pane', [x, z, side, f('w', 'En', 'size', 3.3), h(1.5), f('y', 'Y (orta)', 'num', 5)]);
  def('w_panel', 'Elektrik panosu (süs)', 'factory', 'point', 'depot', 'panel', [x, z, side]);
  def('w_hose', 'Yangın dolabı (süs)', 'factory', 'point', 'depot', 'hose', [x, z, side]);
  def('w_line', 'Zemin çizgisi', 'factory', 'seg', 'depot', 'line', [f('x1', 'X 1', 'num', 0), f('z1', 'Z 1', 'num', 0), f('x2', 'X 2', 'num', 0.12), f('z2', 'Z 2', 'num', 8), col(0xb98f35)]);
  def('w_area', 'Boyalı takım alanı', 'factory', 'rect', 'depot', 'area', [x, z, w(2.6), d(13.2), team]);
  def('w_hall', 'Depo cepheleri (bütün duvarlar)', 'factory', 'none', 'depot', 'hall', [], { post: true, once: true, hint: 'Duvarları boyalı tuğla, çelik direk ve boruyla kaplar.' });

  T.decal = { id: 'decal', label: 'Zemin çıkartması', cat: 'ground', shape: 'point', fields: [f('kind', 'Tür', 'sel', 'label', { sel: { label: 'Yazı', letter: 'Harf', tex: 'Doku' } }), f('text', 'Yazı / harf', 'text', 'MAVİ'), f('tex', 'Doku', 'tex', 'texGrate'), f('size', 'Boyut', 'size', 3.4), x, z, rot, f('lit', 'Işıktan etkilensin', 'bool', true)] };
  def('tint', 'Zemin rengi', 'ground', 'crect', 'K', 'groundTint', [w(6), d(6), x, z, col(0x3d7fd4), f('op', 'Saydamlık', 'num', 0.2)]);
  def('hazard', 'Tehlike şeridi', 'ground', 'rect', 'K', 'hazardStrip', [x, z, w(3), d(8)]);
  def('ceiling', 'Depo tavanı + lambalar', 'ground', 'rect', 'K', 'warehouseCeiling', [x, z, w(24), d(34), f('h', 'Yükseklik', 'size', 7.5)], { hint: 'Tavan ve altı lamba. Bir tane yeter.' });
  comp('light', 'Nokta ışık', 'ground', 'point', [x, f('y', 'Yükseklik', 'num', 3), z, col(0xffe6bd), f('power', 'Güç', 'num', 0.8), f('dist', 'Menzil', 'num', 16)], { hint: 'Sekizden fazlası oyunu yavaşlatır.' });

  comp('deco', 'Süs kutusu (çarpışmasız)', 'raw', 'box', [w(1), h(1), d(1), x, f('y', 'Y (orta)', 'num', 0.5), z, f('rx', 'Dönüş X', 'yaw', 0, { opt: 0 }), f('ry', 'Dönüş Y', 'yaw', 0, { opt: 0 }), f('rz', 'Dönüş Z', 'yaw', 0, { opt: 0 }), mat({ l: 'lambert', tex: '', color: 0xb9b7b0 }), f('noHit', 'Mermi geçsin', 'bool', true, { opt: false }), f('flat', 'Gölgesi olmasın', 'bool', false, { opt: false })]);
  T.solid = { id: 'solid', label: 'Görünmez engel', cat: 'raw', shape: 'rect', fields: [x, z, w(2), d(2), y0, h(2), f('roof', 'Radarda gizle', 'bool', false, { opt: false })] };
  comp('mesh', 'Serbest parça', 'raw', 'box', [f('geo', 'Geometri', 'ro', 'BoxGeometry'), f('p', 'Ölçüler', 'json', [1, 1, 1]), f('uv', 'Doku sıklığı', 'num', 0, { opt: 0 }), f('off', 'Kayma', 'json', null, { opt: null }), x, f('y', 'Y', 'num', 0), z, f('rx', 'Dönüş X', 'yaw', 0, { opt: 0 }), f('ry', 'Dönüş Y', 'yaw', 0, { opt: 0 }), f('rz', 'Dönüş Z', 'yaw', 0, { opt: 0 }), f('scale', 'Ölçek', 'json', null, { opt: null }), mat(null), f('noHit', 'Mermi geçsin', 'bool', false, { opt: false }), f('cast', 'Gölge verir', 'bool', false, { opt: false }), f('recv', 'Gölge alır', 'bool', false, { opt: false })], { hidden: true });
  const raw = (id, label, arr, extra) => { T[id] = { id, label, cat: 'raw', shape: 'raw', arr, hidden: true, fields: [f('x0', 'X başı', 'num', 0), f('x1', 'X sonu', 'num', 2), f('zA', 'Z (A ucu)', 'num', 0), f('zB', 'Z (B ucu)', 'num', 4), f('yA', 'Y (A ucu)', 'num', 0), f('yB', 'Y (B ucu)', 'num', 2)].concat(extra || []) }; };
  raw('r_ramp', 'Rampa yüzeyi (görünmez)', 'ramps');
  raw('r_ledge', 'Korkuluk üstü (görünmez)', 'ledgeRamps');
  raw('r_rail', 'Eğik engel (görünmez)', 'rails', [f('h', 'Yükseklik', 'size', 1)]);
  def('climb', 'Tırmanma alanı', 'raw', 'point', 'lego', 'addClimb', [x, z, f('y0', 'Alt (Y)', 'num', 0.15), f('y1', 'Üst (Y)', 'num', 3.2), f('hx', 'Yarı en', 'size', 0.7), f('hz', 'Yarı boy', 'size', 0.75), f('n', 'Baktığı yön', 'sel', 1, { sel: { 1: 'Doğu', '-1': 'Batı' } })]);

  const g = (id, label, cat, shape, fields, o) => { T[id] = Object.assign({ id, label, cat, shape, fields, data: true }, o); };
  const yaw = f('yaw', 'Baktığı yön', 'yaw', 0);
  const siteF = f('site', 'Bölge', 'sel', 'A', { sel: { A: 'A', B: 'B' } }), siteM = f('site', 'Bölge', 'sel', 'A', { sel: { A: 'A', B: 'B', mid: 'Orta' } });
  const look = [x, z, f('lx', 'Baktığı X', 'num', 0), f('lz', 'Baktığı Z', 'num', -5)];
  const pts = f('pts', 'Noktalar', 'pts', []);
  g('base', 'Takım üssü', 'game', 'point', [team, x, z, yaw, f('name', 'Adı', 'text', 'Doğuş')], { hidden: true, hint: 'Her takımın bir üssü olur. Satın alma bölgesi ve radar buna bakar.' });
  g('spawn', 'Doğuş noktası', 'game', 'point', [team, x, z, yaw], { hint: 'Hiç koymazsan oyun üssün arkasına 15 nokta dizer.' });
  g('site', 'Bomba bölgesi', 'game', 'rect', [siteF, x, z, w(8), d(8), f('paint', 'Zemine çiz', 'bool', true)]);
  g('route', 'Bot yolu', 'game', 'path', [team, pts], { hint: 'Tıkla: nokta ekle. Enter ya da çift tık: bitir.' });
  g('label', 'Radar yazısı', 'game', 'point', [f('text', 'Yazı', 'text', 'ORTA'), x, z]);
  g('lane', 'Saldırı hattı (mavi)', 'tactic', 'path', [f('key', 'Kısa ad', 'text', 'hat'), siteF, f('stage', 'Beklenen nokta (0…)', 'int', 1), pts]);
  g('guard', 'Savunma yeri (kırmızı)', 'tactic', 'look', [siteM].concat(look));
  g('peek', 'Erken bakış yeri', 'tactic', 'look', [siteM].concat(look));
  g('plant', 'Bomba kurma noktası', 'tactic', 'point', [siteF, x, z]);
  g('post', 'Kurulunca tutulan yer', 'tactic', 'look', [siteF].concat(look));
  g('nade', 'Girişte atılan bomba', 'tactic', 'point', [siteF, f('kind', 'Tür', 'sel', 'smoke', { sel: { smoke: 'Sis', flash: 'Flaş', he: 'HE' } }), x, z]);
  g('retake', 'İmhaya toplanma yeri', 'tactic', 'point', [siteF, x, z]);

  let seq = 1;
  MapEd.newId = () => 'e' + (seq++);
  MapEd.seqFrom = ents => { ents.forEach(e => { const n = +String(e.id).slice(1); if (n >= seq) seq = n + 1; }); };
  // yeni nesne: ilk değerler + verilenler
  MapEd.make = function (type, o) {
    let t = T[type], pre = null;
    if (t.alias) { pre = t.preset; t = T[t.alias]; }
    const e = { id: MapEd.newId(), t: t.id };
    t.fields.forEach(q => { e[q.k] = q.def && typeof q.def === 'object' ? JSON.parse(JSON.stringify(q.def)) : q.def; });
    return Object.assign(e, pre, o);
  };
  // komutun argümanlarından nesne
  MapEd.fromArgs = function (type, a, conv) {
    const e = { id: MapEd.newId(), t: type };
    T[type].fields.forEach((q, i) => {
      let v = a[i];
      if (v === undefined || v === null) v = 'opt' in q ? q.opt : (q.def && typeof q.def === 'object' ? JSON.parse(JSON.stringify(q.def)) : q.def);
      else if (conv && (q.kind === 'mat')) v = conv(v);
      else if (typeof v === 'number') v = MapEd.r4(v);
      else if (typeof v === 'object') v = JSON.parse(JSON.stringify(v));
      if (q.kind === 'colstr' && typeof v === 'number') v = '#' + v.toString(16).padStart(6, '0');
      if (q.kind === 'color' && typeof v === 'string') v = parseInt(v.slice(1), 16);
      if (q.kind === 'bool') v = !!v;
      e[q.k] = v;
    });
    return e;
  };
  MapEd.r4 = v => { const r = Math.round(v * 1e5) / 1e5; return r === 0 ? 0 : r; };
  MapEd.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
})();
