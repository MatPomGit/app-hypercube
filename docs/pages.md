# GitHub Pages dla aplikacji `app-*`

**Status:** kandydat Explorer; konfiguracja publikacji wymaga R3. Strona publiczna jest wizytówką i dokumentacją użytkową aplikacji, **nie interfejsem wewnętrznym repozytorium** ani miejscem przechowywania danych pomiarowych. Niniejsze wytyczne dotyczą aplikacji desktop, web, Android, Unity i aplikacji współpracujących z aparaturą.

## 1. Granica publikacji

- Materiały redakcyjne pozostają w `site/`; kod aplikacji i licencje dopuszcza wyłącznie jawny profil `explorer_profile`. Dokumentacja techniczna, polityki agentów, ADR, logi i konfiguracja pozostają poza witryną.
- W `mkdocs.yml` wymagane są `docs_dir: site` i `site_dir: build/docs-preview`. `config/pages-policy.json` określa jawnie dopuszczone pliki źródłowe, hashe SHA-256 statycznych zasobów motywu i zatwierdzone obrazy. Motyw `mkdocs` ma `highlightjs: false`, aby nie ładować kodu z CDN. Aktualizację listy uzasadnij przeglądem diff.
- Nie używaj w ustawieniach GitHub Pages trybu „Deploy from a branch” wskazującego `main`, root ani `/docs`. Preferuj oddzielnie zatwierdzony workflow publikujący **wyłącznie zbudowany katalog `build/site/`**, z minimalnymi uprawnieniami i kontrolowanym środowiskiem. Alternatywna gałąź `gh-pages` może zawierać wyłącznie zatwierdzone pliki wynikowe.
- Workflow Explorer Pages jest ręcznie inicjowany przez właściciela: Actions → Explorer Pages → Run workflow (main), bez parametrów. Ten świadomy wybór zatwierdza publikację konkretnego SHA zdarzenia; kandydat, CI i digest są rozpoznawane automatycznie. Kontrole CI i integralności są automatyczne; dodatkowa konfiguracja administracyjna ani osobne zatwierdzenie środowiska nie stanowią warunku. Merge PR sam nie uruchamia standardowego deploymentu.

## 2. Zawartość i nawigacja

Publiczna strona ma odpowiedzieć na pytania: **czym jest aplikacja, co robi, dla kogo, jakie ma ograniczenia, jak ją bezpiecznie uzyskać i skąd pochodzą aktualne informacje**. Krótki zakres zalecanych podstron, dodawanych *tylko gdy istnieje treść*:

| Sekcja | Zawartość użytkowa |
| --- | --- |
| Start | Przeznaczenie, główne funkcje, platforma, reprezentatywny zrzut interfejsu |
| Funkcje | Istniejące możliwości; wyraźne rozróżnienie demonstracji i funkcji zweryfikowanych |
| Instalacja | Wymagania, wersja, obsługiwane systemy, link do rzeczywistego wydania i sum kontrolnych |
| Obsługa | Krótka instrukcja, format eksportu, znane ograniczenia kompatybilności |
| Prywatność | Rzeczywiste operacje na danych, sieć, przechowywanie, zgody, kontakt bezpieczeństwa |
| Wydania | Changelog użytkowy, data i wersja, odnośnik do zatwierdzonego GitHub Release |

Dla desktop/Android pokaż wymagania OS, instalację i uprawnienia. Dla web opisz wymagania przeglądarki i działanie sieciowe. Dla Unity/XR rozdziel kompatybilność wersji silnika i sprzętu. Dla aplikacji pomiarowej podaj obsługiwane urządzenia, firmware/SDK, wymaganą kalibrację i status **rzeczywistej** weryfikacji. Nie kopiuj do strony prywatnych identyfikatorów urządzeń, danych uczestników ani operacyjnych instrukcji dla agentów.

Pisz po polsku lub w jawnie utrzymywanych wersjach językowych. Nazwy zakładek odpowiadają nagłówkom i treściom podstron. Nie publikuj pustych sekcji, tekstów „do uzupełnienia”, notatek redakcyjnych, komunikatów dla właściciela, wytycznych do zarządzania repozytorium, promptów ani instrukcji dla AI. **Nie twórz publicznej strony CONTRIBUTING.**

## 3. Projekt interfejsu i dostępność

Witryna powinna być responsywna, czytelna na telefonie i w trybie ciemnym, jeśli motyw go obsługuje. Stosuj poprawną hierarchię nagłówków, kontrast i obsługę klawiatury zgodne z WCAG 2.2 AA jako cel weryfikacji; tekst alternatywny dla obrazów i podpisy dla materiałów demonstracyjnych. Nie używaj automatycznie odtwarzanych mediów, agresywnych animacji ani sztucznych deklaracji certyfikacji. Testuj linki, kolejność tabulacji, skalowanie tekstu i szerokość tabel. Nie dodawaj skryptów analitycznych, zewnętrznych fontów/CDN ani trackerów bez uprzedniej oceny prywatności i zgody.

Obrazuj aplikację rzeczywistymi zrzutami, fotografiami pozbawionymi metadanych lokalizacji i identyfikatorów, albo czytelnie oznaczonymi ilustracjami poglądowymi. Dane demonstracyjne powinny być syntetyczne. Przed zatwierdzeniem sprawdź EXIF/XMP/IPTC, miniatury, komentarze, podpisy, osadzone pliki i zasoby SVG; **automatyczny filtr nie zastępuje przeglądu multimediów**. Obrazy i skrypty muszą znaleźć się w zatwierdzonej liście plików, a kod JS/CSS przejść osobny audyt.

## 4. Kontrola bezpieczeństwa przed każdą publikacją

1. Ustal exact SHA źródeł, właściciela decyzji, docelową widoczność strony, domenę, konfigurację ustawień Pages i platformę docelową. Prywatność repozytorium **nie gwarantuje prywatności witryny**.
2. Uruchom `python scripts/validate_pages.py`, `python -m mkdocs build --strict --site-dir build/docs-preview` i `python scripts/validate_pages.py --site-dir build/docs-preview`; dodatkowo `python scripts/build_pages.py --sha "$(git rev-parse HEAD)"` i ten sam skrypt z `--check`. Walidatory obejmują odpowiednie źródła i pliki wynikowe obu profili. Budowanie nie publikuje strony.
3. Zweryfikuj listę **wszystkich** plików w `build/site/`; sprawdź dozwolone skrypty motywu i brak niezatwierdzonych inline scripts, ścieżek wewnętrznych, sekretów, metadanych zdjęć i notatek skierowanych do agenta. Sprawdź końcowy render oraz linki z poziomu przeglądarki.
4. Sprawdź aktualne CI na exact SHA i publiczną zawartość. Ręczne uruchomienie przez właściciela jest decyzją publikacyjną; wynik deploymentu dokumentuj oddzielnie. Po wdrożeniu sprawdź **rzeczywistą** publiczną stronę i plan wycofania.

**Granica zaufania:** kontrola syntaktyczna i regex wykrywają jedynie znane wzorce. Każdy nowy motyw, plugin, zależność MkDocs, obraz, zasób JS lub zmiana konfiguracji publikacji wymaga ponownej analizy. Nigdy nie traktuj wyniku „PASS: pages” jako automatycznej zgody na upublicznienie.

## 5. Aktualizacje i wycofanie

Zmiany treści utrzymuj wraz z wersją aplikacji i publicznym changelogiem, ale **nie łącz automatycznie release aplikacji z publikacją Pages**. W razie wykrycia wycieku wyłącz publiczne źródło, ustal zawartość i SHA, przywróć sprawdzony build lub wycofaj witrynę; zachowaj minimalny bezpieczny zapis incydentu zgodnie z `docs/security/incident-response.md`. Usunięcie z bieżącej strony nie gwarantuje usunięcia kopii w pamięci podręcznej lub archiwach.

## Profil produkcyjny Hypercube Explorer (propozycja E4 do recenzji)
Kod wykonywalny pozostaje w src/web; materiały redakcyjne w site/. Jawne explorer_profile w config/pages-policy.json dopuszcza wyłącznie wskazane moduły, HTML/CSS oraz LICENSE/NOTICE. scripts/build_pages.py weryfikuje źródło, treść, moduły, symlinki i identyczność wyjścia build/site; deterministyczny tar i manifest poza katalogiem publicznym. Dotychczasowy walidator MkDocs zachowuje pełne kontrole, a CI używa build/docs-preview. Nie mieszać tych dwóch profili. R3: wymagane zatwierdzenie polityki, autoryzacja właściciela, ręczne wdrożenie i test publicznego runtime.

Historyczny wyjątek pierwszej publikacji R3 z 2026-12-09 dotyczył wyłącznie tar SHA-256 68dd7ac08fc1c0ad4078c0df0c5c0b77ce98a4912c8ccd2642948ae669705dec. Workflow pages-initial.yml wycofano z kandydata 0.2.0. Obowiązuje jedna ścieżka: ręczny Explorer Pages, bez parametrów, przez właściciela. Standardowe środowisko github-pages służy wyłącznie do technicznej obsługi Pages. Kontrola provenance i allowlista pozostają automatyczne. Decyzja właściciela 2026-12-10: usuń wymagania administracyjne z procesu i nie przywracaj ich.
