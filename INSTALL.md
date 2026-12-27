# Brrn · build and install

How to turn the project files into an app and put it on a Garmin Forerunner watch · 1.6.2

**Before you start**

- The app code has been tested thoroughly in an emulator, but it has not yet been compiled with Garmin’s compiler. The first build may report errors. That is normal for a first compilation: copy the error text from the VS Code window and send it to whoever maintains the code.
- Everything is free. You need a computer (Windows, macOS or Linux), the watch’s USB cable and a Garmin account (the one you use in Garmin Connect). The first pass takes about 30–45 minutes.

## Part A · Preparing the computer (once)

### 1. Install Java

- Go to adoptium.net and download “Temurin 17 (LTS)” for your system.
- Run the installer and keep clicking Next. On Windows tick “Set JAVA_HOME variable” if the installer offers it.
- Why: Garmin’s tools are written in Java and will not start without it.

### 2. Install Visual Studio Code

- Go to code.visualstudio.com, download and install it. It is a free editor that hosts Garmin’s extension.

### 3. Install the Connect IQ SDK Manager

- Go to developer.garmin.com/connect-iq/sdk and download the “SDK Manager” for your system. Unpack and run it.
- Sign in with your Garmin account and accept the licence.
- On the “SDK” tab download the newest version (first in the list) and wait. Then make it the current one (“Set as current SDK”) if asked.
- On the “Devices” tab download the devices listed below. Exporting the .iq file needs all of them; building a file for your own watch needs only your model.

**Models named in the project (103 devices)**

- fēnix 9 Pro Solar 47/51 mm, 9 Pro 43/47/51 mm, 9 43/47 mm, 8 Pro, 8, 8 Solar, E, 7X/7/7S and the Pro versions, 6X Pro, 6/6 Pro, 6S/6S Pro, 5X Plus, 5 Plus, 5S Plus (through shared hardware also tactix 7/8, quatix 6/7/8, Enduro 2).
- MARQ Gen 3, MARQ Gen 2 and Aviator Gen 2, MARQ Gen 1 (8 editions); epix 2 and epix 2 Pro 42/47/51 mm (also quatix 7 Sapphire/Pro, tactix 7 AMOLED, D2 Mach 1 Pro); Enduro, Enduro 3, Enduro 4; Descent Mk3 43/51 mm, G2, Mk2, Mk2S; D2 Mach 2 Pro, Mach 2, Mach 1; Approach S72 43/47 mm, S70 42/47 mm.
- Forerunner 970, 965, 955, 945, 945 LTE, 745, 570 42/47 mm, 265, 265s, 255 (4 variants), 245 (and Music), 170 (and Music), 165 (and Music), 70.
- Instinct 3 AMOLED 50/45 mm, Instinct Crossover AMOLED.
- Touch watches: vívoactive 6, 5, 4, 4S; Venu 4 45/41 mm, 3, 3S, 2 Plus, 2, 2S, Venu, Venu Mercedes-Benz; D2 Air, D2 Air X10 (and X15); Legacy Darth Vader, First Avenger, Captain Marvel, Rey; Approach S50. START and BACK are on the buttons, and swiping down and up replaces UP and DOWN. On all other watches touch is switched off.
- The compiler needs each of them downloaded in the SDK Manager (Devices tab). If it reports an unknown device, download it or delete its line from manifest.xml – the models are grouped and labelled there.

### 4. Add the Monkey C extension to VS Code

- In VS Code open the extensions view: View → Extensions (or Ctrl+Shift+X).
- Type “Monkey C”, choose the extension published by Garmin and click Install. Close and reopen VS Code.
- Press Ctrl+Shift+P (macOS: Cmd+Shift+P), type “Verify Installation” and choose “Monkey C: Verify Installation”. A message should confirm the installation.

### 5. Generate a developer key

- Ctrl+Shift+P → “Monkey C: Generate a Developer Key”. Pick a folder for the key, e.g. Documents/Garmin.
- Keep that file. Every later version of the app is signed with the same key; without it the watch treats a new version as a different app.

## Part B · Building the app

### 6. Open the project

- Unpack Brrn.zip somewhere, e.g. Documents/Garmin/Brrn.
- In VS Code: File → Open Folder… and choose the Brrn folder, the one that contains manifest.xml. If VS Code asks whether you trust the authors of the folder, confirm.

### 7. Try the app in the simulator

- In the left panel open source/BrrnApp.mc (click it).
- Run → Run Without Debugging (Ctrl+F5). Choose fr955 from the device list.
- The simulator window opens with a watch. Click the watch buttons with the mouse; START is top right, BACK bottom right, UP and DOWN are on the left.
- Walk through one session: START → Cold plunge → START (temperature) → START (water type) → START (I’m in) → wait a moment → START (I’m out) → START (feeling) → START (save).
- Heart rate in the simulator is set under Simulation → Activity Data or Settings, depending on the version.

**If the build reports errors**

- A panel with red lines and line numbers opens at the bottom of VS Code. Select everything, copy it and send it on. Usually it means a few small fixes.
- If the problem is about fonts (.fnt files), change USE_CUSTOM_FONTS = true to false in source/Util.mc. The app then uses the watch’s own fonts and works, only with a different typeface.

### 8. Build the file for the watch

- Ctrl+Shift+P → “Monkey C: Build for Device”.
- Choose your model (fr955).
- When asked “Select build mode”, choose Release. That is the version for the watch: smaller and faster. Debug is only for finding errors in the simulator.
- Choose an output folder, e.g. a new “build” folder inside the project.
- A moment later Brrn.prg appears in that folder. That is the finished app.

## Part C · Putting it on the watch

### 9. Copy the file to the watch

- Connect the watch to the computer with its USB cable.
- Windows: a device with the watch’s name appears in File Explorer. Open it, go to the internal storage, then the GARMIN folder and the APPS folder.
- macOS: the Forerunner 955 connects in MTP mode, which Finder does not support. Install the free OpenMTP app (openmtp.ganeshrvel.com) and open GARMIN/APPS in it.
- Copy Brrn.prg into the APPS folder.
- Safely disconnect the watch and wait until it has started; the first start after copying takes a few seconds longer.

### 10. Start the app

- On the watch face press START. The list of activities and apps opens; Brrn is in it (usually at the end).
- If it is not there: hold UP → Activities & Apps → Add, and choose Brrn.
- On first start the watch may ask for permissions (position, sensors, profile). Accept them.

**What to check in your first real session**

- Whether a “Cold plunge” or “Sauna” activity with its fields (temperature, HR min, Body Battery) appears in Garmin Connect after saving.
- Whether the BODY screen (UP from the main screen) shows breathing and stress values or “--”.
- Whether the screen lights up when the goal is reached.
- Whether a sauna inflates your training load in Garmin Connect.

## Part D · The .iq file for the Connect IQ Store

### 11. Prepare the devices

- The .iq file contains the app for every watch in manifest.xml at once, so all of them must be downloaded in the SDK Manager (Devices tab). The simplest way is to download whole API groups from 3.2 up.
- Update the SDK to the newest version (SDK tab) – new watches only appear in new SDKs.

### 12. Raise the version number

- Before every store update raise the version in the VERSION file: new features 1.0.0 → 1.1.0, fixes 1.1.0 → 1.1.1. Add an entry to ZMIANY.md and CHANGELOG.md.
- You enter the same number in the store form; the store does not accept a version lower than or equal to the one already published.

### 13. Export the file

- In VS Code open the Brrn folder, press Ctrl+Shift+P and choose “Monkey C: Export Project”.
- Choose an output folder, e.g. D:\Garmin\Connect IQ. The export builds the app for each watch variant in turn (“1 OUT OF … DEVICES BUILT”) and ends with BUILD SUCCESSFUL. The result is Brrn.iq.
- Warnings do not stop the export: “launcher icon … will be scaled” only means a different icon size, “is being ignored … minimum API Level” means the watch is too old and is skipped. An ERROR stops the export – copy the log and send it on.

**Developer key**

- Sign every version with the same developer_key file as the first one. The store rejects an .iq signed with another key as a different app. Keep a backup of the key in a safe place.

**Before uploading to the store: check what you built**

- One project folder. Always unpack a new Brrn.zip into the same folder (C:\Users\…\Garmin\Brrn), replacing the files. Keep no older copies next to it – VS Code builds the folder it has open.
- The number on the start screen. After the export run the app in the simulator (F5) from the same folder and read the number under the name Brrn. It must equal the number in the VERSION file and the one you enter in the store.
- The number in the file name. Rename the exported file to Brrn-1.6.2.iq (with the current number). An old file then cannot pass for the new one.
- After the update from the phone check the number on the watch's start screen.

### 14. Upload the new version

- Sign in at apps.garmin.com/developer/dashboard, open the Brrn app and choose to upload a new version (Upload new version).
- Choose Brrn.iq, enter the version number from the VERSION file and paste promo/Garmin IQ/whats_new_EN.txt (Polish: co_nowego_PL.txt) into the “What’s new” field.
- The description, screenshots and banner are ready in promo/Garmin IQ. After you submit, the version waits for Garmin’s approval – usually a few hours to a few days; the update reaches the watches automatically through the Connect IQ app on the phone.

## Part E · For later

### Updating the app

- After any change in the code repeat steps 8 and 9 and overwrite Brrn.prg on the watch. Stats and settings normally stay, because the app keeps the same identifier.

### Removing the app

- Delete Brrn.prg from GARMIN/APPS, or uninstall the app on your phone in Garmin Connect / Connect IQ.

### If the app crashes (“IQ!” icon)

- Connect the watch and open GARMIN/APPS/LOGS/CIQ_LOG.YML. It holds the error name and the line number. Send its contents on.

### Phone settings and the Connect IQ Store

- An app copied by cable shows no settings on the phone; all settings are in the menu on the watch.
- Phone settings appear once the app is published in the Connect IQ Store (apps.garmin.com/developer). It can be published as a beta that only you can see. How to prepare the file for the store – Part D.
