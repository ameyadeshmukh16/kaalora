"""Reference fixture generator (pyswisseph). Produces DayReport and MomentReport JSON matching
packages/engine/src/types.ts, used as golden fixtures for the TypeScript engine and as realistic mock
data for UI work. This is a reference implementation, not the product engine.

Usage: python3 reference/generate_fixture.py 2026-12-18 14:30 > fixtures/golden/mumbai_2026-12-18.json
Env: SE_EPHE_PATH = folder with sepl_18.se1 / semo_18.se1 (falls back to Moshier if absent).
"""
import json, os, sys, datetime as dt
import swisseph as swe
from names import *

IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
MUMBAI = {"name": "Mumbai", "latitude": 18.975, "longitude": 72.826, "elevationM": 0,
          "timeZone": "Asia/Kolkata", "source": "gazetteer"}
CONV = {"ayanamsha": "LAHIRI", "node": "MEAN", "sunrise": "SUN-LIMB-NOREFR", "ruleSetVersion": "rules-2026.12.0"}
EPHE = os.environ.get("SE_EPHE_PATH", "")
if EPHE: swe.set_ephe_path(EPHE)
FLAG = swe.FLG_SWIEPH if EPHE else swe.FLG_MOSEPH
swe.set_sid_mode(swe.SIDM_LAHIRI)
BODIES = [("SUN",swe.SUN),("MOON",swe.MOON),("MARS",swe.MARS),("MERCURY",swe.MERCURY),("JUPITER",swe.JUPITER),
          ("VENUS",swe.VENUS),("SATURN",swe.SATURN),("RAHU",swe.MEAN_NODE)]
STATIONARY = 0.01  # deg/day threshold, documented convention

def iso(jd):
    y,m,d,h = swe.revjul(jd); t = dt.datetime(y,m,d,tzinfo=dt.timezone.utc)+dt.timedelta(hours=h)
    return t.astimezone(IST).replace(microsecond=0).isoformat()
def jd_of(local):
    u = local.astimezone(dt.timezone.utc); return swe.julday(u.year,u.month,u.day,u.hour+u.minute/60+u.second/3600)
def lon(jd, b): return swe.calc_ut(jd, b, FLAG|swe.FLG_SIDEREAL|swe.FLG_SPEED)[0]
def sun_moon(jd): return lon(jd,swe.SUN)[0], lon(jd,swe.MOON)[0]

# index functions return a 0-based cycle index
F = {
 "tithi": lambda jd: int(((lambda s,m:(m-s)%360)(*sun_moon(jd)))//12),
 "karana": lambda jd: int(((lambda s,m:(m-s)%360)(*sun_moon(jd)))//6),
 "nakshatra": lambda jd: int(sun_moon(jd)[1]//(360/27)),
 "yoga": lambda jd: int(((lambda s,m:(s+m)%360)(*sun_moon(jd)))//(360/27)),
 "moonSign": lambda jd: int(sun_moon(jd)[1]//30),
 "lagna": None,
}
def asc(jd, place):
    return swe.houses_ex(jd, place["latitude"], place["longitude"], b'W', swe.FLG_SIDEREAL)[1][0]
def boundary(f, a, b):  # f(a) != f(b); returns jd of change, 1 s precision
    fa = f(a)
    while (b-a)*86400 > 1:
        m = (a+b)/2
        if f(m) == fa: a = m
        else: b = m
    return b
def spans(f, t0, t1, step_min=10):
    """Spans of constant f covering [t0, t1], extended to true start/end."""
    step = step_min/1440; out = []
    s = t0; v = f(t0)
    while f(s-step) == v: s -= step
    start = boundary(f, s-step, s); t = start; v = f(start)
    while True:
        e = t
        while f(e) == v: e += step
        end = boundary(f, e-step, e); out.append((v, start, end))
        if end >= t1: return out
        start, t, v = end, end, f(end)

def sun_times(local_date, place):
    jd0 = jd_of(dt.datetime.fromisoformat(local_date).replace(tzinfo=IST))
    geo = (place["longitude"], place["latitude"], place.get("elevationM",0))
    rs = lambda jd,k: swe.rise_trans(jd, swe.SUN, k|swe.BIT_NO_REFRACTION, geo, 1013.25, 25, FLAG)[1][0]
    rise = rs(jd0, swe.CALC_RISE); sset = rs(rise, swe.CALC_SET); nxt = rs(sset, swe.CALC_RISE)
    return rise, sset, nxt

def grahas(jd):
    out = []
    for gid, b in BODIES:
        r = lon(jd, b); L, spd = r[0], r[3]
        out.append((gid, L, spd))
    rahu = out[-1]; out.append(("KETU", (rahu[1]+180)%360, rahu[2]))
    res = []
    for gid, L, spd in out:
        nk = int(L//(360/27))
        res.append({"graha": gid, "longitude": round(L,6), "sign": named(RASHI,int(L//30)),
                    "degreeInSign": round(L%30,6), "nakshatra": named(NAKSHATRA,nk),
                    "pada": int((L%(360/27))//(360/108))+1, "speedDegPerDay": round(spd,6),
                    "motion": "STATIONARY" if abs(spd)<STATIONARY else ("RETROGRADE" if spd<0 else "DIRECT"),
                    "classification": "CALCULATED"})
    return res

def record(place, extra=None):
    r = {"engineVersion": "reference-py-0.1", "swissEphVersion": swe.version, "ephemeris": "SWIEPH" if EPHE else "MOSHIER",
         "tzdbVersion": "n/a (fixed IST offset in reference script)", "conventions": CONV, "place": place,
         "computedAt": dt.datetime.now(IST).replace(microsecond=0).isoformat()}
    r.update(extra or {}); return r

def day_report(local_date, place=MUMBAI):
    rise, sset, nxt = sun_times(local_date, place)
    wd = (dt.date.fromisoformat(local_date).weekday()+1) % 7  # Sunday=0
    def tag(lst, table, kind):
        res = []
        for v, s, e in lst:
            n = named(table, v) if kind != "karana" else (lambda k: {"index": v+1, "id": k[0], "label": {"en": k[1], "mr": k[2]}})(karana(v))
            if kind == "tithi": n["paksha"] = "SHUKLA" if v < 15 else "KRISHNA"
            res.append({"value": n, "start": iso(s), "end": iso(e), "classification": "CALCULATED"})
        return res
    pan = {"vara": named(VARA, wd),
           "tithi": tag(spans(F["tithi"], rise, nxt), TITHI, "tithi"),
           "nakshatra": tag(spans(F["nakshatra"], rise, nxt), NAKSHATRA, "n"),
           "yoga": tag(spans(F["yoga"], rise, nxt), YOGA, "y"),
           "karana": tag(spans(F["karana"], rise, nxt), None, "karana"),
           "moonSign": tag(spans(F["moonSign"], rise, nxt), RASHI, "r"),
           "sunSign": named(RASHI, int(lon(rise, swe.SUN)[0]//30))}
    horas = []; dlen = (sset-rise)/12; nlen = (nxt-sset)/12; li = HORA_SEQ.index(VARA_LORD[wd])
    for i in range(24):
        s = rise+i*dlen if i < 12 else sset+(i-12)*nlen; e = s+(dlen if i < 12 else nlen)
        horas.append({"number": i+1, "lord": HORA_SEQ[(li+i)%7], "start": iso(s), "end": iso(e),
                      "period": "DAY" if i < 12 else "NIGHT", "classification": "TRADITIONAL_RULE"})
    seg = (sset-rise)/8; kal = []
    for kind, tbl in [("RAHU_KALAM",RAHU_KALAM),("YAMAGANDA",YAMAGANDA),("GULIKA_KALAM",GULIKA)]:
        n = tbl[wd]; kal.append({"kind": kind, "start": iso(rise+(n-1)*seg), "end": iso(rise+n*seg), "segment": n,
                                 "classification": "TRADITIONAL_RULE"})
    lag = [{"sign": named(RASHI,v), "lord": RASHI_LORD[v], "start": iso(s), "end": iso(e), "classification": "CALCULATED"}
           for v, s, e in spans(lambda jd: int(asc(jd, place)//30), rise, nxt, step_min=5)]
    return {"query": {"localDate": local_date, "place": place},
            "sun": {"sunrise": iso(rise), "sunset": iso(sset), "nextSunrise": iso(nxt), "model": CONV["sunrise"]},
            "panchang": pan, "horas": horas, "kalams": kal, "lagnaSpans": lag, "record": record(place)}

def moment_report(local_dt, place=MUMBAI):
    t = dt.datetime.fromisoformat(local_dt).replace(tzinfo=IST); jd = jd_of(t)
    day = (t.date() if t >= dt.datetime.fromisoformat(day_report(t.date().isoformat(), place)["sun"]["sunrise"]) else t.date()-dt.timedelta(days=1)).isoformat()
    dr = day_report(day, place)
    hora = next(h for h in dr["horas"] if dt.datetime.fromisoformat(h["start"]) <= t < dt.datetime.fromisoformat(h["end"]))
    a = asc(jd, place); s, m = sun_moon(jd); el = (m-s)%360; ti = int(el//12)
    k = karana(int(el//6)); tn = named(TITHI, ti); tn["paksha"] = "SHUKLA" if ti < 15 else "KRISHNA"
    return {"query": {"localDateTime": local_dt, "place": place}, "grahas": grahas(jd),
            "lagna": {"longitude": round(a,6), "sign": named(RASHI,int(a//30)), "lord": RASHI_LORD[int(a//30)], "degreeInSign": round(a%30,6)},
            "hora": hora, "tithi": tn, "nakshatra": named(NAKSHATRA,int(m//(360/27))), "yoga": named(YOGA,int(((s+m)%360)//(360/27))),
            "karana": {"index": int(el//6)+1, "id": k[0], "label": {"en": k[1], "mr": k[2]}}, "moonSign": named(RASHI,int(m//30)),
            "record": record(place, {"utcInstant": t.astimezone(dt.timezone.utc).isoformat(), "deltaTSeconds": round(swe.deltat(jd)*86400,2)})}

if __name__ == "__main__":
    d, hm = sys.argv[1], sys.argv[2]
    print(json.dumps({"dayReport": day_report(d), "momentReport": moment_report(f"{d}T{hm}:00")}, ensure_ascii=False, indent=2))
