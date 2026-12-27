# Brrn → Naawyki: przekazywanie sesji na telefon

Od wersji 1.5.0 Brrn po każdej zakończonej sesji przekazuje jej podsumowanie aplikacji Naawyki na telefonie z Androidem. Ten dokument opisuje format danych i to, co musi zrobić Naawyki, żeby je odebrać. Jest jedynym wspólnym opisem dla obu projektów: kod zegarka (`source/Link.mc`) trzyma się go dokładnie.

Stan na 23.12.2026: strona zegarka jest gotowa i przetestowana w emulatorze, także w rozmowie z odbiornikiem odtworzonym według tego opisu. Wymiana z prawdziwym telefonem nie została jeszcze potwierdzona: w próbie z 22.12.2026 zegarek pokazywał na ekranie startowym wersję 1.4.0, a wersje starsze niż 1.5.0 niczego nie wysyłają.

## Jak to działa

1. Zakończona sesja zamienia się na zegarku w jeden wpis dla wody i jeden dla sauny (tylko dla tego, co faktycznie było). Wpisy trafiają do kolejki w pamięci zegarka.
2. Brrn wysyła całą kolejkę w trzech sytuacjach: przy starcie aplikacji, po każdej sesji i gdy telefon o to poprosi.
3. Naawyki zapisuje wpisy i odsyła potwierdzenie z ich identyfikatorami.
4. Dopiero po potwierdzeniu Brrn usuwa wpisy z kolejki. Bez potwierdzenia wysyła je ponownie przy następnej okazji.

Kolejka trzyma najwyżej 20 wpisów i żadnego starszego niż 30 dni. Dzięki temu u osób, które nie mają Naawyki, nic nie rośnie bez końca.

Wysyłka nie ma ustawienia: działa zawsze. Brrn pomija ją, gdy zegarek nie ma połączenia z telefonem. Żaden błąd połączenia nie wpływa na sesję ani na zapis aktywności w Garmin Connect.

## Identyfikator aplikacji zegarka

Naawyki rejestruje się na wiadomości od aplikacji o identyfikatorze z pliku `manifest.xml`:

```
29dcc6eb411246f799fcd1cab034824b
```

To nie jest identyfikator ze strony sklepu (`509bdea7-eaee-40ac-9df0-c5d15f6ef865`); tamten służy tylko do otwierania strony aplikacji w Connect IQ Store.

## Wiadomość z zegarka do telefonu

Jedna wiadomość to słownik. W Androidzie przychodzi jako pierwszy element listy, którą SDK przekazuje do odbiornika.

```json
{
  "app": "brrn",
  "v": 1,
  "items": [
    { "id": "s1797800000", "kind": "sauna", "start": 1797800000, "secs": 2700, "count": 3, "temp": 95, "feeling": 4 },
    { "id": "c1797800960", "kind": "cold",  "start": 1797800960, "secs": 540,  "count": 3, "temp": 5,  "feeling": 5 }
  ]
}
```

| Pole | Typ | Znaczenie |
|---|---|---|
| `app` | tekst | zawsze `brrn` |
| `v` | liczba | wersja formatu, teraz `1` |
| `items` | lista | wszystkie wpisy czekające na potwierdzenie, od najstarszego; także te wysłane już wcześniej |
| `id` | tekst | identyfikator wpisu: litera `c` (woda) albo `s` (sauna) i czas `start`. Ten sam wpis ma zawsze ten sam `id` |
| `kind` | tekst | `cold` = morsowanie, `sauna` = sauna |
| `start` | liczba | początek pierwszej zaliczonej fazy tego rodzaju, czas uniksowy w sekundach (UTC) |
| `secs` | liczba | łączny czas w wodzie albo w saunie w sekundach, bez przejść między fazami |
| `count` | liczba | liczba wejść tego rodzaju w sesji (rundy); w pojedynczym morsowaniu i saunie `1` |
| `temp` | liczba | temperatura wody albo sauny w °C, wpisana na zegarku; pola nie ma, gdy pytanie pominięto. Przy pytaniu przed każdą sauną jest to temperatura ostatniej sauny |
| `feeling` | liczba | samopoczucie 1–5; pola nie ma, gdy pytanie pominięto. W sesji zapisywanej jako osobne aktywności jest to ostatnia ocena fazy tego rodzaju |

Zasady:

- Faza odrzucona na zegarku nie jest liczona. Sesja, z której nic nie zostało, nie tworzy wpisu.
- Sesja odrzucona na ekranie podsumowania nie tworzy wpisu.
- Temperatura jest zawsze w °C, niezależnie od jednostek zegarka.
- Nowe pola mogą dojść w przyszłości bez zmiany `v`. Naawyki ma ignorować pola, których nie zna.

## Wiadomość z telefonu do zegarka

```json
{ "app": "naawyki", "ack": ["s1797800000", "c1797800960"], "sync": 1 }
```

| Pole | Typ | Znaczenie |
|---|---|---|
| `app` | tekst | zawsze `naawyki`; Brrn ignoruje wiadomości z inną wartością |
| `ack` | lista tekstów | identyfikatory wpisów zapisanych w Naawyki; Brrn usuwa je z kolejki. Nieznane identyfikatory są ignorowane |
| `sync` | dowolna wartość | prośba „wyślij, co czeka”; pole opcjonalne |

Oba pola są opcjonalne i mogą wystąpić razem. Brrn najpierw usuwa potwierdzone wpisy, potem wysyła resztę.

Od wersji 1.6.0 Brrn odpowiada na `sync` zawsze, także gdy kolejka jest pusta: wtedy `items` jest pustą listą (`{"app": "brrn", "v": 1, "items": []}`). Taka odpowiedź znaczy „Brrn działa i słyszy telefon, nic nie czeka”. Brak jakiejkolwiek odpowiedzi na `sync` znaczy, że Brrn jest zamknięty, jest w wersji starszej niż 1.5.0 albo wiadomość do niego nie dotarła. Przy starcie aplikacji i po sesji pusta lista nie jest wysyłana.

## Stan połączenia na zegarku

Od wersji 1.6.0 ekran testu przycisków (UP na ekranie startowym Brrn) otwiera się z trzema liniami:

| Linia | Znaczenie |
|---|---|
| `waiting: 2` | liczba wpisów w kolejce (niepotwierdzonych przez Naawyki) |
| `sent: 7:15 ok` | godzina ostatniej wysyłki i jej wynik: `ok` = wiadomość przekazana do telefonu (nie mówi nic o Naawyki), `failed` = telefon nieosiągalny, `...` = brak wyniku; `sent: never` = od uruchomienia Brrn niczego nie wysłano |
| `phone app: 7:16` | godzina ostatniej wiadomości od Naawyki (`ack` albo `sync`); `phone app: silent` = od uruchomienia Brrn nic nie przyszło |

Stan liczy się od uruchomienia Brrn i nie jest zapamiętywany. Linie przesuwają się w górę, gdy naciskasz przyciski; żeby je odświeżyć, wyjdź z testu (START) i wejdź ponownie.

## Co musi zrobić Naawyki

1. Dodać Connect IQ Mobile SDK: `implementation("com.garmin.connectiq:ciq-companion-app-sdk:2.2.0@aar")`. Wersja 2.2.0 była najnowsza we wrześniu 2026; sprawdź aktualną w Maven Central.
2. Po starcie zainicjować SDK, pobrać znane zegarki i dla każdego zarejestrować odbiornik wiadomości od aplikacji o identyfikatorze podanym wyżej.
3. Po odebraniu wiadomości z `app = "brrn"`: każdy wpis zapisać, pomijając te, których `id` już jest w bazie. Potem odesłać `ack` z identyfikatorami **wszystkich** wpisów z tej wiadomości, także powtórzonych. Bez tego zegarek będzie je wysyłał w kółko.
4. Opcjonalnie: przy starcie Naawyki wysłać `{"app":"naawyki","sync":1}`. Dotrze tylko wtedy, gdy Brrn jest akurat otwarty na zegarku.
5. Zamienić wpis na wykonanie nawyku: `kind` wskazuje nawyk (morsowanie albo sauna), dzień wynika ze `start` i z ustawienia „dzień kończy się o 3:00”, wartością może być `secs` (minuty) albo `count`.

Szkic odbiornika w Kotlinie. Nazwy klas i metod podaję z pamięci, na podstawie przykładu „Comm” dołączonego do SDK; przed użyciem porównaj je z tym przykładem (github.com/garmin/connectiq-android-sdk).

```kotlin
private const val BRRN_APP_ID = "29dcc6eb411246f799fcd1cab034824b"

class BrrnLink(private val context: Context, private val store: BrrnStore) {

    private val connectIQ = ConnectIQ.getInstance(context, ConnectIQ.IQConnectType.WIRELESS)
    private val brrn = IQApp(BRRN_APP_ID)

    fun start() {
        connectIQ.initialize(context, false, object : ConnectIQ.ConnectIQListener {
            override fun onSdkReady() = register()
            override fun onInitializeError(status: ConnectIQ.IQSdkErrorStatus) {}
            override fun onSdkShutDown() {}
        })
    }

    private fun register() {
        for (device in connectIQ.knownDevices.orEmpty()) {
            connectIQ.registerForDeviceEvents(device) { dev, status ->
                if (status == IQDevice.IQDeviceStatus.CONNECTED) askForPending(dev)
            }
            connectIQ.registerForAppEvents(device, brrn) { dev, _, messages, _ ->
                for (message in messages) (message as? Map<*, *>)?.let { onMessage(dev, it) }
            }
            askForPending(device)
        }
    }

    private fun onMessage(device: IQDevice, message: Map<*, *>) {
        if (message["app"] != "brrn") return
        val ids = mutableListOf<String>()
        for (item in message["items"] as? List<*> ?: return) {
            val entry = item as? Map<*, *> ?: continue
            val id = entry["id"] as? String ?: continue
            store.saveIfNew(            // pomija wpis, którego id już jest w bazie
                id = id,
                kind = entry["kind"] as? String ?: continue,
                startEpochSec = (entry["start"] as? Number)?.toLong() ?: continue,
                seconds = (entry["secs"] as? Number)?.toInt() ?: 0,
                count = (entry["count"] as? Number)?.toInt() ?: 1,
                tempC = (entry["temp"] as? Number)?.toInt(),
                feeling = (entry["feeling"] as? Number)?.toInt(),
            )
            ids += id                   // potwierdzamy także powtórzone wpisy
        }
        send(device, mapOf("app" to "naawyki", "ack" to ids))
    }

    private fun askForPending(device: IQDevice) = send(device, mapOf("app" to "naawyki", "sync" to 1))

    private fun send(device: IQDevice, message: Map<String, Any>) {
        try {
            connectIQ.sendMessage(device, brrn, message) { _, _, _ -> }
        } catch (e: Exception) {
            // zegarek poza zasięgiem albo SDK niegotowe: Brrn wyśle wpisy ponownie
        }
    }
}
```

## Ograniczenia

- Brrn wysyła tylko wtedy, gdy jest otwarty: po sesji i przy starcie. Zamknięta aplikacja zegarka niczego nie odbierze ani nie wyśle.
- Naawyki odbierze wiadomość tylko wtedy, gdy działa i ma zarejestrowany odbiornik. Jeśli akurat nie działa, wpis poczeka na zegarku do następnego otwarcia Brrn.
- Wiadomości przechodzą przez aplikację Garmin Connect na telefonie; musi być zainstalowana i połączona z zegarkiem.
- Mobile SDK widzi tylko zegarki sparowane w Garmin Connect. Przy pierwszym uruchomieniu SDK może poprosić o wybór zegarka.

## Jak sprawdzić po obu stronach

1. Na zegarku zrób krótkie morsowanie (kilkanaście sekund), zapisz je na podsumowaniu.
2. W Naawyki powinien pojawić się wpis z `kind = cold`, czasem i temperaturą.
3. Zamknij i otwórz Brrn. Jeśli wpis przychodzi drugi raz, Naawyki nie odesłało `ack` albo zegarek go nie dostał. Na zegarku widać to w teście przycisków: `waiting` większe od zera i `phone app: silent`.
4. Wyłącz Bluetooth w telefonie, zrób sesję, włącz Bluetooth i otwórz Brrn: wpis ma dojść z opóźnieniem.
