"""Where the SDR data files are written and read (`SENTINEL_DATA_FILES_DIR`), from the platform's test_json_store_data_files.py."""

import json
import os
import subprocess
import sys
from pathlib import Path

import backend

PLATFORM_ROOT = Path(next(iter(backend.__path__))).resolve().parent


def test_the_sdr_files_follow_the_setting_when_set_before_import(tmp_path: Path):
    # The paths are fixed at import, so this imports in a fresh interpreter.
    data_files_dir = tmp_path / "data-files"
    script = (
        "import json\n"
        "from backend.services import json_store\n"
        "from sentinel_sdr.services import sdr_data\n"
        "print(json.dumps({\n"
        "  'data_files_dir': str(json_store.DATA_FILES_DIR),\n"
        "  'bundled': str(json_store.BUNDLED_DATA_DIR),\n"
        "  'frequencies': str(sdr_data.FREQUENCIES_FILE),\n"
        "  'frequencies_seed': str(sdr_data.FREQUENCIES_SEED_FILE),\n"
        "  'bandplan': str(sdr_data.BANDPLAN_FILE),\n"
        "  'bandplan_seed': str(sdr_data.BANDPLAN_SEED_FILE),\n"
        "}))\n"
    )
    environment = {**os.environ, "SENTINEL_DATA_FILES_DIR": str(data_files_dir), "PYTHONPATH": str(PLATFORM_ROOT)}
    completed = subprocess.run(
        [sys.executable, "-c", script],
        cwd=PLATFORM_ROOT,
        env=environment,
        capture_output=True,
        text=True,
        check=True,
    )
    paths = json.loads(completed.stdout.strip().splitlines()[-1])
    bundled = PLATFORM_ROOT / "backend" / "data"

    assert paths["data_files_dir"] == str(data_files_dir)
    assert paths["bundled"] == str(bundled)
    assert paths["frequencies"] == str(data_files_dir / "sdr_frequencies.json")
    assert paths["bandplan"] == str(data_files_dir / "sdr_bandplan.json")
    assert paths["frequencies_seed"] == str(bundled / "sdr_frequencies.json")
    assert paths["bandplan_seed"] == str(bundled / "sdr_bandplan.json")
