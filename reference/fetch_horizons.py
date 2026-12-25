"""Fetch the JPL Horizons conformance fixture (R1.4). Run once; the tests then run offline.

Comparison contract (brief section 9):
  - same instant on TT: Horizons TIME_TYPE=TT, Swiss Ephemeris swe_calc() with the same TT Julian
    day, so no Delta T model is involved;
  - geocentric: CENTER='500@399';
  - apparent ecliptic longitude and latitude of date: Horizons quantity 31; Swiss Ephemeris default
    apparent flags, tropical;
  - frame-free check (diagnostic): Horizons quantity 1, astrometric RA/Dec in ICRF (light-time
    only), against Swiss Ephemeris J2000|EQUATORIAL|ICRS|NOABERR|NOGDEFL. This separates the
    ephemeris itself from the precession/nutation model of quantity 31 (Horizons: IAU76/80);
  - versions recorded: the Horizons API signature, the per-target ephemeris source line and the
    retrieval time are stored in the fixture.

Targets are the bodies Swiss Ephemeris returns by default: Sun, Moon, and the planetary system
barycentres (Swiss Ephemeris gives a planet's centre only with SEFLG_CENTER_BODY). The lunar nodes
are not Horizons targets and are not covered here.

Instants: J2000.0 plus 150 seeded uniform TT Julian days in 1800-2400, the range of the bundled
.se1 files.

Usage: reference/.venv/Scripts/python.exe reference/fetch_horizons.py
Writes fixtures/horizons/horizons_de441.json. Standard library only. Sends only the query
parameters below (no identifying header beyond the Python default user agent).
"""

from __future__ import annotations

import datetime as dt
import json
import random
import time
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://ssd.jpl.nasa.gov/api/horizons.api"
SEED = 20261225
COUNT = 150
JD_FIRST = 2378497.5  # 1800-01-02 TT
JD_LAST = 2597640.5  # 2399-12-30 TT
CHUNK = 30  # instants per request; a 151-instant TLIST gets HTTP 502
OUT = Path(__file__).resolve().parent.parent / "fixtures" / "horizons" / "horizons_de441.json"

# graha id -> (Horizons COMMAND, Swiss Ephemeris body number)
TARGETS = {
    "SUN": ("10", 0),
    "MOON": ("301", 1),
    "MERCURY": ("1", 2),
    "VENUS": ("2", 3),
    "MARS": ("4", 4),
    "JUPITER": ("5", 5),
    "SATURN": ("6", 6),
}


def instants() -> list[float]:
    rng = random.Random(SEED)
    jds = [2451545.0] + [round(rng.uniform(JD_FIRST, JD_LAST), 6) for _ in range(COUNT)]
    return sorted(jds)


def query(command: str, jds: list[float]) -> dict:
    params = {
        "format": "json",
        "COMMAND": f"'{command}'",
        "OBJ_DATA": "'NO'",
        "MAKE_EPHEM": "'YES'",
        "EPHEM_TYPE": "'OBSERVER'",
        "CENTER": "'500@399'",
        "TIME_TYPE": "'TT'",
        "TLIST_TYPE": "'JD'",
        "TLIST": "'" + " ".join(f"{jd:.6f}" for jd in jds) + "'",
        "CAL_FORMAT": "'JD'",
        "QUANTITIES": "'1,31'",
        "ANG_FORMAT": "'DEG'",
        "CSV_FORMAT": "'YES'",
        "EXTRA_PREC": "'YES'",
    }
    url = API + "?" + urllib.parse.urlencode(params)
    with urllib.request.urlopen(url, timeout=120) as response:
        return json.load(response)


def parse(result: str) -> tuple[list[dict], list[str]]:
    lines = result.splitlines()
    start = lines.index("$$SOE") + 1
    end = lines.index("$$EOE")
    rows = []
    for line in lines[start:end]:
        fields = [f.strip() for f in line.split(",")]
        numbers = [f for f in fields[1:] if f]
        ra, dec, lon, lat = (float(x) for x in numbers[-4:])
        rows.append({"jdTt": float(fields[0]), "raIcrfDeg": ra, "decIcrfDeg": dec, "lonDeg": lon, "latDeg": lat})
    keys = ("API VERSION", "Ephemeris /", "Target body", "Center body", "Center-site", "Atmos refraction", "Rel. light bend")
    header = [l.strip() for l in lines[:start] if l.strip().startswith(keys)]
    return rows, header


def main() -> None:
    jds = instants()
    bodies = {}
    signature = None
    for graha, (command, se_body) in TARGETS.items():
        rows, header = [], []
        for i in range(0, len(jds), CHUNK):
            response = query(command, jds[i : i + CHUNK])
            if "error" in response:
                raise SystemExit(f"{graha}: {response['error']}")
            signature = response.get("signature")
            chunk_rows, header = parse(response["result"])
            rows += chunk_rows
            time.sleep(1)
        if [r["jdTt"] for r in rows] != jds:
            raise SystemExit(f"{graha}: Horizons returned other instants than requested")
        bodies[graha] = {"horizonsCommand": command, "sweBody": se_body, "header": header, "rows": rows}
        print(graha, len(rows), header[1] if len(header) > 1 else "")
    fixture = {
        "contract": {
            "timeScale": "TT",
            "center": "500@399 (geocentric)",
            "quantity": "31: apparent ecliptic longitude and latitude of date (Horizons: IAU76/80)",
            "frameFreeCheck": "1: astrometric RA/Dec, ICRF (light-time only); swe J2000|EQUATORIAL|ICRS|NOABERR|NOGDEFL",
            "sweFlags": "SEFLG_SWIEPH, apparent (default), tropical",
            "targets": "Sun, Moon, planetary system barycentres",
        },
        "horizons": {"api": API, "signature": signature, "retrievedAt": dt.datetime.now(dt.UTC).isoformat(timespec="seconds")},
        "sample": {"seed": SEED, "count": len(jds), "jdTtFirst": JD_FIRST, "jdTtLast": JD_LAST},
        "bodies": bodies,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(fixture, indent=1) + "\n", encoding="utf-8")
    print("wrote", OUT)


if __name__ == "__main__":
    main()
