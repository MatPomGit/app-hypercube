# Prywatność, pochodzenie danych i aparatury

Żadne rzeczywiste dane uczestników, nagrania, sekrety, zrzuty twarzy i wrażliwe wyniki nie należą do kodu Git.
W `config/component.json` podaj klasę danych i informacje, czy komponent działa offline, czy wysyła dane na serwer.
Rejestr urządzeń pomiarowych i kontraktów: `MatPomGit/research-autopilot/catalog/equipment/` i `docs/equipment/`.
Rejestr komputerów i sieci: `MatPomGit/homeserver-infra/docs/infrastructure/network/`.
Dla adapterów zachowaj `equipment_id`, typ/wersję SDK, jednostki, współrzędne, źródła timestampów, kalibrację, parametry i status pomiarowy.
Numer seryjny jest właściwością kanonicznego, kontrolowanego rejestru; nie publikuj go w publicznej dokumentacji bez decyzji właściciela.

Explorer 0.1.0: stan wizualizacji jest ulotny, bez kont, telemetrii, danych uczestników, zapisu lokalnego i zewnętrznych połączeń aplikacji. CSP ogranicza zasoby do same-origin i blokuje connect-src. Hosting GitHub może przetwarzać standardowe dane żądań HTTP niezależnie od aplikacji. Audyt finalnego pakietu wymaga exact SHA.

Explorer webcam demonstration (candidate): camera starts only after explicit user action; image remains in volatile video/canvas buffers, no network transmission or frame export. Manual local JSON export contains derived estimates and calibration features, with no identity fields. Up to 9000 derived sample slots in memory. Stop/hide releases camera and clears full-frame scan, face preview and eye crop buffers, preserving the derived snapshot for local export. Layout changes invalidate live calibration without deleting samples. Explicit Clear or pagehide discards the snapshot; no persistent storage. No participant studies. Physical-device validation and retention protocol NOT_RUN.
