# Runbook

Status NOT_CONFIGURED / PLANNED. Repozytorium zawiera silnik domenowy; nie ma uruchamialnego Explorer.

## Obecne kontrole
W izolowanym środowisku z przypiętymi requirements-ci.txt:
```sh
python scripts/validate_repository.py --phase scaffold
python scripts/validate_documentation.py
python scripts/validate_pages.py
python scripts/roadmap_progress.py
python -m unittest discover -s tests -v
```
Wyniki należy raportować z dokładnym SHA. Przykład CLI szablonu jest syntetyczny, nie jest smoke aplikacji.

## Testy geometrii
Node 22.16.0 bez instalacji npm: `node --experimental-strip-types --test tests/web/geometry.test.mjs`. CI wykonuje to polecenie na exact HEAD. Brak wyniku CI oznacza NOT_RUN lub stan w toku.

## Po implementacji
Przewidywane polecenia z katalogu manifestu Web: npm ci, npm run dev, npm run build, npm test, testy Playwright; konkretne skrypty i wersje udokumentować po implementacji. Nie instalować globalnie, nie korzystać z płatnego compute. Diagnostyka: brak WebGL2 -> komunikat i zakończenie renderera; błąd projekcji -> jawny stan i możliwość resetu; błąd build -> sprawdzić lockfile i wersje. Test w rzeczywistej przeglądarce i kontrola sieci. Przy zmianie wymiaru i zamknięciu widoku zwalniać nieużywane zasoby GPU.

## Przyszłe sesje Lab
Brak miejsca w IndexedDB lub błąd transakcji -> zatrzymać pomiar, zachować już zapisane dane i zgłosić stan; eksport tylko lokalnie. Nie usuwać danych automatycznie po awarii, nie wysyłać logów z pomiarami do repo. Przed aktualizacją aplikacji zakończyć aktywną sesję. Retencja i usuwanie według zatwierdzonego protokołu.

## Publikacja i rollback
Patrz [wdrożenie](architecture/deployment.md), [Pages](pages.md), [wydania](releases.md). Na etapie projektu rollback oznacza pozostawienie main bez zmian. R3: nie publikować i nie zmieniać ustawień bez odrębnej zgody. GATE_UNENFORCED / HOLD: brak wymuszonej ochrony main na bazowym SHA. Nie scalać do czasu spełnienia bramek. Prywatny kanał bezpieczeństwa do konfiguracji przed wydaniem.
