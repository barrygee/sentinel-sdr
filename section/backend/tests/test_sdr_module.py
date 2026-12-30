"""SDR's lifecycle, from the platform's test_modules_lifecycle.py before the sections got repos of their own."""

import asyncio
import logging
from typing import Any

import pytest

from sentinel_sdr import module as sdr


def recorder(calls: list[str], name: str, *, is_async: bool = True) -> Any:
    if is_async:

        async def record_async(*args: Any, **kwargs: Any) -> None:
            calls.append(name)

        return record_async

    def record(*args: Any, **kwargs: Any) -> None:
        calls.append(name)

    return record


class TestSdrModule:
    async def test_prepare_creates_its_tables_then_seeds_frequencies_then_the_band_plan(self, monkeypatch):
        calls: list[str] = []
        monkeypatch.setattr(sdr, "create_sdr_tables", recorder(calls, "tables"))
        monkeypatch.setattr(sdr, "seed_sdr_data_from_files", recorder(calls, "frequencies"))
        monkeypatch.setattr(sdr, "seed_sdr_bandplan_from_file", recorder(calls, "bandplan"))

        await sdr.lifecycle.prepare()

        assert calls == ["tables", "frequencies", "bandplan"]


class TestSdrRecordingsReconcile:
    """The SDR section ends recordings never stopped and collects the radio hub's IQ captures."""

    @pytest.fixture(autouse=True)
    def no_reconcile_running(self, monkeypatch):
        monkeypatch.setattr(sdr, "_reconcile_task", None)

        async def no_abandoned_recordings() -> list[int]:
            return []

        monkeypatch.setattr(
            sdr.abandoned_recordings,
            "finalise_abandoned_recordings",
            no_abandoned_recordings,
        )

    async def test_start_reconciles_at_once_and_stop_cancels_the_loop(self, monkeypatch):
        ran = asyncio.Event()

        async def reconcile() -> None:
            ran.set()

        monkeypatch.setattr(sdr.sdr_iq_capture_transfer, "reconcile_iq_captures", reconcile)

        await sdr.lifecycle.start()
        task = sdr._reconcile_task
        await asyncio.wait_for(ran.wait(), timeout=1)
        assert task is not None and not task.done()

        await sdr.lifecycle.stop()

        assert task.cancelled()
        assert sdr._reconcile_task is None

    async def test_a_failed_run_is_logged_and_the_loop_runs_again(self, monkeypatch, caplog):
        outcomes = iter([RuntimeError("database is locked"), None])
        runs: list[str] = []
        sleeps: list[float] = []

        async def reconcile() -> None:
            runs.append("run")
            outcome = next(outcomes)
            if outcome is not None:
                raise outcome

        async def record_sleep(seconds: float) -> None:
            sleeps.append(seconds)
            if len(sleeps) == 2:
                raise asyncio.CancelledError

        monkeypatch.setattr(sdr.sdr_iq_capture_transfer, "reconcile_iq_captures", reconcile)
        monkeypatch.setattr(sdr.asyncio, "sleep", record_sleep)

        with (
            caplog.at_level(logging.ERROR, logger="sentinel_sdr.module"),
            pytest.raises(asyncio.CancelledError),
        ):
            await sdr._reconcile_recordings_loop()

        assert runs == ["run", "run"]
        assert sleeps == [sdr.sdr_iq_capture_transfer.RECONCILE_INTERVAL_S] * 2
        assert "IQ capture reconcile failed" in caplog.text

    async def test_a_failed_finalise_is_logged_and_the_iq_reconcile_still_runs(self, monkeypatch, caplog):
        runs: list[str] = []

        async def finalise() -> list[int]:
            runs.append("finalise")
            raise RuntimeError("database is locked")

        async def reconcile() -> None:
            runs.append("reconcile")

        async def stop_after_one_pass(seconds: float) -> None:
            raise asyncio.CancelledError

        monkeypatch.setattr(sdr.abandoned_recordings, "finalise_abandoned_recordings", finalise)
        monkeypatch.setattr(sdr.sdr_iq_capture_transfer, "reconcile_iq_captures", reconcile)
        monkeypatch.setattr(sdr.asyncio, "sleep", stop_after_one_pass)

        with (
            caplog.at_level(logging.ERROR, logger="sentinel_sdr.module"),
            pytest.raises(asyncio.CancelledError),
        ):
            await sdr._reconcile_recordings_loop()

        assert runs == ["finalise", "reconcile"]
        assert "Ending abandoned recordings failed" in caplog.text

    async def test_stop_without_start_is_a_no_op(self):
        await sdr.lifecycle.stop()

        assert sdr._reconcile_task is None
