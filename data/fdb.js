/* Textes de FdB (facedebook) : contacts, photos, fil d'actualité, conversations.
   Collègue n : a = points où la 1re lettre peut apparaître, b = points où le nom est complet.
   Modifiable sans toucher au code. */
const FDB_C=[
 {id:'maman',nom:'Maman',coul:'#c9773a',info:'Habite à Vauclère · Club de bridge',cover:'#d9b48a',
  aa:[['Tante Josiane','#8a5a9e'],['Odile Pernet','#5e8a6a'],['Club de bridge de Vauclère','#a83a2e']]},
 {id:'rohna',nom:'Rohna',label:'Collègue 1',a:1,b:7,coul:'#b5400f',info:'Ancienne de L’Écho de Vauclère',cover:'#8b8f94',
  aa:[['Hélène Ardent','#2459a8'],['Théo Garnier','#686b70'],['Café du Quai','#5a3e2b']]},
 {id:'cameliana',nom:'Cameliana',label:'Collègue 2',a:3,b:11,coul:'#2f7d32',info:'Mairie de Vauclère · Communication',cover:'#b8c4a8',
  aa:[['Gaspard Lenoir','#3a5a8a'],['Mairie de Vauclère','#2459a8'],['Inès Barral','#a8763a']]},
 {id:'roy',nom:'Roy',label:'Collègue 3',a:6,b:15,coul:'#2a1630',info:'Photographe · Vauclère',cover:'#5e6166',
  aa:[['Lou Aubert','#7a6a5a'],['Profil supprimé',null]]}
];
const FDB_PH={
 maman:[['gateau','Le gâteau de dimanche'],['chat','Pistache, sur le radiateur'],['fenetre','Le brouillard depuis la cuisine']],
 rohna:[['journaux','Mon dernier jour à L’Écho'],['cafe','Café du quai']],
 cameliana:[['affiche','Affiche du parking (version 12)'],['bureauM','Mon bureau à la mairie']],
 roy:[['quai1','quai, 21:04'],['quai2','quai, 21:09'],['quai3','quai, 21:12']]
};
const FDB_POSTS=[
 {de:'roy',t:'quai, 21:12.',ph:'quai3',h:'il y a 34 min'},
 {de:'cameliana',t:'Nouvelle affiche ! Le parking du quai avance 🚗',ph:'affiche',h:'il y a 3 h'},
 {de:'maman',t:'Gâteau du dimanche 🍰 la recette de mamie, toujours la meilleure.',ph:'gateau',h:'hier'},
 {de:'rohna',t:'Deux ans que j’ai quitté L’Écho. Ce vieux journal me manque parfois.',h:'il y a 2 jours'},
 {de:'maman',t:'Quelqu’un sait comment on met une photo en grand ?',h:'il y a 3 jours'}
];
const FDB_CONV={
 maman:[
  {de:['Coucou toi ! Je suis sur FdB maintenant, c’est ta cousine qui m’a installé ça.','Tu manges bien au moins ? Ton père dit que les lampadaires n’éclairent plus pareil, avec ce brouillard.'],rep:['Oui maman, je mange.','Comment ça, plus pareil ?']},
  {de:['Bon. Et au journal, ça va ? Tu travailles encore tard ?','Mets une écharpe en rentrant.'],rep:['Je finis mes dossiers et je rentre.','Encore un peu, on m’a envoyé des trucs.']},
  {de:['Je t’ai mis une photo du gâteau de dimanche. Comment on fait un cœur ?','❤ voilà j’ai trouvé']}],
 rohna:[
  {de:['Hé, t’es encore au bureau ? Je vois ta pastille verte.','Moi aussi j’étais toujours la dernière à partir de L’Écho.'],rep:['Tu nous manques, à la rédac.','Ça se voit tant que ça ?']},
  {de:['Petit conseil d’ancienne : les promos, vérifie-les dans l’ordre. Deux remises, ça ne s’additionne pas.','Et si on te parle du carnet de l’ancien rédac’, je ne l’ai pas.'],rep:['Quel carnet ?','Promis, je vérifie tout.']},
  {de:['Laisse tomber. On se voit au café du quai un de ces jours ?','Si le brouillard nous laisse le trouver 😅']}],
 cameliana:[
  {de:['Salut ! Petite question, entre nous…','Ton journal publie le sondage du parking demain ? Ma cheffe me le demande toutes les dix minutes.'],rep:['Je ne peux rien dire.','On vérifie encore la méthode.']},
  {de:['Je comprends. Moi je fais juste les affiches 😬','Mais 50 personnes, c’est pas mal, non ? C’était plein, à la sortie du club.'],rep:['Plein de qui, justement ?','Ça dépend de qui on interroge.']},
  {de:['…Des commerçants du quai. OK, j’ai rien dit.','On fait comme si cette conversation n’avait jamais existé 🤐']}],
 roy:[
  {de:['t’es réveillé ?','j’ai fait des photos du quai ce soir. regarde la troisième. la brume, au milieu.'],rep:['Je regarde.','Il est presque 22 h…']},
  {de:['tu vois le dessin ? un cercle, un triangle dedans.','je l’ai déjà vu quelque part. dans un vieux numéro de L’Écho, je crois.'],rep:['On dirait un symbole.','C’est un reflet, sûrement.']},
  {de:['peut-être.','dors un peu. moi je ne dors plus beaucoup, depuis le brouillard.']}]
};
window.FDB_DATA={FDB_C,FDB_PH,FDB_POSTS,FDB_CONV};
