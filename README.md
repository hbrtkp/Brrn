# Brrn 1.6.2

**English** · [Polski](README.pl.md)

A Connect IQ app for cold plunges, the sauna and sessions (sauna and cold water in turns) on five-button Garmin watches (fēnix, MARQ, epix, tactix, quatix, Enduro, Descent, D2, Approach, Forerunner and Instinct AMOLED) and on the touch watches vívoactive, Venu, D2 Air, Legacy and Approach S50. The interface is in English and Polish (the watch picks the language).

<a href="https://apps.garmin.com/apps/509bdea7-eaee-40ac-9df0-c5d15f6ef865"><img src="docs/connect-iq-badge.png" alt="Available on the Connect IQ Store" width="200"></a>

![Brrn on a Garmin watch](docs/banner_en.png)

## Install

The app is free. It sends no data to the author or to the internet. The “communications” permission is used only to hand a session summary to a companion app on your own phone. Get it from the **[Connect IQ Store](https://apps.garmin.com/apps/509bdea7-eaee-40ac-9df0-c5d15f6ef865)**: open the link on a phone with the Garmin Connect IQ app, or search for “Brrn” in the store. The app's fields in Garmin Connect and the settings on the phone work only when the app is installed from the store.

To build the app yourself from the files in this repository, see `INSTALL.md`.

## Documents

| File | What it holds |
|---|---|
| [`INSTALL.md`](INSTALL.md), [`docs/Brrn_install_EN.pdf`](docs/Brrn_install_EN.pdf) | how to build the app and put it on a watch, step by step |
| [`INSTALACJA.md`](INSTALACJA.md), [`docs/Brrn_instalacja_PL.pdf`](docs/Brrn_instalacja_PL.pdf) | the same guide in Polish |
| [`docs/Brrn_manual_EN.pdf`](docs/Brrn_manual_EN.pdf) | illustrated user manual |
| [`docs/Brrn_instrukcja_PL.pdf`](docs/Brrn_instrukcja_PL.pdf) | the user manual in Polish |
| [`docs/screens_en.png`](docs/screens_en.png) | all app screens in English |
| [`docs/ekrany.png`](docs/ekrany.png) | all app screens in Polish |
| [`docs/ekrany_rozmiary.png`](docs/ekrany_rozmiary.png) | the same code on 218, 260 and 454 px screens |
| [`docs/RAPORT_TESTOW.md`](docs/RAPORT_TESTOW.md) | test results of this version (in Polish) |
| [`VERSION`](VERSION) | the app's version number |
| [`COPYRIGHT.md`](COPYRIGHT.md) | copyright and third-party components |
| [`CHANGELOG.md`](CHANGELOG.md) | changelog, newest version first |
| [`ZMIANY.md`](ZMIANY.md) | the same changelog in Polish |

The pictures and manuals are generated from the drawing commands issued by the app's own code, so they show the screens exactly as the program lays them out.

![All app screens](docs/screens_en.png)

Version: see the `VERSION` file (also shown on the app's first screen). Numbering X.Y.Z: new features raise Y, fixes and hotfixes raise Z. History: `CHANGELOG.md` / `ZMIANY.md`.

☕ If you like this app and want to say thanks, you can buy me a coffee: [PayPal](https://www.paypal.com/paypalme/hbrtkp) · [buycoffee.to](https://buycoffee.to/hbrtkp)

Author: Hubert Kapuściński. Copyright © 2026 Hubert Kapuściński, all rights reserved (details: [`COPYRIGHT.md`](COPYRIGHT.md)).

## What it does

Three modes in the main menu:

- **Cold plunge** – one stay in the water, saved as a “Cold plunge” activity.
- **Sauna** – one stay in the sauna, saved as a “Sauna” activity.
- **Session** – rounds of sauna → water. The walk between them is not counted.

Before a session the app asks for the water temperature, the water type (a list scrolled with UP/DOWN), the sauna temperature (in steps of 1°C) and the sauna type (11 entries, “Finnish” by default). In Session mode the sauna type is asked before every sauna. The last values you entered are suggested. Every question can be skipped with BACK: if you do not know the temperature, the session screen shows the reading of the watch's own thermometer marked “~” (a rough value, raised by the warmth of your wrist), and no temperature is sent to Garmin Connect. After an activity is saved the watch needs about 3 seconds to finish the file; meanwhile “saving...” is shown at the bottom and START is ignored. After the session the app asks how you feel (1–5) and shows a summary.

### Buttons during a session

| Button | What it does |
|---|---|
| START | next step: I'm in / I'm out. For the first 2 seconds of a phase START does nothing, so that a second press of the same finger cannot end it at 0:00 |
| UP / DOWN | cycle through four data screens: main → Time (clock, times, heart rate) → Session (progress) → Body (heart rate, variability, breathing, stress, Body Battery) |
| BACK in the questions before a session | skip the question (back to the menu: BACK on the “ready” screen) |
| BACK during a limit alarm | silences the alarm until the end of the phase (the red ring stays); further presses work as usual |
| BACK twice (within 3 s) | end the whole session (the first press shows a red warning) |
| BACK held for 1.5 s (or UP while the red warning is shown) | discard the current phase: it goes neither to Garmin Connect nor to the stats; in a session the same phase starts again, in a plunge or a sauna you return to the menu |
| START on the summary | saves the activity and returns to the menu. If the watch refuses to save, the summary stays with a red “Not saved: 1” and the alarm vibration; the next START or BACK returns to the menu |
| BACK twice on the summary (within 3 s) | discards the recording (the first press shows a red “BACK: discard!”) |
| touch | switched off on purpose on five-button watches – wet fingers and water drops; this includes the swipe to the right that the watch turns into BACK. On touch watches only swipes up and down work (see below) |
| UP on the first screen | button test: shows what the watch sends for buttons and touch, and at the bottom whether touch control is on in this version (“touch off” on a five-button watch); it opens with three lines about handing sessions to a companion app on the phone (how many wait, the last transmission, the last answer); START leaves it |

### Touch watches (vívoactive, Venu, D2 Air, Legacy, Approach S50)

On these watches the upper button is START and the lower one is BACK. Both work as in the table above. There are no UP and DOWN buttons, so swiping across the screen replaces them:

| Gesture | What it does |
|---|---|
| swipe down | the same as UP: previous menu entry, value up, previous data screen |
| swipe up | the same as DOWN: next menu entry, value down, next data screen |
| tap, long touch, swipe to the side | nothing – confirming and going back are on the buttons only |

During a phase a swipe only changes the data screen. A phase cannot be discarded with a gesture, not even while the red warning is shown: that is done with BACK held for 1.5 s. On the first screen a swipe down opens the button test.

On five-button watches these gestures do nothing. Whether touch is on is decided by a resource built into the app version for a given model (`resources-<watch>/data`), not by a setting or by the watch firmware.

Reaching the time goal is signalled by a double vibration; the timer keeps counting until you press START, and the time past the goal appears under it (e.g. “goal 3:00   +1:23”). The ring around the screen shows the progress towards the goal, with an arrow at its end. After the goal the ring stays full and the time past the goal is drawn on it as a second lap in green; after twice the goal the whole ring is green.

### Backlight

When the goal is reached and when an alarm fires, the screen lights up together with the vibration for about 8 seconds. The LIGHT button works as always: the watch handles it itself and does not pass it to apps, so the app cannot change what it does.

### What goes to Garmin Connect

Garmin has no “sauna” or “cold plunge” activity type, and Connect IQ apps cannot add their own. The activities are therefore saved as type **Other**, named “Cold plunge” / “Sauna”, with the app's own fields: water temperature, sauna temperature, water type, sauna type, lowest heart rate, settle time, feeling. In a session saved as one activity the sauna type is in the lap data.

**The app's fields are visible in Garmin Connect only when the app is installed from the Connect IQ Store** (a beta version visible only to you is enough). With an app copied to the watch over a cable the “Connect IQ” section of the activity is empty, although the data is in the file.

**An important limit of the platform:** the watch can record only one activity at a time. A session can therefore be saved in two ways (Settings → “Session saving”):

- **separate activities (default)** – every phase is its own activity. One round = exactly two activities (Sauna + Cold plunge). Three rounds = six activities.
- **one activity** – the whole session is one “Sauna” activity with a lap per phase (the phase name is in the lap data) and the fields: number of rounds, total time in water, total time in the sauna.

**Temperature in the name** (Settings → “Temp. in name”, off by default): the activity is then named “Cold plunge 5°C” or “Sauna 95°C”, in the units of the watch. When the temperature question was skipped, the name stays without a temperature. A session saved as one activity carries only the sauna temperature (“Sauna 95°C”). The name is fixed when the recording starts, so with the question before every sauna it is the temperature of the first sauna, and when a session starts with the cold plunge and the sauna temperature is not known yet, the name stays “Sauna”. The temperatures are always in the activity fields as well.

### Settings

Main menu → Settings. START opens the chosen setting on its own screen: UP/DOWN changes the value (time goals and alarms in steps of 1 minute, 0 = off; the heart-rate alarm: off or 90–220 in steps of 5 beats; a list of values for the others), START saves and BACK returns without a change.

| Setting | Default |
|---|---|
| Plunge goal (Off = no goal, just the timer) | 10:00 |
| Sauna goal (Off = no goal) | 15:00 |
| Session rounds (0 = no limit) | 3 |
| Session starts with (sauna / cold plunge) | sauna |
| Session saving (separate activities / one activity) | separate activities |
| Temp. in name (the activity is named e.g. “Sauna 95°C”, “Cold plunge 5°C”) | Off |
| Interval vibration (30 s, 1, 2, 5, 10, 15, 20, 30 min) | Off |
| Plunge alarm | Off |
| Sauna alarm | Off |
| Sauna alarm (HR) | Off |
| Breathing guide (4 s in / 6 s out after entering the water) | Off |
| GPS point (position of the plunge spot) | On |
| Temp. per sauna (in a session, asked before every sauna; BACK = that sauna has no temperature) | Off |
| Large text (all text about one fifth larger) | Off |

The same settings can be given any value from the phone (Garmin Connect / Connect IQ), but **only when the app is installed from the Connect IQ Store** – Garmin does not offer phone settings for apps copied over a cable.

### Stats

Main menu → Stats: entries into the water and into the sauna (a session counts as one entry of each kind), time in the water and in the sauna, the plunge record and the sauna record. Times of 100 minutes and more are given in hours and minutes (“120:00 h”). UP/DOWN switches between the seasons kept in the history. A season runs from 1 July to 30 June.

### Typeface

The app draws with its own typefaces: Outfit for names, numbers and tables and DM Mono (12 px) for small print (both under the SIL OFL, licence texts in `licenses/`), included as bitmap fonts in the `resources*/fonts` folders – a separate set for every screen size. The main menu and the settings are the app's own screens, drawn in the same typeface. The bitmap fonts are made from the TTF files by the author's script, which is not part of the repository.

**Large text** (Settings → “Large text”, off by default): text then uses a separate, larger set of fonts – on a 260 px screen hints and titles 15 instead of 12 px, table rows 16 instead of 13 px, names and values 22, 25 and 30 instead of 19, 21 and 26 px. The digits of the timer, the clock and the questions are the same in both sizes. The screens are laid out to fit the larger type (among others a two-line warning after BACK, four rows on the TIME page, a summary without a ring during the countdown). Only one set is in the watch's memory at a time. The button test stays in the normal size.

### Heart data

- **HR min** – the lowest heart rate in the water.
- **HR max** – the highest heart rate in the sauna.
- **Settle time** – how many seconds after entering the water the heart rate dropped 10 beats below its peak of the first 90 seconds (the reaction to cold).
- **Heart-rate chart** – under the goal on the phase screen: a line shows the heart rate from the first START until now, the white dot is the present. The height and colour of the line follow the heart rate; the colours are five steps counted from the maximum heart rate in your Garmin profile (blue below 50%, green, yellow, orange, red above 80%). The line grows from the left, and when the field is full the points are merged in pairs.
- **HRV (ms)** – RMSSD of the last 30–40 beats: the higher, the calmer the heart. It is shown on the TIME and BODY pages, and in Garmin Connect as a chart and an average. The data comes from beat-to-beat intervals: reliable with a chest strap, while the wrist sensor may not deliver them.
- **Breathing and stress** – breaths per minute and stress 0–100. They are on the fourth data screen, and in Garmin Connect as charts. The watch may not provide them during an activity; the screen then shows “--” and nothing goes to the file.
- **Estimated breathing** – Garmin watches work out the breathing rate during an activity from the wrist alone only in the Breathwork and Yoga profiles; everywhere else a chest strap is needed. When the watch gives no breathing rate, the app estimates it from the time between heart beats: the heart beats a little faster while breathing in and slower while breathing out, and the app counts these waves in the last 50 seconds. The estimate is marked with “~” (e.g. “~12/min”) and goes into the “Respiration” chart and the “Avg respiration” field. A value from the watch always comes first. The estimate appears after about 25–45 s of sitting still; when the signal is not clean (movement, cold hands, an irregular pulse), “--” stays. Range 5–40 breaths a minute. It is an estimate, not a measurement: a strong slow wave of the blood pressure (about 6 a minute) can be taken for slow breathing, and the accuracy on the wrist has not been compared with counted breaths.
- **Data sources** – the app reads stress and breathing from the watch's activity monitor; when missing there, stress comes from the sensor history and breathing from the app's own estimate. Body Battery comes from the sensor history, so it can be a few minutes old.
- **Weather** – for a plunge and a session the app saves the air temperature, the feels-like temperature, wind and humidity from the forecast in the watch (the data comes from the phone, so it can be out of date or missing). In Garmin Connect it is in the lap data.
- **Phases in laps** – in the one-activity mode every lap carries the name of its phase (Sauna / Plunge).
- **Body Battery** – the value before and after the session, in the summary (“62 → 57”) and in the activity fields.
- **HR after 60 s** – the heart rate measured one minute after leaving. During that minute the summary shows a green countdown ring (“SUMMARY IN 0:xx”), and in a session the transition screen shows an “after exit 0:xx” bar; START ends the measurement at once. It appears in the summary if no other phase started in the meantime.

A wrist measurement in cold water can be unreliable; a chest strap paired with the watch works better.

## Tests

The store versions are built with Garmin's compiler (SDK 9.3) and the app is in use on a Forerunner 955. In addition, every version is run through an interpreter of Monkey C with a simulated watch that executes the real files from `source/`: every mode, every button on every screen, the alarms, the saving of activities and the stats, and finally tens of thousands of random presses. A separate step measures whether the texts fit a round screen in sizes from 218 to 466 px.

Results for the current version: `docs/RAPORT_TESTOW.md` (in Polish). The test tooling (the `testy/` folder the report mentions) is the author's working material and is not part of the repository.

## Feedback

Report bugs and ideas in the **Issues** tab of this repository. For a bug, give the watch model, the app version (shown on the first screen) and what was on the screen.

## Building and installing on a watch

The full step-by-step guide is in `INSTALL.md` (the same as a PDF: `docs/Brrn_install_EN.pdf`). In short: Java, Visual Studio Code, the Connect IQ SDK Manager, the Monkey C extension, a developer key, the “Monkey C: Build for Device” command, and copying `Brrn.prg` to `GARMIN/APPS` on the watch.

`manifest.xml` lists 103 devices. 83 of them have five buttons: fēnix 5 Plus–9 Pro Solar, MARQ Gen 1–3, epix 2 / epix 2 Pro, Enduro 1–4, Descent Mk2/Mk3/G2, D2 Mach 1/Mach 2/Mach 2 Pro, Approach S70/S72, Forerunner from 70 to 970, Instinct 3 AMOLED and Instinct Crossover AMOLED. Through shared hardware this also covers tactix 7/8, quatix 6/7/8, Enduro 2 and D2 Mach 1 Pro. The other 20 are touch watches: vívoactive 4, 4S, 5 and 6, Venu (also Mercedes-Benz), Venu 2, 2S and 2 Plus, Venu 3 and 3S, Venu 4, D2 Air and D2 Air X10, Legacy (Darth Vader, First Avenger, Captain Marvel, Rey) and Approach S50. The full list and notes are in `INSTALL.md`.

## Project layout

```
README.md / README.pl.md     project description (EN / PL)
INSTALL.md / INSTALACJA.md   building and installing (EN / PL)
COPYRIGHT.md                 copyright
CHANGELOG.md / ZMIANY.md     changelog (EN / PL)
ikona_512.png                the app icon in full size
VERSION                      version number
docs/                        PDF manuals, screen sheets, banner, test report
docs/RAPORT_TESTOW.md        test results of this version
manifest.xml                 device list, permissions, languages
monkey.jungle                build configuration
resources/                   default resources (English)
  strings/strings.xml
  settings/                  settings and their default values
  data/data.xml              the touch switch (off by default)
  fit/fitcontributions.xml   the app's own fields in Garmin Connect
  drawables/                 icon
  fonts/                     the app's fonts and phase icons (260 px)
resources-pol/strings/       Polish translation
resources-round-*/           icon and fonts for the other screen sizes (218, 240, 280, 360, 390, 416, 454, 466 px)
resources-<watch>/           icon in the size a given model requires; for touch watches the touch switch
licenses/                    licences of the Outfit and DM Mono typefaces
source/
  BrrnApp.mc                 app start, first screen
  Buttons.mc                 button handling, touch rejection, button test
  Menus.mc                   main menu, water type, sauna types, settings
  Flow.mc                    order of the screens
  SessionModel.mc            session logic: phases, time, alarms, heart rate, GPS
  Breath.mc                  breathing rate estimated from the time between heart beats
  SessionView.mc             session screen and buttons
  Recorder.mc                activity recording (FIT)
  Pickers.mc                 number picker (temperature, feeling)
  SummaryView.mc             summary
  Stats.mc                   stats of a season
  Link.mc                    handing sessions to a companion app on the phone
  Config.mc, Util.mc         settings, helper functions
```

The activity type is set in `source/Recorder.mc` (`Activity.SPORT_GENERIC`). Another language is a new `resources-xxx/strings/strings.xml` folder and an entry in `manifest.xml`.

The store publishing materials and the test tooling (`promo/`, `testy/`) mentioned by the install guide and the test report are the author's working materials and are not part of the repository.
