import express from "express"
import { APIConnectionTimeoutError } from "openai"
import { validerQuestion, repondre, SIMULATION } from "./src/assistant.mjs"
import { pathToFileURL } from "node:url"

export function creerApp(repondreQuestion = repondre) {
  const app = express()

  app.use(express.json({ limit: "10kb" }))
  app.use(express.static("public"))

  app.post("/api/question", async (req, res) => {
    const validation = validerQuestion(req.body?.question)
    if (!validation.ok) {
      // Erreur 400 sans appeler le modèle.
      return res.status(400).json({ erreur: validation.erreur })
    }

    const nomPrompt = req.body?.prompt === "A" ? "A" : "B"

    try {
      const resultat = await repondreQuestion(validation.question, nomPrompt)
      res.json(resultat)
    } catch (err) {
      // On journalise le détail côté serveur, mais on n'envoie qu'un message simple au navigateur.
      console.error(`Erreur API (${err?.status ?? err?.name ?? "inconnue"}) : ${diagnostiquer(err)}`)
      console.error("  Détail :", err?.message)
      const delai = err instanceof APIConnectionTimeoutError
      res.status(delai ? 504 : 502).json({
        erreur: delai
          ? "Le modèle n’a pas répondu à temps. Réessayez."
          : "Le modèle n’a pas pu répondre. Réessayez."
      })
    }
  })

  // Corps illisible (JSON mal formé, plus de 10 ko…) : réponse JSON simple,
  // sans renvoyer au navigateur la page d'erreur d'Express ni la trace de la pile.
  app.use((err, req, res, next) => {
    console.error("Requête refusée :", err?.type ?? "", err?.message)
    const trop = err?.type === "entity.too.large"
    res.status(trop ? 413 : 400).json({
      erreur: trop ? "La requête est trop volumineuse." : "Requête invalide."
    })
  })

  return app
}

// Piste de correction selon l'erreur renvoyée par le SDK OpenAI (journaux du serveur uniquement).
export function diagnostiquer(err) {
  if (err instanceof APIConnectionTimeoutError) return "délai de 30 s dépassé"
  if (err?.name === "APIConnectionError") return "API injoignable : vérifiez la connexion et OPENAI_BASE_URL"
  switch (err?.status) {
    case 400: return "requête refusée par l'API : vérifiez les paramètres envoyés"
    case 401: return "clé refusée : vérifiez OPENAI_API_KEY dans .env"
    case 403: return "accès refusé : vérifiez les droits du compte sur ce modèle"
    case 404: return "modèle ou route introuvable : vérifiez OPENAI_MODEL et OPENAI_BASE_URL"
    case 429: return "limite de requêtes ou budget atteint"
    default:
      return err?.status >= 500 ? "erreur du fournisseur, réessayez plus tard" : "erreur inattendue"
  }
}

export const app = creerApp()

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const PORT = process.env.PORT || 3001
  app.listen(PORT, () => {
    console.log(`CampusDesk : http://localhost:${PORT}`)
    if (SIMULATION) console.log("Mode simulé : aucune requête ne sera envoyée à l’API.")
  })
}
