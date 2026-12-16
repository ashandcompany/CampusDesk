// Tests de la similarité cosinus (sans charger le modèle d'embeddings).
import { test } from "node:test"
import assert from "node:assert/strict"
import { score } from "../src/recherche.mjs"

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
