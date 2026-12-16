// Calcule l'embedding de chaque passage de corpus.json et écrit index.json.
// À lancer une fois, puis à chaque modification du corpus.
// Le modèle tourne sur l'ordinateur : ni clé ni appel à une API. Il est
// téléchargé depuis Hugging Face au premier lancement, puis gardé en cache.
import { readFile, writeFile } from "node:fs/promises"
import { MODELE, calculerVecteur } from "./embeddings.mjs"

const corpus = JSON.parse(await readFile(new URL("corpus.json", import.meta.url), "utf8"))

const passages = []
for (const passage of corpus) {
  // Les modèles E5 attendent le préfixe « passage: » pour les textes indexés
  // et « query: » pour les questions qu'on leur comparera.
  const vecteur = await calculerVecteur(`passage: ${passage.titre}\n${passage.texte}`)
  passages.push({ ...passage, vecteur })
  console.log(`${passage.id} : ${vecteur.length} nombres`)
}

// Écrit seulement après tous les calculs : en cas d'erreur, l'ancien index reste intact.
await writeFile(
  new URL("index.json", import.meta.url),
  JSON.stringify({ modele: MODELE, passages }, null, 2) + "\n"
)
console.log(`index.json écrit : ${passages.length} passages (${MODELE})`)
