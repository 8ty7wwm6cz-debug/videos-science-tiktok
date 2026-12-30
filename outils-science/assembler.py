# Recolle les morceaux read_asset d'après la transcription ; vérifie le sha256.
import json,re,hashlib,sys,os
B='/root/.claude/projects/-home-user/b1f2b837-0efa-59bd-bac4-0495261b1c62'
ids=dict(a.split('=') for a in sys.argv[2:]); P={}; H={}
for l in open(B+'.jsonl'):
    if 'part_offset' not in l: continue
    for b in re.finditer(r'part_offset\\*":(\d+),\\*"sha256\\*":\\*"([0-9a-f]{64}).*?artifact-asset://[0-9a-f-]+/([0-9a-f]{32})\].*?saved to (\S+?\.bin)',l): P.setdefault(b[3],{})[int(b[1])]=b[4]; H[b[3]]=b[2]
for n,i in ids.items():
    d=b''.join(open(P[i][o],'rb').read() for o in sorted(P.get(i,{}))); ok=hashlib.sha256(d).hexdigest()==H.get(i)
    print(n,len(d),'OK' if ok else 'ERREUR')
    if ok: open(f'{sys.argv[1]}/pote-{n}.mp4','wb').write(d)
