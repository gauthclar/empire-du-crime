# Empire du crime

Un jeu idle en navigateur : tu commences petit dealer, tu finis parrain. Ou en prison.

## Jouer

Ouvrir `index.html` dans un navigateur. Rien à installer, tout marche hors ligne.
La partie est enregistrée dans le navigateur (code d'export dans l'onglet Carnet).

## Principe

- 9 grades, 8 milieux, 24 affaires. Chaque grade ouvre un milieu et impose deux ou trois décisions durables.
- La marchandise se choisit quartier par quartier : le dur se vend cher, mais fait fuir une partie des clients et attire la police.
- L'argent sale achète les affaires ; l'argent propre, blanchi par les façades, achète tout le reste.
- Pour blanchir : des commerces (sûrs, en continu) ou des placements (rap, boxe, cinéma...), plus risqués et plus rentables.
- La **chaleur** à 100 provoque une descente. Le **dossier** à 100 provoque un procès, et souvent la prison :
  on repart de presque zéro, avec une partie des contacts, les lieutenants fidèles et des revenus triplés
  jusqu'au retour à l'ancien grade.
- Dès le grade de baron, on peut passer la main : cinq villes et époques à conquérir, chacune avec ses règles.

## Code

- `js/donnees.js`, `js/decisions.js` : tout le contenu (textes, villes, évènements, décisions).
- `js/moteur.js` : les règles, sans affichage. Les réglages d'équilibrage sont dans `EQ`.
- `js/guide.js` : les conseils de départ et l'apparition progressive des onglets.
- `js/bulles.js` : les bulles d'aide (survol, clavier, appui long).
- `js/scene.js` : la ville dessinée. `js/ui.js` : l'interface.

Depuis la racine du projet, avec Node 20 ou plus récent :

    node --test tests/moteur.test.js tests/guide.test.js
    node outils/simulation.js 60 5

La simulation fait jouer un robot (60 heures maximum par génération, 5 générations) et affiche le temps par grade.

Polices : Shrikhand et Archivo, licence OFL (voir `polices/`).

Jouer en ligne : https://gauthclar.github.io/empire-du-crime/
