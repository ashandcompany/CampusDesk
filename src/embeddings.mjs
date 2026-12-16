// Modèle d'embeddings commun à indexer.mjs et src/recherche.mjs : les passages et les
// questions doivent passer par le même modèle pour que leurs vecteurs soient comparables.
import { pipeline } from "@huggingface/transformers"

export const MODELE = "Xenova/multilingual-e5-small"

let extracteur

// Le modèle est chargé au premier appel seulement, puis réutilisé.
export async function calculerVecteur(texte) {
  // q8 : version compressée du modèle, plus légère à télécharger.
  extracteur ??= pipeline("feature-extraction", MODELE, { dtype: "q8" })
  const extraire = await extracteur
  const sortie = await extraire(texte, { pooling: "mean", normalize: true })
  return Array.from(sortie.data)
}
