# Publikacja i plan na awarię

Decyzje właściciela z 2026-12-30: hosting **Vercel**, darmowy plan (budżet 0 zł), odbiorcy to kilka osób z kursu, na awarię reaguje właściciel prototypu. Zapis błędów dojdzie razem z PostHogiem.

Zasady Vercela sprawdzone w dokumentacji 2026-12-30: [gałąź produkcyjna](https://vercel.com/docs/git#production-branch), [cofanie wersji](https://vercel.com/docs/instant-rollback), [ochrona podglądów](https://vercel.com/docs/deployment-protection), [limity darmowego planu](https://vercel.com/docs/plans/hobby).

## Ustawienia

| Ustawienie          | Wartość                                                                     |
| ------------------- | --------------------------------------------------------------------------- |
| Repozytorium        | `ab-piotr/doroboty-ai`                                                      |
| Gałąź produkcyjna   | `main`                                                                      |
| Framework           | Vite                                                                        |
| Polecenie budowania | `npm run build`                                                             |
| Katalog wynikowy    | `dist`                                                                      |
| Zmienne i klucze    | brak                                                                        |
| Ochrona             | Standard Protection: podglądy prywatne, adres produkcyjny publiczny         |
| Node.js             | wynika z `package.json` (`>=24 <27`); Vercel może użyć 26, testy były na 24 |

## Publikacja

1. Zapisz zmiany (commit) i uruchom `./scripts/verify`. Znany wyjątek: dwa testy CV w PDF bez Chromium od Playwrighta.
2. Przenieś gotową wersję na `main` i wyślij na GitHub. Zrób to **przed** podłączeniem Vercela: publikuje on `main`, a starsza wersja nie ma informacji, że oferty są fikcyjne.
3. Przy pierwszej publikacji podłącz repozytorium w Vercelu z ustawieniami z tabeli. Później każda wysyłka na `main` publikuje nową wersję.
4. Zapisz numer commita, który widać przy wdrożeniu produkcyjnym w Vercelu.
5. Przejdź [listę kontroli po publikacji](release-checklist.md).

## Gdy coś nie działa

1. Otwórz adres produkcyjny w oknie prywatnym i na telefonie. Jeśli działa, problem może dotyczyć jednej przeglądarki: pomaga „Resetuj scenariusz” w ustawieniach.
2. Jeśli strona nie działa po nowej publikacji: w projekcie na Vercelu, na kafelku **Production Deployment**, kliknij **Instant Rollback**, sprawdź wersję i potwierdź. Darmowy plan pozwala wrócić tylko do bezpośrednio poprzedniej wersji.
3. Przejdź listę kontroli jeszcze raz.
4. Napisz osobom, które mają link, że strona chwilowo nie działa albo już działa.
5. Popraw błąd i opublikuj nową wersję. Po cofnięciu Vercel **nie** podmienia strony automatycznie: na kafelku **Production Deployment** kliknij **Manage**, wybierz nową wersję i potwierdź. Od tej chwili kolejne wysyłki znów publikują się same.

Przy pierwszej publikacji nie ma wersji, do której można wrócić. Do czasu poprawki ustaw ochronę **All Deployments** albo nie wysyłaj linku.

Cofnięcie wersji nie kasuje danych: zmiany odwiedzających są tylko w ich przeglądarkach.
