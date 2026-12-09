# Topologia wdrożenia

Status: NOT_DEPLOYED. Docelowy runtime: przeglądarka z WebGL2. Kod aplikacji w src/web/. Planowane środowisko developerskie: lokalny Vite w izolacji; testowy build statyczny i Playwright Chromium/Firefox. Node LTS i wersje zależności zostaną przypięte podczas E3/E4 na podstawie kompatybilności. Nie wymaga usług ani uprawnień sprzętowych.

Produkcja docelowo GitHub Pages pod /app-hypercube/. Respektować źródła publiczne site/ i zatwierdzone zasoby; zaprojektować deterministyczny etap skopiowania wyłącznie zbudowanych zasobów aplikacji do izolowanego build/site/ zgodnie z polityką Pages. Nie publikować źródeł technicznych ani docs/. Aktualizacja allowlisty i walidacja artefaktu wymagana przed publikacją. Bez CDN. Build i testy w CI nie wdrażają. Zachować istniejące kontrole Python i MkDocs; docelową integrację walidatora z bundlami przetestować przed jakąkolwiek publikacją.

R3: włączenie Pages, ustawienia ochrony main i publikacja wymagają jawnej zgody. Rollback: przywrócenie uprzednio sprawdzonego artefaktu po autoryzacji; brak bieżącego artefaktu produkcyjnego. Dowód wdrożenia obejmuje SHA, zawartość pakietu, URL i rzeczywisty smoke. NOT_RUN.
