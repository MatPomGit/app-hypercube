# Topologia wdrożenia

Explorer MVP działa przez HTTP(S), natywne ES modules i Canvas 2D. Źródło kodu jest wyłącznie w src/web/. Builder build_web.py tworzy pakiet deweloperski; build_pages.py buduje produkcyjnego kandydata build/site/ z jawnej listy modułów i plików licencyjnych, a następnie deterministyczne pages.tar i pages-evidence.json (SHA źródła, plików i archiwum). Żadna czynność budowania nie publikuje strony. Osobny, domyślny MkDocs preview build/docs-preview kontroluje politykę site/ bez upubliczniania dokumentacji wewnętrznej.

Smoke produkcyjnego pakietu używa prefiksu /app-hypercube/ i rzeczywistych Chrome/Firefox w izolowanym profilu. GitHub Actions zachowuje testowane archiwum i manifest. Wdrożenie jednym ręcznym uruchomieniem Explorer Pages przez właściciela na main (bez parametrów), z automatycznym ustaleniem dokładnego SHA, najnowszego CI i digestu, kontrolą provenance, integralności archiwum i aktualności main. Standardowe środowisko github-pages obsługuje deployment; żadna dodatkowa konfiguracja administracyjna nie jest warunkiem. Preflight zachowuje testy negatywne. Stan rzeczywistej konfiguracji Pages: UNAVAILABLE; deployment NOT_RUN.

Rollback: przy pierwszej publikacji wycofanie witryny przez właściciela, później nowy zatwierdzony commit odtwarzający zawartość zachowanego pakietu. Brak automatycznej publikacji po merge. Szczegóły w docs/runbook.md.
