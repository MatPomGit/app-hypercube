# Polityka GitHub Actions

Dla publicznych repozytoriów `app-*` **dopuszcza się GitHub-hosted runners** (np. `ubuntu-latest`) do krótkich, bezpiecznych testów (także standardowy macos-15 dla WebKit, bez większych runnerów i zmian systemowych) `pull_request` i `push`. Nie ma obowiązku używania runnerów lokalnych. Zanim dodasz CI, sprawdź limity, naliczanie kosztów, uprawnienia oraz izolację środowiska; nie ponosimy dodatkowych wydatków bez autoryzacji.

Szablon zawiera `.github/workflows/quality.yml`: w publicznym repo na GitHub-hosted runner uruchamia instalację przypiętych zależności walidatora, `python scripts/validate_repository.py --phase scaffold`, walidację i budowę MkDocs bez publikacji oraz `python -m unittest discover -s tests -v`. Workflow używa wyłącznie uprawnień `contents: read` i nie wydaje pakietów. Dopiero wynik faktycznego uruchomienia można traktować jako dowód PASS.

Dla niezaufanych PR ustaw `permissions: contents: read` i nie przekazuj sekretów. Nie stosuj uprzywilejowanego `pull_request_target` do wykonywania kodu z forków; nie uruchamiaj niezweryfikowanych zmian na stałych, zaufanych runnerach. Sprzętowe i uprzywilejowane testy wymagają osobnego, autoryzowanego trybu; bez takiego testu status to `NOT_RUN`.

Wydawanie pakietów i publikacja Pages są osobnymi, jawnie zatwierdzonymi operacjami. Zobacz [audyt szablonu](../reviews/2026-11-19-template-audit.md).

## Publikacja Hypercube Explorer

Decyzja właściciela 2026-12-10: w tym repozytorium ochrona gałęzi, rulesety, formalny GitHub approval i dodatkowe zatwierdzenie środowiska nie są bramkami publikacji. Nie przywracaj ich w workflow, skryptach ani instrukcjach. Właściciel uruchamia Explorer Pages na main bez parametrów; automatycznie sprawdzane są CI exact SHA, lista plików i integralność pakietu. Zachowaj minimalne uprawnienia i rzeczywiste ograniczenia platformy.
