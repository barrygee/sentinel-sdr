# Getting started: Sentinel SDR

Sentinel SDR lets you see and hear the radio signals around you, using your own radio. This guide takes you from a fresh install to your first recording. Do each step in order, and check you see what it says before going on.

You need:

- Sentinel SDR installed and running. [How to install it](https://github.com/barrygee/sentinel-sdr#install).
- An RTL-SDR dongle, plugged in, with an aerial.

## 1. Open Sentinel SDR

Open **http://localhost:8150** in your browser. From a phone or another computer, use this computer's IP address instead, such as `http://192.168.1.20:8150`.

**You should see:** the Sentinel SDR page, with the **RADIO** tab open in the side panel.

## 2. Set up your dongle

SDR Manager looks after the dongles. One runs on each computer, shared by all its Sentinel apps. Open **Settings** (the gear at the bottom right), go to **SDR** and open **DEVICES**.

**If This machine is listed**, Sentinel SDR runs SDR Manager:

1. Go to **App Settings**, open **ACCESS** and find **SDR Manager Password**. Type a password of 8 characters or more twice, then click **SAVE PASSWORD**.
2. Go back to **SDR**, open **DEVICES**, and click the pencil beside your dongle.
3. Type a **NAME**, such as `Radio`. Leave **OUTPUT PORT** as it is, and click **APPLY CHANGES**.
4. Click **ADD** beside the dongle.

**If This machine is not listed**, another Sentinel app on this computer runs SDR Manager. Set the dongle up in that app, as above, then add it here:

1. Click **+ ADD A NEW SENTINEL HOST**.
2. Type `127.0.0.1` as the **IP address**, a **Label**, and the **SDR Manager password** you set in the other app. Leave **Port** at 8000.
3. Click **ADD**. A certificate fingerprint appears.
4. In the other app, go to **App Settings**, open **ACCESS** and find **Secure Connection**. If the fingerprint there is the same, click **TRUST AND ADD**.
5. Click **ADD** beside the dongle.

**You should see:** your dongle listed by its name, with its switch on and no **ADD** beside it any more. If it isn't listed, unplug it, plug it in again, and run `sentinel-sdr doctor`.

A dongle serves one app at a time. If another Sentinel app is using this one, free it there first, or use a second dongle.

## 3. Hear a station

1. Close Settings and open the **RADIO** tab. If you can't see the panel, the button at the bottom left opens it.
2. Choose your dongle in the list at the top, if it isn't chosen already.
3. Under **CONTROLS**, set **MODULATION** to **WFM**, which is what FM broadcast stations use.
4. Type the frequency of a local FM station in MHz, such as `98.5`, and press Enter.

**You should see:** the spectrum moving, with a peak at your station, and the waterfall filling below it. You should hear the station. If you don't, check the volume under **CONTROLS**, and lower **SQUELCH**, which silences weak signals.

## 4. Save a frequency

1. Open the **FREQUENCY MANAGER** tab and click **Add Frequency**. It fills in the frequency you are tuned to.
2. Type a **LABEL**, then click **SAVE**.
3. Click the star beside the new entry.

**You should see:** the frequency in the list. It is also under **FAVOURITES** on the **RADIO** tab, where one click tunes it. Its label shows on the spectrum too.

The **GROUPS** tab sorts saved frequencies into groups. The **SCANNER**, on the **RADIO** tab, steps through them and stops on a signal.

## 5. Search for signals

1. On the **RADIO** tab, find **SEARCH**.
2. Type the lowest and highest frequency to look between, in MHz, and start the search.

**You should see:** the radio step through the range and stop when it hears something. To keep a range for next time, add it in the **SEARCH RANGES** tab.

## 6. Make a recording

1. On the **RADIO** tab, tune to something you can hear and press the record button.
2. Press it again to stop.
3. Open the **RECORDINGS** tab.

**You should see:** your recording, with its frequency, date and length. Play it there, or click **DOWNLOAD** to save a copy. To keep the raw signal as well, turn on **Record Raw IQ with Recordings** in **Settings › SDR**, under **SDR OPTIONS**. Those files are large.

## Everyday use

On Linux, starting, stopping and restarting need `sudo`; on a Mac, leave it out.

| To | Run |
| --- | --- |
| Start | `sudo sentinel-sdr start` |
| Stop | `sudo sentinel-sdr stop` (your settings are kept) |
| Update | `sentinel-sdr update` |
| See what's wrong | `sentinel-sdr status`, then `sentinel-sdr doctor` |
| Read the log | `sentinel-sdr logs` |

For digital voice, backups, HTTPS and removing it, see the [README](https://github.com/barrygee/sentinel-sdr#digital-voice).
