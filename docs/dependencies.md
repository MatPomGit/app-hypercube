# Zależności i łańcuch dostaw

Zapisz każdy runtime, SDK, manager pakietów, licencję, pakiet i przypiętą wersję/SHA/digest. Plik blokady odpowiedni do platformy jest częścią projektu produkcyjnego.
Repozytoria prywatne i Github Packages mają odrębne reguły uwierzytelniania. Dostęp GitHub App do kodu nie oznacza automatycznego dostępu do prywatnych pakietów.
Repozytoria nadrzędne `arc-*` powinny odczytywać zdalny HEAD każdej zależności w trybie audytu bieżącego, ale odtwarzać badanie `msc-*` na historycznie przypiętych wersjach.
Wymagana osobna weryfikacja licencji SDK, modeli i assetów, także Unity oraz rozszerzeń natywnych.

## Profil Web MVP
Natywne moduły ES i Canvas 2D; brak pakietów npm i lockfile (NOT_APPLICABLE). Node 22.16.0 wyłącznie do testów domenowych; Python i przypięte requirements-ci.txt do walidacji szkieletu. Chrome/Chromium oraz Firefox dostarczone przez środowisko CI, wersje raportowane przez smoke; preferowany stabilny systemowy Chrome. Brak wyłączania sandboxa. [ADR-0004](adr/0004-native-wireframe.md) uzasadnia zmianę wcześniejszego stosu. Weryfikacja zależności i licencji przed wydaniem pozostaje obowiązkowa.

Runtime Explorer: brak zależności pakietowych i zewnętrznych zasobów. Lokalny model OpenCV 4.12.0 LBP frontal face, Apache-2.0, źródło data/lbpcascades/lbpcascade_frontalface.xml, blob 59850cb9c06de9941f4c1ecbf2c054e476c9b5c7; konwersja parametrów do face.mjs. Testowy obraz astronaut.png (NASA, domena publiczna, scikit-image v0.24.0, blob 834cda0012478c5edc8d43bade96d315dedeaab4) nie jest publikowany. Artefakt zawiera Apache-2.0 i NOTICE. Piny bezpośrednie CI nie są pełnym lockfile. Playwright 1.65.3 i pip-audit 2.10.1 to narzędzia testowe; skan CVE, inwentaryzacja licencji i weryfikacja ich wyników w CI. pip check jest kontrolą spójności, nie skanem podatności.

CI 48418549633 ujawnił podatności pip 25.0.1; wymagania przypinają pip 26.2 wskazane jako wersja naprawcza. [CI 48418994955](https://github.com/MatPomGit/app-hypercube/actions/runs/48418994955) na 47a1d8590dee60e57ee187b4a14b4fb2c66200ee: pip-audit nie wykrył znanych podatności; nowy HEAD wymaga retestu. Audyt obejmuje izolowany venv zamiast pakietów obrazu runnera.

Przegląd dystrybucji: artefakt zawiera wyłącznie własne moduły geometrii/renderingu, HTML, CSS i LICENSE/NOTICE; lokalny model LBP, brak fontów, obrazów i kodu z CDN. Inwentaryzacja CI jest odrębna od dystrybucji; mergedeep 1.3.4 ma pole License UNKNOWN, ale [licencja upstream v1.3.4](https://github.com/clarketm/mergedeep/blob/v1.3.4/LICENSE) zawiera tekst MIT. Pakiet nie jest dystrybuowany. Właściciel potwierdza prawa do całego kodu i zgodę na publikację; brak takiej decyzji oznacza HOLD. Pełny lockfile CI pozostaje do rozważenia, runtime bez zależności pakietowych.
