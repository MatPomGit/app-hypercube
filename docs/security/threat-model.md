# Model zagrożeń aplikacji

**Status: PROPOSED / NOT_VERIFIED.** Projekt lokalnej aplikacji przeglądarkowej, bez backendu. Brak pomiarów uczestników w MVP.

| Zagrożenie | Planowana kontrola | Dowód |
| --- | --- | --- |
| Niezweryfikowane zależności | Lockfile, przegląd pochodzenia i licencji, izolowany CI bez sekretów | NOT_RUN |
| Wstrzyknięcie treści | Brak dynamicznego HTML z nieufnych wejść; walidacja parametrów | NOT_RUN |
| Przeciążenie CPU/GPU lub osobliwości | Wymiar 2..10, ograniczona liczba elementów, jawny błąd projekcji, zwalnianie zasobów | NOT_RUN |
| Ujawnienie danych | Brak telemetrii, CDN i przesyłania wyników; kontrola sieci i zawartości buildu | NOT_RUN |
| Utrata sesji Lab | Transakcyjny zapis, status częściowej sesji i lokalny eksport | NOT_RUN |
| Fałszywy wynik czasowy | Monotoniczny zegar, flagi jakości, zewnętrzna kwalifikacja chronometrii | NOT_RUN |
| Ujawnienie w Pages | Allowlista, ręczny audyt artefaktu, osobna zgoda publikacyjna | NOT_RUN |

Przyszłe dane pseudonimizowane wymagają odrębnej oceny prawnej, etycznej i retencji. Lokalny profil przeglądarki i wyeksportowany plik pozostają granicami zaufania; nie deklarujemy szyfrowania aplikacyjnego. Brak danych badawczych i identyfikujących w Git. Przed wydaniem skonfigurować prywatny kanał zgłoszeń. Zobacz [SECURITY](../../SECURITY.md), [przepływy](../architecture/data-flow.md), [prywatność](../privacy.md).
