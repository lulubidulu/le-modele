/* Pages glitchées du grimoire (jour 1).
   Modifiable sans toucher au code.

   Quand le joueur lit un article des News (art = numéro de l'article, 0 = le premier),
   un feuillet s'ajoute à la fin du grimoire : recto = la page qui ment, verso = une page de brouillon.
   La page glitche tant qu'elle n'est pas vraie. Quand elle devient vraie, elle se fige, et l'article change.

   Règle du grimoire : on peut tout changer, énoncé compris. Tous les textes se décollent (mot par mot),
   et une page où TOUTES les cases valent 0 est vraie (cas « zero », article apres.zero).
   Donc : chaque nombre de l'énoncé qui compte dans le calcul doit être une case (slot), pas du texte,
   et les égalités doivent rester justes quand tout vaut 0 (écrire n·pct = oui·100 plutôt que pct = oui/n·100).

   Éléments d'une page (x, y : position de 0 à 1 ; fs : taille du texte) :
   - { t:'texte', x, y }                 texte dont on peut décoller les mots ;
   - { slot:'nom', val:'80', x, y, ment:true }
                                          case qui contient un morceau qu'on peut enlever et remplacer.
                                          ment:true = la case glitche plus fort (c'est là que ça ment).
   Vérification :
   - egal : égalités à rendre vraies ; les noms des cases sont des variables.
     Une case vaut le nombre qu'elle contient (« 80 », « 56 − 11,2 », « 24 = 56 » → 56, « x » → valeur de x).
     Les signes −, % et € écrits dans la case sont ignorés : la case vaut un nombre positif.
   - mots : pour une case de mots, les réponses acceptées (accents et majuscules ignorés).
   - tol : écart toléré sur les égalités.
   - cas : plusieurs façons d'avoir raison (toute solution qui a un sens mathématique est acceptée).
     La page est vraie si les égalités de egal sont vraies ET celles d'au moins un des cas.
     apres peut alors dépendre du cas trouvé : apres:{ nomDuCas:{t,x}, … } (cas sans entrée → apres.t / apres.x).
   - jour : jour où l'article paraît dans les News (1 si absent).
   Éléments en plus :
   - { enclos:true, fil:100, a:10, x, y }  enclos qu'on déforme au doigt (voie lente : on tâtonne et on voit la surface).
   - verso:{ type:'vide', … }            fond de la page (vide, lignes…).
   Article corrigé : {nom} est remplacé par ce que contient la case ({nom:2} : avec 2 chiffres après la virgule) ; <s>barré</s>, <mark>surligné</mark>. */
window.PAGES_GLITCH={
 mercerie:{
  art:1,
  recto:{titre:'La vitrine', els:[
   {t:'Mercerie Dorée · soldes sur tout le magasin',x:.5,y:.19,fs:.042,w:.8},
   {t:'Étiquette :',x:.3,y:.32},{slot:'p',val:'80',x:.66,y:.32},{t:'€',x:.85,y:.32},
   {t:'Remise : −',x:.3,y:.42},{slot:'a',val:'30',x:.66,y:.42},{t:'%',x:.85,y:.42},
   {t:'En caisse : −',x:.3,y:.52},{slot:'b',val:'20',x:.66,y:.52},{t:'%',x:.85,y:.52},
   {t:'Au total : −',x:.3,y:.62},{slot:'t',val:'50',x:.66,y:.62,ment:true},{t:'%',x:.85,y:.62},
   {t:'Prix final :',x:.3,y:.72},{slot:'f',val:'40',x:.66,y:.72,ment:true},{t:'€',x:.85,y:.72},
   {t:'Ce que la ville croit, le Modèle le devient.',x:.5,y:.85,fs:.04,w:.8}
  ]},
  verso:{titre:'Calculs', els:[]},
  egal:['(1 - a/100)*(1 - b/100) = 1 - t/100','f = p*(1 - a/100)*(1 - b/100)'],
  tol:.001,
  apres:{
   t:'Soldes : la Mercerie Dorée annonce <s>−50 %</s> <mark>−{t} %</mark> sur tout le magasin',
   x:'Vérification faite, −{a} % sur l’étiquette puis −{b} % en caisse donnent −{t} % au total. Le manteau affiché à {p} € coûte <s>40 €</s> <mark>{f:2} €</mark>. La vitrine a été repeinte dans la nuit.',
   zero:{t:'Mercerie Dorée : <s>−50 %</s> <mark>la vitrine est vide</mark>',
    x:'Au matin, plus d’étiquette, plus de remise, plus de prix : la vitrine de la Mercerie Dorée est restée blanche. <mark>Rien n’y est faux, puisque rien n’y est écrit.</mark>'}}
 },
 sondage:{
  art:2,
  recto:{titre:'Le communiqué', els:[
   {t:'Mairie de Vauclère',x:.5,y:.19,fs:.045},
   {slot:'pct',val:'62',x:.3,y:.33,ment:false},{t:'%',x:.47,y:.33},
   {t:'des',x:.18,y:.43},{slot:'qui',val:'Vauclérois',x:.56,y:.43,w:.6,ment:true},
   {t:'sont pour le parking du quai.',x:.5,y:.52,w:.8},
   {t:'Sondage du 1er mars :',x:.5,y:.63,fs:.042},
   {slot:'n',val:'50',x:.2,y:.7,w:.14,h:.06,fs:.045},{t:'personnes interrogées',x:.6,y:.7,fs:.042},
   {t:'à la sortie du club des commerçants du quai.',x:.5,y:.765,fs:.042,w:.85},
   {slot:'oui',val:'31',x:.27,y:.83,w:.14,h:.06,fs:.045},{t:'ont répondu oui.',x:.6,y:.83,fs:.042},
   {t:'Ce que la ville croit, le Modèle le devient.',x:.5,y:.91,fs:.04,w:.8}
  ]},
  verso:{titre:'Notes', els:[]},
  egal:['pct*n = oui*100'],
  mots:{qui:['commerçants','commerçants du quai','membres du club','personnes interrogées','personnes','interrogés','sondés','personnes sondées','commerçants interrogés']},
  tol:.001,
  apres:{
   t:'Sondage : {pct} % <s>des habitants</s> <mark>des {qui}</mark> favorables au parking du quai',
   x:'La mairie le reconnaît : les {n} personnes interrogées sortaient toutes du club des commerçants du quai. <mark>L’avis de la ville reste inconnu.</mark>',
   zero:{t:'Sondage du parking : <s>62 % des Vauclérois</s> <mark>la mairie retire son chiffre</mark>',
    x:'Le communiqué a été réimprimé dans la nuit : plus aucun pourcentage, plus aucun sondé. <mark>Personne ne sait d’où venait le premier chiffre.</mark>'}}
 },
 /* Jour 2 : optimisation sous contrainte. Secret (non signalé) : le quai sert de 4e côté, le grillage n'en fait que 3. */
 jardin:{
  jour:2, art:1,
  recto:{titre:'Le jardin du quai', els:[
   {t:'Mairie de Vauclère · espaces verts',x:.5,y:.19,fs:.042,w:.8},
   {t:'Grillage posé :',x:.36,y:.3},{slot:'fil',val:'100',x:.66,y:.3,w:.17},{t:'m',x:.84,y:.3},
   {t:'Côtés :',x:.17,y:.41},{slot:'a',val:'10',x:.38,y:.41,w:.17},{t:'×',x:.53,y:.41},{slot:'b',val:'40',x:.69,y:.41,w:.17},{t:'m',x:.86,y:.41},
   {t:'Surface :',x:.27,y:.52},{slot:'s',val:'400',x:.6,y:.52,ment:true},{t:'m²',x:.82,y:.52},
   {t:'Avec ce grillage, impossible de faire plus grand.',x:.5,y:.65,w:.8},
   {t:'Ce que la ville croit, le Modèle le devient.',x:.5,y:.85,fs:.04,w:.8}
  ]},
  verso:{titre:'Brouillon', type:'vide', els:[
   {enclos:true,fil:100,a:10,x:.5,y:.5},
   {t:'Tire sur l’enclos.',x:.5,y:.9,fs:.04}
  ]},
  egal:['s = a*b'],
  cas:{
   carre:['2*a + 2*b = fil','a = b'],
   mur:['a + 2*b = fil','a = 2*b'],
   mur2:['2*a + b = fil','b = 2*a']
  },
  tol:.001,
  apres:{
   t:'Jardin du quai : la mairie pouvait faire <s>400 m²</s> <mark>{s} m²</mark>',
   x:'Avec les mêmes {fil} m de grillage, un carré de {a} m sur {b} m donne {s} m². L’adjoint aux espaces verts promet de déplacer les piquets. Au matin, les jardiniers ont trouvé le grillage déjà replanté.',
   mur:{t:'Jardin du quai : <s>400 m²</s> <mark>{s} m²</mark>, adossé au vieux mur',
    x:'Le quai n’a pas besoin de grillage : en le prenant comme quatrième côté, les {fil} m suffisent pour {a} m sur {b} m, soit {s} m². Personne à la mairie n’y avait pensé. Au matin, le jardin touchait le mur des Tanneurs, et personne ne l’avait vu bouger.'},
   mur2:'mur',
   zero:{t:'Jardin du quai : <s>400 m²</s> <mark>pas de jardin</mark>',
    x:'Plus de grillage, plus de piquets : le terrain du quai est redevenu un terrain vague. <mark>La mairie ne promet plus rien.</mark>'}
  }
 }
};
