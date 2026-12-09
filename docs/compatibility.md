# Macierz zgodności

Dowód historyczny: [CI 48418994955](https://github.com/MatPomGit/app-hypercube/actions/runs/48418994955) na SHA `47a1d8590dee60e57ee187b4a14b4fb2c66200ee`. PR #3 scalono do main `242fcb0fb6b7d4b56235218d9239a2d00935b1fa` z identycznym drzewem. Nowe zmiany wymagają testów exact HEAD.

| Środowisko | Wersja | Zakres wyniku historycznego |
| --- | --- | --- |
| Linux Chrome desktop | 158.0.8127.88 | PASS |
| Linux Firefox desktop | 161.0 | PASS |
| Mobile Chromium | Chrome 158 | emulacja 320/390 px, tap, drag, klawiatura: PASS |
| Mobile WebKit | 27.2 na macOS | emulacja 320/390 px, tap i klawiatura: PASS |
| Fizyczne urządzenia | Android/iOS | NOT_RUN |

Nowy test rozszerza Chromium o rzeczywisty scroll dotykiem, oba silniki o tabulację i pliki licencyjne. WebKit nie emuluje drag przez CDP. Wynik sprzętowy i certyfikacja WCAG nie są deklarowane. Brak wymagań WebGL lub specjalnej aparatury.
