# Hypercube Explorer: architektura

**Projekt 1.0.0 | 2026-12-09 | E4.0 | PARTIAL.** Stan kodu: zaimplementowany silnik domenowy; renderer i UI planowane. Baza: 7451d95cb972640612d29d27ed389af634c252ab. Zakres: [Issue #1](https://github.com/MatPomGit/app-hypercube/issues/1). Aplikacja webowa do eksploracji geometrii nD i w kolejnych wydaniach do badań poznania przestrzennego.

## Granice systemu
Przeglądarka pobiera statyczny pakiet HTML/CSS/JS. Obliczenia i interakcja zachodzą lokalnie. Brak planowanego backendu, kont i telemetrii. Eksperymenty w przyszłości zapisują dane wyłącznie lokalnie; nie kierują ich do GitHub Pages. Repozytorium posiada kod aplikacji i publiczne kontrakty; odrębne repozytoria badawcze przypinają wersję lub SHA. Nie kopiujemy bibliotek ani implementacji do projektów badawczych.

## Docelowe moduły
```text
UI Explorer -> geometry nD -> rotation nD -> projection 3D -> renderer
UI Lab (później) -> protocol + trial engine -> ten sam pipeline
trial engine -> local persistence -> versioned export
```
Zależności jednokierunkowe: geometria i projekcja nie importują DOM, Three.js ani zegara. Renderer konsumuje zweryfikowane współrzędne 3D, nie zmienia struktury nD. Warstwa UI posiada stan interakcji. Lab używa tego samego silnika, lecz własnego zamrożonego stanu sesji; ustawienia Explorer nie modyfikują prób.

TypeScript, Three.js, Vite bez frameworka UI; WebGL2; wersje i lockfile zostaną ustalone przy implementacji. Testy TypeScript i przeglądarkowe, istniejące walidatory Python pozostają obowiązkowe. Kod w src/web/, testy w tests/. Nie dodajemy zależności, backendu ani abstrakcji przed ich wykorzystaniem.

## Zakres MVP 0.1.0
Hipersześciany 2–10D, start 4D, projekcja ortogonalna/perspektywiczna, wybrane płaszczyzny rotacji, animacja, pauza, reset, kamera i czytelne statystyki. Przy błędzie WebGL wyświetlić komunikat. Pierwsze wydanie nie zbiera danych uczestników i nie zawiera eksperymentu.

## Szczegóły
- [Komponenty](docs/architecture/components.md)
- [Przepływ danych](docs/architecture/data-flow.md)
- [Wdrożenie](docs/architecture/deployment.md)
- [Kontrakty](docs/contracts.md)
- [Specyfikacja eksperymentu](docs/mental-rotation.md)
- [Model zagrożeń](docs/security/threat-model.md)
- [Runbook](docs/runbook.md)

Moduły geometrii, rotacji i projekcji mają testy jednostkowe; wynik exact HEAD pozostaje do odczytu. Renderer i Lab pozostają planowane. Publikacja i zmiany ustawień GitHub wymagają odrębnej autoryzacji.
