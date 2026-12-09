# Runbook

Status: IMPLEMENTED / CI_PENDING, NOT_DEPLOYED.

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
python scripts/roadmap_progress.py
python -m unittest discover -s tests -v
node --test tests/web/*.test.mjs
python scripts/build_web.py
python scripts/build_web.py --check
python scripts/build_pages.py --check --sha "$(git rev-parse HEAD)"
python tests/web/smoke_browser.py --artifact build/site
```
Node 22.16.0, Python z przypiętymi wymaganiami walidatora w izolacji, zainstalowane Chrome/Chromium i Firefox. Smoke pod prefiksem projektu, z tymczasowym profilem i włączonym sandboxem. Parametr --browser chromium/firefox pozwala odtworzyć pojedynczy test. Przy błędzie sandboxa sprawdzić dostępność systemowego Chrome; nie wyłączać sandboxa. Test zgłasza brak przeglądarki jako UNAVAILABLE i kończy kodem niezerowym. Nie uruchamiać niezaufanego kodu na stałym hoście. Raportować exact SHA; wynik poprzedniego CI nie potwierdza nowego HEAD.

## Przyszły Lab
Brak zbierania danych w MVP. Po implementacji Lab błąd zapisu zatrzymuje pomiar; eksport lokalny, brak pomiarów w logach repozytorium, retencja według zatwierdzonego protokołu.

## Publikacja
[Wdrożenie](architecture/deployment.md), [Pages](pages.md), [wydania](releases.md). Pakiet build/web jest kandydatem deweloperskim, build/site produkcyjnym kandydatem Explorer, a build/docs-preview oddzielnym preview MkDocs. Builder odrzuca istniejący katalog wyjściowy; do ponownego zbudowania użyć czystego checkoutu lub samodzielnie usunąć wyłącznie poprzedni wygenerowany pakiet po sprawdzeniu ścieżki. Produkcyjna polityka Pages i osobna autoryzacja nadal wymagane. R3: nie publikować i nie zmieniać ustawień bez odrębnej zgody. GATE_UNENFORCED / HOLD: brak wymuszonej ochrony main. Prywatny kanał bezpieczeństwa do konfiguracji. Rollback przed wdrożeniem: pozostawić main bez zmian; po wdrożeniu właściciel wycofuje witrynę lub odtwarza zatwierdzony pakiet przez nowy zweryfikowany commit. Zachować archiwum i digest poza krótką retencją CI przed publikacją.

## Preflight publikacji R3
Po niezależnym review i autoryzowanym merge sprawdzić exact main SHA, wymagane checks Validate scaffold and security i Mobile WebKit compatibility, ruleset, prywatny kanał bezpieczeństwa i environment github-pages z wymaganym zatwierdzeniem właściciela. GitHub Pages source: GitHub Actions. Plan rulesetu w config/main-ruleset-plan.json jest projektem konfiguracji, nie aktywnym ustawieniem. Z przebiegu quality na main odczytać ID i tar_sha256 z pages-evidence.json. Ręczny workflow pages.yml: najpierw publish=false i kontrola manifestu; publikacja dopiero po osobnej zgodzie z publish=true, tym samym SHA, digestem i ID. Workflow przekazuje do Pages dokładnie ten sam tar pod nazwą artifact.tar, sprawdza jego digest, aktywne reguły i environment oraz atestuje tar. Zachować artefakt i atestację; po wdrożeniu sprawdzić HTTPS, MIME .mjs, licencje i brak błędów. W razie niepowodzenia wycofać stronę lub przywrócić poprzednie źródła osobnym autoryzowanym PR; powtórzyć quality, review, preflight. Ustawienia i rzeczywisty rollback NOT_RUN.
