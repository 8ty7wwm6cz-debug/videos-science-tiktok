"""Prépare le modèle de voix du studio : python outils/modele_voix.py <dossier Supertonic 3> <modèles allégés> <sortie>
Poids en 8 bits (outils/alleger.py), fichiers coupés à 30 Mo, les dix voix d'origine et « Malice » (mélange à parts égales de M4 et F4) réunies en un fichier."""
import sys,json,os,numpy as np
src,leg,out=sys.argv[1:4];os.makedirs(out,exist_ok=True);C=30_000_000
c=json.load(open(src+'/onnx/tts.json'));idx=json.load(open(src+'/onnx/unicode_indexer.json'));m=dict(version='supertonic3-8bits-1',taux=c['ae']['sample_rate'],morceau=c['ae']['base_chunk_size']*c['ttl']['chunk_compress_factor'],dim=c['ttl']['latent_dim']*c['ttl']['chunk_compress_factor'],modeles={})
for nom,f in dict(duree='duration_predictor',texte='text_encoder',parole='vector_estimator',son='vocoder').items():
    b=open(f'{leg}/{f}.onnx','rb').read();m['modeles'][nom]=[]
    for k in range(0,len(b),C): n=f'{nom}-{k//C+1}.bin';open(f'{out}/{n}','wb').write(b[k:k+C]);m['modeles'][nom].append(dict(nom=n,taille=len(b[k:k+C])))
m['noms']=['malice','M1','M2','M3','M4','M5','F1','F2','F3','F4','F5'];L=[]
for v in m['noms']:
    S=[json.load(open(f'{src}/voice_styles/{x}.json')) for x in(['M4','F4'] if v=='malice' else [v])];s=S[0]
    for k in('style_ttl','style_dp'): m['style' if k=='style_ttl' else 'styleDuree']=s[k]['dims'][1:];L.append(np.mean([np.array(x[k]['data'],'<f4').reshape(-1) for x in S],0).astype('<f4'))
b=np.concatenate(L).tobytes();open(out+'/voix.bin','wb').write(b);m['voix']=dict(nom='voix.bin',taille=len(b))
utile=list(range(32,0x250))+list(range(0x300,0x370))+list(range(0x2010,0x2030))+[0x20ac];m['lettres']=[[i,idx[i]] for i in utile if i<len(idx) and idx[i]>=0]
json.dump(m,open(out+'/modele.json','w'));print(m['style'],m['styleDuree'],m['taux'],m['morceau'],m['dim'],len(m['lettres']))
