import express from "express"
import { validerQuestion, repondre, SIMULATION } from "./assistant.mjs"

const app = express()
const PORT = process.env.PORT || 3000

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
    const resultat = await repondre(validation.question, nomPrompt)
    res.json(resultat)
  } catch (err) {
    // On journalise le détail côté serveur, mais on n'envoie qu'un message simple au navigateur.
    console.error("Erreur API :", err?.status ?? "", err?.message)
    const delai = err?.name === "APIConnectionTimeoutError"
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

app.listen(PORT, () => {
  console.log(`CampusDesk : http://localhost:${PORT}`)
  if (SIMULATION) console.log("Mode simulé : aucune requête ne sera envoyée à l’API.")
})
