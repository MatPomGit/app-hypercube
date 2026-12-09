# Hypercube Explorer

**Wersja docelowa MVP: 0.1.0 | Stan: Explorer zaimplementowany w gałęzi roboczej, walidacja w toku | Autor: Mateusz Pomianek.**

Aplikacja przeglądarkowa do eksploracji geometrii wielowymiarowej. Hipersześciany 2D–10D, rotacje w płaszczyznach współrzędnych, projekcje ortogonalne/perspektywiczne, kamera 3D, animacja, kolorowanie krawędzi i kontrola punktów. Wireframe Canvas 2D z matematyczną kamerą; natywne moduły ES bez pakietów npm. [ADR](docs/adr/0004-native-wireframe.md) opisuje zmianę technologii.

## Uruchomienie lokalne
```sh
python -m http.server 8000 --bind 127.0.0.1 --directory src/web
```
Otwórz http://127.0.0.1:8000/ w przeglądarce. Nie wymaga instalacji aplikacji. Moduły potrzebują HTTP(S), nie file://. Zatrzymanie: Ctrl+C. Kandydat do statycznego hostingu powstaje w build/web; aktualna polityka GitHub Pages i zgoda na publikację pozostają odrębne.

## Testy
```sh
node --test tests/web/*.test.mjs
python scripts/build_web.py
python scripts/build_web.py --check
python tests/web/smoke_browser.py --artifact build/web
```
Wymagany Node 22.16.0 oraz Chrome/Chromium i Firefox do testów, nie do korzystania z hostowanej aplikacji. Dodatkowe kontrole Python w [runbook](docs/runbook.md). [Architektura](ARCHITECTURE.md), [kontrakty](docs/contracts.md), [roadmapa](ROADMAP.md), [plan MVP](docs/implementation.md).

## Mental Rotation Lab
Planowane eksperymenty w [MR01](docs/mental-rotation.md). MVP ma charakter edukacyjny, bez zbierania danych uczestników i deklaracji trafności psychometrycznej. Dane uczestników poza repozytorium.

Apache-2.0, SemVer. Badania korzystają z przypiętego wydania lub SHA. Publikacja i wydanie wymagają oddzielnych dowodów i autoryzacji.
