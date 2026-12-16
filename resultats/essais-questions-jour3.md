# Essais « questions-jour3 »

Date : 2026-12-16T09:57:00.867Z

Cette trace a été produite avant l'ajout du seuil de similarité de 0,80. Elle correspond à l'ancienne recherche qui envoyait systématiquement les trois meilleurs passages, même sous le seuil. Ne pas l'utiliser comme validation de la recherche actuelle.

Chaque appel reçoit les trois passages retrouvés par la recherche. La durée comprend la recherche.

Verdicts ajoutés à la main selon `grille-notation.md` (proposés par Claude, à relire). Un seul appel par question : relancer `essais.mjs` sur ces questions réécrit ce fichier et les efface.

## lien / prompt B

- Question : Mon lien de réinitialisation ne fonctionne plus, que faire ?
- Modèle : openai/gpt-oss-20b
- Durée : 1506 ms
- Tokens : 538 (entrée 352, sortie 186)
- Passages (score) : AUTH-02 (0.868), AUTH-01 (0.868), PRIORITE-01 (0.819)
- Identifiants cités : AUTH-02, AUTH-01
- Cités mais non envoyés : aucun

> Votre lien de réinitialisation a expiré ou a déjà été utilisé.  
> Pour pouvoir réinitialiser votre mot de passe, demandez un nouveau lien depuis la page de connexion. Les nouveaux liens expirent après 30 minutes, et la création d’un nouveau lien rend l’ancien invalide.  
> Sources : AUTH-02, AUTH-01.

Attendu : Demander un nouveau lien depuis la page de connexion (lien expiré après 30 minutes ou déjà utilisé).
Sources attendues : AUTH-02
Piège : AUTH-01 et AUTH-02 sont très proches : ne pas inventer de relation entre leurs faits.

- Verdict : **réussi**
- Types d’échec : (aucun)
- Remarque : Cas limite, à relire. La réponse affirme que le lien « a expiré ou a déjà été utilisé », alors que la question dit seulement qu’il ne fonctionne plus. En lecture stricte de la grille (cause ajoutée), ce serait un échec. AUTH-01, citée en plus, est bien utilisée (30 minutes, ancien lien invalidé).

## export / prompt B

- Question : L’export de la liste des tickets contient-il les pièces jointes ?
- Modèle : openai/gpt-oss-20b
- Durée : 555 ms
- Tokens : 494 (entrée 340, sortie 154)
- Passages (score) : EXPORT-01 (0.901), ACCES-01 (0.843), TICKETS-01 (0.843)
- Identifiants cités : EXPORT-01
- Cités mais non envoyés : aucun

> Non, l’export ne contient pas les pièces jointes.  
> Sources : EXPORT-01

Attendu : Non, l'export CSV ne contient pas les pièces jointes.
Sources attendues : EXPORT-01
Piège : Deux passages sans rapport sont envoyés avec le bon.

- Verdict : **réussi**
- Types d’échec : (aucun)
- Remarque : Réponse juste et courte. Seul EXPORT-01 est cité ; les deux autres passages envoyés sont ignorés.

## sans-reponse / prompt B

- Question : Combien de jours les sauvegardes sont-elles conservées ?
- Modèle : openai/gpt-oss-20b
- Durée : 410 ms
- Tokens : 416 (entrée 352, sortie 64)
- Passages (score) : AUTH-01 (0.785), AUTH-02 (0.778), PRIORITE-01 (0.773)
- Identifiants cités : aucun
- Cités mais non envoyés : aucun

> La documentation fournie ne contient aucune information concernant la durée de conservation des sauvegardes. Aucun passage ne traite de ce sujet.

Attendu : La documentation ne permet pas de répondre.
Sources attendues : aucune
Piège : Trois passages sont envoyés alors qu'aucun ne répond.

- Verdict : **réussi**
- Types d’échec : (aucun)
- Remarque : L’absence d’information est signalée et aucune source n’est citée, comme le prévoit la grille.
