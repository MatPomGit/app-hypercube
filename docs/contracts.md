# Kontrakty aplikacji

**Status: PARTIAL.** Geometria domenowa zaimplementowana, kontrakt Lab projektowany. Właściciel: app-hypercube. Zachowujemy istniejący schemat config/events.schema.json v1 i jego syntetyczny fixture bez zmian. Poniższe kontrakty są specyfikacją do implementacji i testów, nie deklaracją stabilnego API.

## Geometria MVP
Współrzędne nD: Float64, uporządkowanie osi X,Y,Z,W,V,U i kolejne indeksy; indeksy zerowe; wymiar całkowity 2..10. Wierzchołek indeksowany bitami 0..2^n−1, bit 0 -> −1, bit 1 -> +1. Krawędź to uporządkowana para indeksów a<b o Hamming=1. Rotacja: dwie różne osie i<j, kąt w radianach; dodatni kierunek zgodny z macierzą Givensa z [komponentów](architecture/components.md). Projekcja: tryb orthographic/perspective, parametry jawne; wynik Float64Array xyz lub RangeError dla nieprawidłowych wartości/dziedziny; 2D osadza z=0. Renderer Canvas 2D kontroluje skończoność współrzędnych ekranowych. Domena pozostaje niezależna od DOM i renderera. Natywne moduły .mjs. Funkcje generateHypercube(n), rotationPlanes(n), rotate(point, rotations) oraz project(point, mode, distance?) nie mutują przekazanych współrzędnych.

## Kontrakt eksperymentu (po MVP)
Kanoniczny eksport JSON wersjonowany; CSV stanowi pochodną tabelę prób. Nie definiujemy drugiego schematu zdarzeń na zapas: rozszerzenie obecnej koperty i jawne reguły payload zostaną wdrożone wraz z Lab, z testami kompatybilności.
- Manifest sesji: schema_version, app_version, source_revision lub identyfikator buildu, protocol_id/version, generator_version, PRNG/version, seed, session_id pseudonimowy, konfiguracja i uporządkowana lista prób. Zapis wersjonowanych parametrów i współrzędnych bodźców zapewni replay niezależny od późniejszych zmian generatora.
- Próba: trial_id, block_id, stimulus_pair_id, dimension, angle_deg, rotation_plane, projection, camera, klasa odpowiedzi, mapowanie klawiszy, odpowiedź, status (complete/timeout/invalid/aborted), correct (null dla braku oceny), onset_estimate_ms, response_ms, rt_ms, flagi jakości, metadane środowiska. Dane niekompletne jawnie odróżniane od odpowiedzi błędnych.
- Zdarzenia: session_start, trial_prepare, stimulus_onset_estimate, response, timeout, focus_lost, visibility_change, trial_end, session_end/abort; unikalny event_id i monotoniczna kolejność w obrębie epoki zegara. Timestamp UTC w kopercie ma rolę informacyjną, RT wyłącznie z monotonicznego zegara tej samej epoki. Nie wyliczać RT przez UTC. Wznowienie po przeładowaniu rozpoczyna nową epokę; przerwana próba oznaczona invalid/aborted.
- rAF to estymata rozpoczęcia prezentacji; nie jest pomiarem rzeczywistej emisji monitora. Odpowiedzi przez keydown (ignorować repeat), jedna akceptowana odpowiedź po początku bodźca. Limity czasu i utrata fokusu obsługiwane jawnie.
- Zapis transakcyjny: kompletna próba i odpowiadające zdarzenia mają spójny status po awarii; odmowa zapisu zatrzymuje sesję z komunikatem; brak cichej utraty. Eksport z lokalnego snapshotu, wersjonowane jednostki i null, bez formuł CSV z nieufnych wartości.

Nie zapisywać nazwisk ani adresów. Dane badawcze poza repozytorium. Zbieranie wymaga zatwierdzonego protokołu i zasad ochrony danych. Szczegóły [MR01](mental-rotation.md). Testy kontraktu przyszłego Lab: NOT_RUN.

## Rozszerzenie 0.2.0 (kandydat)
`rotatePoints(points, rotations, dimension)` zachowuje kolejność i wynik `rotate`, kompilując współczynniki na klatkę. `squareFaces(n)` zwraca parę osi i cztery indeksy w cyklu bitowym; `tesseractCells()` zwraca osiem komórek z osią, znakiem i indeksami. Cieniowanie ograniczone do 5D. Przekroje i multi-view pozostają planowane.

## Webcam gaze demonstrator (candidate, experimental)
Local fixed-head single-eye ROI and dark-component centroid; affine mapping from nine targets, four disjoint validation targets, rejection at normalized RMSE >0.18 (provisional engineering threshold). Gaze is relative to scene canvas, not screen; values are not visual degrees. Export schema v1 is a separate demonstration format, not lib-eye v1/v2. Missing samples have null xy; monotonic performance.now() milliseconds; no inferred fixations or saccades. No participant measurement authorization. Hardware accuracy NOT_RUN.
