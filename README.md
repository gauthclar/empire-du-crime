# Empire du crime

Un jeu de gestion en navigateur : tu commences petit dealer, tu finis parrain. Ou en prison.
Une ville se joue sur plusieurs semaines, à raison de quelques passages par jour.

## Jouer

Ouvrir `index.html` dans un navigateur. Rien à installer, tout marche hors ligne.
La partie est enregistrée dans le navigateur. L'onglet Carnet permet d'en télécharger une copie, et de l'ouvrir ailleurs.

## Principe

- 9 grades, 8 milieux, 24 affaires. Chaque grade ouvre un milieu et impose deux ou trois décisions durables.
- Au début, un seul bouton. Chaque élément apparaît quand il sert, avec son explication ; chaque grade ouvre une ou deux nouveautés et demande d'avoir pris en main les précédentes.
- Un jour de jeu dure une minute. Les améliorations et les aménagements sont des travaux, de quelques minutes à quelques heures, et les équipes sont rares. Le grade d'éminence grise ouvre quatre grands projets, de 16 à 30 heures chacun.
- Chaque vrai jour propose trois choses à faire. L'air du temps (grève, finale, nouveau préfet...) change ce qui rapporte et ce qui est dangereux.
- La rue répond quand on la touche : ton personnage et ses gestes (profil bas, compter la caisse, pile ou face...), les passants qui s'arrêtent, tes lieutenants, tes boutiques, un chien des rues. Rien ne s'ouvre tout seul, et chaque bouton écrit ce qu'il change.
- L'onglet « Toi » : nom, visage, une tenue par grade, chapeaux et bijoux. Bien habillé, chaque deal rapporte un peu plus.
- La marchandise se choisit quartier par quartier : le dur se vend cher, mais fait fuir une partie des clients et attire la police.
- Les armes et les véhicules servent à la guerre, aux coups et à la contrebande.
- La carte compte 12 zones et trois clans rivaux : achat, guerre, trêves, alliances. Il faut toute la ville pour devenir parrain.
- Chaque zone s'aménage et se confie à un lieutenant ; les commerces dépendent de qui tient leur zone ; les clans proposent des contrats.
- L'argent sale achète les affaires ; l'argent propre, blanchi par les façades, achète tout le reste.
- Chaque commerce appartient à un patron qu'il faut convaincre (cadeau, offre, corruption, menace), et chaque produit à un fournisseur à entretenir.
- Pour blanchir : des commerces (sûrs, en continu) ou des placements (rap, boxe, cinéma...), plus risqués et plus rentables.
- La **chaleur** monte avec les affaires. Au-dessus de 35, une descente peut se préparer : une minute pour choisir ce que l'on perd.
- Le **dossier** grossit à chaque descente, à chaque faux pas, et tout seul au-dessus de 40 de chaleur. À 30, 55 et 80,
  la justice complique la vie ; à 100, c'est le procès, et souvent la prison : on repart de presque zéro, avec une partie
  des contacts, les lieutenants fidèles et des revenus multipliés par 1,5 jusqu'au retour à l'ancien grade.
- Sans le joueur, la ville tourne au ralenti pendant huit heures au plus. Les travaux avancent, aucune descente ne se prépare.
- Dès le grade de baron, on peut passer la main : cinq villes et époques à conquérir, chacune avec ses règles.

## Code

- `js/donnees.js`, `js/decisions.js` : tout le contenu (textes, villes, évènements, décisions).
- `js/territoire.js` : la carte, les clans, la guerre et la diplomatie.
- `js/gestion.js` : aménagements, lieutenants en poste, commerces par zone, contrats.
- `js/police.js` : la chaleur, les descentes, le dossier et les services des contacts.
- `js/chantiers.js` : les travaux et les grands projets. `js/calendrier.js` : la date, l'air du temps et les choses du jour.
- `js/economie.js` : la grille des prix et des revenus, en francs de 1993 (un jour de jeu = 60 secondes).
- `js/arsenal.js` : armes et véhicules.
- `js/personnes.js` : patrons et fournisseurs, leurs caractères et leurs répliques.
- `js/moteur.js` : les règles, sans affichage. Les prix sont dans `js/economie.js`, les autres réglages dans `EQ`.
- `js/vie.js` : gestes, rencontres, chien et garde-robe.
- `js/guide.js` : les conseils de départ et l'apparition progressive des onglets.
- `js/allures.js` : l'apparence de chacun. `js/personnages.js` : leur dessin et leurs mouvements.
- `js/decor.js` : villes, boutiques, véhicules. `js/images.js` : icônes et vignettes du panneau.
- `js/scene.js` : la rue animée. `js/rue.js` : ce qui se passe quand on la touche.
- `js/toi.js` : l'onglet « Toi ». `js/bureau.js` : les choses du jour, les travaux, les projets et la police. `js/ui.js` : le reste de l'interface.

Depuis la racine du projet, avec Node 20 ou plus récent :

    node --test tests/moteur.test.js tests/guide.test.js tests/territoire.test.js tests/gestion.test.js tests/progression.test.js tests/economie.test.js tests/vie.test.js tests/police.test.js tests/chantiers.test.js tests/calendrier.test.js
    node outils/simulation.js regulier 1 30

La simulation fait jouer un robot par séances (ici deux fois trente minutes par jour, dans une ville, trente jours au plus)
et affiche le temps par grade. Les autres profils sont décrits en tête du fichier.

Polices : Shrikhand et Archivo, licence OFL (voir `polices/`).

Jouer en ligne : https://gauthclar.github.io/empire-du-crime/
