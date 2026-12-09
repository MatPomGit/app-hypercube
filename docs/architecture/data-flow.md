# Przepływy i granice danych

Status PLANNED / NOT_VERIFIED.

MVP: statyczne zasoby -> przeglądarka -> stan kontrolek -> geometria nD -> rotacja -> projekcja -> renderer -> ekran. Brak danych badawczych w MVP. Żadna funkcja nie wymaga połączenia z API. Sieć służy wyłącznie pobraniu zasobów witryny; brak CDN, zewnętrznych fontów i telemetrycznych żądań. Potwierdzić testem sieciowym w przeglądarce.

Późniejszy Lab: konfiguracja i seed -> niezmienny manifest sesji i plan prób -> bodźce -> prezentacja -> odpowiedź i zdarzenia jakości -> transakcja IndexedDB -> lokalny plik JSON/CSV zainicjowany przez użytkownika. Nie wysyłać wyników do hosta statycznego ani do repo. Pseudonimizacja nie oznacza anonimizacji; wersja przeglądarki i parametry ekranu ograniczone do potrzeb walidacji. Separacja demonstracji syntetycznych i danych badawczych; brak danych uczestników do zatwierdzenia protokołu, podstawy przetwarzania, retencji, dostępu i procedury usuwania. Przerwane sesje mają jawny stan, bez automatycznego uznawania częściowej próby za kompletną. Eksport przydziela odpowiedzialność uprawnionemu odbiorcy poza aplikacją.

Źródła: [kontrakt](../contracts.md), [specyfikacja](../mental-rotation.md), [prywatność](../privacy.md), [zagrożenia](../security/threat-model.md). Kontrole: NOT_RUN.
