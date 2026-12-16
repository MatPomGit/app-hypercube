# ROADMAP

**Plan 1.5.1 | 2026-12-16.** Hypercube Explorer. Zadania: [Issue #1](https://github.com/MatPomGit/app-hypercube/issues/1); wydania: Milestones. SemVer niezależny od M0–M7. Zaznacz [x] wyłącznie po zweryfikowaniu kryterium, dodając ` | evidence: https://github.com/OWNER/REPO/pull/123` (również issue, commit lub actions/runs). Sam link nie dowodzi wykonania. Raport: `python scripts/roadmap_progress.py`. MVP Explorer scalony w PR #3; kandydat 47a1d85 przeszedł CI 48418994955. Po E7 pozostała kwalifikacja preflight, animacji i metadanych; nowy HEAD wymaga testów, niezależnej recenzji i odrębnych decyzji R3.

## M0 Koncepcja
- [x] M0.1 Uzgodniono cel, odbiorców i zakres | evidence: https://github.com/MatPomGit/app-hypercube/issues/1
- [x] M0.2 Uzgodniono kryteria akceptacji MVP | evidence: https://github.com/MatPomGit/app-hypercube/issues/1

## M1 Architektura
- [x] M1.1 Walidacja struktury przechodzi | evidence: https://github.com/MatPomGit/app-hypercube/actions/runs/48413693338
- [x] M1.2 Wskazano istniejące interfejsy, właściciela kontraktu oraz piny zależności LIB, jeśli są używane | evidence: https://github.com/MatPomGit/app-hypercube/pull/2

## M2 MVP
- [x] M2.1 Działa Explorer 2D–8D z rotacją i projekcją | evidence: https://github.com/MatPomGit/app-hypercube/actions/runs/49678832701
- [x] M2.2 Smoke rzeczywistego MVP przechodzi w Chromium i Firefox | evidence: https://github.com/MatPomGit/app-hypercube/actions/runs/48413693338

## M3 Implementacja
- [ ] M3.1 Zaimplementowano MR01 3D i później 4D/5D zgodnie z wersjonowanym kontraktem
- [ ] M3.2 Testy jednostkowe, przypadki brzegowe i replay sesji przechodzą

## M4 Walidacja
- [ ] M4.1 Zweryfikowano geometrię, bodźce, chronometrię i przepływ danych; dowody syntetyczne i rzeczywiste oddzielnie
- [ ] M4.2 Zweryfikowano bezpieczeństwo, licencje i zależności

## M5 Użyteczność
- [ ] M5.1 Czysty build, uruchomienie i przykład działają; trening oddzielony od testu
- [ ] M5.2 Dokumentacja odpowiada rzeczywistemu interfejsowi i eksportowi

## M6 Stabilizacja
- [ ] M6.1 Zweryfikowano kontrakt, SemVer i reprodukowalność
- [ ] M6.2 Bramki wydania oraz niezależny review zakończone

## M7 Wydanie stabilne
- [ ] M7.1 Autoryzowane stabilne wydanie z identyfikowalnym artefaktem jest dostępne
- [ ] M7.2 Odbiorca odtwarza główny scenariusz z przypiętego artefaktu

## Kolejność zakresów
Dotychczasowe etapy: Explorer 0.1.0, wizualizacja nD i prototyp wzroku 0.2.x. Kandydat 0.3.0 rozwija geometrię 2D–8D; nie zawiera generatora bodźców. Dalsza kolejność: generator bodźców, MR01 3D, rozszerzenie MR01 na 4D/5D, trening, analiza i eksport (podstawowy eksport już wymagany przy MR01). Publikacja Pages jest odrębna od scalania, a badania z udziałem uczestników wymagają uprzednich zgód.

Warunki wydania Explorer 0.1.0: [HC-01–HC-06](https://github.com/MatPomGit/app-hypercube/issues/1#issuecomment-7567230499). Stan dowodów w PR, bez oznaczania planu Lab jako wykonanego.

## Rozszerzenie Explorer 0.2.0
V01/V02/V05: siatka, legenda, cieniowane ściany i komórki; pierwsza iteracja, CI main 48550696488 PASS. W 0.3.0 dodano środkowe przekroje kul (V03 w tym zakresie); multi-view (V04) pozostaje planowane. V06/V07: regresja i kwalifikacja po pełnej implementacji. Szczegóły: [E3](https://github.com/MatPomGit/app-hypercube/issues/1#issuecomment-7568719817).

## Gaze demonstrator (candidate)
G01 local opt-in camera/ROI, G02 calibration and held-out validation, G03 point/density/trajectory and bounded JSON export: implemented; browser regressions use synthetic camera frames, physical gaze accuracy remains unverified. G04 automatic landmark-based gaze, G05 hardware/Tobii and lib-eye mapping, G06 research validation and MR01 AOI: planned. No participant collection.

## Stabilizacja 0.2.1 po E7
HC-G01 zachowanie snapshotu po zmianie geometrii, HC-G02 watchdog braku klatek, HC-G03 pokrycie i limit kalibracji oraz regresja cyklu kamery: implementacja w jednym PR, exact HEAD CI oczekuje. HC-P01: właściciel 2026-12-10 wycofał dodatkowe wymagania administracyjne dla publikacji; implementacja uproszczenia oczekuje CI. Zachowano techniczny przegląd i dowód publikacji. [Audyt](https://github.com/MatPomGit/app-hypercube/pull/7#issuecomment-7586909647).
