# Résumé lisible d'un export db_query de vidéos. usage : python3 -I lire.py fichier
import json,sys
for l in open(sys.argv[1]):
    try:d=json.loads(l)
    except: continue
    v=d.get('data')
    if not v: continue
    t=(v.get('fichiers') or {}).get('tiktok') or {}
    print('\n##',d['id'],v['statut'],(v.get('cloud') or {}).get('etat'),(v.get('cloud') or {}).get('etape'),(v.get('cloud') or {}).get('note'),v['voix'],'musique',v.get('musique'),v.get('piste'),v.get('dureeReelle'),t.get('id'),t.get('taille'))
    for s in v['scenes']: print('-',s['role'],s.get('verdict'),'|',s['texte'],'|',s['ecran'])
    for f in v.get('faits') or []: print('*',f.get('statut'),f['texte'],[x.get('url') for x in f.get('sources',[])])
    print(json.dumps((v.get('plateformes') or {}).get('tiktok'),ensure_ascii=False))
