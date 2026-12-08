# Le Modèle

Serious game de sciences et de maths (three.js, HTML).

- `index.html` : la page du bureau (mode jour). Quand le grimoire ne glitche plus et que les News ont été lues, le bouton « Aller se coucher » (en bas à droite) mène à la nuit.
- `nuit.html` : écran provisoire de la nuit (à remplacer par la ferme 3D).
- `css/` : les styles.
- `js/` : le code (`bureau.js` : scène 3D, calculatrice, grimoire, ordinateur, FdB ; `alteration.js` : datamosh, fonte et symboles objet par objet).
- `?jour=2` à la fin de l’adresse : commencer directement au jour 2 (test).
- `data/` : les textes du jeu, modifiables sans toucher au code (`fdb.js` : contacts, photos, messages de FdB ; `alterations.js` : altérations de chaque objet et leurs liens avec les données du jeu, réglables dans la régie, onglet « Altérations » ; `pages-glitch.js` : pages glitchées du grimoire, qui apparaissent quand on lit un article des News et se figent quand elles deviennent vraies ; règle du grimoire : on peut tout changer, énoncé compris, et une page où toutes les cases valent 0 est vraie).
- `models/` : modèles Blender exportés en glTF texte (`ordinateur.gltf.json`, `ciseaux.gltf.json`) ; `ciseaux.py` est la source des ciseaux (`python3 models/ciseaux.py` pour réexporter, `--apercu` pour un rendu). Taille, ouverture et couleur des ciseaux : régie, onglet « Ciseaux ».
- `images/` : photos, avatars, textures.

Pour jouer en local, ouvrir le dossier avec un petit serveur web (les modules JS ne marchent pas en `file://`).
