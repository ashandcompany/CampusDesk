// Logique commune au serveur et au script d'essais : validation, appel au modèle.
import "dotenv/config"
import OpenAI from "openai"
import { PASSAGES } from "./passages.mjs"
import { PROMPTS } from "./prompts.mjs"

export const LONGUEUR_MAX = 1000
export const DELAI_MS = 30000

// Mode simulé : pas de clé, ou SIMULATION=1. Les réponses sont étiquetées comme telles.
export const SIMULATION =
  process.env.SIMULATION === "1" || !process.env.OPENAI_API_KEY

const client = SIMULATION
  ? null
  : new OpenAI({ timeout: DELAI_MS, maxRetries: 0 })

// Renvoie { ok: true, question } ou { ok: false, erreur }.
export function validerQuestion(valeur) {
  if (typeof valeur !== "string") {
    return { ok: false, erreur: "La question doit être du texte." }
  }
  const question = valeur.trim()
  if (question.length === 0) {
    return { ok: false, erreur: "La question est vide." }
  }
  if (question.length > LONGUEUR_MAX) {
    return { ok: false, erreur: `La question dépasse ${LONGUEUR_MAX} caractères.` }
  }
  return { ok: true, question }
}

// Les passages sont placés entre balises pour les séparer clairement de la question.
export function construireEntree(question, passages = PASSAGES) {
  const blocs = passages
    .map(p => `[${p.id}] ${p.titre} (version ${p.version})\n${p.texte}`)
    .join("\n\n")
  return `<passages>\n${blocs}\n</passages>\n\nQuestion : ${question}`
}

export async function repondre(question, nomPrompt = "B") {
  const instructions = PROMPTS[nomPrompt]
  if (!instructions) throw new Error(`Prompt inconnu : ${nomPrompt}`)

  const input = construireEntree(question)
  const debut = Date.now()

  if (SIMULATION) {
    return {
      reponse: `[RÉPONSE SIMULÉE, aucun appel API] Prompt ${nomPrompt}. Question reçue : « ${question} ».`,
      prompt: nomPrompt,
      modele: "simulation",
      simulee: true,
      passages: PASSAGES.map(p => p.id),
      duree_ms: Date.now() - debut,
      tokens: "non disponible"
    }
  }

  const resultat = await client.responses.create({
    model: process.env.OPENAI_MODEL,
    instructions,
    input
  })

  return {
    reponse: resultat.output_text,
    prompt: nomPrompt,
    modele: resultat.model ?? process.env.OPENAI_MODEL,
    simulee: false,
    passages: PASSAGES.map(p => p.id),
    duree_ms: Date.now() - debut,
    tokens: resultat.usage
      ? {
          entree: resultat.usage.input_tokens,
          sortie: resultat.usage.output_tokens,
          total: resultat.usage.total_tokens
        }
      : "non disponible"
  }
}
