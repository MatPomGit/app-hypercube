# Komponenty i interfejsy

Status: IMPLEMENTED / NOT_VERIFIED na etapie E4.0.

| Ścieżka w src/web/ | Odpowiedzialność |
| --- | --- |
| geometry/hypercube.mjs | Topologia i współrzędne Float64 |
| geometry/rotation.mjs | Rotacje Givensa, składanie w kolejności tablicy |
| geometry/projection.mjs | Redukcja nD -> 3D, jawny RangeError |
| rendering/wireframe.mjs | Kamera 3D, Canvas 2D, ścieżki krawędzi |
| index.html, main.mjs, style.css | Stan Explorer, kontrolki i animacja |
| face.mjs | Lokalny model LBP, detekcja twarzy i automatyczne regiony oczu |
| gaze.mjs | Estymacja źrenic, kalibracja, walidacja i lokalny eksport |

Wierzchołki według indeksu bitowego; krawędzie generowane tylko dla bitu zerowego. 8D: hipersześcian ma 256 wierzchołków i 1024 krawędzie. Kołową podstawę przybliża 24-kąt foremny. Geometria źródłowa niezmienna podczas transformacji. Rotacja i,j: xi'=cos(a)xi−sin(a)xj; xj'=sin(a)xi+cos(a)xj. Każda klatka liczona od wierzchołków bazowych i bieżącego kąta. Zmiana wymiaru resetuje płaszczyzny, kąt i pauzuje animację. Reset przywraca 4D i domyślne kontrolki.

Projekcja ortogonalna odrzuca osie >3, dla 2D z=0. Perspektywiczna redukuje ostatnią oś k przez d/(d−x_k), z kontrolą dziedziny i skończoności; d=sqrt(n·max(1,n−2))+1 dla jednostkowego hipersześcianu. Kamera ekranowa ortogonalna z yaw/pitch/zoom, niezależna od nD. Skala oparta na górnym ograniczeniu promienia zamiast automatycznej zmiany przy każdym obrocie. Bufor Canvas ograniczony do 4096 px na oś, DPR <=2. Krawędzie grupowane według osi, punkty opcjonalne. Wymiary wysokie mogą być gęste wizualnie. Ukrycie karty zatrzymuje animację; brak zegara eksperymentalnego.

Testy: tests/web/geometry.test.mjs, rendering.test.mjs oraz smoke_browser.py. Oczekują na exact HEAD. Firefox i fizyczna chronometria pozostają do weryfikacji. Przyszłe moduły Lab w [specyfikacji](../mental-rotation.md); brak sprzętu, VR i analityki w MVP.
