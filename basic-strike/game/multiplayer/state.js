/* BASIC-STRIKE · Çok oyunculu: durum
   Ağ rolü, bağlı konuklar, oda bilgisi, ping ve zaman aşımı değişkenleri. */
'use strict';

var mpRole = null;               // 'host' | 'guest' | null (tek oyunculu)
var mpName = null;
var mpPeer = null, mpHostConn = null, mpConnected = false;
var mpSelfId = null;             // bu istemcinin kalıcı kimliği
var mpHostId = null;             // konukta: ana makinenin kimliği
var mpGuests = {};               // host: cid -> { id, name, team, conn, last, avatar }
var mpAvatars = {};              // bu istemcideki uzak oyuncu avatarları: cid -> NPC
var mpRemote = null;             // uyumluluk: ilk uzak avatar
var mpBotGhosts = {};            // botId -> hayalet bot (sadece konukta)
var mpRosterCache = [];          // konukta son alınan lobi listesi
var mpBalance = false;           // yalnız ana makine değiştirir
var mpStarted = false;           // ağ maçı başladı mı
var mpMatchEntered = false;      // konukta: bu ağ maçına zaten girildi mi (tekrar start'ta sıfırlanmasın)
var mpAssignedTeam = null;       // konukta atanan takım
var mpAllowGuestStart = false;   // start mesajıyla gelen maç başlatma izni
var mpKicked = false;            // kick/ban sonrası otomatik geri dönüşü engelle
var mpBanned = {};               // host: cid -> 1
var mpStateAcc = 0, mpWorldAcc = 0, mpPlayAcc = 0;
var mpPingMs = null;             // konukta: ana makineye gidiş-dönüş (ms)
var mpPingMap = {};              // konukta: cid -> ms (ana makinenin ping tablosu)
var mpPingAcc = 1.2;             // ilk ping kısa sürede gitsin
var mpHostLastSeen = 0;          // konukta: ana makineden son mesaj zamanı
var mpRoomCode = '';             // içinde olunan (ya da bağlanılan) odanın kodu
var mpRoomBusy = '';             // 'open' = oda açılıyor, 'join' = odaya bağlanılıyor
var mpRoomTry = 0;               // her deneme / vazgeçme artırır: yarım kalan eski deneme sonradan oda açmasın
var mpRoomName = '';             // ana makine: lobi adı (isteğe bağlı)
var mpRoomPass = '';             // ana makine: lobi şifresi (boş = şifresiz)
var mpJoinPassVal = '';          // konuk: bağlanırken girilen şifre
var mpRoomNameView = '';         // konuk: ana makineden gelen lobi adı
var mpRoomLockedView = false;    // konuk: lobi şifreli mi
var MP_WAIT_S = 15;              // karşı taraf kopunca kaç saniye dönmesi beklenir
var MP_HOLD_S = 8;               // oda sahibi dönünce oyuncuları toplamak için en çok kaç saniye durulur
var MP_SILENT_MS = 2000;         // maçta bu kadar ses çıkmazsa oda sahibi bekleniyor sayılır
var mpKnown = {};                // host: kopan oyuncuların takımı ve sayıları; dönen kaldığı yerden sürdürür
var mpTickAt = 0;                // son ping turu; büyük boşluk = bu sekme uyumuş

function mpGetClientId() {
  var id = null;
  try { id = localStorage.getItem('dust2-client-id'); } catch (e) {}
  if (!id || id.length < 6) {
    id = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    try { localStorage.setItem('dust2-client-id', id); } catch (e2) {}
  }
  return id;
}

mpSelfId = mpGetClientId();
