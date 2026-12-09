# Testy i dowody

**Walidacja szkieletu:** zainstaluj zależności w izolowanym środowisku i uruchom:

```bash
python -m pip install -r requirements-ci.txt
python scripts/validate_repository.py --phase scaffold
python scripts/validate_documentation.py
python -m pip check
python -m unittest discover -s tests -v
python src/desktop/example_cli.py --output outputs/example.synthetic.json
```

Walidator dokumentacji wymusza liczbę znaków Unicode zgodnie z [polityką](../config/documentation-policy.json); przekroczenie limitu, zły format polityki lub brak wymaganej dokumentacji powodują FAIL. Sama długość i obecność dokumentów nie potwierdzają kompletności architektury, weryfikacji zagrożeń ani prawdziwości deklaracji.

Walidator sprawdza JSON Schema Draft 2020-12, format `date-time` przykładowego zdarzenia syntetycznego, zgodność metadanych, autorstwo oraz wybrane sygnatury sekretów i ryzykowne ścieżki. Skaner nie zastępuje audytu prywatności ani badania rzeczywistych danych. Walidacja strukturalna jest niezależna od testów sprzętowych.

**Hierarchy dowodów:** test strukturalny, jednostkowy, kontraktowy, integracyjny, instalacyjny, kompatybilności oraz walidacja fizycznego urządzenia (gdy dotyczy). Test na emulatorze nie jest dowodem walidacji fizycznej. Dla każdego raportu zapisz exact SHA, runtime, środowisko, wersje, parametry, wynik i ograniczenia. `NOT_RUN` nie znaczy `PASS`.

Testy wykonuj w izolowanym środowisku, z minimalnymi uprawnieniami i bez ujawniania sekretów. Wydanie jest odrębną czynnością, patrz [Wydania](releases.md).


## Kontrola publicznej witryny

CI buduje statyczny preview dokumentacji: `python -m mkdocs build --strict --site-dir build/docs-preview` i `python scripts/validate_pages.py --site-dir build/docs-preview`; produkcyjnego kandydata Explorer buduje i sprawdza `scripts/build_pages.py` bez publikacji. Sprawdza zgodność kodu z bieżącym SHA `pull_request.head.sha` (lub SHA zdarzenia push); poprawny test PR nie jest testem konfiguracji GitHub Pages ani zgodą na publikację.

## Testy Web
Macierz szczegółowa w [planie MVP](implementation.md). Testy domenowe są niezależne od DOM; smoke Chrome/Firefox uruchamia faktyczny statyczny pakiet w izolowanym profilu. Sprawdza obraz, animację/pauzę, reset, projekcję, zmianę wymiaru, klawiaturę, responsywność i zasoby. Smoke produkcyjnego kandydata używa build/site z jawną listą plików; wynik nie autoryzuje publikacji. Nie wyłącza się sandboxa. Testy scaffold nie zastępują żadnego z tych dowodów. Przyszłe badania chronometrii wymagają osobnego pomiaru fizycznego ekspozycji i wejścia; test syntetyczny potwierdza jedynie logikę.

## Dowód i kontrola pakietu E5
https://github.com/MatPomGit/app-hypercube/actions/runs/48411394890: HEAD d9c6b23ea063d41fe239bc889cdc56f68d132367, 93 Python + 33 Node oraz Chrome/Firefox PASS. Nowe testy budowy pakietu: reprodukowalność, brakujące/nadmiarowe pliki, symlink, zmodyfikowane bajty i zachowanie istniejącego katalogu. CI buduje build/web i podaje ten sam zweryfikowany pakiet do smoke. Wynik nowego HEAD oczekuje. Kontrola kandydacka nie zastępuje niezależnego audytu publicznej treści.

## E4 kwalifikacja Pages
Baza main 88ee9043173437976bada0b1f5e533f3e219391c: [CI PASS](https://github.com/MatPomGit/app-hypercube/actions/runs/48413693338), 100 Python, 33 Node, Chrome 158.0.8127.88 i Firefox 161.0. Nowe testy exact HEAD oczekują. Dry-run obejmuje budowę, porównanie bajtów, negatywne testy polityki, deterministyczne archiwum, smoke i upload manifestu. Brak deploymentu. Playwright testuje mobilne konteksty Chromium/WebKit, błędy inicjalizacji oraz 60 s animacji 10D i cykle reset; fizyczne urządzenia pozostają NOT_RUN.

CI 48417231456: 104 Python, 33 Node, Chrome/Firefox, kandydat 10 plików i upload PASS na 4d41668. CI 48417644725 na 2cbbb66: testy podstawowe i kandydat PASS; Playwright Chromium FAIL z powodu sandboxa, WebKit Linux zgłasza brak bibliotek, audyt zależności pominięty. Poprawka: systemowy Chrome z sandboxem, WebKit na standardowym macos-15, bez sudo. Nowy HEAD wymaga pełnej regresji.

CI 48418549633 na cd1623f: testy podstawowe i Chrome/Firefox PASS; mobilny Chrome wystartował z sandboxem, ale Playwright wait_for_function kolidował z CSP; pip-audit wykrył podatności pip 25.0.1. Poprawka: polling po stronie testu bez osłabienia CSP, pip 26.2 przypięty na podstawie wersji naprawczej raportu. Nowy HEAD oczekuje na CI.

## Kwalifikacja po E7.0
[CI 48418994955](https://github.com/MatPomGit/app-hypercube/actions/runs/48418994955) na 47a1d8590dee60e57ee187b4a14b4fb2c66200ee: 107 Python, 33 Node, Chrome/Firefox, mobilny Chromium/WebKit, CVE PASS. Artefakt 16340309589, tar SHA-256 1c77e430ade2b0d452317b8bb1921e5d39551fd6c6426308a33f9e4d646a6dd7, zgodny Linux/macOS. Historyczne rAF p95 16,7 ms i sterta +173436 B nie dowodzą ciągłej animacji ani porównywalnego stanu. Nowy test sprawdza 45 płaszczyzn, co 5 s stan play/kąt/obraz przez 60 s, 20 cykli 10D i reset, stertę po GC w identycznym stanie paused 10D/45/25°. Kryteria p95 <=50 ms, delta <=8 MiB. Nowe testy preflight stosują syntetyczne odpowiedzi API i negatywne warianty SHA/run/digest/checks/reviewer/bypass. Fizyczne mobile, rzeczywiste wywołanie publikacji i atestacja NOT_RUN.
