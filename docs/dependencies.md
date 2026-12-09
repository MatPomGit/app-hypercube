# Zależności i łańcuch dostaw

Zapisz każdy runtime, SDK, manager pakietów, licencję, pakiet i przypiętą wersję/SHA/digest. Plik blokady odpowiedni do platformy jest częścią projektu produkcyjnego.
Repozytoria prywatne i Github Packages mają odrębne reguły uwierzytelniania. Dostęp GitHub App do kodu nie oznacza automatycznego dostępu do prywatnych pakietów.
Repozytoria nadrzędne `arc-*` powinny odczytywać zdalny HEAD każdej zależności w trybie audytu bieżącego, ale odtwarzać badanie `msc-*` na historycznie przypiętych wersjach.
Wymagana osobna weryfikacja licencji SDK, modeli i assetów, także Unity oraz rozszerzeń natywnych.

## Profil Web MVP
Natywne moduły ES i Canvas 2D; brak pakietów npm i lockfile (NOT_APPLICABLE). Node 22.16.0 wyłącznie do testów domenowych; Python i przypięte requirements-ci.txt do walidacji szkieletu. Chrome/Chromium oraz Firefox dostarczone przez środowisko CI, wersje raportowane przez smoke; preferowany stabilny systemowy Chrome. Brak wyłączania sandboxa. [ADR-0004](adr/0004-native-wireframe.md) uzasadnia zmianę wcześniejszego stosu. Weryfikacja zależności i licencji przed wydaniem pozostaje obowiązkowa.

Runtime Explorer: brak zależności pakietowych i zewnętrznych zasobów. Artefakt zawiera Apache-2.0 i NOTICE. Piny bezpośrednie CI nie są pełnym lockfile. Playwright 1.65.3 i pip-audit 2.10.1 to narzędzia testowe; skan CVE, inwentaryzacja licencji i weryfikacja ich wyników w CI. pip check jest kontrolą spójności, nie skanem podatności.

CI 48418549633 ujawnił podatności pip 25.0.1; wymagania przypinają pip 26.2 wskazane jako wersja naprawcza. Retest exact HEAD wymagany. Audyt obejmuje izolowany venv zamiast pakietów obrazu runnera.
