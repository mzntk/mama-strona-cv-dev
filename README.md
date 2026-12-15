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

## Kierunek wizualny

- **Typografia:** Poltawski Nowy (cyfrowa wersja Antykwy Półtawskiego, kroju projektowanego z myślą o polszczyźnie) w nagłówkach + Schibsted Grotesk w tekście.
- **Kolor:** papier podbarwiony szałwią, zielona czerń jak farba drukarska, szałwia jako płaska płaszczyzna (oś kariery), róż tylko na przyciskach i stanie aktywnym.
- **Element charakterystyczny:** oś kariery 2007–2026 zbudowana z prawdziwych dat.
- **Celowo pominięte** (typowe znaczniki stron generowanych przez AI): wersalikowe etykiety nad nagłówkami, separatory „·”, strzałki „→” w linkach, numeracja 01/02/03, karty z cieniem, plamy i gradienty w tle, animacja „fade-up” przy każdej sekcji.

## Kolory i kontrast (WCAG 2.2 AA, sprawdzone)

| Para | Light | Dark |
|---|---|---|
| tekst / tło | 14.8 | 15.2 |
| tekst pomocniczy / tło | 6.9 | 8.8 |
| szałwia / tło | 6.7 | 9.3 |
| róż (akcent) / tło | 5.5 | 8.0 |
| tekst na przycisku z akcentem | 5.9 | 8.0 |
| tekst na płaszczyźnie szałwii | 7.3 | 10.1 |

`--border` służy tylko do dekoracji; obrysy kontrolek mają `--ui-line`.

## Animacje

- Ruch jest tylko w jednym momencie przy ładowaniu (wejście imienia, odsłonięcie portretu) i przy rysowaniu osi kariery. Poza tym reagują jedynie elementy, z których korzysta użytkownik.
- Ustawienie systemu „ogranicz ruch” albo przycisk „Bez animacji” w stopce wyłącza cały ruch.
- Bez JS treść jest w pełni widoczna, a nawigacja działa.
