// Logique commune au serveur et au script d'essais : validation, appel au modèle.
import "dotenv/config"
import OpenAI from "openai"
import { PROMPTS } from "./prompts.mjs"
import { rechercher } from "./recherche.mjs"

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
export function construireEntree(question, passages) {
  const blocs = passages
    .map(p => `[${p.id}] ${p.titre} (version ${p.version})\n${p.texte}`)
    .join("\n\n")
  return `<passages>\n${blocs}\n</passages>\n\nQuestion : ${question}`
}

// Identifiants cités dans la réponse, et ceux qui ne font pas partie des passages envoyés.
export function verifierCitations(reponse, passages) {
  // Le modèle écrit parfois un tiret insécable (U+2011) : on ramène tous les tirets à « - ».
  const texte = reponse.replace(/[\u2010-\u2015\u2212]/g, "-")
  const citees = [...new Set(texte.match(/\b[A-Z]{2,}-\d+\b/g) ?? [])]
  const envoyes = new Set(passages.map(p => p.id))
  return { citees, inconnues: citees.filter(id => !envoyes.has(id)) }
}

// chercher est remplaçable pour tester sans charger le modèle d'embeddings.
export async function repondre(question, nomPrompt = "B", chercher = rechercher) {
  const instructions = PROMPTS[nomPrompt]
  if (!instructions) throw new Error(`Prompt inconnu : ${nomPrompt}`)

  // La durée comprend la recherche des passages et l'appel au modèle.
  const debut = Date.now()
  const { passages, index } = await chercher(question)
  const input = construireEntree(question, passages)

  if (SIMULATION) {
    const reponse = `[RÉPONSE SIMULÉE, aucun appel API] Prompt ${nomPrompt}. Question reçue : « ${question} ».`
    return {
      reponse,
      prompt: nomPrompt,
      modele: "simulation",
      simulee: true,
      passages,
      index,
      citations: verifierCitations(reponse, passages),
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
    passages,
    index,
    citations: verifierCitations(resultat.output_text, passages),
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
