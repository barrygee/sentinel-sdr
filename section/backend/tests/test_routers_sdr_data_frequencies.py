"""`POST /api/sdr/data/frequencies` rebuilding the frequency tables, from the platform's test_routers_settings.py."""


class TestSetSdrDataFrequencies:
    def _set_sdr_data(self, client, sdr_block):
        return client.post("/api/sdr/data/frequencies", json=sdr_block)

    def test_dangling_group_ref_dropped_when_catalogue_authoritative(self, client):
        # Frequency references "maritime" but it is NOT in groups → the
        # ref is dropped and the group is never created/resurrected.
        payload = {
            "groups": [{"name": "Airband", "slug": "airband"}],
            "frequencies": [
                {
                    "label": "EGNT Tower",
                    "frequency_hz": 119700000,
                    "mode": "AM",
                    "notes": "",
                    "groups": ["airband", "maritime"],
                },
            ],
        }
        assert self._set_sdr_data(client, payload).status_code == 200

        group_slugs = {g["slug"] for g in client.get("/api/sdr/groups").json()}
        assert group_slugs == {"airband"}
        assert "maritime" not in group_slugs

        freqs = client.get("/api/sdr/frequencies").json()
        assert len(freqs) == 1
        # The frequency keeps only the in-catalogue group.
        group_ids = freqs[0].get("group_ids") or []
        gid_to_slug = {g["id"]: g["slug"] for g in client.get("/api/sdr/groups").json()}
        assert [gid_to_slug[i] for i in group_ids if i] == ["airband"]

    def test_in_catalogue_empty_group_preserved(self, client):
        # "empty" is in groups but referenced by no frequency → kept.
        payload = {
            "groups": [
                {"name": "Airband", "slug": "airband"},
                {"name": "Empty", "slug": "empty"},
            ],
            "frequencies": [
                {
                    "label": "EGNT Tower",
                    "frequency_hz": 119700000,
                    "mode": "AM",
                    "notes": "",
                    "groups": ["airband"],
                },
            ],
        }
        assert self._set_sdr_data(client, payload).status_code == 200
        slugs = {g["slug"] for g in client.get("/api/sdr/groups").json()}
        assert slugs == {"airband", "empty"}

    def test_legacy_empty_catalogue_auto_creates_group(self, client):
        # No groups key at all → relaxed (legacy) mode: a slug referenced
        # by a frequency is auto-created so the import is not silently wiped.
        payload = {
            "frequencies": [
                {
                    "label": "EGNT Tower",
                    "frequency_hz": 119700000,
                    "mode": "AM",
                    "notes": "",
                    "groups": ["foo"],
                },
            ],
        }
        assert self._set_sdr_data(client, payload).status_code == 200
        slugs = {g["slug"] for g in client.get("/api/sdr/groups").json()}
        assert "foo" in slugs

    # ── per-frequency tuning settings on reconcile ────────────────────────────
    def test_reconcile_parses_per_frequency_settings(self, client):
        payload = {
            "groups": [{"name": "Airband", "slug": "airband"}],
            "frequencies": [
                {
                    "label": "EGNT Tower",
                    "frequency_hz": 119700000,
                    "mode": "AM",
                    "groups": ["airband"],
                    "squelch": -45.0,
                    "gain": 28.0,
                    "bandwidth": 8000,
                    "sample_rate": 1024000,
                    "volume": 55,
                    "zoom": 2.5,
                    "zmin": -80.0,
                    "zmax": -10.0,
                    "scannable": False,
                    "favourite": True,
                },
            ],
        }
        assert self._set_sdr_data(client, payload).status_code == 200
        freq = client.get("/api/sdr/frequencies").json()[0]
        assert freq["squelch"] == -45.0
        assert freq["gain"] == 28.0
        assert freq["bandwidth"] == 8000
        assert freq["sample_rate"] == 1024000
        assert freq["volume"] == 55
        assert freq["zoom"] == 2.5
        assert freq["zmin"] == -80.0
        assert freq["zmax"] == -10.0
        assert freq["scannable"] is False
        assert freq["favourite"] is True

    def test_reconcile_defaults_favourite_false_when_absent(self, client):
        # This is the data-loss-prevention pairing: a settings import that
        # doesn't mention `favourite` at all (e.g. an older exported config)
        # must not be misread as "keep whatever was there" — reconcile always
        # rebuilds rows from scratch, so the absent key must resolve to the
        # documented default (False), not True or a stale carry-over.
        payload = {
            "groups": [],
            "frequencies": [
                {
                    "label": "No favourite key",
                    "frequency_hz": 100000000,
                    "mode": "AM",
                    "groups": [],
                },
            ],
        }
        assert self._set_sdr_data(client, payload).status_code == 200
        freq = client.get("/api/sdr/frequencies").json()[0]
        assert freq["favourite"] is False

    def test_reconcile_defaults_bandwidth_per_mode_when_omitted(self, client):
        payload = {
            "groups": [],
            "frequencies": [
                {
                    "label": "NFM ch",
                    "frequency_hz": 145000000,
                    "mode": "NFM",
                    "groups": [],
                },
                {
                    "label": "AM ch",
                    "frequency_hz": 119000000,
                    "mode": "AM",
                    "groups": [],
                },
            ],
        }
        assert self._set_sdr_data(client, payload).status_code == 200
        by_label = {f["label"]: f for f in client.get("/api/sdr/frequencies").json()}
        # Bandwidth is keyed off the mode when the entry omits it (matches defaultBwHz).
        assert by_label["NFM ch"]["bandwidth"] == 12500
        assert by_label["AM ch"]["bandwidth"] == 10000
        # The rest take their concrete defaults.
        assert by_label["AM ch"]["sample_rate"] == 2048000
        assert by_label["AM ch"]["volume"] == 80
        assert by_label["AM ch"]["zoom"] == 1.0
        assert by_label["AM ch"]["zmin"] == 0.0
        assert by_label["AM ch"]["zmax"] == 0.0

    def test_reconcile_coerces_invalid_setting_values_to_defaults(self, client):
        payload = {
            "groups": [],
            "frequencies": [
                {
                    "label": "Bad",
                    "frequency_hz": 119000000,
                    "mode": "AM",
                    "groups": [],
                    "squelch": "loud",
                    "gain": None,
                    "bandwidth": "wide",
                    "sample_rate": "fast",
                    "volume": "max",
                    "zoom": "x",
                    "zmin": None,
                    "zmax": "y",
                },
            ],
        }
        assert self._set_sdr_data(client, payload).status_code == 200
        freq = client.get("/api/sdr/frequencies").json()[0]
        assert freq["squelch"] == -60.0
        assert freq["gain"] == 30.0
        assert freq["bandwidth"] == 10000  # AM per-mode default
        assert freq["sample_rate"] == 2048000
        assert freq["volume"] == 80
        assert freq["zoom"] == 1.0
        assert freq["zmin"] == 0.0
        assert freq["zmax"] == 0.0


class TestSettingCoercionHelpers:
    def test_coerce_float_parses_or_falls_back(self):
        from sentinel_sdr.services.sdr_frequencies import _coerce_float

        assert _coerce_float("12.5", 0.0) == 12.5
        assert _coerce_float(7, 0.0) == 7.0
        assert _coerce_float("not-a-number", -1.0) == -1.0
        assert _coerce_float(None, -2.0) == -2.0

    def test_coerce_optional_int_parses_or_falls_back(self):
        from sentinel_sdr.services.sdr_frequencies import _coerce_optional_int

        assert _coerce_optional_int("2048000", 0) == 2048000
        assert _coerce_optional_int(1536000, 0) == 1536000
        assert _coerce_optional_int("bad", 99) == 99
        assert _coerce_optional_int(None, 99) == 99

    def test_default_bandwidth_by_mode_matches_frontend(self):
        from sentinel_sdr.services.sdr_frequencies import _DEFAULT_BW_BY_MODE

        assert _DEFAULT_BW_BY_MODE["WFM"] == 500_000
        assert _DEFAULT_BW_BY_MODE["NFM"] == 12_500
        assert _DEFAULT_BW_BY_MODE["AM"] == 10_000
        assert _DEFAULT_BW_BY_MODE["USB"] == 3_000
        assert _DEFAULT_BW_BY_MODE["LSB"] == 3_000
        assert _DEFAULT_BW_BY_MODE["CW"] == 500
