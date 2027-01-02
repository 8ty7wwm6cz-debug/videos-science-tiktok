# Candidats au ménage. usage : python3 -I menage.py export_videos id…   (n'efface rien)
import json,sys,os
D={}
for l in open(sys.argv[1]):
    try:d=json.loads(l)
    except: continue
    if d.get('data'): D[d['id']]=d
tot=0
for i in sys.argv[2:]:
    d=D[i];v=d['data'];t=(v.get('fichiers') or {}).get('tiktok') or {};x=[t.get('id'),(v.get('voixPrete') or {}).get('id')]
    reste=json.dumps([e['data'] for k,e in D.items() if k!=i]); part=[a for a in x if a and a in reste]
    s=os.path.getsize(f'/home/user/videos-science-tiktok/sm-{i}.mp4'); tot+=t.get('taille') or 0
    print(i,'v',d['version'],'modifLe',v.get('modifLe'),'statut',v['statut'],'taille',t.get('taille'),'copie',s,'partages',part,x,[k for k in (v.get('fichiers') or {})],'scenes',len(v['scenes']),'dessins',len([s for s in v['scenes'] if any('dessin' in str(p) for p in (s.get('plans') or []))]))
print(tot)
