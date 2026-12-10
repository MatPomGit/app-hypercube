# Plan implementacji MVP

**E5.0 | 2026-12-09 | 0.1.0 (docelowo) | IMPLEMENTED / NOT_VERIFIED.** [Issue #1](https://github.com/MatPomGit/app-hypercube/issues/1), Draft PR #2. R2. Poprzednie CI exact HEAD 61a821a74355cb3b1cb2b9797f43706d34cb6bf6: https://github.com/MatPomGit/app-hypercube/actions/runs/48409170922 (93 Python + 30 Node PASS; nie dowód dla obecnego HEAD).

| ID | Produkt | Stan |
| --- | --- | --- |
| T01 | Metadane, testy szablonu | Zaimplementowano; wcześniejsze CI PASS |
| T02 | Statyczny entry HTML, ES modules, CSS bez npm | Zaimplementowano; zmiana stosu ADR-0004 |
| T03 | Silnik hipersześcianu i rotacji | Zaimplementowano, migracja TS do JS |
| T04 | Projekcje i testy graniczne | Zaimplementowano, migracja TS do JS |
| T05 | Canvas, kamera i UI Explorer | Zaimplementowano |
| T06 | Testy i CI | Chrome/Firefox PASS na poprzednim HEAD; nowy statyczny pakiet i regresja oczekują na CI |
| T07 | Dokumentacja, niezależny review | Dokumentacja zaktualizowana; review NOT_RUN |

## Macierz
G01: liczebności i topologia n=2..10. G02: rotacje, norma/długości, ortogonalność, odrzucanie błędnych parametrów. P01: referencyjne projekcje, osobliwości i 10D. R01: kamera i ograniczenie promienia. U01: start 4D, 5D/10D, 45 płaszczyzn w 10D, jawny status, reset i klawiatura. U02: porównanie obrazu Canvas po zmianie kąta/projekcji, przełączenie play/pause. B01: rzeczywisty HTTP pod /app-hypercube/; pełny audyt artefaktu Pages oddzielnie. S01: CSP, brak zewnętrznych zależności; kontrola sieci i degradacji Canvas w E5. CI01: exact HEAD, brak deploymentu. E5: test rzeczywistego postępu animacji i pauzy, resize, klawiatury, zasobów same-origin oraz jawnego braku Canvas. Smoke nie mierzy dokładności ekspozycji. Poprzedni E4 HEAD 97bc3a709c5f3e78e643ef3d3170c5970bbae96c: 93 Python i 32 Node PASS, browser smoke FAIL przed startem z powodu sandboxa Chromium (https://github.com/MatPomGit/app-hypercube/actions/runs/48410694732). Preferencja systemowego Chrome i raport loopback, bez wyłączenia sandboxa. Nowy HEAD oczekuje na CI.

## DoD
Walidacja exact HEAD, niezależna recenzja i właściwa zgoda. Brak pomiarów uczestników. Kanał bezpieczeństwa zalecany; brak dodatkowych bramek administracyjnych dla publikacji Pages zgodnie z decyzją właściciela. R3: publikacja, ustawienia repo i release wyłącznie po osobnej autoryzacji.

## Dowód E5
HEAD d9c6b23ea063d41fe239bc889cdc56f68d132367: https://github.com/MatPomGit/app-hypercube/actions/runs/48411394890. 93 testy Python, 33 Node, Chrome 158.0.8127.88 i Firefox 161.0 PASS. Walidatory scaffold i Pages PASS. Weryfikacja pakietu kandydującego build/web na nowym HEAD oczekuje. Nie zmieniono polityki witryny ani ustawień publikacji.
