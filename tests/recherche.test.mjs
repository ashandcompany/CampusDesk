// Tests de la similarité cosinus (sans charger le modèle d'embeddings).
import { test } from "node:test"
import assert from "node:assert/strict"
import { score, classerPassages } from "../src/recherche.mjs"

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

test("classerPassages : retourne les trois meilleurs passages dans l'ordre", () => {
  const passages = [
    { id: "A", vecteur: [1, 0] },
    { id: "B", vecteur: [0, 1] },
    { id: "C", vecteur: [0.8, 0.6] },
    { id: "D", vecteur: [-1, 0] }
  ]
  const classes = classerPassages([1, 0], passages)
  assert.deepEqual(classes.map((p) => p.id), ["A", "C", "B"])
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
