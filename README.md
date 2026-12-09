# Hypercube Explorer

**Wersja docelowa MVP: 0.1.0 | Stan: scaffold, plan Web | Autor: Mateusz Pomianek.**

Aplikacja przeglądarkowa do eksploracji geometrii wielowymiarowej i, w kolejnych wersjach, kontrolowanych zadań rotacji umysłowej. Odbiorcy: osoby uczące się geometrii oraz badacze poznania przestrzennego.

## Planowane funkcje
- Hipersześciany 2D–10D, start w 4D.
- Rotacje w płaszczyznach współrzędnych, projekcje ortogonalne i perspektywiczne, kamera 3D.
- Przyszły Mental Rotation Lab: kontrolowane bodźce, pomiary czasu reakcji, lokalny eksport.

Projekt nie jest obecnie działającą aplikacją ani zwalidowanym testem psychometrycznym. Pierwsze MVP obejmuje wyłącznie Explorer. Docelowo statyczny build uruchamiany w przeglądarce z WebGL2 bez backendu, kont i telemetrii. Publikacja GitHub Pages wymaga odrębnego zatwierdzenia.

## Stan i walidacja
Kod Web powstanie w src/web/. Przykład Python w src/desktop/example_cli.py generuje wyłącznie syntetyczne zdarzenia na potrzeby testu szablonu. Polecenia walidacji scaffold w izolowanym środowisku:
```sh
python -m pip install -r requirements-ci.txt
python scripts/validate_repository.py --phase scaffold
python scripts/roadmap_progress.py
python -m unittest discover -s tests -v
```
Zielony CI szablonu nie potwierdza działania Web. Procedury: [runbook](docs/runbook.md), [testy](docs/testing.md), [architektura](ARCHITECTURE.md), [kontrakty](docs/contracts.md), [roadmapa](ROADMAP.md). Protokół badawczy: [MR01](docs/mental-rotation.md). Plan implementacji: [MVP](docs/implementation.md).

## Licencja i wydania
Apache-2.0. Wersjonowanie SemVer. Badania korzystają z przypiętego wydania lub SHA zamiast kopiowania kodu. Dane uczestników pozostają poza repozytorium. Szczegóły [wydania](docs/releases.md), [prywatność](docs/privacy.md).
