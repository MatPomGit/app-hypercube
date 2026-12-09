# Zależności i łańcuch dostaw

Zapisz każdy runtime, SDK, manager pakietów, licencję, pakiet i przypiętą wersję/SHA/digest. Plik blokady odpowiedni do platformy jest częścią projektu produkcyjnego.
Repozytoria prywatne i Github Packages mają odrębne reguły uwierzytelniania. Dostęp GitHub App do kodu nie oznacza automatycznego dostępu do prywatnych pakietów.
Repozytoria nadrzędne `arc-*` powinny odczytywać zdalny HEAD każdej zależności w trybie audytu bieżącego, ale odtwarzać badanie `msc-*` na historycznie przypiętych wersjach.
Wymagana osobna weryfikacja licencji SDK, modeli i assetów, także Unity oraz rozszerzeń natywnych.

## Docelowy profil Web (proposed)
TypeScript, Three.js, Vite, test runner i Playwright; Node LTS tylko na etapie budowy/testów. Wersje i integralność lockfile ustalić podczas E4 na podstawie zweryfikowanej dostępności, kompatybilności i licencji; npm ci bez globalnej instalacji. Brak przypiętych zależności Web na etapie E3. Brak CDN w artefakcie i zewnętrznych usług runtime.
