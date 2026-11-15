# PuzzleQuiz

Mobilna gra edukacyjna łącząca quiz tematyczny z układanką typu puzzle. Projekt powstaje w ramach pracy dyplomowej i jest obecnie na etapie prototypu.

## Idea gry

Gracz wybiera kategorię oraz planszę, a następnie uzupełnia układankę. Docelowo może korzystać z dwóch powiązanych aktywności:

- **Quiz** — poprawna odpowiedź odsłania losowy, nieuzupełniony fragment układanki.
- **Puzzle** — umieszczenie puzzla we właściwym miejscu uzupełnia układankę i przełącza quiz na kolejne pytanie.

Panel aktywności pozwoli swobodnie przełączać się między pytaniami a dostępnymi puzzlami. Obie aktywności prowadzą do ukończenia tej samej planszy i korzystają ze wspólnego limitu błędów. Rozgrywka odbywa się bez limitu czasu.

Treści są dołączone do aplikacji, aby rozgrywka mogła działać offline. Backend odpowiada za konta użytkowników i synchronizację postępu.

## Stan projektu

Repozytorium zawiera prototyp klienta mobilnego i backendu. Zakres implementacji jest rozwijany w kierunku pierwszej wersji MVP.

Obecna implementacja obejmuje:

- ekrany powitalny, rejestracji i logowania, kategorii, plansz, gry, wyniku oraz profilu;
- lokalne definicje kategorii, plansz i pytań;
- logikę oceny odpowiedzi, losowania odsłanianych fragmentów, punktacji oraz sukcesu i porażki;
- uproszczony widok układanki z licznikiem odsłoniętych fragmentów;
- lokalny zapis postępu oraz integrację z API profilu i synchronizacji;
- testy wybranych reguł gry.

Nawigacja korzysta z Expo Router, postęp jest zapisywany w SQLite, a token sesji w SecureStore. Planowane zmiany obejmują renderowanie ilustracji i przeciąganie puzzli oraz przełączany panel aktywności.

**Uwierzytelnianie ma charakter demonstracyjny.** Backend wydaje losowe tokeny sesji, przechowuje ich skróty i weryfikuje nagłówek `Authorization: Bearer`. Nadal stosuje uproszczone haszowanie haseł. Prototyp wymaga zmian przed wdrożeniem produkcyjnym.

## Technologie

| Obszar | Obecne rozwiązanie |
| --- | --- |
| Aplikacja mobilna | React Native, Expo, TypeScript |
| Nawigacja | Expo Router |
| Lokalny zapis danych | Expo SQLite; token sesji w Expo SecureStore |
| Backend | Python, FastAPI, Pydantic |
| Baza danych serwera | PostgreSQL, SQLAlchemy, Alembic; SQLite jako lokalny wariant domyślny |
| Testy logiki klienta | Vitest |

## Struktura repozytorium

| Katalog | Odpowiedzialność |
| --- | --- |
| `client/src/app/` | Trasy Expo Router |
| `client/src/account/`, `catalog/`, `game/` | Ekrany i logika poszczególnych funkcji |
| `client/src/components/` | Współdzielone komponenty interfejsu |
| `client/src/models/` | Typy danych klienta |
| `client/src/content/` | Treści dołączone do aplikacji |
| `client/src/progress/`, `storage/` | Postęp, synchronizacja i lokalna baza |
| `client/src/config/` | Motyw i parametry rozgrywki |
| `client/src/services/api/` | Komunikacja z backendem |
| `backend/app/models/` | Modele bazodanowe SQLAlchemy |
| `backend/app/schemas/` | Schematy Pydantic danych API |
| `backend/app/routes/` | Endpointy HTTP |
| `backend/app/services/` | Operacje konta, profilu i postępu |
| `backend/app/dependencies/` | Uwierzytelnienie żądań przez Depends |
| `backend/migrations/` | Migracje bazy danych |

Konfiguracja, połączenie z bazą i funkcje bezpieczeństwa backendu znajdują się
odpowiednio w `config.py`, `database.py` i `security.py`.

## Uruchomienie lokalne

Potrzebne są Node.js z npm, Python oraz urządzenie lub emulator zgodny z wersją Expo używaną w projekcie. PostgreSQL jest wymagany przy wyborze tego wariantu bazy.

### Backend

Przykład dla PowerShell, z głównego katalogu repozytorium:

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Bez konfiguracji backend korzysta z lokalnej bazy SQLite. Aby używać PostgreSQL, przed uruchomieniem serwera skopiuj `backend/.env.example` do `backend/.env`, ustaw `PUZZLEQUIZ_DATABASE_URL` na adres istniejącej bazy z własnymi danymi dostępowymi i wykonaj w katalogu `backend`:

```powershell
alembic upgrade head
```

Dokumentacja API po uruchomieniu: [Swagger UI](http://127.0.0.1:8000/docs).

### Klient

W osobnym terminalu, z głównego katalogu repozytorium:

```powershell
cd client
npm ci
npm start
```

Domyślny adres API jest skonfigurowany dla emulatora Androida (`10.0.2.2:8000`) i lokalnego hosta na pozostałych platformach (`127.0.0.1:8000`). Przy testowaniu na fizycznym telefonie dostosuj adres w `client/src/services/api/client.ts` do adresu komputera w sieci lokalnej i udostępnij backend w tej sieci.

## Weryfikacja klienta

W katalogu `client`:

```powershell
npm run typecheck
npm test
```

Kontrola typów korzysta z TypeScript, a testy z Vitest. Lint nie jest obecnie skonfigurowany.
