import csv, sys, datetime as dt, swisseph as swe
IST=5.5
def jd_from_ist(date,hhmm):
    y,m,d=map(int,date.split('-')); h,mi=map(int,hhmm.split('.'))
    t=dt.datetime(y,m,d)+dt.timedelta(hours=h,minutes=mi)-dt.timedelta(hours=IST)
    return swe.julday(t.year,t.month,t.day,t.hour+t.minute/60)
def ist_str(jd):
    y,m,d,h=swe.revjul(jd); t=dt.datetime(y,m,d)+dt.timedelta(hours=h+IST)
    return t.strftime('%d %H:%M:%S')
def lon(jd,body,sid):
    fl=swe.FLG_MOSEPH|(swe.FLG_SIDEREAL if sid else 0)
    return swe.calc_ut(jd,body,fl)[0][0]
def f(kind,jd,sid):
    s,m=lon(jd,swe.SUN,sid),lon(jd,swe.MOON,sid)
    if kind=='tithi': return ((m-s)%360)/12
    if kind=='nakshatra': return m/(360/27)
    if kind=='yoga': return ((m+s)%360)/(360/27)
def end_time(kind,index,jd0,sid):
    # boundary value at end of this index (1-based)
    target=index%(30 if kind=='tithi' else 27)
    def g(jd): return ((f(kind,jd,sid)-target+15)%(30 if kind=='tithi' else 27))-15
    a,b=jd0-0.6,jd0+0.6
    for _ in range(60):
        mid=(a+b)/2
        if g(mid)<0: a=mid
        else: b=mid
    return (a+b)/2
def run(path,ayan):
    swe.set_sid_mode(ayan)
    rows=list(csv.DictReader(open(path))); out=[]
    for r in rows:
        jd0=jd_from_ist(r['date'],r['end_ist'])
        jd=end_time(r['kind'],int(r['index']),jd0,r['kind']!='tithi')
        out.append((r['kind'],r['date'],r['label'],r['end_ist'],ist_str(jd),(jd-jd0)*1440))
    return out
if __name__=='__main__':
    for name,mode in [('LAHIRI',swe.SIDM_LAHIRI),('LAHIRI_ICRC',46),('LAHIRI_1940',43),('LAHIRI_VP285',44),('TRUE_CITRA',swe.SIDM_TRUE_CITRA)]:
        res=run(sys.argv[1],mode)
        for kind in ['tithi','nakshatra','yoga']:
            d=[x[5] for x in res if x[0]==kind]
            print(f'{name:13s} {kind:9s} n={len(d)} mean={sum(d)/len(d):+.2f} min, min={min(d):+.2f}, max={max(d):+.2f}')
    print()
    for x in run(sys.argv[1],swe.SIDM_LAHIRI): print(f'{x[0]:9s} {x[1]} {x[2]:20s} kal {x[3]:>6s}  ours {x[4]}  diff {x[5]:+.2f} min')
