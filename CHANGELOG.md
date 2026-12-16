# Historia zmian

## [0.4.0] (kandydat)

- 2026-12-16: dodano domyślną okluzję z buforem głębokości dla ścian, krawędzi i wierzchołków oraz opcjonalny tryb przezroczysty. Poprawiono kontrast powierzchni i dodano regresję renderowania.

## [0.3.1] (kandydat)

- 2026-12-16: powiększono obszar wizualizacji, przeniesiono tytuł na płótno i usunięto podtytuł. Dodano regresję układu.

## [0.3.0] (kandydat, jeszcze niewdrożony)

- 2026-12-16: ujednolicono numer wersji źródeł i interfejsu oraz zaktualizowano instrukcję wdrożenia.

- 2026-12-15: przyciemniono wierzchołki zasłonięte przez ściany w rzucie.

- 2026-12-15: dodano rodzinę kul z przekrojami 3D oraz eksplorację komórek o pełnej podstawie trójkątnej i kołowej.

- 2026-12-15: nazwa aktualnej figury wyświetla się przy wymiarze.

- 2026-12-15: ograniczono wymiary do 8D i dodano podstawę kołową (24 odcinki obwodu).

- 2026-12-15: dodano trójkątną podstawę i jej rozszerzenia.

- 2026-12-15: dodano izolację komórki, zachowanie trybu Cell Explorer przy zmianie 4D ↔ 5D i test kontrastu renderera w obu projekcjach.

- 2026-12-15: jaśniejsze ściany zwrócone ku obserwatorowi, ciemniejsze tylne; w 5D domyślnie sześć pierwszych płaszczyzn obrotu.

- 2026-12-15: Cell Explorer obsługuje 40 sześciennych komórek 3D w 5D. Wybór ośmiu komórek w 4D pozostaje bez zmian.

- 2026-12-15: domyślnie ukryta siatka XY, zachowanie stanu animacji przy zmianie wymiaru, renderowalny niewidoczny element video i odporna mediana próbek kalibracji. Dokładność fizyczna NOT_RUN.

- 2026-12-13: poprawiono detekcję małych źrenic (również przy ciemnym artefakcie brzegowym), stabilność wyboru oka przed kalibracją oraz fallback zegara wideo przy braku pierwszego callbacku. Zachowano progi kalibracji, walidację i lokalność danych; fizyczna dokładność NOT_RUN.

- 2026-12-12: kompaktowe pole Canvas, większy udział wizualizacji mobilnej, kierunkowe oświetlenie i modulacja barwy głębokością; ograniczona kumulacja jasności ścian 4D/5D. Regresja dopasowania, kolejności i animacji cieniowanej.

- 2026-12-10: automatyczna detekcja twarzy (lokalny klasyfikator LBP OpenCV), kadrowanie podglądu, automatyczne obszary oczu i start kalibracji, wydłużone okna i pokrycie świeżych klatek; zachowano niezależną walidację, lokalny eksport i zgodę kamery. Testy CI oraz dokładność fizyczna oczekują.

- 2026-12-10: domyślna animacja XY/XZ/XW i większy, stale widoczny canvas; niezależne przewijanie panelu sterowania, także w układzie mobilnym. Regresje startu, resetu, przewijania i kalibracji gaze.

- 2026-12-10: zwiększono limit smoke przeglądarki z 25 do 90 s po opóźnionym starcie Firefox na main (run 48592089222); zachowano wszystkie asercje i wymagany jawny PASS, dodano diagnostykę czasu i kodu wyjścia.

- 2026-12-10: decyzja właściciela usuwa dodatkowe wymagania administracyjne publikacji Pages; jeden ręczny workflow bez parametrów, automatyczne CI, kontrola aktualnego main, integralności i provenance. Plan rulesetu i jego walidator wycofano. Nowe CI oczekuje.

- 2026-12-10: 0.2.1 candidate, preserve derived gaze snapshot after scroll/resize/stop, clear stale gaze on frame gap, bound calibration retries and report coverage; synthetic browser lifecycle regression. Actual camera accuracy and deployment remain unverified.

- 2026-12-10: candidate 0.2.0 adds optional local fixed-head webcam gaze demonstrator, nine-point calibration, four held-out targets, density/trajectory overlay and local JSON export. Synthetic tests added; physical accuracy and CI pending. No third-party model or participant measurement.

- 2026-12-10: połączono zakresy PR #7 i #8; wycofano historyczny workflow pierwszej publikacji. Jeden ręczny workflow Explorer Pages, bez parametrów, z zachowaniem bramek. Wspólne CI i recenzja oczekują.

- 2026-12-10: Explorer Pages, ręczna publikacja przez właściciela bez pól SHA/CI/digest; automatyczny wybór najnowszego CI exact main, raport kandydata i jawny błąd GATE_UNENFORCED zamiast kodu jq 4. Zachowano kontrole i atestację. CI/review oczekują.

- 2026-12-09: rozdzielono domyślną ścieżkę preview MkDocs od produkcji, wydzielono testowalny preflight publikacji i rozszerzono pomiar animacji 10D o próbki kąta/obrazu oraz porównywalny stan sterty. Uzupełniono testy scroll, tabulacji i licencji; publikacja odrębna.

- 2026-12-09: produkcyjny kandydat Pages z kontrolą modułów, licencją, manifestem i deterministycznym archiwum; niezależny preview MkDocs. Dodano obsługę błędu startu, przewijanie dotykowe i testy granicy pakietu. Publikacja pozostaje odrębna.

- 2026-12-09: potwierdzono smoke Chrome i Firefox na HEAD d9c6b23; dodano deterministyczną budowę i weryfikację statycznego pakietu Explorer, testy negatywne i smoke z tego samego pakietu. Bez zmian polityki Pages i bez publikacji.

- 2026-12-09: rozszerzono smoke do Chrome/Firefox z lokalnym raportem, kontrolą animacji, pauzy, rozmiaru okna i zasobów; preferencja systemowego Chrome po awarii sandboxa Chromium. Dodano test braku Canvas, ograniczono powtarzanie komunikatów live region i wprowadzono ścisłą listę plików pakietu testowego.

- 2026-12-09: dodano statyczny Explorer z natywnymi modułami ES i Canvas 2D, kamerą 3D, kontrolkami rotacji, projekcji, animacji i wymiaru. Zastąpiono TypeScript w domenie równoważnymi modułami JS bez duplikacji; brak zależności npm. Dodano testy kamery i smoke Chromium. Publikacja i walidacja pozostają odrębne.

- 2026-12-09: dodano czyste moduły geometrii hipersześcianów 2D–10D, rotacji Givensa i projekcji ortogonalnej/perspektywicznej oraz 30 testów domenowych. Naprawiono fixture testu inicjalizatora po konfiguracji metadanych. Renderer pozostaje do implementacji.

- 2026-12-09: skonfigurowano metadane Hypercube Explorer (profil Web); opracowano architekturę, plan MVP i projekt protokołu MR01. Kod użytkowy oraz walidacja pomiarowa pozostają do wykonania.

- 2026-11-29: doprecyzowano ARCHITECTURE.md, polecenia agentów i limity dokumentacji.

- 2026-11-29: ROADMAP M0–M7, obliczanie postępu i walidacja CI.

- 2026-11-20: wydzielono źródła GitHub Pages w `pages/` zamiast `docs/`, wprowadzono allowlistę i wykrywanie instrukcji agentowych oraz notatek redakcyjnych. Usunięto `CONTRIBUTING.md` i powiązane odsyłacze.

- 2026-11-20: dodano strukturę architektury, Code of Conduct, governance i support, model zagrożeń, ADR bezpieczeństwa, runbook oraz politykę limitów znaków. Walidator dokumentacji z testami regresyjnymi jest częścią scaffold CI.

- 2026-11-20: ujednolicono kontrakt agentów APP z zasadami Research Autopilot, HomeServer i PRz: R0-R3, DoR/DoD, exact-SHA, granice uprawnień, bezpieczne merge/release, współpraca agentów i pięć lokalnych profili; dodano testy spójności dokumentacji.

- 2026-11-20 (E4.0 hardening): kontrolowane błędy dla boolowskiego JSON Schema i nieskalarnych SPDX; blokada ponownego inicjalizowania aplikacji wydanej; testy regresyjne oraz `pip check` w CI.

- 2026-11-20 (E4.0): inicjalizator metadanych app, syntetyczny przykład CLI i smoke test, mocniejsze kontrole SemVer, CFF, statusu release, SPDX i integralności raportów testowych. Pozostaje odrębna konfiguracja zasad ochrony gałęzi i rzeczywista atestacja wydania.

- Wersja początkowa szablonu. Nie jest to wydanie oprogramowania.

- 2026-11-19: dodano bezpieczny CI szablonu, walidację JSON Schema / RFC 3339 i YAML, testy negatywne, kontrolę podejrzanych plików oraz wzmocnioną bramkę wydania z SHA i sumami kontrolnymi. Wydanie aplikacji nadal pozostaje zablokowane do czasu rzeczywistych testów i zatwierdzenia.

### E4.0 — utwardzenie walidacji i weryfikacji PR #5

- Testy PR wykonują dokładne SHA gałęzi HEAD, a nie domyślny syntetyczny merge SHA.
- W CI budowana i kontrolowana jest wynikowa witryna MkDocs bez publikacji.
- Rozszerzono filtr poleceń agentowych i aktywnego HTML, walidację tytułu aplikacji oraz regresję negatywną.
- Ustawienia rulesetu `main` wymagają odrębnej administracyjnej zmiany; automatyczny PASS nie oznacza approval ani merge.
