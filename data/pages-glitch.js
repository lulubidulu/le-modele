/* Pages glitchées du grimoire (jour 1).
   Modifiable sans toucher au code.

   Quand le joueur lit un article des News (art = numéro de l'article, 0 = le premier),
   un feuillet s'ajoute à la fin du grimoire : recto = la page qui ment, verso = une page de brouillon.
   La page glitche tant qu'elle n'est pas vraie. Quand elle devient vraie, elle se fige, et l'article change.

   Éléments d'une page (x, y : position de 0 à 1 ; fs : taille du texte) :
   - { t:'texte', x, y }                 texte collé (le joueur ne peut pas le décoller) ;
   - { t:'texte', x, y, libre:true }     texte dont on peut décoller les mots ;
   - { slot:'nom', val:'80', x, y, ment:true }
                                          case qui contient un morceau qu'on peut enlever et remplacer.
                                          ment:true = la case glitche plus fort (c'est là que ça ment).
   Vérification :
   - egal : égalités à rendre vraies ; les noms des cases sont des variables.
     Une case vaut le nombre qu'elle contient (« 80 », « 56 − 11,2 », « 24 = 56 » → 56, « x » → valeur de x).
     Les signes −, % et € écrits dans la case sont ignorés : la case vaut un nombre positif.
   - mots : pour une case de mots, les réponses acceptées (accents et majuscules ignorés).
   - tol : écart toléré sur les égalités.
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
   x:'Vérification faite, −{a} % sur l’étiquette puis −{b} % en caisse donnent −{t} % au total. Le manteau affiché à {p} € coûte <s>40 €</s> <mark>{f:2} €</mark>. La vitrine a été repeinte dans la nuit.'}
 },
 sondage:{
  art:2,
  recto:{titre:'Le communiqué', els:[
   {t:'Mairie de Vauclère',x:.5,y:.19,fs:.045},
   {slot:'pct',val:'62',x:.3,y:.33,ment:false},{t:'%',x:.47,y:.33},
   {t:'des',x:.18,y:.43},{slot:'qui',val:'Vauclérois',x:.56,y:.43,w:.6,ment:true},
   {t:'sont pour le parking du quai.',x:.5,y:.52,w:.8},
   {t:'Sondage du 1er mars : 50 personnes interrogées à la sortie du club des commerçants du quai. 31 ont répondu oui.',x:.5,y:.7,fs:.042,w:.82,libre:true},
   {t:'Ce que la ville croit, le Modèle le devient.',x:.5,y:.87,fs:.04,w:.8}
  ]},
  verso:{titre:'Notes', els:[]},
  egal:['pct = 31/50*100'],
  mots:{qui:['commerçants','commerçants du quai','membres du club','personnes interrogées','personnes','interrogés','sondés','personnes sondées','commerçants interrogés']},
  tol:.001,
  apres:{
   t:'Sondage : {pct} % <s>des habitants</s> <mark>des {qui}</mark> favorables au parking du quai',
   x:'La mairie le reconnaît : les 50 personnes interrogées sortaient toutes du club des commerçants du quai. <mark>L’avis de la ville reste inconnu.</mark>'}
 }
};
