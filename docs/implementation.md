# Plan implementacji MVP

**E4.0 | 2026-12-09 | 0.1.0 (docelowo) | PARTIAL.**
Zakres: [Issue #1](https://github.com/MatPomGit/app-hypercube/issues/1), Draft PR #2. Poprzedni HEAD: a86e5f56554b364065c13494ac4356da0cd7d678; bazowy scaffold CI dla E2: https://github.com/MatPomGit/app-hypercube/actions/runs/48408003957 (success, exact E2 HEAD, nie Web runtime). Klasa R2 dla zmian implementacji/testów.

## Kolejność
| ID | Produkt | Kryterium |
| --- | --- | --- |
| T01 | Inicjalizacja metadanych i adaptacja testów szablonu | Zgodność manifestu, stanu i CFF, brak zależności testów od nazwy komponentu |
| T02 | Manifest npm, lockfile, TypeScript, Vite i entry HTML w src/web | npm ci, typecheck, build w czystym środowisku; brak CDN |
| T03 | Silnik hipersześcianu i rotacji | Testy n=2..10, ortogonalność i zachowanie norm |
| T04 | Projekcje i testy graniczne | Poprawne wyniki referencyjne, brak NaN/Infinity, jawne błędy |
| T05 | Renderer i UI Explorer | 4D domyślnie, wybór wymiaru, płaszczyzny, prędkość, pauza, reset, projekcja i kamera |
| T06 | Testy przeglądarkowe i CI | Exact HEAD, Chromium/Firefox, izolacja, kontrola sieci i build |
| T07 | Dokumentacja i przegląd | Raport z dowodami, ROADMAP, metadane, review; bez automatycznego wdrożenia |

E4: T03 i T04 zaimplementowane; testy dodane do CI. T02 i T05 pozostają do wykonania (brak lokalnego dostępu do npm); nie zmieniono wyboru technologii. Naprawiono fixture T01 po błędzie CI https://github.com/MatPomGit/app-hypercube/actions/runs/48408558812. T06–T07 pozostają otwarte. T01 wymaga potwierdzenia nowego CI. Zachować pojedynczy Draft PR; żaden etap nie obejmuje danych uczestników ani zmiany ustawień GitHub.

## Macierz testów
- G01: n=2..10, liczba wierzchołków 2^n, krawędzi n·2^(n−1), stopień n, brak duplikatów, Hamming=1.
- G02: rotacje 0°, 90°, 180°, odwrotność i składanie; błąd długości <=1e-9 dla jednostkowych współrzędnych Float64; odrzucanie osi spoza zakresu, NaN, niewłaściwego wymiaru.
- P01: 2D osadzone w 3D; 3D tożsamość; 4D/5D referencyjne projekcje. Osobliwości i nieprawidłowa odległość zgłaszane jawnie. Test 10D dla pełnego dopuszczonego zakresu obrotów.
- U01: start 4D, zmiana na 5D/10D, kontrolki dostępne klawiaturą, pauza, reset, resize. Błąd WebGL2 ma czytelny komunikat. UI odzwierciedla stan; brak nieobsłużonych błędów konsoli.
- U02: zmiana orientacji modyfikuje render; pauza zatrzymuje animację; reset odtwarza pozycję startową; przełączenie projekcji zmienia współrzędne.
- B01: build offline w sensie braku zewnętrznych zależności runtime po pobraniu zasobów; test pod prefiksem /app-hypercube/. Zakaz deklaracji pełnego offline po przeładowaniu bez osobnego dowodu.
- S01: brak zewnętrznych requestów poza zasobami tej samej witryny; brak pomiarów, kont, telemetrii; limit wymiaru i zwalnianie zasobów GPU.
- CI01: zachować scaffold quality, dodać jawny job Web przy rzeczywistym kodzie; minimalne uprawnienia, przypięte akcje, exact HEAD i brak deploymentu.

## DoD i ograniczenia
Kod i testy Web, aktualna dokumentacja, rzeczywiste wyniki z dokładnym SHA, niezależny review. Testy domenowe oczekują na CI; testy przeglądarkowe NOT_RUN. Walidacja psychometryczna i fizyczna chronometria poza MVP. GATE_UNENFORCED / HOLD przed merge; bez rulesetów i ochrony main w preflight. Brak skonfigurowanego kanału bezpieczeństwa. R3: publikacja Pages, ustawienia repo i release wyłącznie po osobnej autoryzacji. Rollback: main pozostaje bez zmian.
