/* Edebiyat Podcast — kapı (parola) + tarayıcı içi AES-256-GCM çözme.
   Videolar sunucuda şifreli durur (veri/*.bin); parola olmadan çözülemez. */
var ITER = 210000;
var EPISODES = [
  {
    id: 'bolum-1', ad: 'Cengiz Dağcı', alt: 'Gelmediği ülkenin yazarı',
    aciklama: 'Kırım’da doğdu, Londra’da öldü; Türkiye’ye hiç gelmedi ama Türkçe yazdı.',
    sure: 350, bin: 'veri/bolum-1.bin', afis: 'poster.jpg', altyazi: 'veri/bolum-1.vtt',
    bolumler: [
      [0, 'Giriş: gelmediği ülkenin yazarı'],
      [22.2, '1919 — Gurzuf’da doğuş, Kızıltaş çocukluğu'],
      [41.5, '1931 — Tutuklama, kollektivizasyon, Akmescid'],
      [64.5, 'Öğrencilik, ilk çeviriler, Bahçesaray'],
      [104.7, 'Savaş: esir kampları, Türkistan Lejyonu'],
      [130.4, 'Savrulma: Polonya, Berlin, İtalya, Londra'],
      [170.3, 'Asıl mesele: yazmak ve Türkçe kararı'],
      [195.0, 'Kitaplar: Korkunç Yıllar’dan Üşüyen Sokak’a'],
      [244.6, '18 Mayıs 1944 — sürgün ve edebiyatı'],
      [283.0, 'Etkisi: Kırım’ı ondan öğrendik'],
      [298.1, '2011 — ölümü ve doğduğu köye dönüş'],
      [318.6, 'Kapanış: vefa borcu — okumak']
    ]
  },
  {
    id: 'bolum-2', ad: 'Oğuz Atay', alt: 'Metinin içinde kaybolmak',
    aciklama: 'Mühendislikten edebiyata: Tutunamayanlar ve bir “tehlikeli oyun”.',
    sure: 316, bin: 'veri/bolum-2.bin', afis: 'poster-2.jpg', altyazi: null,
    bolumler: [
      [0, 'Giriş: Oğuz Atay’a bakmak'],
      [20, 'Mühendislikten edebî mirasa'],
      [60, 'Devletçi bir ailenin çocuğu'],
      [100, '1977 — erken kayıp'],
      [140, 'Postmodernizmin en büyük mimarı'],
      [160, 'Uyum sağlayamayanlar'],
      [180, 'Okuru metnin içine çeken oyun kurucu'],
      [200, 'Selim Işık’ın izinde'],
      [220, 'Tehlikeli Oyunlar'],
      [240, 'Bir Bilim Adamının Romanı'],
      [280, 'Kapanış: “Ben buradayım sevgili okuyucum…”']
    ]
  }
];

var globalThis_ = (typeof globalThis !== 'undefined') ? globalThis : window;
var cur = null, blobUrl = null, aktifBolum = -1;
/* Parola doğrulama pulu: doğru parola ile üretilen anahtar çözebilir, yanlış parola GCM'de patlar. */
var PROBE = 'kmytm8pziJVWPtvO79tLownPz6ENwamqIUQjV6fZRuZZLrGlUB4USgAfWXDVMsrlAqD9vXa6';

function $(i) { return document.getElementById(i); }
function h(m, s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
function durum(t, yuzde) {
  var d = $('durum'); if (!d) return;
  d.textContent = t;
  var b = $('yol'); if (b) b.style.width = (yuzde == null ? -1 : Math.round(yuzde * 100)) + '%';
  if (yuzde == null) { d.classList.add('belirsiz'); } else { d.classList.remove('belirsiz'); }
}
function bayt(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB'; }

/* ---------- şifre katmanı ---------- */
async function anahtarTuret(parola, tuz) {
  var base = await crypto.subtle.importKey('raw', new TextEncoder().encode(parola), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: tuz, iterations: ITER, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
}

var TUZ = new Uint8Array([111, 98, 114, 105, 122, 45, 107, 97, 112, 45, 116, 117, 122, 45, 49, 57]); /* "obrix-kap-tuz-19" */

async function indirCoz(episode, yuzdeGuncelle) {
  var res = await fetch(episode.bin);
  if (!res.ok) throw new Error('dosya indirilemedi (HTTP ' + res.status + ')');
  var toplam = +(res.headers.get('content-length') || episode.sure * 230000);
  var parcalar = [], gelen = 0, okuyucu = res.body.getReader();
  for (;;) {
    var p = await okuyucu.read();
    if (p.done) break;
    parcalar.push(p.value); gelen += p.value.length;
    yuzdeGuncelle(gelen / toplam, 'indiriliyor ' + bayt(gelen) + ' / ' + bayt(toplam));
  }
  var birlesik = new Uint8Array(gelen), kayan = 0;
  for (var i = 0; i < parcalar.length; i++) { birlesik.set(parcalar[i], kayan); kayan += parcalar[i].length; }
  if (birlesik.length < 14 || birlesik[0] !== 1) throw new Error('dosya biçimi tanınmadı');
  var iv = birlesik.subarray(1, 13), gizli = birlesik.subarray(13);
  var anahtar = globalThis_.kKey || await anahtarTuret(globalThis_.__parola, TUZ);
  yuzdeGuncelle(1, 'çözülüyor…');
  var duz = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, anahtar, gizli));
  if (!globalThis_.kKey) globalThis_.kKey = anahtar;
  return new Blob([duz], { type: 'video/mp4' });
}

/* ---------- kapı ---------- */
async function kilitAc(parola) {
  var d = $('hata'); d.textContent = '';
  if (!parola) { d.textContent = 'Parola boş olamaz.'; return; }
  var dugmeler = document.querySelectorAll('#kapi button, #kapi input');
  for (var i = 0; i < dugmeler.length; i++) dugmeler[i].disabled = true;
  durum2('anahtar üretiliyor…');
  try {
    var anahtar = await anahtarTuret(parola, TUZ);   /* tuz sabit: tek anahtar tüm bölümleri çözer */
    var ham = atob(PROBE), p = new Uint8Array(ham.length);
    for (var q = 0; q < ham.length; q++) p[q] = ham.charCodeAt(q);
    await crypto.subtle.decrypt({ name: 'AES-GCM', iv: p.subarray(0, 12) }, anahtar, p.subarray(12));
    globalThis_.kKey = anahtar; globalThis_.__parola = parola;
    try { sessionStorage.setItem('ep.v1', JSON.stringify({ t: Date.now() })); } catch (e) { }
    $('kapi').classList.add('kapali');
    document.body.classList.remove('kilitli');
    durum('', 0);
    yukle(EPISODES[0]);
  } catch (e) {
    durum2('');
    d.textContent = 'Parola kabul edilmedi — tekrar dene.';
    $('parola').select();
  }
  for (var j = 0; j < dugmeler.length; j++) dugmeler[j].disabled = false;
}
function durum2(m) { var e = $('kapidurum'); if (e) e.textContent = m || ''; }

function kilitle() {
  try { sessionStorage.removeItem('ep.v1'); } catch (e) { }
  globalThis_.kKey = null; globalThis_.__parola = '';
  if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
  location.reload();
}

/* ---------- oynatıcı ---------- */
function bolumleriCiz(ep) {
  var box = $('bolumler'); box.innerHTML = '';
  ep.bolumler.forEach(function (b) {
    var t = document.createElement('button');
    t.className = 'ch'; t.innerHTML = '<span class="t">' + h(0, b[0]) + '</span><span class="n">' + b[1] + '</span>';
    t.onclick = function () { var v = $('v'); v.currentTime = b[0] + 0.05; v.play(); };
    box.appendChild(t);
  });
}
function oynaticiKur(ep) {
  var v = $('v'), cc = $('cc');
  if (v.querySelectorAll) { [].slice.call(v.querySelectorAll('track')).forEach(function (t) { v.removeChild(t); }); }
  if (ep.altyazi) {
    var tr = document.createElement('track');
    tr.kind = 'subtitles'; tr.srclang = 'tr'; tr.label = 'Türkçe'; tr.src = ep.altyazi;
    v.appendChild(tr);
    tr.addEventListener('load', function () {
      tr.track.mode = 'hidden';            /* altyazı açık gelmez, kendin açarsın */
      cc.disabled = false; cc.classList.remove('on'); cc.textContent = '💬 Altyazı kapalı';
    });
  } else {
    cc.disabled = true; cc.classList.remove('on'); cc.textContent = '💬 Altyazı yok';
  }
  bolumleriCiz(ep);
}
function simdliler() {
  var v = $('v');
  $('zaman').textContent = h(0, v.currentTime) + ' / ' + h(0, v.duration || cur.sure);
  var ep = cur, cur2 = -1;
  for (var i = 0; i < ep.bolumler.length; i++) if (v.currentTime + 0.15 >= ep.bolumler[i][0]) cur2 = i;
  if (cur2 !== aktifBolum) {
    aktifBolum = cur2;
    var cs = $('bolumler').children;
    for (var k = 0; k < cs.length; k++) cs[k].classList.toggle('aktif', k === cur2);
  }
  $('oynat').textContent = v.paused ? '▶ Oynat' : '❚❚ Duraklat';
}
async function yukle(ep) {
  cur = ep; aktifBolum = -1;
  document.querySelectorAll('.bolumKart').forEach(function (b) { b.classList.toggle('secili', b.dataset.id === ep.id); });
  oynaticiKur(ep);
  $('v').poster = ep.afis;
  var eski = blobUrl;
  try {
    durum('şifreli dosya alınıyor…', 0);
    var blob = await indirCoz(ep, function (o, m) { durum(m + ' · ', o * 0.94); });
    blobUrl = URL.createObjectURL(blob);
    durum('', 1);
    var v = $('v'); v.src = blobUrl; v.playbackRate = +$('hiz').value;
    v.addEventListener('loadedmetadata', function () { durum('', null); }, { once: true });
    v.play().catch(function () { });
    if (eski) URL.revokeObjectURL(eski);
  } catch (e) {
    durum('açılamadı: ' + (e && e.message ? e.message : e), null);
    if (eski) URL.revokeObjectURL(eski);
  }
}

/* ---------- kurulum ---------- */
function kartlariCiz() {
  var box = $('karti');
  EPISODES.forEach(function (ep) {
    var b = document.createElement('button');
    b.className = 'bolumKart'; b.dataset.id = ep.id;
    b.innerHTML = '<img src="' + ep.afis + '" alt=""><span class="u"><b>' + ep.ad + '</b>' +
      '<i>' + ep.alt + '</i><em>' + h(0, ep.sure) + ' · ' + ep.bolumler.length + ' bölüm' +
      (ep.altyazi ? ' · altyazı' : '') + '</em></span>';
    b.onclick = function () { if (cur && cur.id === ep.id) { $('v').play(); } else { yukle(ep); } };
    box.appendChild(b);
  });
}

globalThis_.__parola = '';
document.addEventListener('DOMContentLoaded', function () {
  if (!window.crypto || !crypto.subtle || !window.TextEncoder) {
    durum2('Bu tarayıcı şifre çözümünü desteklemiyor (güncel Chrome/Firefox/Edge gerekir).');
    $('parola').disabled = true; $('giris').disabled = true; return;
  }
  kartlariCiz();
  var v = $('v');
  v.addEventListener('timeupdate', simdliler);
  v.addEventListener('play', simdliler); v.addEventListener('pause', simdliler);
  v.addEventListener('loadedmetadata', simdliler);
  v.addEventListener('ended', function () { $('oynat').textContent = '▶ Baştan'; });
  $('oynat').onclick = function () { v.paused ? v.play() : v.pause(); };
  [].forEach.call(document.querySelectorAll('[data-atla]'), function (b) {
    b.onclick = function () { v.currentTime = Math.max(0, Math.min((v.duration || cur.sure), v.currentTime + +b.dataset.atla)); };
  });
  $('hiz').onchange = function () { v.playbackRate = +$('hiz').value; };
  var cc = $('cc');
  $('cc').onclick = function () {
    var t = v.textTracks[0]; if (!t || cc.disabled) return;
    t.mode = (t.mode === 'showing') ? 'hidden' : 'showing';
    cc.classList.toggle('on', t.mode === 'showing');          /* altın vurgu = altyazı AÇIK */
    cc.textContent = t.mode === 'showing' ? '💬 Altyazı açık' : '💬 Altyazı kapalı';
  };
  $('tam').onclick = function () {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (v.requestFullscreen) v.requestFullscreen();
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
  };
  $('indir').onclick = function () {
    if (!blobUrl) return;
    var a = document.createElement('a'); a.href = blobUrl;
    a.download = (cur ? cur.id : 'bolum') + '.mp4'; a.click();
  };
  $('kilitle').onclick = kilitle;
  $('giris').onclick = function () { kilitAc($('parola').value); };
  $('parola').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { kilitAc($('parola').value); }
  });
  document.addEventListener('keydown', function (e) {
    if (document.body.classList.contains('kilitli')) return;
    if (/input|select|textarea/i.test(e.target.tagName)) return;
    if (e.code === 'Space') { e.preventDefault(); v.paused ? v.play() : v.pause(); }
    else if (e.key === 'ArrowRight') { v.currentTime += 10; }
    else if (e.key === 'ArrowLeft') { v.currentTime -= 10; }
    else if (e.key === 'c' || e.key === 'C') { $('cc').click(); }
    else if (e.key === 'f' || e.key === 'F') { $('tam').click(); }
  });
  $('parola').focus();
});
