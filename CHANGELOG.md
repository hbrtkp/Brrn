# Brrn – changelog

Every Brrn.zip includes this file. Newest entries first. Polish version: ZMIANY.md.

Version number: X.Y.Z – the second number (Y) goes up with new features, the third (Z) with fixes and hotfixes; the first (X) with breaking changes.

## 1.4.0 – 2026-12-17

Added
- 19 new watches, 103 watches in total.
- With five buttons: Instinct 3 AMOLED 45 mm and 50 mm and Instinct Crossover AMOLED. They work like the other button watches; touch is off.
- Touch watches, handled like vívoactive (START and BACK on the buttons, scrolling by swiping down and up): Venu, Venu Mercedes-Benz, Venu 2, 2S and 2 Plus, Venu 3 and 3S, Venu 4 41 mm and 45 mm (also D2 Air X15), D2 Air, D2 Air X10, Legacy Darth Vader, First Avenger, Captain Marvel and Rey, and Approach S50.

Fixed
- A limit alarm (time or heart rate) can be silenced again: the first press of BACK during the alarm silences it until the end of the phase. The red ring stays and further presses of BACK work as usual. This was agreed early on and was missing from the code.
- Holding BACK for 1.5 s (discarding a phase) is recognised the moment the button is released. It also works on watches that do not send the app a BACK key after a long press, which is possible on touch watches, where a swipe does not discard a phase.
- A session in which every phase was discarded returns to the menu. Before, an empty summary appeared, and with the one-activity setting an activity without any phase could be saved.
- The GPS is switched off right after the last phase. After a very short plunge it used to keep searching on the feeling and summary screens.
- When the watch refuses to save an activity, the recording is closed, so the next phase is recorded normally.
- The phase bar on the session screen stays in its place with 13–20 rounds as well. On 218–280 px screens it used to grow beyond its place and onto the progress ring.
- When the watch itself closes the app during a session saved as one activity, the activity gets the number of rounds and the times in the water and in the sauna. If every phase was discarded, no empty activity is saved. A feeling entered before the app was closed on the summary screen is stored in the activity.

Changed
- Launcher icon in the sizes required by the new watches: Instinct Crossover AMOLED (38 px), Approach S50 (56 px), Venu, Venu Mercedes-Benz, D2 Air and Instinct 3 AMOLED 45 mm (60 px), Venu 2S (61 px), Venu 2, Venu 2 Plus, Venu 3, Venu 3S and D2 Air X10 (70 px).
- Code clean-up: removed code that could never run or changed nothing (the source is 183 lines shorter). The app works and looks the same: every screen is drawn exactly as before the clean-up.

## 1.3.0 – 2026-12-10

Added
- Support for the touch watches vívoactive 4, 4S, 5 and 6 (84 watches in total). They have two buttons, START and BACK, which work as on the other watches. Swiping replaces UP and DOWN: swipe down acts as UP, swipe up as DOWN. This covers the menu, the questions before a session, the settings, the stats and the data screens during a phase.
- On vívoactive taps, long touches and swipes to the side do nothing, so drops of water cannot start anything. A swipe never discards a phase, not even while the red warning is shown; only BACK held for 1.5 s does.

Changed
- On five-button watches touch stays completely off. The touch switch is stored in resources built separately for every model and is on only for the four vívoactive watches; it does not depend on settings or on the watch firmware.
- Launcher icon in the sizes required by vívoactive 4 (35 px), 4S (30 px) and 5 (56 px).
- The button test screen (UP on the first screen) shows at the bottom whether touch control is on in this version: “touch off” on a five-button watch, “touch on” on vívoactive.
- README: corrected the description of changing settings on the watch (every setting opens on its own screen).

## 1.2.0 – 2026-12-08

Added
- Setting “Session starts with”: sauna (default) or cold plunge. Every round of a session starts with the chosen phase, also in a session without a round limit.

Changed
- The “ready” screen in Session mode is titled “Session” (was “Sauna”) and lists the two goals in the order of a round. Activity names in Garmin Connect are unchanged.
- Documentation for publishing on GitHub: README in English (`README.md`) and in Polish (`README.pl.md`) with a link to the Connect IQ Store, a `.gitignore` file. The app code is unchanged.

Fixed
- The swipe filter has more headroom. Measured on a Forerunner 955: the BACK button stays down for about 185 ms, while the watch reports a swipe to the right as a “press” lasting 2 ms. The threshold went up from 15 to 40 ms, so a swipe is not let through even when the watch happens to be busy.

## 1.1.0 – 2026-12-07

Added
- Sauna type: Finnish, Steam, Infrared, Wet, Salt, Stone, Banya, Biosauna, Herbal, Caldarium, Combi (default Finnish, the last choice is suggested). In Sauna mode the question follows the temperature, in Session mode it is asked before every sauna. BACK skips it.
- Sauna type in Garmin Connect: the “Sauna type” field of a Sauna activity; in a session saved as one activity it is in the lap data.
- Sauna temperature in steps of 1 degree (was 5°C / 10°F).
- Button test (UP on the first screen): shows what the watch sends for buttons and touch.

Fixed
- A swipe to the right no longer acts as the BACK button. Watches such as the Forerunner 955 turn this gesture into a BACK key before it reaches the app, so swipes on the questions, on the “ready” screen and during a transition skipped questions, ended the session and closed the app. BACK is now accepted only when the button was physically pressed and held for a moment.
- The questions before a sauna in a session open at once, also while the previous activity is being written; the sauna starts by itself after the answer.

## 1.0.3 – 2026-11-27

Fixed
- START pressed within 3 s after the previous activity was saved (e.g. right after answering the feeling question) is no longer lost: the phase starts by itself as soon as the watch is ready and its time counts from the press. The screen shows “starting...” meanwhile.
- The touch screen is now really ignored on every screen. Before, a tap acted as START and a swipe as BACK (this is how the watch passes touch to apps), so sweat in the sauna or water and a towel during a transition could end a phase, end the session or close the app. The app reacts to buttons only.
- A long press of BACK (the system hot key to the watch face) no longer leaves the app during a session.
- Session with separate activities: the recording stops when the phase ends, not when the feeling question is answered – the activity time no longer includes the question.
- Feeling, totals and Body Battery “after” are written while the recording runs, also in the Cold plunge, Sauna and “one activity” modes (a value set while the recording is stopped may be lost).
- Session as one activity: every phase is exactly one lap, without an empty lap at the end.
- Statistics and remembered values stored by older versions (without the sauna record) no longer cause an error.
- Temperature, breathing, stress and Body Battery are read every 5 s by a counter instead of the system clock; weather humidity is always a whole number.

## 1.0.2 – 2026-11-26

Fixed
- Garmin Connect: temperatures with the unit “°C” (was “C”), water type and phase name without the “type” suffix.
## 1.0.1 – 2026-11-25

Fixed
- Random app exits in Session mode: createField() results are kept for the whole recording (before, some fields were released during the recording, which per the Garmin forum can end the app); fonts are loaded on first use and packed tightly – font memory on the Forerunner 955 drops from about 400 KB to about 120 KB, on 454 px screens from about 1.3 MB to about 350 KB.
- Water temperature, water type, sauna temperature and weather were not saved to Garmin Connect: on the watch a value set before the recording starts is lost. They are now written after the start and again just before saving.
- Feeling in separate-activities mode: asked after each phase, before its activity is saved, and written to that activity (before, it was never written).
- Body Battery: a missing reading no longer erases the last known value ("Body Battery after" could be missing from the activity).
- Audit: weather is read only for plunges and sessions (not for a sauna alone), and a weather error no longer ends a session. The sauna goal and alarm ranges in the phone settings match the watch (up to 180 min).
- User manuals (PL/EN): support links as centred PayPal and buycoffee.to buttons instead of addresses in the text.
- Recording stability: every call to the activity recording is guarded. When the watch refuses to create, start or save a recording, the phase and the app keep running instead of closing. A new recording starts only 3 s after a save or a discard. Closing the app during a session saves what has been recorded.

## 1.0.0 – 2026-11-24

First release.

Added
- Three modes: Cold plunge, Sauna and Session (sauna and water in turns, 1 to 20 rounds or no limit); transitions between phases are not counted.
- Questions before a session: water temperature, water type, sauna temperature (each can be skipped with BACK, the last values are suggested); optionally the temperature before every sauna in a session.
- Phase screen: timer, goal with a progress ring and a green second lap past the goal, whole-session heart-rate line in five zone colours, heart rate and temperature.
- Four data screens switched with UP/DOWN: main, TIME, SESSION, BODY (HRV, breathing, stress, Body Battery).
- Time alarms in the water and the sauna, sauna heart-rate alarm, interval vibration (30 s – 30 min), breathing guide, backlight with the goal and alarms.
- After leaving: one-minute countdown to the HR-after-60-s measurement, feeling 1–5, summary with settle time, HR min/max and Body Battery before → after.
- Discarding the current phase (hold BACK or UP during the warning); ending a session with BACK twice.
- Saved to Garmin Connect as “Cold plunge” and “Sauna” (type Other): app fields, HRV, breathing and stress charts, weather in the lap data, GPS point; a session as separate activities or one activity.
- Season stats (1 July – 30 June) with switching between years: plunges and sauna entries, times, plunge and sauna records.
- Settings on the watch, each on its own screen; menu with icons; buttons only.
- English and Polish; own typefaces Outfit and DM Mono; 80 five-button watches: fēnix, MARQ, epix, tactix, quatix, Enduro, Descent, D2, Approach, Forerunner (screens from 218 to 466 px).
- Documentation: user and install guides (PL/EN), publishing materials (brochures, Garmin IQ, Facebook, Reddit).
