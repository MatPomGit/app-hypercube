# Runbook

Status: kandydat 0.2.1 po audycie E7; CI na main 0.2.0 48550696488 PASS (113 Python, 47 Node), publikacja NOT_RUN. Produkcja ostatnio potwierdzona przez deploy 0.1.0.

## Lokalny Explorer
```sh
python scripts/build_pages.py --sha "$(git rev-parse HEAD)"
python -m http.server 8000 --bind 127.0.0.1 --directory build/site
```
Otworzyć http://127.0.0.1:8000/. Zatrzymać Ctrl+C. Bez npm, kont i serwera aplikacyjnego. Przy błędzie modułu użyć HTTP(S), nie file://. Przy braku Canvas 2D użyć zgodnej przeglądarki. Przy problemie projekcji reset przywraca ustawienia domyślne. W 10D obraz może być gęsty; dostępne kolorowanie osi i wyłączanie punktów.

## Walidacja
```sh
python scripts/validate_repository.py --phase scaffold
python scripts/validate_documentation.py
python scripts/validate_pages.py
python -m mkdocs build --strict
python scripts/validate_pages.py --site-dir build/docs-preview
python scripts/roadmap_progress.py
python -m unittest discover -s tests -v
node --test tests/web/*.test.mjs
python scripts/build_web.py
python scripts/build_web.py --check
python scripts/build_pages.py --sha "$(git rev-parse HEAD)"
python scripts/build_pages.py --check --sha "$(git rev-parse HEAD)"
python tests/web/smoke_browser.py --artifact build/site
python tests/web/mobile_stability.py --browser chromium
python -m pip_audit --local
python scripts/report_ci_licenses.py
```
Polecenia wykonać w czystym checkout i izolowanym venv. Na macOS zainstalować WebKit przez python -m playwright install webkit i uruchomić mobile_stability.py --browser webkit. Node 22.16.0, Python z przypiętymi wymaganiami walidatora w izolacji, zainstalowane Chrome/Chromium i Firefox. Smoke pod prefiksem projektu, z tymczasowym profilem i włączonym sandboxem. Parametr --browser chromium/firefox pozwala odtworzyć pojedynczy test. Przy błędzie sandboxa sprawdzić dostępność systemowego Chrome; nie wyłączać sandboxa. Test zgłasza brak przeglądarki jako UNAVAILABLE i kończy kodem niezerowym. Nie uruchamiać niezaufanego kodu na stałym hoście. Raportować exact SHA; wynik poprzedniego CI nie potwierdza nowego HEAD.

## Przyszły Lab
Brak zbierania danych w MVP. Po implementacji Lab błąd zapisu zatrzymuje pomiar; eksport lokalny, brak pomiarów w logach repozytorium, retencja według zatwierdzonego protokołu.

## Publikacja
[Wdrożenie](architecture/deployment.md), [Pages](pages.md), [wydania](releases.md). Pakiet build/web jest kandydatem deweloperskim, build/site produkcyjnym kandydatem Explorer, a build/docs-preview oddzielnym preview MkDocs. Builder odrzuca istniejący katalog wyjściowy; do ponownego zbudowania użyć czystego checkoutu lub samodzielnie usunąć wyłącznie poprzedni wygenerowany pakiet po sprawdzeniu ścieżki. Produkcyjna polityka Pages i osobna autoryzacja nadal wymagane. R3: nie publikować i nie zmieniać ustawień bez odrębnej zgody. GATE_UNENFORCED / HOLD: brak wymuszonej ochrony main. Prywatny kanał bezpieczeństwa do konfiguracji. Rollback przed wdrożeniem: pozostawić main bez zmian; po wdrożeniu właściciel wycofuje witrynę lub odtwarza zatwierdzony pakiet przez nowy zweryfikowany commit. Zachować archiwum i digest poza krótką retencją CI przed publikacją.

## Preflight publikacji R3
Po niezależnym review i autoryzowanym merge sprawdzić exact main SHA, wymagane checks Validate scaffold and security i Mobile WebKit compatibility, ruleset, prywatny kanał bezpieczeństwa i environment github-pages z wymaganym zatwierdzeniem właściciela. GitHub Pages source: GitHub Actions. Plan rulesetu w config/main-ruleset-plan.json jest projektem konfiguracji, nie aktywnym ustawieniem. Właściciel uruchamia Actions → Explorer Pages → Run workflow na main, bez parametrów. Workflow sam wybiera najnowszy push CI dokładnego SHA zdarzenia, sprawdza jego PASS oraz oblicza digest i porównuje manifest z odbudową. Uruchomienie przez właściciela jest decyzją R3 dla tego SHA; wymagane zatwierdzenie środowiska pozostaje. Gdy najnowszy CI jest w toku/FAIL lub artefakt wygasł, workflow zatrzymuje się z komunikatem. Workflow przekazuje do Pages dokładnie ten sam tar pod nazwą artifact.tar, sprawdza jego digest, dwa zakończone checks, aktywne reguły bez bypassu i environment z właścicielem jako recenzentem oraz wyłączonym bypass admina oraz atestuje tar. Zachować artefakt i atestację; po wdrożeniu sprawdzić HTTPS, MIME .mjs, licencje i brak błędów. W razie niepowodzenia wycofać stronę lub przywrócić poprzednie źródła osobnym autoryzowanym PR; powtórzyć quality, review, preflight. Ustawienia i rzeczywisty rollback NOT_RUN. scripts/pages_preflight.py i tests/test_pages_preflight.py weryfikują logikę preflight na syntetycznych odpowiedziach API; nie zastępują rzeczywistego uruchomienia workflow po merge. Brak widocznych danych o bypassie oznacza HOLD, nie automatyczne rozszerzenie uprawnień.

## Pierwsza publikacja
Właściciel 2026-12-09 polecił natychmiastową publikację. CI main 48421367910: oba joby PASS, tar SHA-256 68dd7ac08fc1c0ad4078c0df0c5c0b77ce98a4912c8ccd2642948ae669705dec. Historyczny wyjątek pages-initial.yml dotyczył wyłącznie tych bajtów; po pierwszym wdrożeniu workflow wycofano z kandydata 0.2.0. Wszystkie kolejne publikacje korzystają z Explorer Pages i standardowego preflight. Brak ochrony main oraz potwierdzenia kanału bezpieczeństwa pozostają jawne; ustawienia nie zostały zmienione. Rollback pierwszej publikacji: wycofanie Pages przez właściciela. Status publicznego runtime należy potwierdzić po rzeczywistym deploy.

## Kandydat 0.2.0 (pierwsza iteracja)
Sprawdzić domyślny shaded 4D, przełączenie wireframe, osiem komórek, siatkę i legendę; 6D–10D tylko wireframe. Przekroje i widoki równoległe oczekują implementacji. Produkcja 0.1.0 wdrożona w run 48423991484; niezależny publiczny runtime niepotwierdzony. Nowy digest wymaga oddzielnej zgody.

## Diagnostyka publikacji
Run 48547624177: przygotowanie PASS; deploy exit 4 na etapie kontroli ochrony. Prawdopodobna przyczyna: jq -e bez wyników ruleset_id. Nowy workflow zgłasza GATE_UNENFORCED, jeśli brak identyfikatorów aktywnych rulesetów. Właściciel konfiguruje reguły zgodnie z config/main-ruleset-plan.json oraz environment github-pages (Settings); agent nie zmienia ustawień. Brak ochrony nadal blokuje standardowy deploy. Zmiana dotyczy UX, nie osłabienia bramek. CI i review nowego HEAD oczekują.

## Experimental gaze
Start camera explicitly, select tight visible eye region by dragging, hold head fixed, follow nine calibration and four validation targets. Stop/hidden tab stops tracks and clears image buffers; derived samples remain available via Export JSON outside the camera panel until Clear or page close. Scroll/resize invalidates calibration without discarding the snapshot. Clear before starting a new calibration. Camera stall clears cursor after 500 ms; calibration requires at least five valid observations and 70% polling-slot coverage, with three attempts per target. Camera permission/lighting/ROI and resize may invalidate calibration. Sample density and trajectory are not validated fixation/saccade metrics. Camera hardware and accuracy NOT_RUN. No automatic activation.

## Jednorazowe ustawienia GitHub
Source: GitHub Actions. Aktywny ruleset main według config/main-ruleset-plan.json; environment github-pages z wymaganym zatwierdzeniem właściciela, bez bypass admina i z możliwością zatwierdzenia przez właściciela uruchamiającego workflow. Prywatny kontakt security. Weryfikacja rzeczywistych ustawień nadal wymagana. Po konfiguracji i PASS aktualnego push CI: Actions → Explorer Pages → Run workflow → main; żadnych pól. Zatwierdzenie środowiska pozostaje osobną bramką GitHub. Nie uruchamiać historycznego Explorer initial Pages publication.
