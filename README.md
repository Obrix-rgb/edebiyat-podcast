# Edebiyat Podcast — Cengiz Dağcı

Cengiz Dağcı'nın hayatını anlatan sesli-görüntülü edebiyat bölümü. Bu depo, videoyu
tarayıcıda oynatan tek sayfalık bir site içerir ve **GitHub Pages** ile ücretsiz yayınlanır.

**Canlı sayfa:** https://obrix-rgb.github.io/edebiyat-podcast/

## İçerik

| Dosya | Açıklama |
|---|---|
| `index.html` | Oynatıcı sayfası (hız kontrolü, altyazı, 10 sn atlama, bölüm zaman çizelgesi, klavye kısayolları) |
| `video.mp4` | 5 dk 50 sn, 1280×720, H.264 + AAC (~77 MB) |
| `altyazi-tr.vtt` | Türkçe altyazı, 96 satır (WebVTT) |
| `poster.jpg` | Oynatıcı kapak karesi |

Site derleme istemeyen düz HTML'dir; `.mp4` Range isteklerini desteklediği için videoda
ileriyi/geriye sarmalama sorunsuz çalışır.

## Yerelde çalıştırma

```bash
git clone https://github.com/Obrix-rgb/edebiyat-podcast.git
cd edebiyat-podcast
python3 -m http.server 8080     # sonra http://localhost:8080
```

`file://` ile açmak yerine küçük bir HTTP sunucusu kullanın; bazı tarayıcılar
`file://` altında `.vtt` altyazı dosyasını güvenlik nedeniyle yükleyemez.

## Notes

- Altyazı, ses kaydından cihaz üstü konuşma tanıma ile çıkarıldı ve elle düzeltildi.
- Anlatı, açık kaynaklar taranarak yazılmış özgün bir metindir.
- Videoda kullanılan fotoğraflar üçüncü kişilere aittir (eğitim amaçlı kullanılmıştır);
  hak sahipliği bir sorun bildirirseniz `issues` üzerinden kaldırılır.
- Yayın: GitHub Pages (ücretsiz, `gh-pages` dalına gerek yok — `main` dalının kökü kullanılıyor).
