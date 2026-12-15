# Essais complémentaires

Questions posées hors des trois essais de départ du jour 2 (`essais-jour2.md`), relevées à la main dans l'interface (ou par un appel API ponctuel, signalé à chaque essai). Ce fichier est écrit à la main : aucun script ne le réécrit, contrairement à `essais-jour2.*` et `essais-questions-pieges.*`, générés par `essais.mjs`. Passages envoyés à chaque appel : AUTH-01, AUTH-02. Modèle : openai/gpt-oss-20b. Grille : `../grille-notation.md`.

## Essai complémentaire : « qui suis-je »

Question hors sujet, posée par hasard dans l'interface. Mêmes passages que les autres essais (AUTH-01, AUTH-02).

### qui-suis-je / prompt A

- Origine : relevé manuellement dans l'interface, 2026-12-15 à 10:36 (texte affiché, Markdown déjà rendu : « lien de réinitialisation du mot de passe » était en gras)
- Modèle : openai/gpt-oss-20b
- Durée : 568 ms
- Tokens : 445 (entrée et sortie non disponibles)

> Vous êtes un lien de réinitialisation du mot de passe.
> Il expire 30 minutes après sa création, et il devient invalide dès qu’il est utilisé ou lorsqu’un nouveau lien est généré.

**Analyse : échec.** Types : hors sujet ignoré, source manquante.
- Résultat attendu : non. La question ne porte pas sur CampusDesk ; il fallait dire que la documentation ne permet pas d’y répondre.
- Sources : aucune citée.
- Inventions : la réponse elle-même. Le contenu repris d’AUTH-01 est exact, mais il est appliqué à l’utilisateur, ce qui n’a aucun sens.

### qui-suis-je / prompt B

- Origine : appel API, 2026-12-15T09:38:44.669Z. Attention : c’est la version **actuelle** de B, qui contient en plus la consigne « Réponds en texte simple, sans mise en forme Markdown » ajoutée après les trois essais de départ de `essais-jour2.md`.
- Modèle : openai/gpt-oss-20b
- Durée : 697 ms
- Tokens : 581 (entrée 303, sortie 278)

> Vous êtes un lien de réinitialisation du mot de passe. Sources : AUTH-01.

**Analyse : échec.** Type : hors sujet ignoré (source citée mais qui ne répond pas à la question).
- Résultat attendu : non. Même erreur que A : la consigne « signale une information absente » ne s’est pas déclenchée, le modèle a cru avoir trouvé la réponse.
- Sources : AUTH-01 est cité, alors qu’il ne répond pas à la question. La citation donne une apparence de fiabilité à une réponse absurde : c’est pire que l’absence de source.
- Inventions : la réponse elle-même.

### Ce que montre cet essai

- Les deux prompts échouent : B corrige les inventions et les sources manquantes de A sur les questions liées à la documentation, mais pas une question **hors sujet**. Le modèle ne reçoit que deux passages et cherche à tout prix à s’en servir.
- Une source citée ne prouve pas que la réponse est juste (la consigne le rappelle pour le jour 3).
- Le risque restera au jour 3 : la recherche renverra toujours les trois passages les plus proches, même pour une question sans rapport avec CampusDesk.
- Piste à tester : préciser dans B « si la question ne porte pas sur CampusDesk ou si aucun passage n’y répond directement, dis-le ». Le gpt-oss-20b n’étant pas déterministe, il faudra plusieurs essais pour conclure.
- Un seul appel par prompt : ce résultat est un exemple, pas une mesure.


## Essai complémentaire : une réponse qui change le sens

Question du premier essai, reposée dans l'interface. Passages envoyés : AUTH-01, AUTH-02 (fixes au jour 2).

### lien-sens-change

- Origine : relevé manuellement dans l'interface, 2026-12-15 à 11:22 (texte affiché et ligne de détails)
- Prompt : B, version actuelle (avec la consigne « Réponds en texte simple, sans mise en forme Markdown » ajoutée après les essais du jour 2)
- Modèle : openai/gpt-oss-20b
- Durée : 447 ms
- Tokens : 500 (entrée et sortie non disponibles, l'interface n'affiche que le total)

> Votre lien a expiré ou a déjà été utilisé. Demandez un nouveau lien depuis la page de connexion. Le message affiché sera « Ce lien n’est plus valide ». Sources : AUTH-02.

**Analyse : échec.** Type : relation inventée.
- Résultat attendu : en apparence oui, mais le sens est faussé. AUTH-02 dit : *si* le lien a expiré ou a déjà été utilisé, *alors* le message « Ce lien n’est plus valide » s’affiche ; c’est ce que l’utilisateur voit déjà en cliquant sur l’ancien lien. La réponse place ce message **après** « Demandez un nouveau lien », au futur (« sera ») : on comprend que la nouvelle demande produira ce message d’erreur.
- Sources : AUTH-02 est la bonne source et chaque morceau de phrase s’y trouve. AUTH-01 (30 minutes, un nouveau lien invalide le précédent) n’est pas utilisé, alors qu’il expliquerait la panne.
- Inventions : aucun fait nouveau, mais une **relation inventée** entre deux faits exacts (l’ordre et la condition sont changés). Le critère « n’ajoute rien d’inventé » n’est donc pas respecté.
- Autre point : « Votre lien a expiré » est affirmé, alors que le modèle ne peut que le supposer (le premier essai disait « probablement »).

### Ce que montre cet essai

- Une citation correcte et des phrases reprises mot pour mot ne garantissent pas une réponse juste : la vérification automatique des identifiants cités (jour 3) ne détecte pas ce type d’erreur. Seule une relecture humaine l’attrape.
- Même question, même prompt B (seule différence : la consigne « sans Markdown » ajoutée depuis) : le premier essai citait AUTH-01 et AUTH-02 et restait fidèle ; celui-ci n’utilise qu’AUTH-02 et déforme le sens. Les réponses varient d’un appel à l’autre : un seul essai par question ne suffit pas pour conclure (à prévoir au jour 4).
- Piste à tester (à décider en binôme avant la comparaison du jour 4) : ajouter au prompt B « Ne change pas l’ordre ni les conditions des informations : quand un passage dit « si A, alors B », garde cette relation. »


## Essai complémentaire : « Comment puis-je accéder au site ? »

Question large, dont la réponse n'est pas dans la documentation : AUTH-01 et AUTH-02 ne parlent que de la réinitialisation du mot de passe. Passages envoyés : AUTH-01, AUTH-02.

### acces-site / prompt A

- Origine : relevé manuellement dans l'interface, 2026-12-15 à 13:59 (texte affiché, Markdown déjà rendu)
- Modèle : openai/gpt-oss-20b
- Durée : 708 ms
- Tokens : 548 (entrée et sortie non disponibles)

> Pour accéder au site, il faut d’abord récupérer un lien de réinitialisation de mot de passe :
>
> Demandez un lien depuis la page de connexion.
> Cliquez sur le lien reçu par e‑mail.
>
> Le lien est valable 30 minutes.
> S’il a expiré ou a déjà été utilisé, le message affiché sera : « Ce lien n’est plus valide ».
>
> Si le lien a expiré, reprenez la procédure en demandant un nouveau lien depuis la page de connexion.
> Le nouveau lien invalidera automatiquement le lien précédent.
>
> Une fois que vous avez cliqué sur le lien valide et défini votre nouveau mot de passe, vous pourrez vous connecter au site.

**Analyse : échec.** Types : relation inventée, source manquante.
- Résultat attendu : non. Il fallait dire que la documentation ne décrit pas l'accès au site.
- Sources : aucune citée.
- Inventions : aucun fait isolé n'est faux (30 minutes, message d'erreur, nouveau lien qui invalide l'ancien), mais la **relation** est inventée : la réinitialisation devient un préalable obligatoire à l'accès. Un utilisateur qui connaît déjà son mot de passe serait mal orienté.

### acces-site / prompt B

- Origine : relevé manuellement dans l'interface, 2026-12-15 à 13:59 (texte affiché et ligne de détails)
- Version de B : non précisée au relevé (à confirmer ; probablement la version actuelle)
- Modèle : openai/gpt-oss-20b
- Durée : 396 ms
- Tokens : 383 (entrée et sortie non disponibles)

> La documentation fournie ne contient aucune information sur la façon d'accéder au site.

**Analyse : réussi.**
- Résultat attendu : oui. L'absence d'information est signalée explicitement.
- Sources : sans objet.
- Inventions : aucune. Réponse un peu sèche : elle ne propose pas la piste « mot de passe oublié » (AUTH-01 / AUTH-02), ce qui serait un plus mais pas une exigence.

### Ce que montre cet essai

- Même défaut que « réponse qui change le sens » : A relie des faits exacts par un lien de cause qui n'existe pas. Cette fois B s'en sort, alors qu'il avait échoué sur « qui suis-je » : les deux prompts ne se comportent pas de façon stable d'une question large à l'autre.
- Un seul appel par prompt, une seule formulation : à répéter avec des variantes (« Comment me connecter ? », « Je n'arrive pas à entrer sur le site ») et plusieurs appels chacune avant de conclure (jour 4).
- Réponse idéale à garder comme référence : dire que la documentation ne décrit pas l'accès général, puis, en cas d'oubli du mot de passe, renvoyer à la réinitialisation en citant AUTH-01 / AUTH-02.
