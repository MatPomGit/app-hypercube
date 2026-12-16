# Hypercube Explorer

**Kandydat 0.4.0 | Okluzja i cieniowanie | Autor: Mateusz Pomianek.**

Aplikacja przeglądarkowa do eksploracji geometrii wielowymiarowej. Hipersześciany 2D–8D, rotacje w płaszczyznach współrzędnych, projekcje ortogonalne/perspektywiczne, kamera 3D, animacja, kolorowanie krawędzi i kontrola punktów. Canvas 2D: tryb szkieletowy i cieniowane ściany do 5D, Cell Explorer (8 sześcianów w 4D i 40 w 5D) oraz opcjonalny eksperymentalny prototyp wzroku z automatycznym kadrowaniem twarzy i obszarów oczu; natywne moduły ES bez pakietów npm. [ADR](docs/adr/0004-native-wireframe.md) opisuje zmianę technologii.

Domyślnie Explorer uruchamia animację 4D w płaszczyznach XY, XZ i XW. Po przejściu do 5D zaznacza XY, XZ, XW, XV, YZ i YW. Reset wraca do domyślnego 4D i ukrywa siatkę XY. W Cell Explorer opcja Show only selected cell ukrywa pozostałe krawędzie. Przełączanie 4D ↔ 5D pozostawia tryb Cell Explorer aktywny. Zmiana wymiaru zachowuje aktywną animację lub ręcznie wybraną pauzę. Wizualizacja sięga górnego marginesu strony, a mały tytuł znajduje się w jej lewym górnym rogu. Duża wizualizacja z kompaktowym opisem pozostaje w całości widoczna; przewija się wyłącznie panel sterowania (po prawej, na wąskim ekranie poniżej obrazu).

W menu **Shape** wybierz **Triangular base** dla trójkąta w 2D i jego kolejnych rozszerzeń w 3D–8D. Wybierz **Circular base** dla koła w 2D i walca w 3D. Koło ma 24 odcinki obwodu; kolejne rozszerzenia sięgają 8D. Nazwa aktualnej figury jest widoczna obok wymiaru. Domyślnie przycisk **Occlusion: on** włącza nieprzezroczyste ściany. Bufor głębokości ukrywa powierzchnie, krawędzie i wierzchołki leżące za nimi. Wyłącz **Occlusion**, aby oglądać przezroczyste ściany i ukrytą strukturę. W trybie Wireframe okluzja nie działa, ponieważ nie ma powierzchni. Reset przywraca okluzję. **Ball family** pokazuje brzeg dysku i kul; w 4D–8D widok ogólny używa okręgów współrzędnych. **Cell Explorer** wyróżnia sześciany w 4D/5D albo komórki 3D zachowujące całą trójkątną lub kołową podstawę w 4D–8D. **Section explorer** pokazuje środkowe przekroje 3D kul, nie płaskie komórki. W danej projekcji przekrój może się spłaszczyć; obrót w odpowiedniej płaszczyźnie zmienia jego widoczność.

## Uruchomienie lokalne
Przygotowanie pakietu wymaga Python 3.12 i PyYAML (w izolowanym venv; wersja w requirements-ci.txt). Przy kolejnym buildzie użyj czystego katalogu wyjściowego. Dla testów zainstaluj requirements-ci.txt w venv; do hostowanego Explorera wystarcza przeglądarka.
```sh
python scripts/build_pages.py --sha "$(git rev-parse HEAD)"
python -m http.server 8000 --bind 127.0.0.1 --directory build/site
```
Otwórz http://127.0.0.1:8000/ w przeglądarce. Nie wymaga instalacji aplikacji. Moduły potrzebują HTTP(S), nie file://. Zatrzymanie: Ctrl+C. Pakiet produkcyjny Pages powstaje w build/site; preview dokumentacji pozostaje osobne. Zgoda na publikację jest odrębna.

## Publikacja
Otwórz [publiczny Hypercube Explorer](https://matpomgit.github.io/app-hypercube/). Scalenie PR nie aktualizuje strony. Po zaliczeniu CI aktualnego `main` właściciel uruchamia [Explorer Pages](https://github.com/MatPomGit/app-hypercube/actions/workflows/pages.yml) dla `main`, bez parametrów. [Runbook](docs/runbook.md#publikacja) opisuje weryfikację wdrożenia. Numer w stopce nie wystarcza do rozróżnienia dwóch kompilacji tej samej wersji.

## Testy
```sh
node --test tests/web/*.test.mjs
python scripts/build_web.py
python scripts/build_web.py --check
python scripts/build_pages.py --sha "$(git rev-parse HEAD)"
python scripts/build_pages.py --check --sha "$(git rev-parse HEAD)"
python tests/web/smoke_browser.py --artifact build/site
```
Wymagany Node 22.16.0 oraz Chrome/Chromium i Firefox do testów, nie do korzystania z hostowanej aplikacji. Dodatkowe kontrole Python w [runbook](docs/runbook.md). [Architektura](ARCHITECTURE.md), [kontrakty](docs/contracts.md), [roadmapa](ROADMAP.md), [plan MVP](docs/implementation.md).

## Mental Rotation Lab
Planowane eksperymenty w [MR01](docs/mental-rotation.md). MVP ma charakter edukacyjny, bez zbierania danych uczestników i deklaracji trafności psychometrycznej. Dane uczestników poza repozytorium.

Apache-2.0, SemVer. Badania korzystają z przypiętego wydania lub SHA. Publikacja i wydanie wymagają oddzielnych dowodów i autoryzacji.

Experimental webcam gaze automatically detects a frontal face, crops the preview and locates eye regions. Start the camera and follow the nine calibration dots and four validation targets; keep the head steady. A consistently usable single eye is sufficient to start calibration when the other eye is intermittently detected. Changing display geometry stops tracking but preserves derived samples for local export. Clear samples before recalibrating. Camera and accuracy require physical validation.
