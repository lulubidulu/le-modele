/* Altérations du mode jour : datamosh, fonte, symboles, objet par objet.
   Modifiable sans toucher au code (la régie, onglet « Altérations », peut copier ce fichier à jour).

   Pour chaque objet :
   - datamosh, fonte, symboles : valeur de base, de 0 (normal) à 1 (maximum) ;
   - jeu : symboles utilisés (maths, emoji, glyphes, texte) ;
   - liens : chaque lien prend une source du jeu (x) et la passe dans une formule.
     On peut utiliser x, t (temps en secondes), exp, sin, cos, sqrt, abs, min, max, pow, log, PI, et ^ pour les puissances.
   Valeur finale = base + somme des liens, bornée entre 0 et 1.

   Sources : auto = lue dans le jeu ; sinon, val = valeur de départ (le jeu pourra la changer avec ALT.source(nom, valeur)). */
const ALT_SOURCES={
 regardLampe:{nom:'Regard fixé sur la lampe (s)',min:0,max:20,auto:true},
 missions:{nom:'Missions réussies',min:0,max:10,auto:true},
 fdb:{nom:'Points FdB',min:0,max:20,auto:true},
 rumeur:{nom:'Propagation de la rumeur',min:0,max:1,val:0},
 mensonges:{nom:'Mensonges publiés',min:0,max:10,val:0},
 reecritures:{nom:'Réécritures de l’adversaire',min:0,max:5,val:0},
 jour:{nom:'Jour de l’histoire',min:1,max:30,val:1}
};
const ALT_OBJETS={
 mac:{nom:'Ordinateur',datamosh:0,fonte:0,symboles:0,jeu:'emoji',liens:[{v:'datamosh',src:'rumeur',f:'x^2'}]},
 grim:{nom:'Grimoire',datamosh:0,fonte:0,symboles:0,jeu:'maths',liens:[{v:'symboles',src:'reecritures',f:'0.2*x'}]},
 calc:{nom:'Calculatrice',datamosh:0,fonte:0,symboles:0,jeu:'maths',liens:[]},
 touches:{nom:'Touches posées sur le bureau',datamosh:0,fonte:0,symboles:0,jeu:'maths',liens:[]},
 lampe:{nom:'Lampe 2D',datamosh:0,fonte:0,symboles:0,jeu:'glyphes',liens:[{v:'datamosh',src:'regardLampe',f:'max(0,(x-6)/10)'}]},
 ciseaux:{nom:'Ciseaux',datamosh:0,fonte:0,symboles:0,jeu:'glyphes',liens:[]},
 table:{nom:'Bureau (meuble)',datamosh:0,fonte:0,symboles:0,jeu:'texte',liens:[{v:'fonte',src:'mensonges',f:'1-exp(-0.3*x)'}]},
 murs:{nom:'Murs',datamosh:0,fonte:0,symboles:0,jeu:'texte',liens:[]},
 sol:{nom:'Sol',datamosh:0,fonte:0,symboles:0,jeu:'glyphes',liens:[]},
 plafond:{nom:'Plafond',datamosh:0,fonte:0,symboles:0,jeu:'glyphes',liens:[]},
 neon:{nom:'Néon',datamosh:0,fonte:0,symboles:0,jeu:'maths',liens:[]},
 fenetre:{nom:'Fenêtre et cadre',datamosh:0,fonte:0,symboles:0,jeu:'emoji',liens:[]},
 couloir:{nom:'Couloir',datamosh:0,fonte:0,symboles:0,jeu:'texte',liens:[]},
 panier:{nom:'Corbeille et boules',datamosh:0,fonte:0,symboles:0,jeu:'emoji',liens:[]}
};
const ALT_REGLAGES={actif:true,force:1,lissage:1.2,bloc:12,persistance:.9,trainee:.93,cellule:10};
window.ALT_DATA={ALT_SOURCES,ALT_OBJETS,ALT_REGLAGES};
