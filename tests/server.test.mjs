// Tests HTTP du serveur sans clé API ni chargement du modèle d'embeddings.
import { test } from "node:test"
import assert from "node:assert/strict"

process.env.SIMULATION = "1"

const { creerApp, diagnostiquer } = await import("../server.mjs")

async function avecServeur(callback) {
  const serveur = creerApp().listen(0)
  await new Promise((resolve) => serveur.once("listening", resolve))
  const adresse = serveur.address()
  try {
    await callback(`http://127.0.0.1:${adresse.port}`)
  } finally {
    await new Promise((resolve, reject) => {
      serveur.close((err) => err ? reject(err) : resolve())
    })
  }
}

test("POST /api/question accepte une question et renvoie une réponse simulée", async () => {
  await avecServeur(async (base) => {
    const reponse = await fetch(`${base}/api/question`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: "Comment exporter ?", prompt: "B" })
    })
    assert.equal(reponse.status, 200)
    const donnees = await reponse.json()
    assert.equal(donnees.simulee, true)
    assert.equal(donnees.prompt, "B")
    assert.equal(donnees.modele, "simulation")
  })
})

test("POST /api/question refuse les questions invalides sans lancer le modèle", async () => {
  await avecServeur(async (base) => {
    for (const question of ["", "   ", "  " + "x".repeat(1001) + "  "]) {
      const reponse = await fetch(`${base}/api/question`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question })
      })
      assert.equal(reponse.status, 400)
      const donnees = await reponse.json()
      assert.equal(typeof donnees.erreur, "string")
    }
  })
})

test("POST /api/question refuse les valeurs qui ne sont pas du texte", async () => {
  await avecServeur(async (base) => {
    for (const question of [null, 42, ["liste"], { question: "objet" }]) {
      const reponse = await fetch(`${base}/api/question`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question })
      })
      assert.equal(reponse.status, 400)
      const donnees = await reponse.json()
      assert.equal(donnees.erreur, "La question doit être du texte.")
    }
  })
})

test("POST /api/question refuse un JSON mal formé", async () => {
  await avecServeur(async (base) => {
    const reponse = await fetch(`${base}/api/question`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{"
    })
    assert.equal(reponse.status, 400)
    assert.equal(typeof (await reponse.json()).erreur, "string")
  })
})

test("diagnostiquer : fournit une piste pour les principales erreurs", () => {
  assert.match(diagnostiquer({ status: 401 }), /clé/)
  assert.match(diagnostiquer({ status: 429 }), /limite/)
  assert.match(diagnostiquer({ name: "APIConnectionTimeoutError" }), /30 s/)
})
