# Edebiyat Podcast — özel seri

Parola ile açılan, iki bölümlük bir edebiyat serisi. Videolar sunucuda **AES-256-GCM ile
şifreli** durur; parolan girildiğinde anahtar tarayıcında üretilir ve içerik yalnızca
senin cihazında çözülür. Yani GitHub'da oynatılabilir/izlenebilir bir kopya bulunmaz.

**Adres:** https://obrix-rgb.github.io/edebiyat-podcast/

## Bölümler

| # | Bölüm | Süre | Altyazı | Zaman çizelgesi |
|---|---|---|---|---|
| 1 | Cengiz Dağcı — Gelmediği ülkenin yazarı | 5:50 | Türkçe (96 satır) | 12 başlık |
| 2 | Oğuz Atay — Metinin içinde kaybolmak | 5:16 | yok | 11 başlık |

## Nasıl çalışıyor

```
ziyaretçi -> index.html (kapı: parola kutusu)
              |  parola -> PBKDF2-SHA256 (210.000 tur, sabit tuz) -> AES-256-GCM anahtarı
              |  yanlış parola -> GCM doğrulaması çöker, sayfa açılmaz
              v
        veri/bolum-N.bin  ---- indir + tarayıcıda çöz ----> Blob -> <video>
```

* Sunucudaki `.bin` dosyaları rastgele baytlardır; video imzası (`ftyp`) bile içermez.
* Dosya biçimi: `[1B sürüm][12B IV][şifreli veri + 16B GCM etiketi]`.
* Altyazı varsayılan olarak **kapalıdır**; oynatıcıdan elle açılır.
* Başka bir deyişle: bağlantıyı bilen biri `veri/bolum-1.bin` indirdiğinde hiçbir şey izleyemez.

## Yeni bölüm eklemek

```bash
# 1) şifrele (parola her bölüm için aynı kalmalı, kapı anahtarı buna bağlı)
node tools/sifrele.mjs bolum.mp4 veri/bolum-3.bin 'PAROLA'

# 2) doğrula (beklenen sha256 ile karşılaştırır)
node tools/coz.mjs veri/bolum-3.bin 'PAROLA' <sha256>

# 3) uygulama.js içindeki EPISODES dizisine yeni kaydı ekle (ad, süre, bolumler, afis)
git add -A && git commit -m "yeni bölüm" && git push
```

Kapak karesi: `ffmpeg -ss 24 -i bolum.mp4 -frames:v 1 -q:v 3 poster-3.jpg`
Altyazı (isteğe bağlı, WebVTT): `veri/bolum-3.vtt`

## Sınırlar (dürüstçe)

* Parola istemci tarafında doğrulandığı için **dosya adları ve sayfa yapısı** görünürdür;
  kapının amacı içeriği şifreli tutmak + meraklı bakışı durdurmak, devlet düzeyi gizlilik değil.
* Parola unutulursa video **geri getirilemez** — açık kopyayı kendi USB/telefon arşivinde tut.
* Dosya başına ~80 MB indirme + çözme gerekir; akıllı tahta/gibi zayıf tarayıcılarda
  1. bölüm birkaç saniye sürebilir (ekranda ilerleme çubuğu görünür).

## Telif notu

Anlatı, seslendirme, müzik yatağı, görsel tasarım ve kod bu proje için üretilmiştir.
1. bölümdeki arşiv fotoğrafları üçüncü kişilere aittir ve eğitim amaçlı kullanılmıştır.
Hak sahipliği bildirimi için: https://github.com/Obrix-rgb/edebiyat-podcast/issues
