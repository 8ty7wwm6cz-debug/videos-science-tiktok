# Cinq vidéos « Dans ma ville » par jour, jusqu'au 30 janvier 2027

Demandes du propriétaire (30 décembre 2026) : 5 nouvelles vidéos par jour, bien espacées, du 1er janvier au 30 janvier 2027 (date de fin décidée le 31 décembre, elle remplace « toute l'année »), préparées à l'avance, sur le TikTok relié à Zernio (nael.setiey, compte 6b341ce215cb529162dd3805), environ 1 minute et jamais plus, 60 images par seconde.
**Voix : le 2 janvier, le propriétaire a dit qu'il ne trouve plus la voix « Malice » top. De nouvelles voix gratuites lui sont proposées ; utiliser celle qu'il choisit (voir `outils/voix.py`).** Règles déjà données pour ses vidéos : voix 1 « Malice » (gratuite), **pas de bruit « ding-dong »** (retiré du moteur le 2 janvier à sa demande : « le petit bruit comme dans un ascenseur » ; éviter aussi `téléphone` et `sirène`, qui font « tut tut »), **aucune musique** (décision du propriétaire, 30 décembre au soir : ne plus en proposer, sauf s'il le demande), « Contenu généré par IA. » avant les hashtags, ne rien acheter, ne rien supprimer sans son accord.

Style demandé le 30 décembre (exemple : la ville où le plus grand front est le plus riche) : une règle très visible à l'image et poussée trop loin, le maire est la vedette (il a toujours le plus gros, le plus haut, le pire), il se vexe, son secret ridicule est découvert, retournement, puis une nouvelle règle encore plus bête et une question au spectateur. S'en inspirer sans recopier l'histoire ni les phrases, et sans reprendre la musique d'un autre créateur.

Image demandée le 31 décembre : tout en 3D, dans une vraie ville réaliste, rien de plat, toujours avec des personnages façon Roblox et une idée absurde. Le décor est dans `ville.js` (rues, place, mairie, parc, commerces, voitures, passants) : la caméra change de coin à chaque changement de lieu. Lieux dehors : rue, place, estrade, parc, horizon ; dedans : chambre, restaurant, hopital, bureau, salon, ecole, magasin, boulangerie, tribunal, prison. Varie les lieux et les plans (« large » et « très large » montrent la ville, au moins un plan sur trois) ; un plan sans acteur est un lieu vide. Sur la planche, refuse tout plan gris, tête coupée ou caméra dans un mur. Une image en grand : `node outils/rendu.js histoires/<nom>.json --image image.jpg 0,5,12`.

**Style demandé le 2 janvier 2027 (prioritaire sur les précédents)** : « une vraie ville en 3D où il y a une vraie histoire, mais il y a juste la petite idée qui est absurde », réaliste, personnages Roblox, potentiel de percer. Donc : une seule idée absurde, prise au sérieux ; tout le reste est crédible. Une histoire suivie (un personnage, un problème, une rencontre, un choix, une fin qui boucle avec le début) dans un ou deux lieux, pas une liste de blagues. 22 à 28 plans de 2 à 3 secondes, peu de gros mots à l'écran, des objets 3D faits pour l'histoire, des plans lents (`avance`, `survol`). Modèle : `histoires/le-feu-rouge.txt`. Le propriétaire va envoyer des exemples : les étudier avant d'écrire la suite.

Horaires, heure de Paris, toutes les 4 h 48, à la suite de la dernière vidéo Hugo du 31 décembre à 23 h : **3 h 48, 8 h 36, 13 h 24, 18 h 12, 23 h 00**. Premier créneau : 1er janvier 2027 à 3 h 48 ; dernier : 30 janvier 2027 à 23 h 00 ; ne rien programmer après. Quand le dernier créneau est rempli, demander au propriétaire la nouvelle date de fin (il l'a prévu, 31 décembre) ; sans réponse, ne rien publier de plus. D'abord les 5 vidéos du lendemain, puis, s'il reste du temps, jusqu'à 3 de plus pour prendre de l'avance (au plus 3 jours d'avance). La qualité passe avant l'avance : une vidéo ratée ne se programme pas.

Les comptes sont séparés (demande du 30 décembre) : Zernio, nael.setiey = seulement « Dans ma ville ». Metricool et PostSyncer, @nal3609 = seulement les vidéos de science, gérées par une autre conversation. Si une vidéo de science est prévue sur Zernio, n'y touche pas et signale-le au propriétaire.

## Étapes
1. Dans Zernio, `posts_list_posts` (statut scheduled) : regarde ce qui est déjà prévu demain en `ville-…`. Ne fabrique que ce qui manque. Vérifie aussi que les vidéos `ville-…` précédentes sont bien « published ».
2. Voix choisie par le propriétaire (30 décembre au soir) pour toutes les prochaines vidéos : la voix 1, « Malice », gratuite, calculée par `outils/voix.py` (c'est la voix par défaut ; environ 12 minutes par histoire). Les 4 vidéos déjà programmées jusqu'au 31 décembre à 23 h gardent Hugo (ElevenLabs) : n'y touche pas. N'utilise plus ElevenLabs. Le brouillon « le-client-est-roi » (Zernio 6b352a5458fe326c273a7857) est encore avec Hugo : refais sa voix et sa vidéo avec la voix 1, puis utilise-le pour un prochain créneau ; « on-vote-pour-tout » est écrite et attend sa voix. Installation : si `~/atelier/travail/humain/py/pret` n'existe pas : `read_file` de l'artefact a9faa5b2-d2bb-4a5f-9d3e-2ac2455f5f51, paths ["serveur/atelier.txt"], puis `mkdir -p ~/atelier && base64 -d <fichier> | tar xJ -C ~/atelier && bash ~/atelier/serveur/humain.sh` (5 Go, environ 5 minutes).
3. Écris les histoires qui manquent (relis d'abord la liste « déjà faites » : aucune idée, aucune chute répétée) `histoires/<nom>.txt` (format en tête de `outils/ecrire.py`, exemples dans `histoires/`, valeurs permises dans `outils/valeurs.json`).
4. `python3 outils/ecrire.py histoires/<nom>.txt` puis `node outils/rendu.js histoires/<nom>.json --planche image.jpg` : regarde chaque plan et corrige. Un objet posé se voit en « moyen » ou « large », pas en « serré ». Un personnage couché se filme en « plongée ».
5. `bash outils/fabrique.sh nom1 nom2 …` en arrière-plan (voix puis vidéo).
6. Contrôle chaque vidéo : durée de 45 à 62 s, 60 images par seconde, son présent, une planche d'images prises dans le MP4, et les mots entendus par faster-whisper comparés au texte. Un mot entendu de travers se réécoute sur un extrait : si la voix l'avale vraiment, change la phrase et refais la vidéo (« grille-pain » passe mal).
7. Ajoute le nom à la liste plus bas, commit et push du texte et du JSON seulement : **pas les vidéos ni les voix dans git** (70 Mo par jour, le dépôt déborderait). Vidéo : `media_get_media_presigned_url` (Zernio, video/mp4), puis `curl -T videos/<nom>.mp4 -H "Content-Type: video/mp4" "<uploadUrl>"` et `publicUrl` comme média, à valider avec `validate_media`. Crée la publication tout de suite : Zernio garde alors la vidéo. Une fois la publication vérifiée, efface la vidéo locale que tu as fabriquée. Zernio v1 s'arrête le 7 mars 2027 : si ses outils changent d'ici là, suis leurs nouvelles consignes.
8. `posts_create_post` : external_id `ville-<nom>`, idempotency_key `ville-<nom>-1`, timezone Europe/Paris, description = une phrase d'accroche, une question, la mention IA, 5 hashtags. tiktok_settings : PUBLIC_TO_EVERYONE, commentaires, duos et collages permis, commercialContentType none, videoMadeWithAi false (demande du propriétaire du 30 décembre : pas l'étiquette TikTok, mais toujours la phrase dans la description), contentPreviewConfirmed et expressConsentGiven true.
9. Préviens le propriétaire en deux phrases simples, une fois par jour. En cas d'échec, dis lequel et pourquoi.

## Écrire une bonne histoire
- Première phrase : « Dans ma ville, … » avec une règle absurde comprise en 2 secondes. Narrateur « moi ». Phrases très courtes, ton sérieux, un détail ridicule par phrase.
- Puis une origine idiote, un problème personnel, trois marches d'escalade, et une chute qui retourne la règle contre celui qui l'a créée en reprenant un détail du début.
- 170 à 185 mots, 34 à 42 plans, un cadrage différent à chaque plan. Nombres en toutes lettres dans le texte, en chiffres dans `g=`.
- Tout public : pas de sang, pas de marque, pas de personne réelle. Ne copie aucune histoire existante.
- Change vraiment de sujet, de lieu dominant et de type de chute entre les vidéos d'un même jour. Ajoute au moins un objet ou un personnage neuf quand l'idée le demande.

## Idées déjà faites, à ne pas refaire
- cinq-minutes : dire « j'arrive dans 5 minutes » te téléporte ; la météorite livrée au voisin
- dernier-mot : le dernier qui parle a raison ; l'écho devient maire
- a-tes-souhaits : éternuer réalise un souhait ; le maire se retrouve seul
- pigeons-policiers : les pigeons donnent des amendes ; les chats imposent la sieste
- lundi-interdit : le lundi est supprimé ; le maire est élu jusqu'à lundi prochain
- payer-en-compliments : on paie en compliments ; « je t'aime », pas la monnaie
- tout-le-monde-assis : s'asseoir quand la cloche sonne ; le maire dirige depuis les toilettes
- le-client-est-roi : chaque client devient roi ; la caissière demande le ticket
- on-vote-pour-tout : on vote pour tout, même sortir de chez soi ; « Bon. On vote ? »
- plus-on-marche : un pas, un euro ; le maire a retrouvé ses clés (histoire du propriétaire, dans l'artefact)
- grande-moustache : la plus longue moustache commande ; celle du maire est un chat
- meteo-du-maire : la météo suit l'humeur du maire ; il faut le vexer pour qu'il pleuve
- tous-en-maire : tout le monde ressemble au maire ; les impôts arrivent
- mensonge-geant : mentir fait grandir ; le maire vit dans ma poche et ment sur le flan
- dix-mots : dix mots par jour ; le discours économisé trente ans fait « euh »
- on-applaudit-tout : on applaudit tout ; le maire démissionne, on applaudit, il revient saluer
- paye-a-dormir : on est payé à dormir ; le maire a peur du noir, puis dormir devient payant
- anniversaire-chaque-jour : un an de plus chaque jour ; on inverse la loi, on cherche le petit Léo
- interdit-de-se-presser : deux à l'heure ; le maire courait aux toilettes, puis des pruneaux pour tous
- pardon-aux-objets : on s'excuse auprès des objets ; la chaise est élue maire
- enfants-notent-adultes : les enfants notent les adultes ; le maire se retrouve en CP
- ne-regarde-pas-en-haut : interdit de lever la tête ; le slip à pois du maire, puis le pantalon
- seul-inconnu : tout le monde est célèbre sauf moi ; il n'y a plus de public
- le-feu-rouge : un feu rouge jamais passé au vert ; on y vit, personne n'ose partir ; le colis était pour la voiture de devant
- banc-reserve : un banc « réservé » vide depuis 40 ans ; il l'était au premier qui oserait s'asseoir
- maison-un-euro : un trou dans le salon avec un voisin poli au fond ; c'est moi qui suis au fond
- distributeur : il demande si ça va et veut la vérité ; une petite dame vit dedans
- bus-pour-hier : un bus ramène à hier ; neuvième fois que je demande à Lina de rester
- maire-chat : le maire est un chat ; l'ancien maire ouvre les boîtes
- à éviter aussi : une limite de taille (sujet de la vidéo donnée en exemple)

Contrôle d'une vidéo finie : `bash outils/controle.sh videos/<nom>.mp4 planche.jpg`. Temps à prévoir : environ 25 minutes par vidéo.

Le texte d'un papier tenu en main s'écrit avec `p=FACTURE o=papier`. Refaire `ecrire.py` garde la voix déjà calée tant que les phrases ne changent pas. Deux personnages côte à côte : donner un `@x` à chacun.

## Lumière de la ville (Blender)

`lumiere/` contient la lumière calculée par Blender (Cycles) pour chaque point de la ville et des pièces : ciel, rebonds du soleil, lampes. Le moteur la charge tout seul ; `rendu.js` l'attend avant de commencer.
Si `ville.js` change (formes, ordre, subdivision), il faut la refaire, sinon les lieux modifiés perdent leur lumière ou en reçoivent une fausse :
1. `node outils/cuisson.js DOSSIER` (ne pas couper sa sortie avec `head`)
2. `python outils/cuisson.py DOSSIER 48 ville chambre restaurant hopital bureau salon ecole magasin boulangerie tribunal prison` avec un Python où `pip install bpy` est fait (environ 20 minutes)
3. `python outils/cuisson-range.py DOSSIER ville chambre …` (mêmes noms)
L'artifact « Dans ma ville » utilise les mêmes fichiers : republier `moteur.js`, `ville.js` et `lumiere/` ensemble.

**Mémoire :** la voix prend 8 Go sur 15. Ne jamais lancer deux `voix.py` en même temps (le 2 janvier, la machine a tué les deux). Une voix et un rendu ensemble, ça passe.
