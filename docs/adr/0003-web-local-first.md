# ADR-0003: statyczna aplikacja Web i lokalne dane

Data: 2026-12-09. Status: proposed. Kontekst: Issue #1, potrzeba natychmiastowego uruchomienia z przeglądarki i późniejszych powtarzalnych eksperymentów.

Decyzja proponowana: TypeScript + Three.js + Vite, WebGL2, bez frameworka UI i bez backendu. Geometria nD niezależna od renderera. Explorer i przyszły Lab mają oddzielny stan; zapis danych uczestników wyłącznie lokalny (IndexedDB i eksport). W MVP nie rejestrować danych uczestników. Dystrybucja statyczna zgodna z Pages, bez automatycznej publikacji.

Alternatywy: Unity WebGL (cięższy runtime i build), własny WebGL (większy koszt utrzymania), React (zbędny na etapie MVP), backend (koszt, prywatność i dodatkowa infrastruktura), jsPsych (do ponownej oceny przy Lab, nie potrzebny Explorerowi).

Konsekwencje: limit zasobów przeglądarki, konieczność obsługi WebGL2 i osobnej kwalifikacji czasu ekspozycji; IndexedDB nie jest centralnym magazynem i może podlegać ograniczeniom retencji przez przeglądarkę. Reprodukcja dzięki wersjonowaniu konfiguracji i artefaktu. Zależności i wersje zostaną ustalone przy implementacji. Dowody NOT_RUN; [kontrakty](../contracts.md), [wdrożenie](../architecture/deployment.md).
