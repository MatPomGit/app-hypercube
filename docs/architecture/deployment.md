# Topologia wdrożenia

Status: NOT_DEPLOYED. Runtime: przeglądarka z ES modules i Canvas 2D. Źródła aplikacji w src/web/ stanowią samodzielny statyczny pakiet bez bundlera. Lokalny test: python -m http.server 8000 --bind 127.0.0.1 --directory src/web; otworzyć http://127.0.0.1:8000/. HTTP(S) jest wymagane dla modułów.

Smoke w CI kopiuje pakiet do tymczasowego katalogu /app-hypercube/ i uruchamia Chrome/Chromium. To dowód lokalnego hostowania statycznego, nie publikacji. Test Firefox pozostaje odrębny.

Produkcja docelowo GitHub Pages pod /app-hypercube/. Wymaga odrębnej, jawnie zatwierdzonej integracji źródeł i allowlisty z izolowanym site/ oraz build/site/ zgodnie z polityką Pages. Obecny MkDocs buduje tylko stronę informacyjną, nie aplikację. Nie publikować docs/ ani całego repozytorium. Zachować istniejące kontrole Pages; osobny audyt wszystkich publicznych plików JS/CSS i artefaktu. Brak deploymentu w CI.

R3: ustawienia ochrony main, włączenie Pages i publikacja wymagają jawnej zgody. Rollback: przywrócenie zweryfikowanego artefaktu po autoryzacji. Brak obecnego wdrożenia produkcyjnego.
