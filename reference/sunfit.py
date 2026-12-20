import csv,sys,swisseph as swe,itertools
import os; swe.set_ephe_path(os.environ.get('SE_EPHE_PATH',''))
rows=list(csv.DictReader(open(sys.argv[1])))
def ev(date,lat,lon,kind,mode):
    y,m,d=map(int,date.split('-')); jd=swe.julday(y,m,d,0-5.5)  # local midnight IST
    flag={'hindu':swe.BIT_HINDU_RISING,'astro':0,'center_refr':swe.BIT_DISC_CENTER}[mode]
    r=swe.rise_trans(jd,swe.SUN,(kind|flag),(lon,lat,0),0,0,swe.FLG_SWIEPH)
    return (r[1][0]-jd)*24  # hours after local midnight
def hm(s): h,m=map(int,s.split('.')); return h+m/60
def err(lat,lon,mode):
    e=[]
    for r in rows:
        e.append((ev(r['date'],lat,lon,swe.CALC_RISE,mode)-hm(r['rise']))*60)
        e.append((ev(r['date'],lat,lon,swe.CALC_SET,mode)-hm(r['set']))*60)
    return e
cities={'Mumbai':(18.975,72.826),'Pune':(18.52,73.856),'Nagpur':(21.146,79.088),'Ujjain':(23.18,75.78),'Sangamner':(19.567,74.211)}
for mode in ['hindu','astro']:
    for c,(la,lo) in cities.items():
        e=err(la,lo,mode); print(f'{mode:6s} {c:10s} meanabs {sum(abs(x) for x in e)/len(e):6.2f} max {max(abs(x) for x in e):6.2f}')
    best=min(((sum(x*x for x in err(la,lo,mode)),la,lo) for la in [x/2 for x in range(30,52)] for lo in [x/2 for x in range(140,170)]))
    la,lo=best[1],best[2]
    # refine
    best=min(((sum(x*x for x in err(a,b,mode)),a,b) for a in [la+i/10 for i in range(-5,6)] for b in [lo+j/10 for j in range(-5,6)]))
    e=err(best[1],best[2],mode)
    print(f'  best fit {mode}: lat {best[1]:.1f} lon {best[2]:.1f} meanabs {sum(abs(x) for x in e)/len(e):.2f} max {max(abs(x) for x in e):.2f}')
