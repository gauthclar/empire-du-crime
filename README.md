# Empire du crime

![Empire du crime : du sachet d'herbe au trône, ou aux barreaux](images/partage.jpg)

Un jeu de gestion en navigateur : tu commences petit dealer, tu finis parrain. Ou en prison.
Une ville se joue sur plusieurs semaines, à raison de quelques passages par jour.

## Jouer

Ouvrir `index.html` dans un navigateur. Rien à installer, tout marche hors ligne.
Ou en ligne : https://gauthclar.github.io/empire-du-crime/

La partie est enregistrée dans le navigateur, et nulle part ailleurs. L'onglet Carnet permet d'en télécharger une copie
et de l'ouvrir ailleurs : le temps passé entre les deux compte. Le jeu garde aussi la partie de la veille, au cas où
l'enregistrement s'abîmerait.

## Principe

- 9 grades, 8 milieux, 24 affaires. Chaque grade ouvre un milieu et impose deux ou trois décisions durables.
- Au début, un seul bouton. Chaque élément apparaît quand il sert, avec son explication ; chaque grade ouvre quelques nouveautés et demande d'avoir pris en main les précédentes.
- Un jour de jeu dure une minute. Les améliorations et les aménagements sont des travaux, de quelques minutes à quelques heures, et les équipes sont rares. Le grade d'éminence grise ouvre quatre grands projets, de 16 à 30 heures chacun.
- Chaque vrai jour propose trois choses à faire. L'air du temps (grève, finale, nouveau préfet...) change ce qui rapporte et ce qui est dangereux.
- La rue répond quand on la touche : ton personnage et ses gestes (profil bas, compter la caisse, pile ou face...), les passants qui s'arrêtent, tes lieutenants, tes boutiques, un chien des rues. Rien ne s'ouvre tout seul, et chaque bouton écrit ce qu'il change.
- L'onglet « Toi » : nom, visage, une tenue par grade, chapeaux et bijoux. Bien habillé, chaque deal rapporte un peu plus.
- La marchandise se choisit quartier par quartier : le dur se vend cher, mais fait fuir une partie des clients et attire la police.
- Les armes et les véhicules servent à la guerre, aux coups et à la contrebande.
- Un coup se prépare : en douceur, comme prévu ou en force, avec un lieutenant qui apporte son talent. À mi-chemin, il arrive qu'un imprévu demande une décision.
- La carte, dessinée ville par ville, compte 12 zones et trois clans rivaux : achat, guerre, trêves, alliances. Il faut toute la ville pour devenir parrain.
- Un clan annonce son attaque. Quatre réponses : envoyer toute la réserve, payer une trêve, céder la zone, prévenir la police. Une zone perdue part avec sa caisse.
- Chaque zone s'aménage et se confie à un lieutenant ; les commerces dépendent de qui tient leur zone ; les clans proposent des contrats dès le grade de patron de clan.
- L'argent sale achète les affaires ; l'argent propre, blanchi par les façades, achète tout le reste.
- Chaque commerce appartient à un patron qu'il faut convaincre (cadeau, offre, corruption, menace), et chaque produit à un fournisseur à entretenir dès le grade de baron.
- Pour blanchir : des commerces (sûrs, en continu) ou des placements (rap, boxe, cinéma...), plus risqués et plus rentables.
- La **chaleur** monte avec les affaires. Au-dessus de 35, une descente peut se préparer : une minute pour choisir ce que l'on perd. Un milieu tenu en style agressif laisse plus de traces.
- Dans chaque ville, une personne mène l'enquête. Elle surveille un milieu à la fois, s'habitue aux réponses qui se répètent, et note tout dans un carnet que l'on peut lire.
- Le **dossier** grossit à chaque descente, à chaque faux pas, et tout seul au-dessus de 40 de chaleur. À 30, 55 et 80,
  la justice complique la vie ; à 100, c'est le procès, et souvent la prison : on repart de presque zéro, avec une partie
  des contacts, les lieutenants fidèles et des revenus multipliés par 1,5 jusqu'au retour à l'ancien grade (2,1 si l'on s'est fait des alliés en cellule).
- « La Rumeur », le journal de la ville, raconte le sacre, la chute, l'évasion et la succession. Sa une se garde en image, et l'album de famille retient chaque vie.
- Sans le joueur, la ville tourne au ralenti pendant huit heures au plus. Les travaux avancent, aucune descente ne se prépare.
- Dès le grade de baron, on peut passer la main : cinq villes et époques à conquérir, chacune avec ses règles.

## Code

- `js/donnees.js`, `js/decisions.js` : tout le contenu (textes, villes, évènements, décisions). `js/suites.js` : ce que disent ceux qui rappellent.
- `js/territoire.js` : la carte, les clans, la guerre et la diplomatie.
- `js/gestion.js` : aménagements, lieutenants en poste, commerces par zone, contrats.
- `js/police.js` : la chaleur, les descentes, le dossier et les services des contacts. `js/commissaire.js` : qui mène l'enquête, ce qui est surveillé, et son carnet.
- `js/coups.js` : les coups, leurs manières, les complices et les imprévus.
- `js/chantiers.js` : les travaux et les grands projets. `js/calendrier.js` : la date, l'air du temps et les choses du jour.
- `js/economie.js` : la grille des prix et des revenus, en francs de 1993 (un jour de jeu = 60 secondes).
- `js/arsenal.js` : armes et véhicules.
- `js/personnes.js` : patrons et fournisseurs, leurs caractères et leurs répliques.
- `js/moteur.js` : les règles, sans affichage. Les prix sont dans `js/economie.js`, les autres réglages dans `EQ`.
- `js/vie.js` : gestes, rencontres, chien et garde-robe.
- `js/guide.js` : les conseils de départ et l'apparition progressive des onglets.
- `js/allures.js` : l'apparence de chacun. `js/personnages.js` : leur dessin et leurs mouvements.
- `js/plan.js` : le plan de chaque ville. `js/decor.js` : villes, boutiques, véhicules. `js/images.js` : icônes et vignettes du panneau.
- `js/scene.js` : la rue animée. `js/rue.js` : ce qui se passe quand on la touche.
- `js/toi.js` : l'onglet « Toi ». `js/bureau.js` : les choses du jour, les travaux, les projets, la police, les descentes et les attaques. `js/carte.js` : l'onglet « Carte ». `js/equipe.js` : l'onglet « Équipe ». `js/une.js` : le journal et l'album. `js/ui.js` : le reste de l'interface.

Depuis la racine du projet, avec Node 20 ou plus récent :

    node --test
    node outils/simulation.js regulier 1 30

Les tests jouent aussi la page entière dans un navigateur de carton (`tests/navigateur.js`), avec une partie d'exemple par grade (`tests/parties/`).

La simulation fait jouer un robot par séances (ici deux fois trente minutes par jour, dans une ville, trente jours au plus)
et affiche le temps par grade. Les autres profils sont décrits en tête du fichier.

La sauvegarde note le temps joué, un vrai jour par ligne (champ `seances`) : de quoi régler le jeu sur quelqu'un plutôt que sur un robot. Rien n'est envoyé.

L'image de partage et l'icône se redessinent en ouvrant `outils/affiche.html`.

Polices : Shrikhand et Archivo, licence OFL (voir `polices/`).
