// Tests de la similarité cosinus (sans charger le modèle d'embeddings).
import { test } from "node:test"
import assert from "node:assert/strict"
import {
  score,
  classerPassages,
  validerIndex,
  chargerIndex,
  SEUIL_MINIMUM
} from "../src/recherche.mjs"

test("score : même direction, angle droit, sens opposé", () => {
  assert.equal(score([3, 4], [6, 8]), 1)
  assert.equal(score([1, 0], [0, 1]), 0)
  assert.equal(score([3, 4], [-3, -4]), -1)
})

test("score : refuse des tailles différentes et une norme nulle", () => {
  assert.throws(() => score([1, 2], [1, 2, 3]), /tailles différentes/)
  assert.throws(() => score([0, 0], [1, 2]), /norme nulle/)
  assert.throws(() => score([1, 2], [0, 0]), /norme nulle/)
})

test("score : refuse les vecteurs contenant NaN ou Infinity", () => {
  assert.throws(() => score([NaN, 1], [1, 1]), /non numérique/)
  assert.throws(() => score([Infinity, 1], [1, 1]), /non numérique/)
})

test("classerPassages : retourne au plus trois passages au seuil, dans l'ordre", () => {
  const passages = [
    { id: "A", vecteur: [1, 0] },
    { id: "B", vecteur: [0, 1] },
    { id: "C", vecteur: [0.8, 0.6] },
    { id: "D", vecteur: [-1, 0] }
  ]
  const classes = classerPassages([1, 0], passages)
  assert.deepEqual(classes.map((p) => p.id), ["A", "C"])
  assert.equal("vecteur" in classes[0], false)
  assert.ok(classes.every((p) => typeof p.score === "number"))
})

test("classerPassages : accepte un nombre demandé et refuse une taille incohérente", () => {
  const passages = [
    { id: "A", vecteur: [1, 0] },
    { id: "B", vecteur: [0, 1] }
  ]
  assert.deepEqual(classerPassages([1, 0], passages, 1).map((p) => p.id), ["A"])
  assert.throws(() => classerPassages([1, 0], [
    { id: "A", vecteur: [1, 0] },
    { id: "B", vecteur: [0, 1, 2] }
  ]), /tailles différentes/)
})

test("classerPassages : vérifie le vecteur de la question et le nombre demandé", () => {
  assert.throws(() => classerPassages([], [{ id: "A", vecteur: [1] }]), /absent ou vide/)
  assert.throws(() => classerPassages([1], [{ id: "A", vecteur: [1] }], 1.5), /entier positif/)
})

test("classerPassages : ne retourne rien sous le seuil et garde un passage au seuil", () => {
  assert.equal(SEUIL_MINIMUM, 0.8)
  assert.deepEqual(classerPassages([1, 0], [
    { id: "A", vecteur: [0.6, 0.8] }
  ]), [])
  assert.deepEqual(classerPassages([1, 0], [
    { id: "A", vecteur: [0.8, 0.6] }
  ]).map((p) => p.id), ["A"])
})

test("classerPassages : retire les passages individuellement sous le seuil", () => {
  const classes = classerPassages([1, 0], [
    { id: "fiable", vecteur: [0.9, Math.sqrt(1 - 0.9 ** 2)] },
    { id: "insuffisant", vecteur: [0.79, Math.sqrt(1 - 0.79 ** 2)] }
  ])
  assert.deepEqual(classes.map((p) => p.id), ["fiable"])
})

const CORPUS = [
  { id: "A", titre: "Titre", version: 1, texte: "Texte." },
  { id: "B", titre: "Autre", version: 1, texte: "Autre texte." }
]
const INDEX = {
  modele: "modele-test",
  passages: CORPUS.map((passage, i) => ({ ...passage, vecteur: i ? [0, 1] : [1, 0] }))
}

test("validerIndex : accepte un modèle et un corpus correspondants", () => {
  assert.equal(validerIndex(INDEX, CORPUS, "modele-test"), INDEX)
})

test("validerIndex : détecte modèle, corpus, dimension et vecteur invalides", () => {
  assert.throws(() => validerIndex(INDEX, CORPUS, "autre-modele"), /modèle/)
  assert.throws(() => validerIndex(INDEX, [CORPUS[0]], "modele-test"), /obsolète/)
  assert.throws(() => validerIndex(INDEX, [
    CORPUS[0],
    { ...CORPUS[1], texte: "Texte modifié." }
  ], "modele-test"), /obsolète/)
  assert.throws(() => validerIndex({
    ...INDEX,
    passages: [INDEX.passages[0], { ...INDEX.passages[1], vecteur: [1, 2, 3] }]
  }, CORPUS, "modele-test"), /Dimensions.*incohérentes/)
  assert.throws(() => validerIndex({
    ...INDEX,
    passages: [INDEX.passages[0], { ...INDEX.passages[1], vecteur: [NaN, 1] }]
  }, CORPUS, "modele-test"), /valeurs non numériques/)
})

test("chargerIndex : signale un index manquant explicitement", async () => {
  await assert.rejects(
    () => chargerIndex(new URL("./index-absent-pour-test.json", import.meta.url)),
    /index.json est absent.*node indexer\.mjs/
  )
})

test("chargerIndex : valide l'index réel au chargement", async () => {
  const index = await chargerIndex()
  assert.equal(index.modele, "Xenova/multilingual-e5-small")
  assert.equal(index.passages.length, 8)
  assert.match(index.versionCorpus, /^[a-f0-9]{12}$/)
})
