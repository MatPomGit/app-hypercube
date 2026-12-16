# Hypercube Explorer: architektura

**Projekt 1.4.0 | 2026-12-16.** Kandydat Explorer 0.4.0 rozwija MVP; Mental Rotation Lab pozostaje planowany. [Issue #1](https://github.com/MatPomGit/app-hypercube/issues/1).

Przeglądarka pobiera statyczne HTML, CSS i natywne ES modules. Brak backendu, kont i telemetrii w MVP; brak zewnętrznych zależności runtime. Obliczenia i interakcja lokalne. Projekt badawczy przypina wydanie lub SHA. Dane uczestników poza MVP i repozytorium.

```text
Explorer UI -> geometry nD -> rotations -> projection 3D -> camera -> Canvas 2D
Future Lab -> protocol + trial engine -> same geometry pipeline
Future trial engine -> local persistence -> versioned export
```

Domena nie importuje DOM, renderera ani zegara. Renderer konsumuje współrzędne 3D; ekranowa kamera jest ortogonalna. UI posiada stan interakcji. Lab otrzyma odrębny zamrożony stan sesji. Zmiana z planowanego Three.js/Vite na natywne moduły i Canvas wynika z KISS oraz niedostępności npm; [ADR-0004](docs/adr/0004-native-wireframe.md) uzyskał akceptację techniczną w E7.0. Node wyłącznie dla testów, Python dla kontroli repozytorium. Brak bundlera.

## MVP
Hipersześciany i rozszerzenia podstaw trójkątnej i kołowej 2–8D; start 4D; ortogonalne/perspektywiczne redukcje nD; wybrane płaszczyzny w określonej kolejności; wspólny kąt i prędkość; animacja, pauza, reset, kamera i statystyki. Kandydat 0.2.0 dodaje półprzezroczyste rzutowane ściany 2D–5D, siatkę XY i wybór komórki 4D. Domyślny nieprzezroczysty tryb stosuje programowy bufor głębokości dla trójkątów rzutowanych ścian, krawędzi i wierzchołków. Interpolacja z na ekranie rozstrzyga przecięcia powierzchni. Rozdzielczość bufora jest ograniczona do ok. 1 mln pikseli; mała tolerancja numeryczna i korekcja dla własnych krawędzi ograniczają artefakty rasteryzacji. Wyłączona okluzja zachowuje półprzezroczyste ściany sortowane według średniej głębokości. Cieniowanie kierunkowe wykorzystuje normalne ścian w rzucie 3D, nie oświetlenie nD. W 6D–8D ogólny widok pozostaje szkieletowy. Cell Explorer obsługuje hipersześcian 4D/5D oraz komórki z pełną podstawą trójkątną lub kołową w 4D–8D. Section Explorer pokazuje środkowe przekroje 3D kul. Multi-view i pomiary pozostają poza tym zakresem. Brak Canvas 2D powoduje jawny komunikat. Aplikacja działa przez HTTP(S); obsługa file:// nie jest deklarowana.

[Komponenty](docs/architecture/components.md), [przepływy](docs/architecture/data-flow.md), [wdrożenie](docs/architecture/deployment.md), [kontrakty](docs/contracts.md), [MR01](docs/mental-rotation.md), [zagrożenia](docs/security/threat-model.md), [runbook](docs/runbook.md). Pakiet Pages jest izolowanym build/site z jawnej allowlisty kodu i licencji; preview MkDocs powstaje w build/docs-preview. Testy nowego HEAD oczekują na wynik; publikacja i ustawienia GitHub wymagają odrębnej autoryzacji.

Optional experimental gaze module: local webcam preview, automatic local LBP face detection, face-relative eye regions, dark-component centroid, affine calibration and held-out validation; separate transparent canvas overlay and bounded volatile derived sample buffer. No automatic camera start or backend. Distinct from geometric renderer and future MR01. Real-camera performance/accuracy NOT_RUN; a full landmark model and Tobii remain separate future integrations.

Gaze session lifecycle (introduced in 0.2.1): independent volatile derived snapshot, invalidation of acquisition on layout change, frame watchdog with explicit gaps, bounded per-target calibration and explicit discard. Camera stop clears raw buffers, while export remains available until Clear or page close. No new dependencies.
