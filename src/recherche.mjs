// Retrouve les passages de index.json les plus proches d'une question.
// En ligne de commande : node src/recherche.mjs "Comment exporter mes tickets ?"
import { readFile } from "node:fs/promises"
import { pathToFileURL } from "node:url"
import { MODELE, calculerVecteur } from "./embeddings.mjs"

export const NOMBRE_PASSAGES = 3

// Similarité cosinus : somme(a[i] * b[i]) / (racine(somme(a[i]²)) * racine(somme(b[i]²)))
export function score(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b)) {
    throw new Error("Les vecteurs doivent être des tableaux.")
  }
  if (a.length !== b.length) {
    throw new Error(`Vecteurs de tailles différentes : ${a.length} et ${b.length}.`)
  }
  if (a.some((n) => !Number.isFinite(n)) || b.some((n) => !Number.isFinite(n))) {
    throw new Error("Vecteur contenant une valeur non numérique.")
  }
  let produit = 0
  let carresA = 0
  let carresB = 0
  for (let i = 0; i < a.length; i++) {
    produit += a[i] * b[i]
    carresA += a[i] ** 2
    carresB += b[i] ** 2
  }
  if (carresA === 0 || carresB === 0) {
    throw new Error("Vecteur de norme nulle : la similarité n'est pas définie.")
  }
  return produit / (Math.sqrt(carresA) * Math.sqrt(carresB))
}

export function classerPassages(vecteurQuestion, passages, nombre = NOMBRE_PASSAGES) {
  if (!Array.isArray(vecteurQuestion) || vecteurQuestion.length === 0) {
    throw new Error("Vecteur de la question absent ou vide.")
  }
  if (!Array.isArray(passages)) {
    throw new Error("Les passages indexés doivent être un tableau.")
  }
  if (!Number.isInteger(nombre) || nombre < 0) {
    throw new Error("Le nombre de passages doit être un entier positif.")
  }
  return passages
    .map(({ vecteur, ...passage }) => ({
      ...passage,
      score: score(vecteurQuestion, vecteur)
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, nombre)
}

export async function rechercher(question) {
  const index = JSON.parse(await readFile(new URL("../donnees/index.json", import.meta.url), "utf8"))
  if (index.modele !== MODELE) {
    throw new Error(`index.json vient du modèle ${index.modele} : relancez node indexer.mjs.`)
  }
  // « query: » : préfixe attendu par les modèles E5 pour les questions.
  const vecteurQuestion = await calculerVecteur(`query: ${question}`)
  return classerPassages(vecteurQuestion, index.passages)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const question = process.argv.slice(2).join(" ").trim()
  if (!question) {
    console.error('Usage : node src/recherche.mjs "votre question"')
    process.exit(1)
  }
  for (const p of await rechercher(question)) {
    console.log(`${p.score.toFixed(3)}  ${p.id}  ${p.titre}`)
  }
}
