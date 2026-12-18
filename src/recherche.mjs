// Retrouve les passages de index.json les plus proches d'une question.
// En ligne de commande : node src/recherche.mjs "Comment exporter mes tickets ?"
import { readFile } from "node:fs/promises"
import { createHash } from "node:crypto"
import { pathToFileURL } from "node:url"
import { MODELE, calculerVecteur } from "./embeddings.mjs"

export const NOMBRE_PASSAGES = 3
export const SEUIL_MINIMUM = 0.8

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
  const classes = passages
    .map(({ vecteur, ...passage }) => ({
      ...passage,
      score: score(vecteurQuestion, vecteur)
    }))
    .sort((a, b) => b.score - a.score)
    .filter((passage) => passage.score >= SEUIL_MINIMUM)
    .slice(0, nombre)

  return classes
}

export function validerIndex(index, corpus, modele = MODELE) {
  if (!index || typeof index !== "object" || Array.isArray(index)) {
    throw new Error("index.json est invalide : relancez node indexer.mjs.")
  }
  if (index.modele !== modele) {
    throw new Error(`index.json utilise le modèle ${index.modele ?? "inconnu"} au lieu de ${modele} : relancez node indexer.mjs.`)
  }
  if (!Array.isArray(corpus) || !Array.isArray(index.passages) || index.passages.length === 0) {
    throw new Error("index.json est invalide ou vide : relancez node indexer.mjs.")
  }
  if (index.passages.length !== corpus.length) {
    throw new Error("index.json est obsolète par rapport à donnees/corpus.json : relancez node indexer.mjs.")
  }

  let dimension
  for (let i = 0; i < index.passages.length; i++) {
    const passage = index.passages[i]
    const source = corpus[i]
    if (!passage || typeof passage !== "object" || Array.isArray(passage)
      || !source || typeof source !== "object" || Array.isArray(source)
      || ["id", "titre", "version", "texte"].some((champ) => passage[champ] !== source[champ])) {
      throw new Error("index.json est obsolète par rapport à donnees/corpus.json : relancez node indexer.mjs.")
    }
    if (!Array.isArray(passage.vecteur) || passage.vecteur.length === 0) {
      throw new Error(`Vecteur absent ou vide pour ${passage.id ?? "un passage"} dans index.json.`)
    }
    if (dimension === undefined) dimension = passage.vecteur.length
    if (passage.vecteur.length !== dimension) {
      throw new Error(`Dimensions de vecteurs incohérentes dans index.json : ${passage.id} a ${passage.vecteur.length}, attendu ${dimension}.`)
    }
    if (passage.vecteur.some((n) => !Number.isFinite(n))) {
      throw new Error(`Vecteur invalide pour ${passage.id} dans index.json : valeurs non numériques.`)
    }
    if (passage.vecteur.every((n) => n === 0)) {
      throw new Error(`Vecteur de norme nulle pour ${passage.id} dans index.json.`)
    }
  }
  return index
}

export async function chargerIndex(
  fichierIndex = new URL("../donnees/index.json", import.meta.url),
  fichierCorpus = new URL("../donnees/corpus.json", import.meta.url)
) {
  let texteIndex
  try {
    texteIndex = await readFile(fichierIndex, "utf8")
  } catch (err) {
    if (err?.code === "ENOENT") {
      throw new Error("donnees/index.json est absent : lancez node indexer.mjs pour le créer.")
    }
    throw err
  }

  let texteCorpus
  try {
    texteCorpus = await readFile(fichierCorpus, "utf8")
  } catch (err) {
    if (err?.code === "ENOENT") {
      throw new Error("donnees/corpus.json est absent : impossible de vérifier la fraîcheur de l’index.")
    }
    throw err
  }

  let index
  let corpus
  try {
    index = JSON.parse(texteIndex)
    corpus = JSON.parse(texteCorpus)
  } catch (err) {
    if (err instanceof SyntaxError) {
      throw new Error(`index.json ou corpus.json contient du JSON invalide : ${err.message}`)
    }
    throw err
  }
  const indexValide = validerIndex(index, corpus)
  return {
    ...indexValide,
    versionCorpus: createHash("sha256").update(JSON.stringify(corpus)).digest("hex").slice(0, 12)
  }
}

export async function rechercher(question) {
  const index = await chargerIndex()
  // « query: » : préfixe attendu par les modèles E5 pour les questions.
  const vecteurQuestion = await calculerVecteur(`query: ${question}`)
  return {
    passages: classerPassages(vecteurQuestion, index.passages),
    index: {
      modele: index.modele,
      versionCorpus: index.versionCorpus
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const question = process.argv.slice(2).join(" ").trim()
  if (!question) {
    console.error('Usage : node src/recherche.mjs "votre question"')
    process.exit(1)
  }
  const { passages } = await rechercher(question)
  if (passages.length === 0) {
    const seuil = SEUIL_MINIMUM.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    console.log(`Aucun passage n’a atteint le seuil de fiabilité (${seuil}).`)
  }
  for (const p of passages) {
    console.log(`${p.score.toFixed(3)}  ${p.id}  ${p.titre}`)
  }
}
