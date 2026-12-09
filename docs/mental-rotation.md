# Mental Rotation Lab: projekt MR01

**Wersja koncepcji 1.0.0 | 2026-12-09 | PLANNED.** Protokół pilotażowy, bez zgody na rekrutację lub pomiary z udziałem ludzi.

## Konstrukty
Testuje rozpoznawanie tożsamości asymetrycznych obiektów nD przedstawionych przez kontrolowane projekcje. Efekt kąta i transfer mogą wskazywać na uczenie reguł transformacji, lecz wynik sam w sobie nie dowodzi posiadania mentalnej reprezentacji nD. Alternatywy: dopasowanie cech 2D, heurystyki koloru, pamięć bodźców.

## Plan
Najpierw benchmark 3D, następnie 4D i 5D. Warunki robocze: 3 wymiary × 4 kąty (0,60,120,180°) × 2 klasy odpowiedzi × 6 powtórzeń = 144 próby; nie obejmuje prób treningowych i przerw. Konstelacje o stałej liczbie punktów/krawędzi, co najmniej 6 punktów dla pełnej rangi w 5D, asymetria i kontrola degeneracji. Pary same: R ∈ SO(n) i ta sama struktura; different: zmiana struktury z dopasowaniem złożoności; odbicia oddzielny MR02 po weryfikacji nierównoważności. Sprawdzić orientację, projekcję, okluzję i rozróżnialność par oraz klasyfikator prostych cech obrazu przed pilotażem. Rotacje w jednej płaszczyźnie, zbalansowane osie i kąty; przy 0° płaszczyzna jest etykietą warunku, nie różną transformacją. Losowanie deterministyczne, zbalansowanie bloków/wymiarów i mapowania odpowiedzi F/J. Trening z odrębną pulą. Kamera, skala i ekspozycja stałe w próbie; bez animacji i manipulacji w fazie testowej.

Fiksacja 500 ms -> odstęp 200 ms -> dwa statyczne bodźce do odpowiedzi lub limitu ustalonego w pilotażu -> ITI 500 ms. Opcjonalna pewność jako odrębna faza poza RT. Automat: prepare -> fixation -> blank -> stimulus -> response/timeout -> intertrial -> next/end; abort dostępny z każdego stanu. Utrata widoczności/fokusu w fazie pomiaru unieważnia próbę; zachować rekord, nie zastępować potajemnie. Szczegóły [kontraktów](contracts.md).

## Hipotezy i analiza
H1: RT rośnie z kątem; H2: interakcja kąta i wymiaru po kontroli cech projekcji. Wstępny model log(RT) ~ kąt * wymiar + efekty losowe uczestnika i bodźca; poprawność: logistyczny model mieszany. Kąt w stopniach, wymiar jako czynnik. Plan wykluczeń, struktura efektów losowych, analiza mocy i rozdzielenie wyników potwierdzających od eksploracyjnych przed rekrutacją. Wskaźniki: RT, accuracy, d′ (po zdefiniowaniu klasy sygnału i korekty skrajnych proporcji), nachylenie RT; metryki autorskie wymagają walidacji.

## Bramki
1. Walidacja matematyczna i wizualna bodźców, w tym brak prostych wskazówek odpowiedzi; testy z syntetycznymi sesjami.
2. Kwalifikacja techniczna: rzeczywisty monitor, pomiar zewnętrzny latencji ekspozycji i wejścia; dokumentacja klatek, odświeżania, utraty fokusu. Dokładność zegara JS nie zastępuje walidacji.
3. Zatwierdzenie etyczne i ochrony danych, procedura zgody, wycofania, retencji, dostępu i usuwania; dopiero potem pilotaż.
4. Ocena pilotażu, zamrożenie protokołu i analiza mocy; później badanie właściwe.

MR02 (chirality), MR06 (hidden dimension), trening i transfer po kwalifikacji MR01. Integracje lib-eye/lib-signals, sprzęt i WebXR poza pierwszym MVP. Wszystkie dowody empiryczne NOT_RUN.
