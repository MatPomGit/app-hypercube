# Runbook

**Stan zweryfikowany 16.12.2026:** [CI kandydata `30b5ee4`](https://github.com/MatPomGit/app-hypercube/actions/runs/49678832701) zaliczyło Chrome, Firefox, mobilny Chromium i WebKit oraz przygotowanie pakietu Pages. [Ostatnie potwierdzone wdrożenie](https://github.com/MatPomGit/app-hypercube/actions/runs/49629238916) opublikowało `0cceed64`. Publiczny HTML odpowiadał tej rewizji, więc zmiany z PR #15 nie były jeszcze dostępne na stronie. Ten przebieg CI dotyczył jeszcze numeru `0.2.1`. [CI 0.3.1](https://github.com/MatPomGit/app-hypercube/actions/runs/49791136705) zakończyło się PASS. Kandydat `0.4.0` wymaga własnego zielonego CI na aktualnym `main`. W smoke sprawdź położenie sceny przy górnym marginesie, tytuł na płótnie i niezależne przewijanie panelu.

## Lokalny Explorer
```sh
python scripts/build_pages.py --sha "$(git rev-parse HEAD)"
python -m http.server 8000 --bind 127.0.0.1 --directory build/site
```
Otworzyć http://127.0.0.1:8000/. Zatrzymać Ctrl+C. Bez npm, kont i serwera aplikacyjnego. Przy błędzie modułu użyć HTTP(S), nie file://. Przy braku Canvas 2D użyć zgodnej przeglądarki. Przy problemie projekcji reset przywraca 4D, XY/XZ/XW i aktywną animację. Siatka XY jest domyślnie ukryta; zmiana wymiaru zachowuje stan PLAY/pauzy. Przewijanie panelu sterowania nie przesuwa obrazu. Shaded faces rozjaśnia ściany skierowane ku obserwatorowi i przyciemnia tylne. Sprawdź domyślną okluzję: ściany muszą zasłaniać geometrię za nimi. Wyłączenie przyciskiem Occlusion przywraca przezroczystość; reset włącza okluzję. Wireframe nie ma powierzchni zasłaniających. W 5D sprawdź domyślne XY, XZ, XW, XV, YZ i YW. Test mobile_stability mierzy także animację cieniowaną 4D/5D. W 8D obraz może być gęsty; dostępne kolorowanie osi i wyłączanie punktów.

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
Polecenia wykonać w czystym checkout i izolowanym venv. Na macOS zainstalować WebKit przez python -m playwright install webkit i uruchomić mobile_stability.py --browser webkit. Node 22.16.0, Python z przypiętymi wymaganiami walidatora w izolacji, zainstalowane Chrome/Chromium i Firefox. Smoke pod prefiksem projektu, z tymczasowym profilem i włączonym sandboxem. Parametr --browser chromium/firefox pozwala odtworzyć pojedynczy test. Limit 90 s na uruchomienie i pełny smoke każdej przeglądarki; brak jawnego wyniku lub błąd nadal powoduje FAIL. Log zawiera czas oraz kod zakończenia procesu. Przy błędzie sandboxa sprawdzić dostępność systemowego Chrome; nie wyłączać sandboxa. Test zgłasza brak przeglądarki jako UNAVAILABLE i kończy kodem niezerowym. Nie uruchamiać niezaufanego kodu na stałym hoście. Raportować exact SHA; wynik poprzedniego CI nie potwierdza nowego HEAD.

## Przyszły Lab
Brak zbierania danych w MVP. Po implementacji Lab błąd zapisu zatrzymuje pomiar; eksport lokalny, brak pomiarów w logach repozytorium, retencja według zatwierdzonego protokołu.

## Publikacja

[Wdrożenie](architecture/deployment.md), [Pages](pages.md), [wydania](releases.md). Źródło GitHub Pages: GitHub Actions. Po PASS CI aktualnego main właściciel wybiera **Actions → Explorer Pages → Run workflow (main)**. Bez parametrów i dodatkowej akceptacji. Uruchomienie jest decyzją R3 dla tego konkretnego SHA.

Workflow automatycznie wybiera najnowszy push CI, weryfikuje oba joby, identyczność odbudowanego archiwum, manifest i digest, następnie atestuje pakiet i publikuje przez GitHub Pages. W przypadku FAIL, nieukończonego CI, zmiany main lub wygasłego artefaktu zatrzymuje się z komunikatem. W razie wygaśnięcia ponownie uruchom Template quality na aktualnym main.

Po wdrożeniu porównaj `pages_build_version` z docelowym SHA. Sprawdź HTTPS, typ MIME modułów `.mjs` i linki do licencji. W działającej aplikacji wybierz **Shape**, sprawdź **Triangular base**, **Circular base** i **Ball family**, a w **Hypercube** wybierz 5D i sprawdź, czy **Cell Explorer** udostępnia 40 komórek. Zachowaj link do przebiegu, identyfikator artefaktu i atestację. W razie regresji przywróć poprzednie źródła zweryfikowanym PR-em i opublikuj ponownie albo wycofaj witrynę.

Decyzja właściciela 2026-12-10: żadnych dodatkowych bramek administracyjnych dla Pages. Nie wymagaj konfigurowania rulesetów, ochrony main ani reviewerów środowiska. Zachowaj rzeczywiste ograniczenia GitHub i ochronę danych. Niezależne przeglądy techniczne są odrębne od kliknięcia publikacji.

## Experimental gaze
Start camera explicitly, look toward the camera and follow nine calibration and four validation targets when they appear automatically. The local frontal-face cascade crops the preview; eye regions are derived from the detected face. Retry calibration is available after failure. Stop/hidden tab stops tracks and clears image buffers; derived samples remain available via Export JSON outside the camera panel until Clear or page close. Actual scene movement/resize invalidates calibration without discarding the snapshot; independent controls scrolling leaves it valid. Clear before starting a new calibration. Camera stall clears the cursor and face preview after 500 ms; calibration requires at least five valid observations and 70% coverage of fresh frames in 2000 ms windows (650 ms settling), with three attempts per target. Calibration uses the coordinate-wise median to reduce isolated pupil outliers. The video element stays renderable but invisible during camera playback. Camera permission/lighting/face visibility and resize may invalidate calibration. A missing initial video-frame callback falls back to advancing media time after 500 ms; this is not proof of actual camera frame freshness. Dark border artifacts may bias the pupil threshold; a second threshold is tried only if no valid component is found. Before calibration a usable single eye is retained to avoid oscillation when the other eye blinks. Sample density and trajectory are not validated fixation/saccade metrics. Camera hardware and accuracy NOT_RUN. No automatic activation.

Kontrola Shape: sprawdź podstawę trójkątną w 2D, graniastosłup i walec w 3D oraz tryb szkieletowy w 8D. Reset przywraca hipersześcian.

Kontrola Cell Explorer: wybierz w 5D pierwszą i ostatnią z 40 komórek. Włącz Show only selected cell. Po powrocie do 4D tryb ma pozostać aktywny, a lista ma mieć osiem pozycji. Reset wyłącza izolację.
