# Refait le son sans musique. usage : python3 -I sansmusique.py <videos.txt> <visuels1.txt,visuels2.txt,…> id [id…]
# Entrée : /home/user/videos-science-tiktok/pote-<id>.mp4 ; sortie : …/sm-<id>.mp4
import json,sys,os,subprocess,glob
from concurrent.futures import ThreadPoolExecutor
R='/home/user/videos-science-tiktok'; O='/home/user/atelier/serveur/ouvrier.cjs'; W='/home/user/atelier/travail-sm'
def lit(f):
    for l in open(f):
        try: d=json.loads(l)
        except: continue
        if d.get('id') and d.get('data'): yield d
V={d['id']:d['data'] for d in lit(sys.argv[1])}; S={}
for f in sys.argv[2].split(','):
    for d in lit(f): S.setdefault(d['data'].get('video'),{})[d['id'][len(d['data'].get('video') or '')+1:]]=d['data'].get('svg')
def un(i):
    v=V[i]; v['id']=i; v.pop('vignette',None); T=f'{W}/{i}'; os.makedirs(T,exist_ok=True)
    manque=[s['id'] for s in v['scenes'] if s.get('svg') and s['id'] not in S.get(i,{})]
    if manque: return i,'DESSINS MANQUANTS '+str(manque)
    voix=glob.glob(f"/tmp/claude-0/**/{v['voixPrete']['id']}.*",recursive=True)
    if not voix: return i,'VOIX MANQUANTE '+v['voixPrete']['id']
    json.dump(v,open(T+'/fiche.json','w')); json.dump(S.get(i,{}),open(T+'/dessins.json','w'))
    r=subprocess.run(['node',O,'sansmusique',T+'/fiche.json',voix[0],f'{R}/pote-{i}.mp4',f'{R}/sm-{i}.mp4'],env={**os.environ,'TRAVAIL':T},capture_output=True,text=True,timeout=400)
    return i,(r.stdout+r.stderr).strip()[-300:]
with ThreadPoolExecutor(3) as ex:
    for r in ex.map(un,sys.argv[3:]): print(*r,flush=True)
