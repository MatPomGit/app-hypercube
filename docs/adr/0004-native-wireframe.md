# ADR-0004: natywny wireframe bez zależności

Data: 2026-12-09. Status: proposed; implementation in draft PR #2. Poprzedni ADR-0003 proponował Three.js/Vite, lecz rejestr npm w środowisku roboczym jest niedostępny. Dla linii i punktów 2D–10D (maksymalnie 5120 krawędzi) wystarcza Canvas 2D z matematyczną kamerą 3D. Priorytet użytkownika: natychmiastowy start w przeglądarce.

Decyzja robocza: natywne ES modules (.mjs), HTML/CSS, Canvas 2D, bez bundlera i zależności npm. Geometrię przeniesiono z TS do JS bez drugiej kopii. Niezależność domeny od renderera pozostaje. Node służy wyłącznie testom. HTML wymaga HTTP(S), nie file:// dla modułów. Brak WebGL i cieniowania brył; renderowanie druciane. Three.js można ponownie rozważyć przy faktycznej potrzebie brył, WebXR lub wydajności, po pomiarach. Konsekwencja: brak statycznego typecheck TS; rygor testów domenowych i przeglądarkowych pozostaje. Kamera 3D jest ortogonalna na ekranie, niezależna od projekcji nD.

Alternatywy: odroczyć cały MVP do dostępności npm; własny WebGL2; zewnętrzny CDN (odrzucony z uwagi na prywatność/reprodukowalność). Zmiana technologii wymaga potwierdzenia w niezależnej recenzji. ADR-0003 pozostaje zapisem wcześniejszej propozycji, nie obowiązującą decyzją. Dowody nowego SHA: CI pending. Publikacja Pages oddzielna.
