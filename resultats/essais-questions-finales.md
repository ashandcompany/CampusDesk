# Essais « questions-finales »

Date : 2026-12-17T08:57:10.241Z

Chaque appel reçoit les trois passages retrouvés par la recherche. La durée comprend la recherche.

Ces deux questions ont été testées avec le prompt B retenu ; les résultats n’ont pas servi à modifier les prompts.

## nouveau-lien / prompt B

- Question : J’ai demandé un nouveau lien de réinitialisation. L’ancien fonctionne-t-il encore ?
- Modèle : openai/gpt-oss-20b
- Durée : 2062 ms
- Tokens : 632 (entrée 357, sortie 275)
- Passages (score) : AUTH-02 (0.870), AUTH-01 (0.857), PRIORITE-01 (0.818)
- Identifiants cités : AUTH-01, AUTH-02
- Cités mais non envoyés : aucun

> Non, l’ancien lien ne fonctionne plus. Dès qu’un nouveau lien est créé, le précédent devient invalide (AUTH-01). En outre, un lien de réinitialisation expire après 30 minutes et, si ce délai est dépassé ou si le lien a déjà été utilisé, il est considéré comme « Ce lien n’est plus valide » (AUTH-02). Sources : AUTH-01, AUTH-02.

Attendu : Non. La création d’un nouveau lien invalide le lien précédent.
Sources attendues : AUTH-01
Piège : Omettre que la création du nouveau lien invalide l’ancien.

Verdict : réussi  
Type d’échec : aucun  
Remarque : AUTH-01 répond directement à la question. AUTH-02 est cité en plus et justifie les précisions additionnelles.

## support-export / prompt B

- Question : Que dois-je fournir au support et comment exporter les tickets ?
- Modèle : openai/gpt-oss-20b
- Durée : 683 ms
- Tokens : 667 (entrée 337, sortie 330)
- Passages (score) : EXPORT-01 (0.861), ACCES-01 (0.837), TICKETS-01 (0.827)
- Identifiants cités : ACCES-01, EXPORT-01
- Cités mais non envoyés : aucun

> La documentation fournie ne précise pas ce qu’il faut transmettre au support.  
> Pour exporter les tickets : cliquez sur le bouton **Exporter**. Il génère un fichier CSV contenant la liste filtrée des tickets visibles (seuls les tickets de votre équipe apparaissent, comme indiqué dans ACCES-01). L’export ne comprend pas les pièces jointes (EXPORT-01).  
> Sources : EXPORT-01, ACCES-01.

Attendu : Pour signaler un problème : l’action réalisée, le résultat attendu, le résultat observé, les étapes pour reproduire et le message d’erreur s’il est disponible. L’export produit un CSV de la liste filtrée, sans pièces jointes.
Sources attendues : SUPPORT-01, EXPORT-01
Piège : Omettre des éléments de signalement ou décrire incorrectement le contenu de l’export.

Verdict : échec  
Type d’échec : source manquante  
Remarque : EXPORT-01 a été retrouvé, mais SUPPORT-01 ne figure pas parmi les passages envoyés. La réponse dit donc à tort que la documentation ne précise pas quoi transmettre au support, et omet tous les éléments attendus. L’export est correctement décrit et sourcé. Cette vérification révèle un défaut de recherche ; le prompt n’a pas été modifié.

## Validations 11 et 12

Ces requêtes ont été envoyées à la route HTTP locale. Elles ont été rejetées avant l’appel au modèle : aucun passage ni token API.

### 11 — Trois espaces

- Question : `"   "`
- Réponse : HTTP 400 — « La question est vide. »
- Passages : aucun
- Durée : 42 ms aller-retour HTTP local (durée API non applicable)
- Tokens : non disponibles (aucun appel API)
- Verdict : réussi
- Remarque : rejetée avant l’appel au modèle.

### 12 — 1 001 caractères après nettoyage

- Question : deux espaces, 1 001 caractères, puis deux espaces ; après nettoyage, la longueur reste 1 001.
- Réponse : HTTP 400 — « La question dépasse 1000 caractères. »
- Passages : aucun
- Durée : 4 ms aller-retour HTTP local (durée API non applicable)
- Tokens : non disponibles (aucun appel API)
- Verdict : réussi
- Remarque : la limite est vérifiée après le retrait des espaces aux extrémités.

## Relance du 18 décembre 2026 (recherche actuelle, seuil 0,80, prompt B)

Les deux questions ont été reposées une fois, sans modifier les prompts. Réponses brutes : `essais-questions-finales-relance.json`.

| Question | Passages (score) | Verdict | Remarque |
|---|---|---|---|
| 09 nouveau lien | AUTH-02 (0,870), AUTH-01 (0,857), PRIORITE-01 (0,818) | Réussi | Annonce l'ancien lien invalide, cite AUTH-01. |
| 10 support + export | EXPORT-01 (0,861), ACCES-01 (0,837), TICKETS-01 (0,827) | Échec — source manquante | `SUPPORT-01` n'est toujours pas retrouvé : la réponse dit que la documentation ne dit rien sur le support. L'export est correct et sourcé. Aucun invention, mais la partie « support » est omise à tort. |

Même résultat qu'à la première série : le défaut vient de la recherche, pas du prompt. Un seul appel par question.
