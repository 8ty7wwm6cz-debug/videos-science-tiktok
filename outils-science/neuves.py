# Prépare les fiches de nouvelles vidéos. usage : python3 neuves.py id "sujet" "catégorie" [id sujet catégorie…] -> travail/neuf/ops.json
import json,subprocess,sys
a=sys.argv[1:]; ops=[]
for i in range(0,len(a),3):
    p=f'travail/neuf/{a[i]}.json'
    subprocess.run(['node','serveur/ouvrier.cjs','nouvelle',a[i],a[i+1],a[i+2],'60',p],check=True,stdout=subprocess.DEVNULL)
    d=json.load(open(p)); d.pop('id'); d['conserver']=True; json.dump(d,open(p,'w'),ensure_ascii=False); ops.append(p)
print(json.dumps(ops,ensure_ascii=False))
