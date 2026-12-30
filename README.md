# Sentinel SDR

Listen to the radio signals around you, off grid. Sentinel SDR tunes your own RTL-SDR dongle and shows its spectrum and waterfall in your browser. You can listen, save and scan frequencies, search a range for signals, and record what you hear.

It works without an internet connection once it is installed. It needs an RTL-SDR dongle, and an aerial that suits the frequencies you want to hear.

Sentinel SDR is one section of [Sentinel](https://github.com/barrygee/Sentinel) as an app of its own, built on [sentinel-platform](https://github.com/barrygee/sentinel-platform).

**You are responsible for following the law where you are.** In the UK, the Wireless Telegraphy Act 2006 restricts listening to, and passing on, messages that are not meant for you.

## Install

You need Git, and one of:

- **Linux:** Debian, Ubuntu or Raspberry Pi OS 64-bit, on x86_64 or arm64.
- **Mac:** Apple Silicon, with [Homebrew](https://brew.sh).

Run these as yourself, not with `sudo`. `install.sh` asks for your password when a step needs it:

```bash
sudo mkdir -p /opt/sentinel-sdr && sudo chown "$USER" /opt/sentinel-sdr
git clone https://github.com/barrygee/sentinel-sdr.git /opt/sentinel-sdr
cd /opt/sentinel-sdr
./install.sh
```

It asks whether to build the voice decoder: see [Digital voice](#digital-voice) before you say yes.

Open **http://localhost:8150**. From another device, use this computer's address instead, such as `http://192.168.1.20:8150`.

The first install takes longest, as it builds the dongle driver and the APRS and AIS decoder (Direwolf). They stay in this folder. Sentinel SDR then starts by itself when the computer starts (Linux) or when you log in (Mac). `./install.sh --help` lists the options, and [Installing Sentinel](https://github.com/barrygee/sentinel-platform/blob/main/docs/native-install.md) explains them.

## First settings

1. Open **Settings**, the gear at the bottom right, and go to **SDR › DEVICES**. Set up your dongle and press **ADD** beside it ([below](#your-dongle)).
2. Close Settings. On the **RADIO** tab, type a frequency in MHz and press Enter.

The [Getting started guide](docs/getting-started.md) goes through this step by step, up to your first recording. It is also inside the app, at `/getting-started/`.

## Your dongle

SDR Manager looks after the dongles. **One runs on each computer**, on port 8000, started by the first Sentinel app installed that uses a radio.

- **Sentinel SDR runs it:** the dongle is under **SDR › DEVICES › This machine**. Set a password under **App Settings › ACCESS › SDR Manager Password**, name the dongle with its pencil, then press **ADD** beside it.
- **Another Sentinel app already runs it:** set the dongle up there. In Sentinel SDR, press **+ ADD A NEW SENTINEL HOST** and give `127.0.0.1`, port 8000 and that app's SDR Manager password. Then compare the certificate fingerprint with the one in that app, under **App Settings › ACCESS › Secure Connection**, and press **TRUST AND ADD**. Last, press **ADD** beside the dongle. If you later uninstall that app, run `./install.sh` here again, and Sentinel SDR takes the dongles over.
- **The dongle is on another computer that runs Sentinel:** add that computer the same way, by its address.
- **The dongle is served by `rtl_tcp`:** press **+ ADD A REMOTE SDR DEVICE** and give its name, IP address and port.

**A dongle serves one app at a time.** To listen here while another Sentinel app uses its radio, use two dongles.

## Digital voice

The voice decoder (DMR, P25 and NXDN) is not built unless you ask for it. It uses mbelib, whose voice codecs are covered by patents in some countries, and which its authors offer for educational use only. Check that you may use it where you are.

To add it, run the installer again and name every decoder you want:

```bash
./install.sh --decoders voice,aprs,ais
```

Then press **DMR** on the **RADIO** tab, under **CONTROLS › DIGITAL MODE**.

## Everyday use

On Linux, put `sudo` before the commands marked *. On a Mac, none need it.

| To | Run |
|---|---|
| Start, stop or restart * | `sentinel-sdr start`, `sentinel-sdr stop`, `sentinel-sdr restart` |
| See whether it is running | `sentinel-sdr status` |
| Find out what is wrong | `sentinel-sdr doctor` |
| Read the log | `sentinel-sdr logs` |
| Change a setting in `sentinel.env` * | `sentinel-sdr config edit`, then `sentinel-sdr restart` |
| Update | `sentinel-sdr update` |

An update keeps your data. Reload the page in your browser afterwards.

**Recordings** are saved in `data/recordings/`. To save new ones somewhere else, set `SENTINEL_RECORDINGS_DIRECTORY` in `sentinel.env`. Raw IQ files are large: about 4 MB for each second at 2.048 MS/s.

**Backup:** your data is in `data/` and `sentinel.env`, in the install folder. Stop the app before you copy them.

**HTTPS:** the page is also on `https://localhost:8152`. Each device must trust its certificate once: follow [HTTPS](https://github.com/barrygee/sentinel-platform/blob/main/docs/https.md), using port 8152 where it says 8444, 8150 where it says 8080, and `sentinel-sdr` for `sentinel`.

**Beside other Sentinel apps:** Sentinel SDR has its own command, services, data and ports (8150 to 8159), so it can run on the same computer as Sentinel or its other apps.

## Uninstall

This deletes your data, settings and recordings too. Add `--keep-data` to keep them.

```bash
sentinel-sdr uninstall             # on Linux: sudo sentinel-sdr uninstall
sudo rm /usr/local/bin/sentinel-sdr
```

Then delete `/opt/sentinel-sdr`, unless you kept your data, which is in it. On Linux the `sentinel` account stays, as other Sentinel apps may use it.

## Development

You need [uv](https://docs.astral.sh/uv/) and Node 24 or 25. Work in a separate clone from the installed one. If the app is installed on the same computer, stop it first, as both use port 8150.

```bash
git clone --recurse-submodules https://github.com/barrygee/sentinel-sdr.git
cd sentinel-sdr
uv sync
npm ci
```

| Task | Command |
|---|---|
| Run it | `uv run sentinel dev`, then open http://127.0.0.1:8150 |
| Hot reload for the web app | `npm run dev` as well, then open http://localhost:5173 |
| Build the web app | `npm run build`, then commit `spa-dist/` |
| Backend tests and checks | `uv run pytest`, `uv run ruff check .`, `uv run ruff format --check .`, `uv run lint-imports --config pyproject.toml` |
| Web tests and checks | `npm run lint`, `npm run typecheck`, `npm run test:coverage` |
| Browser and accessibility tests | `npx playwright install chromium` once, then `npm run test:e2e`, which tests the last build |

- **Deployment build:** none beyond `npm run build`. `./install.sh` serves the committed `spa-dist/`, so installing needs no Node.
- **Database:** SQLite. The app creates and updates its tables when it starts, so there is no migration step.
- **Docker:** not used. The app runs directly on the machine, under systemd or launchd.

The SDR section is in `section/`. The shared platform is the `sentinel/` submodule: change it in [its own repo](https://github.com/barrygee/sentinel-platform). [CLAUDE.md](CLAUDE.md) has the project's rules and how to move to a newer platform.

## Licence and disclaimer

Open source under the [Apache License 2.0](LICENSE). Copyright 2026 Barry Gee and the Sentinel contributors. Keep the [NOTICE](NOTICE) file with any copy you share; it also lists the third-party software and data.

Provided "as is", without warranty of any kind. **Do not use Sentinel SDR for any safety-of-life purpose.**
