"""Exports the fixed rule tables in names.py as the engine's rule-set JSON (R1.1).

The engine reads packages/engine/src/rules/rules-2026.12.0.json. Generating it from names.py keeps the
engine's labels (including Marathi) byte-identical to the golden fixtures, which come from the same tables.

Usage: python reference/export_rules.py > packages/engine/src/rules/rules-2026.12.0.json
"""
import json
from names import (RASHI, RASHI_LORD, NAKSHATRA, TITHI, YOGA, VARA, VARA_LORD, HORA_SEQ,
                   RAHU_KALAM, YAMAGANDA, GULIKA, DRISHTI_ID, DRISHTI, karana)

RULE_SET_VERSION = "rules-2026.12.0"


def entries(table):
    return [{"id": k, "en": e, "mr": m} for k, e, m in table]


rules = {
    "ruleSetVersion": RULE_SET_VERSION,
    "source": "reference/names.py (Marathi labels to be reviewed by the primary user)",
    "rashi": entries(RASHI),
    "rashiLord": RASHI_LORD,
    "nakshatra": entries(NAKSHATRA),
    "tithi": entries(TITHI),
    "yoga": entries(YOGA),
    # Karana by half-tithi 0..59 (fixed karanas at 0 and 57-59, the seven movable ones repeating between).
    "karana": entries([karana(k) for k in range(60)]),
    # Weekday tables are indexed Sunday = 0.
    "vara": entries(VARA),
    "varaLord": VARA_LORD,
    "horaSequence": HORA_SEQ,
    "kalamSegment": {"RAHU_KALAM": RAHU_KALAM, "YAMAGANDA": YAMAGANDA, "GULIKA_KALAM": GULIKA},
    # Graha Drishti (R2.5): houses aspected counted from the graha's own sign, whole sign.
    "drishti": {"id": DRISHTI_ID, "nth": DRISHTI},
    # Below this absolute speed a graha is reported as STATIONARY (documented convention in the reference).
    "stationarySpeedDegPerDay": 0.01,
}

print(json.dumps(rules, ensure_ascii=False, indent=2))
