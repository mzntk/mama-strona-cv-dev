# Karina Zontek — strona-CV

Czysty HTML + CSS + vanilla JS, bez frameworków i bez build stepu. Hosting: GitHub Pages.

## Struktura

```
index.html            strona główna (gotowa)
o-mnie.html           — następny krok
doswiadczenie.html    — następny krok
kontakt.html          — następny krok
404.html              strona błędu (działa pod dowolnym adresem)
favicon.svg
assets/css/tokens.css kolory, typografia, odstępy, ruch (light + dark)
assets/css/main.css   wspólne style
assets/js/main.js     wspólny skrypt (motyw, menu, animacje, kopiowanie)
assets/img/           zdjęcia (na razie placeholdery)
assets/cv/            Karina-Zontek-CV.pdf (na razie placeholder)
```

## [DO UZUPEŁNIENIA]

| Co | Plik | Uwagi |
|---|---|---|
| Portret | `assets/img/portret.jpg` (800×1000, 4:5) | + warianty `portret-480.jpg/.webp/.avif`, `portret-800.webp/.avif` |
| Zdjęcia z pracy | `praca-01.jpg`, `praca-02.jpg` (1200×800) | + warianty `-600` / `-1200` |
| Zdjęcia ze szkoleń | `szkolenie-01.jpg` … `szkolenie-15.jpg` (1200×900) | + krótki opis każdego zdjęcia do tekstu alt |
| Obraz do udostępnień | `assets/img/og-image.jpg` (1200×630) | |
| CV | `assets/cv/Karina-Zontek-CV.pdf` | |
| Kursy | `assets/data/kursy.json` | następny krok |

Warianty zdjęć (z dowolnego zdjęcia źródłowego, ImageMagick):

```bash
convert portret.jpg -resize 800x1000^ -gravity center -extent 800x1000 -quality 82 portret.jpg
for w in 480 800; do
  convert portret.jpg -resize ${w}x portret-$w.webp
  convert portret.jpg -resize ${w}x portret-$w.avif
done
convert portret.jpg -resize 480x portret-480.jpg
```

## Adres strony (BASE_URL)

Linki wewnętrzne są względne. Pełny adres występuje tylko tam, gdzie wymaga go standard: `canonical`, `og:url`, `og:image`, `twitter:image` i JSON-LD w `<head>` każdej podstrony (później też w `sitemap.xml` i `robots.txt`).

Obecnie: `https://mzntk.github.io/mama-strona-cv-dev/`

Przy przejściu na własną domenę: znajdź i zamień ten adres na `https://[DOMENA]/` we wszystkich plikach i dodaj plik `CNAME` z nazwą domeny. Strona 404 sama wykrywa, czy działa pod github.io, czy pod własną domeną.

## Kolory i kontrast (WCAG 2.2 AA, sprawdzone)

| Para | Light | Dark |
|---|---|---|
| tekst / tło | 14.1 | 15.0 |
| tekst pomocniczy / tło | 6.4 | 8.3 |
| szałwia / tło | 6.1 | 8.9 |
| róż (akcent) / tło | 5.5 | 7.9 |
| tekst na przycisku z akcentem | 5.8 | 7.9 |

Zasady:
- `--border` służy tylko do dekoracji.
- Obrysy kontrolek mają `--ui-line` (≥5:1).
- Róż nie jest używany jako tekst na tle `--brand-soft` (w light mode 4.46).

## Animacje

- Ustawienie systemu „ogranicz ruch” albo przycisk „Wyłącz animacje” w stopce wyłącza cały ruch.
- Efekty kursora działają tylko przy myszy.
- Bez JS treść jest w pełni widoczna, a nawigacja działa.
