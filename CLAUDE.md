# CLAUDE.md

`sentinel-sdr` is the standalone Sentinel SDR app: the SDR section (spectrum, listening, saved frequencies, scanning,
recordings and raw IQ capture) on the shared platform, `sentinel-platform`, mounted as a git submodule at `sentinel/` and pinned to a tag.

**Status: complete as an app of its own**: the backend, the web app and the native install. The plan and the handoff for the split from
Sentinel are in the platform repo: `docs/split/PLAN.md` and `docs/split/HANDOFF.md`, newest on its `main`, not in the pinned submodule.

## Rules
- `~/code/Sentinel` is the original app and is **read-only**.
- Never edit files in `sentinel/`: change the platform in its own repo, tag it, then move the pin here.
- SDR imports the platform's `backend` and nothing else: no other section, hub, docs or composer. import-linter checks it.
- The radio hub owns the radios, their WebSockets, decoding and `/api/sdr/{radios,connect,status,decode,decoders}`. This section
  owns the rest of `/api/sdr/`: groups, frequencies, search ranges, band plan and recordings. They meet only on the bus.
- **Raw IQ:** the hub writes a capture to its own `iq-captures/`, and `services/sdr_iq_capture_transfer.py` moves it to the
  recording's folder when the recording stops, trying again every minute. Until then the recording reads `iq_file_pending`.
- **Recording files:** each recording stores the folder it was saved in. Get paths from `services/recording_folders.py`,
  never by hand, or moving the recordings folder strands old files.
- `sdr_bandplan.json` and `sdr_frequencies.json` are read and written through the platform's `json_store`. The bundled band plan is
  in the platform's `backend/data/`. The `isolate_sdr_data_files` fixture in `conftest.py` keeps tests from overwriting it.
- **Capabilities:** this section provides `listening` (`src/listeningCapability.ts`). Radios, reservations and decoders come from the
  platform's `receivers`; never keep a second copy of them here.
- `spa-dist/` is committed, because an install serves it: run `npm run build` and commit the result with every web change.
- A new API route also needs a rule in the platform's `backend/security/guard-policy.json`, or the app won't start.
- Feature branches, Conventional Commits, PRs. No tests until the owner confirms at push time.

## Where things are
| Path | What |
|---|---|
| `section/backend/` | `sentinel_sdr` and its tests |
| `section/frontend/` | `@sentinel/section-sdr` |
| `e2e/` | Browser and accessibility specs, with a stubbed API (`support/sdrApp.ts`, on the platform's stubs) |
| `spa-dist/` | The built web app |
| `package.json`, `package-lock.json` | The npm workspace: SDR's package and the platform's. Run `npm` from here |
| `sentinel-app.json` | The app's id, title, ports (8150 to 8159), components and decoders |
| `pyproject.toml`, `uv.lock` | One venv for the whole app, at the platform's tested versions |
| `conftest.py`, `app_tests/` | Loads the platform's test fixtures from the submodule; the tests of the app's own files |
| `install.sh` | A copy of the platform's `scripts/install/app-install.sh` |
| `docs/getting-started.md` | The guide the app shows at `/getting-started/`. Links must be full `https://` addresses |
| `README.md` | For users: install, first settings, the dongle, everyday commands. Update it when any of them change |

The voice decoder is only ever built by name: `install.sh` leaves it out of `all`.

## Commands
```bash
git submodule update --init          # fetch the platform
uv sync                              # make .venv/
uv run sentinel dev                  # http://127.0.0.1:8150, data in .dev-data/
uv run pytest
uv run ruff check . && uv run ruff format --check .
uv run lint-imports --config pyproject.toml

npm ci                               # Node 24 or 25
npm run dev                          # hot reload on :5173; needs `sentinel dev` running
npm run build                        # writes spa-dist/
npm run lint && npm run typecheck
npm run test:coverage                # held at 100%
npm run test:e2e                     # tests spa-dist/, so build first
```

To hear and see something without a dongle, serve `rtl_tcp` with a made-up signal on a port other than 14000, and add it in
Settings with **+ ADD A REMOTE SDR DEVICE**. The request guard answers `curl` with 404 unless it sends `Sec-Fetch-Site: same-origin`, as a browser does.

## Moving the platform pin
Check out the new tag in `sentinel/`, refresh `constraint-dependencies` in `pyproject.toml` (its comment gives the
command), match the `decoders` group to the platform's, and run `uv lock`. For npm, copy any change to the platform's `overrides` into `package.json`
(npm reads them only from the root) and run `npm install`. Then run `npm run build` and the checks above.

`npm install` on a Mac drops `@emnapi/core` and `@emnapi/runtime` from `package-lock.json`, which Linux needs. Copy both
entries back from `sentinel/package-lock.json`. The `sigplot` override is only honoured while its entries are in the lock: a lock
made from nothing pulls in about 280 unwanted packages.
