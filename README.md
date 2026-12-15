# Karina Zontek — strona-CV

Czysty HTML + CSS + vanilla JS, bez frameworków i bez build stepu. Hosting: GitHub Pages.

## Struktura

```
index.html            strona główna
o-mnie.html           profil, wartości, wykształcenie, umiejętności, języki, kursy
doswiadczenie.html    stanowiska z filtrem, szkolenia i wystąpienia, galeria
kontakt.html          telefon, e-mail, LinkedIn, Instagram, CV
404.html              strona błędu (działa pod dowolnym adresem)
favicon.svg
assets/css/tokens.css kolory, typografia, odstępy, ruch (light + dark)
assets/css/main.css   wspólne style
assets/js/main.js     wspólny skrypt (motyw, menu, animacje, filtry, kopiowanie)
assets/data/kursy.json lista kursów (strona O mnie)
sitemap.xml, robots.txt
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
| CV | `assets/cv/Karina-Zontek-CV.pdf` | gotowe; źródło w `assets/cv/zrodlo/` |
| Kursy | `assets/data/kursy.json` | na razie 3 wpisy-szablony; patrz niżej |

Warianty zdjęć (z dowolnego zdjęcia źródłowego, ImageMagick):

```bash
convert portret.jpg -resize 800x1000^ -gravity center -extent 800x1000 -quality 82 portret.jpg
for w in 480 800; do
  convert portret.jpg -resize ${w}x portret-$w.webp
  convert portret.jpg -resize ${w}x portret-$w.avif
done
convert portret.jpg -resize 480x portret-480.jpg
```

## CV w PDF

`assets/cv/Karina-Zontek-CV.pdf` powstaje z `assets/cv/zrodlo/cv.html` (te same kolory i czcionki co strona). Po zmianie treści w `cv.html` wygeneruj PDF ponownie:

```bash
cd assets/cv/zrodlo && node render.js   # wymaga Node.js i pakietu playwright
```

## Kursy (`assets/data/kursy.json`)

Każdy kurs to jeden wpis:

```json
{ "nazwa": "Nazwa kursu", "organizator": "Organizator", "rok": 2025, "kategoria": "Komunikacja" }
```

Kategorie: Biznes i sprzedaż, Komunikacja, Narzędzia cyfrowe, Kosmetologia, Zdrowie i naturoterapia, Inne. Strona sama sortuje kursy od najnowszych, buduje filtr z kategorii, które występują w pliku, i liczy kursy. Plik wczytuje się tylko z serwera (GitHub Pages); po otwarciu strony z dysku albo bez JS widać listę zapisaną w `o-mnie.html`.

## Adres strony (BASE_URL)

Linki wewnętrzne są względne. Pełny adres występuje tylko tam, gdzie wymaga go standard: `canonical`, `og:url`, `og:image`, `twitter:image` i JSON-LD w `<head>` każdej podstrony (później też w `sitemap.xml` i `robots.txt`).

Obecnie: `https://mzntk.github.io/mama-strona-cv-dev/`

Przy przejściu na własną domenę: znajdź i zamień ten adres na `https://[DOMENA]/` we wszystkich plikach i dodaj plik `CNAME` z nazwą domeny. Strona 404 sama wykrywa, czy działa pod github.io, czy pod własną domeną.

## Kierunek wizualny

- **Typografia:** Poltawski Nowy (cyfrowa wersja Antykwy Półtawskiego, kroju projektowanego z myślą o polszczyźnie) w nagłówkach + Schibsted Grotesk w tekście.
- **Kolor:** papier podbarwiony szałwią, zielona czerń jak farba drukarska, szałwia jako płaska płaszczyzna (oś kariery), róż tylko na przyciskach i stanie aktywnym.
- **Element charakterystyczny:** oś kariery 2007–2026 zbudowana z prawdziwych dat.
- **Celowo pominięte** (typowe znaczniki stron generowanych przez AI): wersalikowe etykiety nad nagłówkami, separatory „·”, strzałki „→” w linkach, numeracja 01/02/03, plamy i gradienty w tle.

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

- **Wejście strony:** imię i tytuły podstron wysuwają się spod krawędzi, portret i zdjęcia odsłaniają się od dołu, role w hero zmieniają się co 3 s (dwa pełne cykle, pauza po najechaniu).
- **Przewijanie:** nagłówki wysuwają się spod krawędzi, treść pojawia się po kolei, paski osi kariery rosną od lewej, liczby w kaflach liczą się od zera, linia osi na stronie Doświadczenie wypełnia się w tempie przewijania, karty stanowisk nakładają się na siebie (od tabletu wzwyż).
- **Wstęga kompetencji** na stronie głównej przesuwa się w pętli; zatrzymuje się po najechaniu i przyciskiem pauzy.
- **Kursor (tylko mysz):** magnetyczne przyciski, karty unoszą się po najechaniu, podkreślenia linków rysują się od lewej, lekka paralaksa portretu, ślad zdjęć ze szkoleń za kursorem (Doświadczenie, desktop).
- **Telefon:** galeria szkoleń przewija się sama co 3,5 s; dotknięcie albo przycisk pauzy ją zatrzymuje.
- **Inne:** przejścia między podstronami, koło przy zmianie motywu, animacja „Skopiowano”, menu mobilne z wjeżdżającymi linkami.
- Ustawienie systemu „ogranicz ruch” albo przycisk „Bez animacji” w stopce wyłącza cały ruch. Bez JS treść jest w pełni widoczna, a nawigacja działa.
