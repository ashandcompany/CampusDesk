import { afficherMarkdown } from "./markdown.js"

// Un peu plus que le délai du serveur (30 s), pour recevoir son message d’erreur 504.
const DELAI_MS = 35000

const formulaire = document.getElementById("formulaire")
const champ = document.getElementById("question")
const choixPrompt = document.getElementById("prompt")
const bouton = document.getElementById("bouton")
const etat = document.getElementById("etat")
const reessayer = document.getElementById("reessayer")
const zoneReponse = document.getElementById("zone-reponse")
const reponse = document.getElementById("reponse")
const details = document.getElementById("details")
const compteur = document.getElementById("compteur")

champ.addEventListener("input", () => {
  compteur.textContent = `${champ.value.trim().length} / 1000`
})

function afficherEtat(message, estErreur = false) {
  etat.textContent = message
  etat.classList.toggle("erreur", estErreur)
}

async function envoyer() {
  const question = champ.value.trim()
  if (!question) {
    afficherEtat("Écrivez une question avant d’envoyer.", true)
    return
  }

  bouton.disabled = true
  reessayer.hidden = true
  zoneReponse.hidden = true
  afficherEtat("Recherche de la réponse en cours…")

  const controleur = new AbortController()
  const minuteur = setTimeout(() => controleur.abort(), DELAI_MS)

  try {
    const res = await fetch("/api/question", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, prompt: choixPrompt.value }),
      signal: controleur.signal
    })
    const donnees = await res.json().catch(() => ({}))

    if (!res.ok) {
      afficherEtat(donnees.erreur || `Erreur ${res.status}.`, true)
      // Une erreur 400 vient de la question elle-même : réessayer à l’identique ne sert à rien.
      reessayer.hidden = res.status === 400
      return
    }

    // Le Markdown est rendu élément par élément (createElement + textContent) :
    // le texte du modèle n’est jamais interprété comme du HTML. Voir markdown.js.
    afficherMarkdown(reponse, donnees.reponse)
    const tokens = typeof donnees.tokens === "object" ? `${donnees.tokens.total} tokens` : "tokens non disponibles"
    details.textContent = `Prompt ${donnees.prompt} · ${donnees.modele} · ${donnees.duree_ms} ms · ${tokens}`
      + (donnees.simulee ? " · RÉPONSE SIMULÉE" : "")
    zoneReponse.hidden = false
    afficherEtat("")
  } catch (err) {
    afficherEtat(
      err.name === "AbortError"
        ? `Pas de réponse après ${DELAI_MS / 1000} secondes.`
        : "Impossible de joindre le serveur.",
      true
    )
    reessayer.hidden = false
  } finally {
    clearTimeout(minuteur)
    bouton.disabled = false
  }
}

formulaire.addEventListener("submit", event => {
  event.preventDefault()
  envoyer()
})
reessayer.addEventListener("click", envoyer)
