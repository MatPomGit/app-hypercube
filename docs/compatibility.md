# Macierz zgodności

| Środowisko | Wersja | Dowód bazowy | Status |
| --- | --- | --- | --- |
| Linux Chrome desktop | 158.0.8127.88 | [CI main](https://github.com/MatPomGit/app-hypercube/actions/runs/48413693338) | SUPPORTED na bazie |
| Linux Firefox desktop | 161.0 | ten sam CI | SUPPORTED na bazie |
| Wąski viewport 390 px | Chrome/Firefox desktop | ten sam CI, iframe | SUPPORTED na bazie; nie urządzenie |
| Mobile Chromium/WebKit | emulacja | CI 48417644725: awaria sandboxa Chromium i brak bibliotek WebKit Linux; poprawka Chrome/macOS | FAIL na poprzedniej rewizji, retest pending |
| Fizyczne urządzenia | Android/iOS | brak | NOT_RUN |

Baza 88ee9043173437976bada0b1f5e533f3e219391c. Nowy pakiet wymaga ponownego testu exact HEAD. Brak wymagań WebGL lub specjalnej aparatury.
