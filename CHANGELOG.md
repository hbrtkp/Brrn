# Brrn – changelog

Every Brrn.zip includes this file. Newest entries first. Polish version: ZMIANY.md.

Version number: X.Y.Z – the second number (Y) goes up with new features, the third (Z) with fixes and hotfixes; the first (X) with breaking changes.

## 1.6.2 – 2026-12-24

A fix release after the audit of version 1.6.0. No new features.

Fixed
- A failed save is now visible. If the watch refuses to save the activity, the summary stays on the screen with a red “Not saved: 1” and the alarm vibration; the next START or BACK returns to the menu. Before, the app returned to the menu without a word and the recording was gone. In a session with separate activities the summary says how many phases were not saved.
- START is ignored for the first 2 seconds of a phase. A second press of the same finger (or a press right after answering the sauna-type question) ended the phase at 0:00, and in a session saved an empty activity and used up a round. BACK works from the first second.
- Fahrenheit: a temperature is shown as it was typed. Before, 26 of 59 water values and 67 of 151 sauna values came back 1 °F off (29 °F as 28 °F), because the app stores whole °C. This affected the phase screen, the summary, the activity name (“Temp. in name”) and the value suggested at the next question. The activity file still carries whole °C.
- Stats and summary: times of 100 minutes and more are given in hours and minutes, “120:00 h” instead of “7200:00”.
- Hints and notes that were drawn in dark grey are now light grey: “BACK: skip” in the questions, “UP / DOWN: seasons” in the stats, the position in a list (“1 / 5”), “not counted” on the transition screen and the version number on the start screen. Dark grey on black had a contrast of 2.8:1.
- Summary: the warning after the first BACK reads “BACK: discard!” (was “BACK again!”, with no word about what happens) and stays for 3 seconds, the same as the warning during a session (was 4).
- The goal vibration also comes when the watch's timer is more than 5 seconds late right at the goal second. Still only once per phase.
- Sauna heart-rate alarm: off or 90–220. The phone settings accept any number; a value below 90 alarmed all the time and is now treated as “off” and shown so in the menu. On the watch the picker goes from “Off” straight to 90.
- Values set on the phone that the watch's list does not have: “Interval vibration” and “Breathing guide” open at the nearest list entry instead of “Off”, and time goals and alarms at the nearest whole minute (90 s as 2 min, 20 s as 1 min, not “Off”). BACK leaves the phone's value unchanged.
- Stress and Body Battery from the watch's history: when the newest sample is empty the app looks at older ones (up to five back).

Changed
- Version number: the code of this version and the store release carry the same number. Correction to the entries below: the store releases labelled 1.5.0 and 1.6.0 contained the code of version 1.4.0 by mistake. The features described under 1.5.0 and 1.6.0 have been available in the store since release 1.6.1 of 2026-12-23, which contained the 1.6.0 code (the start screen shows “v1.6.0”).
- INSTALL: a checklist “before uploading to the store” (one project folder, the number on the start screen in the simulator, the number in the name of the exported file).
- The title of the heart-rate alarm setting on the phone gives the range (90–220).
- Tests: a new scenario for all fixes of this version; 42 new deliberately broken versions in the mutation test. The API-name check, which had not worked for a long time (its reference code is gone) and whose result was ignored, was removed from packaging.

Not changed although listed in the audit: the remaining remarks on looks and wording (colour of the START hint, height of titles, units, small texts) wait for a decision.

## 1.6.0 – 2026-12-23

Added
- Setting “Large text” (off by default, last in the settings list, also in the phone settings): all text on the watch is about one fifth larger – hints and titles 15 instead of 12 px, table rows 16 instead of 13 px, names and values 22, 25 and 30 instead of 19, 21 and 26 px (sizes for a 260 px screen, in proportion on the others). The large digits of the timer, the clock and the questions stay as they are, because they already fill the screen. The change applies at once, without restarting the app.
- With large text the screens are laid out to fit: the warning after the first BACK in a phase takes two lines in place of the heart-rate chart, the transition screen has no word “next” (the next phase is named in its colour), the TIME page has four rows (heart-rate variability stays on the BODY page), the summary draws no ring during the “60 s after leaving” measurement and shows the time left in the “HR after 60 s” row, and the temperature row of a session summary is labelled “Temp.”.
- Breathing rate estimated by the app. Garmin watches work out the breathing rate during an activity from the wrist alone only in their own Breathwork and Yoga profiles; everywhere else a chest strap is needed, so without one the BODY page showed “--” and the “Respiration” chart in Garmin Connect stayed empty. Now, when the watch gives no breathing rate, the app estimates it from the time between heart beats (the heart beats a little faster while breathing in and slower while breathing out). The estimate is marked with “~” on the screen (e.g. “~12/min”) and goes into the “Respiration” chart and the “Avg respiration” field of the activity. A value from the watch always comes first. The estimate appears after about 25–45 s of sitting still and disappears when the signal is not clean (movement, cold hands, an irregular pulse) – then “--” stays. It is an estimate, not a measurement: range 5–40 breaths a minute; a strong slow wave of the blood pressure (about 6 a minute) can be taken for slow breathing.

Changed
- The button test (UP on the start screen) opens with three lines about handing sessions to a companion app on the phone: how many sessions wait on the watch (“waiting”), the time and result of the last transmission (“sent”) and the time of the last answer of the phone app (“phone app”). The state covers the time since the app was started.
- When the companion app asks, the watch also answers when no session waits (with an empty list). The phone side can then tell “nothing to pass on” from “the watch app does not answer”.
- The hint on the stats screen is shorter: “UP / DOWN: seasons” (“swipe: seasons” on touch watches). The longer one almost touched the last row on some screens.
- Ready screen of a session: a goal that is switched off shows the name alone (“Sauna”, “Plunge”) instead of “0:00”.
- Transition screen: the line “after exit 0:59” sits a hair higher, further from the word “next”.
- The button test (UP on the start screen) always uses the normal text size.
- README: large text described; an outdated note about a switch to the system fonts removed.
- Tests: a layout review of every screen at extreme values – 286 screen states on 72 configurations (9 screen sizes, Polish and English, both text sizes, touch watches, °F), 20,592 screens in total; checked: no text outside the screen or the ring, none over other text or graphics, none closer than 1.5 px to its neighbour. A check of module imports in the code. The breathing estimate checked on 260 made-up series of heart beats (clean, noisy, with missed beats, without a breathing wave). A test of the version number on the start screen.

## 1.5.0 – 2026-12-20

Added
- Setting “Temp. in name” (off by default): the activity in Garmin Connect is named “Cold plunge 5°C” or “Sauna 95°C”, in the units of the watch. Without an entered temperature the name stays plain. A session saved as one activity gets the sauna temperature in its name (“Sauna 95°C”). The temperatures stay in the activity fields as well.

Changed
- New “communications” permission. It is used only to hand the session summary to a companion app on the user's own phone. Nothing is sent to the author or to the internet.
- README: the temperature in the name.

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
