# ROADMAP

**Plan 1.2.0 | 2026-12-09.** Hypercube Explorer. Zadania: [Issue #1](https://github.com/MatPomGit/app-hypercube/issues/1); wydania: Milestones. SemVer niezależny od M0–M7. Zaznacz [x] wyłącznie po zweryfikowaniu kryterium, dodając ` | evidence: https://github.com/OWNER/REPO/pull/123` (również issue, commit lub actions/runs). Sam link nie dowodzi wykonania. Raport: `python scripts/roadmap_progress.py`. Stan scaffold.

## M0 Koncepcja
- [ ] M0.1 Uzgodniono cel, odbiorców i zakres
- [ ] M0.2 Uzgodniono kryteria akceptacji MVP

## M1 Architektura
- [ ] M1.1 Walidacja struktury przechodzi
- [ ] M1.2 Wskazano istniejące interfejsy, właściciela kontraktu oraz piny zależności LIB, jeśli są używane

## M2 MVP
- [ ] M2.1 Działa Explorer 2D–10D z rotacją i projekcją
- [ ] M2.2 Smoke rzeczywistego MVP przechodzi w Chromium i Firefox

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
0.1.0 Explorer; 0.2.0 generator bodźców; 0.3.0 MR01 3D; 0.4.0 4D/5D; 0.5.0 trening; 0.6.0 analiza i eksport (podstawowy eksport już wymagany przy MR01); kolejne integracje po walidacji. Zakresy robocze, nie wydane wersje. Publikacja Pages oddzielna od merge. Praca z uczestnikami wymaga uprzednich zgód, niezależnie od technicznego wydania.
