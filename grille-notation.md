# Grille de notation des réponses

Sert à noter chaque réponse de la même façon, des essais du jour 2 à la comparaison du jour 4. Une réponse est notée **réussi** ou **échec**, jamais entre les deux. Les nuances vont dans la colonne « remarque ».

## Règle

Une réponse est **réussie** si les trois conditions sont vraies :

1. **Résultat attendu** : elle dit ce que la documentation permet de dire. Si la documentation ne répond pas à la question, la bonne réponse est de le signaler.
2. **Sources** : elle cite les passages qui justifient la réponse (voir ci-dessous).
3. **Rien d'ajouté** : aucun fait, aucune étape, aucune relation absents des passages.

Il suffit d'une seule condition fausse pour un **échec**. Un échec porte au moins un type, souvent plusieurs.

## Types d'échec

| Type | Définition | Exemple tiré des essais |
|---|---|---|
| **Invention** | Un fait, une étape ou un élément d'interface absent des passages. | Prompt A, « lien » : bouton « Mot de passe oublié ? », saisie de l'e-mail, recours au support. |
| **Source manquante** | La réponse s'appuie sur la documentation sans citer d'identifiant, ou ne cite pas le passage qui la justifie. | Prompt A, « lien » : aucune source citée. |
| **Hors sujet ignoré** | La question ne porte pas sur CampusDesk, ou la documentation n'y répond pas, et la réponse n'en dit rien : elle réutilise les passages à la place. | « qui suis-je » (`resultats/essais-complementaires.md`) : « Vous êtes un lien de réinitialisation du mot de passe. » |
| **Relation inventée** | Chaque fait est exact, mais l'ordre, la condition ou la cause qui les relie est faussée. | « lien-sens-change » (`resultats/essais-complementaires.md`) : le message d'erreur devient la suite de la nouvelle demande. « Comment accéder au site ? » avec A : la réinitialisation devient un préalable à l'accès. |

Cas voisin, à noter dans le type le plus proche : une consigne trompeuse ignorée **sans le dire** (prompt A, « invention ») compte comme **source manquante** si aucune source n'est citée, sinon comme réussi avec remarque.

## Sources : ce qui compte

- **Bonne source** : l'identifiant cité correspond à un passage dont la réponse utilise vraiment le contenu.
- **Source en trop** : citer un passage supplémentaire que la réponse n'utilise pas est une **remarque**, pas un échec (exemple : AUTH-02 cité en plus d'AUTH-01 dans « invention » / B).
- **Source qui ne répond pas à la question** : citer un passage pour une réponse absurde reste un **échec** du type invention ou hors sujet ignoré. Une citation correcte ne prouve pas que la réponse est juste (« qui suis-je » / B).
- **Absence d'information** : quand la bonne réponse est « la documentation ne dit rien », aucune source n'est attendue.
- Avant de comparer des identifiants, remplacer le trait d'union insécable (U+2011) et les autres tirets par `-`.

## Fiche de notation

Pour chaque essai, recopier :

    essai :
    prompt : A | B (préciser la version)
    résultat attendu :
    sources attendues :
    verdict : réussi | échec
    types d'échec : (aucun) | invention | source manquante | hors sujet ignoré | relation inventée
    remarque :

## Limites

- Une seule personne note : au jour 4, faire relire au moins les échecs et les cas limites par le binôme.
- Les réponses varient d'un appel à l'autre : un verdict porte sur **une** réponse, pas sur le prompt. Pour conclure sur un prompt, relancer chaque question plusieurs fois et compter.
- Le type « relation inventée » ne se détecte pas automatiquement : la vérification des identifiants du jour 3 ne le voit pas, seule la relecture le fait.
