// Tests de l'affichage Markdown (public/markdown.js). Lancement : npm test
import { test } from "node:test"
import assert from "node:assert/strict"
import { analyserMarkdown, analyserEnLigne, afficherMarkdown } from "../public/markdown.js"

// DOM minimal pour tester le rendu dans Node : il ne connaît ni innerHTML
// ni l'analyse de HTML, seulement createElement, createTextNode et textContent.
function fauxDocument() {
  const doc = {
    createElement: balise => ({
      balise, enfants: [], attributs: {}, ownerDocument: doc,
      append(...n) { this.enfants.push(...n) },
      replaceChildren() { this.enfants = [] },
      set textContent(t) { this.enfants = [{ texte: t }] },
      set start(v) { this.attributs.start = v }
    }),
    createTextNode: texte => ({ texte })
  }
  return doc
}
// Sérialise l'arbre en échappant le texte, comme le ferait le navigateur.
function serialiser(n) {
  if ("texte" in n) return n.texte.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  const attrs = Object.entries(n.attributs).map(([k, v]) => ` ${k}="${v}"`).join("")
  return `<${n.balise}${attrs}>${n.enfants.map(serialiser).join("")}</${n.balise}>`
}
function rendre(markdown) {
  const conteneur = fauxDocument().createElement("div")
  afficherMarkdown(conteneur, markdown)
  return conteneur.enfants.map(serialiser).join("")
}

test("texte simple : un paragraphe", () => {
  assert.equal(rendre("Le lien expire après 30 minutes."), "<p>Le lien expire après 30 minutes.</p>")
})

test("gras, italique et code en ligne", () => {
  assert.equal(
    rendre("Valable **30 minutes**, voir *AUTH-01* et `Ce lien`."),
    "<p>Valable <strong>30 minutes</strong>, voir <em>AUTH-01</em> et <code>Ce lien</code>.</p>"
  )
})

test("italique dans du gras", () => {
  assert.equal(rendre("**très *important***"), "<p><strong>très <em>important</em></strong></p>")
})

test("un astérisque isolé reste du texte", () => {
  assert.equal(rendre("5 * 3 = 15"), "<p>5 * 3 = 15</p>")
  assert.equal(rendre("**non fermé"), "<p>**non fermé</p>")
})

test("paragraphes séparés par une ligne vide, sauts de ligne conservés", () => {
  assert.equal(rendre("Ligne 1  \nLigne 2\n\nParagraphe 2"), "<p>Ligne 1<br></br>Ligne 2</p><p>Paragraphe 2</p>")
})

test("listes à puces et numérotées", () => {
  assert.equal(rendre("- un\n- deux"), "<ul><li>un</li><li>deux</li></ul>")
  assert.equal(rendre("1. un\n2. deux"), "<ol><li>un</li><li>deux</li></ol>")
  assert.equal(rendre("3. trois\n4. quatre"), '<ol start="3"><li>trois</li><li>quatre</li></ol>')
})

test("réponse réelle du jour 2 (prompt A, question sur le lien)", () => {
  const reponse = "Votre lien est expiré.  \nPour continuer :\n\n1. Rendez‑vous sur la page de connexion.  \n2. Cliquez sur **« Mot de passe oublié ? »**."
  assert.equal(
    rendre(reponse),
    "<p>Votre lien est expiré.<br></br>Pour continuer :</p>"
    + "<ol><li>Rendez‑vous sur la page de connexion.</li><li>Cliquez sur <strong>« Mot de passe oublié ? »</strong>.</li></ol>"
  )
})

test("titres décalés sous le h2 « Réponse », séparateur, citation, bloc de code", () => {
  assert.equal(rendre("# Titre\n## Sous-titre"), "<h3>Titre</h3><h4>Sous-titre</h4>")
  assert.equal(rendre("avant\n\n---\n\naprès"), "<p>avant</p><hr></hr><p>après</p>")
  assert.equal(rendre("> cité"), "<blockquote><p>cité</p></blockquote>")
  assert.equal(rendre("```\nconst a = **1**\n```"), "<pre><code>const a = **1**</code></pre>")
})

test("sécurité : le HTML écrit par le modèle reste du texte", () => {
  assert.equal(
    rendre('<script>alert("x")</script> et <img src=x onerror=alert(1)>'),
    '<p>&lt;script&gt;alert("x")&lt;/script&gt; et &lt;img src=x onerror=alert(1)&gt;</p>'
  )
  assert.equal(rendre("**<b>gras</b>**"), "<p><strong>&lt;b&gt;gras&lt;/b&gt;</strong></p>")
})

test("sécurité : les liens ne deviennent pas cliquables", () => {
  assert.equal(rendre("[cliquez](javascript:alert(1))"), "<p>[cliquez](javascript:alert(1))</p>")
})

test("l'analyse produit un arbre d'objets simples", () => {
  assert.deepEqual(analyserMarkdown("**a**"), [{ type: "paragraphe", enfants: [{ type: "gras", enfants: [{ type: "texte", texte: "a" }] }] }])
  assert.deepEqual(analyserEnLigne(""), [])
  assert.deepEqual(analyserMarkdown(undefined), [])
})
