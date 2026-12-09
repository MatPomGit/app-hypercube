# Komponenty i interfejsy

Status: PLANNED / NOT_IMPLEMENTED. Jedyny istniejący przykład CLI jest syntetycznym scaffoldem.

| Planowana ścieżka w src/web/ | Odpowiedzialność | Granica |
| --- | --- | --- |
| geometry/hypercube.ts | Topologia i współrzędne | Czyste funkcje |
| geometry/rotation.ts | Rotacje Givensa | Czyste funkcje |
| geometry/projection.ts | Redukcja nD do 3D | Wynik albo jawny błąd |
| rendering/ | Bufory linii/punktów, kamera | Three.js/WebGL2 |
| main.ts, style.css | Stan Explorer i kontrolki | DOM, pętla animacji |

Tworzyć katalogi dopiero przy implementacji. Dane domenowe float64, renderowanie float32 po kontroli skończoności. Wierzchołki według indeksu bitowego; krawędzie generowane tylko dla bitu zerowego. 10D: 1024 wierzchołki i 5120 krawędzi. Geometria źródłowa jest niezmienna; bufor projekcji aktualizowany bez ponownego tworzenia topologii. Rotacja w płaszczyźnie i,j: xi'=cos(a)xi−sin(a)xj; xj'=sin(a)xi+cos(a)xj; pozostałe współrzędne bez zmian. Kolejność składania jawna. Animacja liczona względem orientacji bazowej i czasu, nie przez kumulację błędów w wierzchołkach. Zmiana wymiaru resetuje orientację i nieprawidłowe płaszczyzny; reset przywraca deterministyczny stan. Zegar animacji nie stanowi zegara pomiarowego.

Projekcja ortogonalna: pierwsze trzy współrzędne po rotacji (dla 2D z=0). Perspektywiczna: kolejne redukcje ostatniego wymiaru k aż do 3D, mnożnik d/(d−x_k), d>0, kontrola mianownika i skończoności na każdym kroku. Dobrać bezpieczną odległość kamery projekcyjnej dla dopuszczonych transformacji; wartości spoza dziedziny zwracają jawny błąd, nie NaN i nie ciche klamrowanie. Kamera 3D jest niezależna od projekcji nD.

Testy: liczebności, stopnie, unikalność i Hamming=1 dla 2..10; ortogonalność i zachowanie norm/długości z tolerancją 1e-9 dla jednostkowych współrzędnych float64; kąty 0/90/180°, składanie, odwracanie, przypadki 2D, osobliwości i niepoprawne wejście. Smoke Chromium i Firefox: zmiana wymiaru, rotacja, projekcja, pauza, reset, resize, klawiatura i błąd WebGL. Wszystkie NOT_RUN.

Późniejsze moduły Lab: generator bodźców, protokół i randomizacja, automat prób, zegar, trwały zapis i eksport. Szczegóły w [specyfikacji](../mental-rotation.md). Sprzęt, VR i analityka rozbudowana poza MVP.
