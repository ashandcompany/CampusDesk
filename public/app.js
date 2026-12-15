import { afficherMarkdown } from "./markdown.js"

// Un peu plus que le délai du serveur (30 s), pour recevoir son message d’erreur 504.
const DELAI_MS = 35000

const formulaire = document.getElementById("formulaire")
const champ = document.getElementById("question")
const choixPrompt = document.getElementById("prompt")
const bouton = document.getElementById("bouton")
const boutonNouvelle = document.getElementById("nouvelle")
const etat = document.getElementById("etat")
const compteur = document.getElementById("compteur")
const fil = document.getElementById("fil")
const messages = document.getElementById("messages")
const accueil = document.getElementById("accueil")

let enCours = false

// Classes de la bulle de l'assistant selon son état.
// Fond, contour et ombre sont choisis par état : deux classes concurrentes (bg-*, shadow-*) ne se combinent pas.
const BULLE = "contenu rounded-3xl rounded-tl-lg border px-4 py-3 text-sm"
const STYLES = {
  // Pendant l’attente, pas de bulle : le texte seul, la grenouille de l’avatar sautille à côté.
  attente: "contenu flex items-center gap-2.5 py-2 text-sm font-medium text-slate-700",
  reponse: `${BULLE} queue-assistant joues border-vert/15 bg-white shadow-autocollant prose prose-sm prose-slate max-w-none prose-p:my-1.5 prose-ul:my-1.5 prose-ol:my-1.5 prose-li:my-0.5 prose-headings:mt-3 prose-headings:mb-1.5 prose-strong:text-slate-900 prose-li:marker:text-vert [&>:first-child]:mt-0 [&>:last-child]:mb-0`,
  erreur: `${BULLE} queue-assistant border-red-200 bg-red-50 text-red-800 shadow-[2px_2px_0_rgb(185_28_28/0.2)]`
}

// Animations de l'avatar (coupées si l'utilisateur a demandé à réduire les animations).
const SAUTILLE = "motion-safe:animate-sautille"
const REBOND = "motion-safe:animate-rebond"

function faireRebondir(avatar) {
  avatar.classList.remove(REBOND)
  void avatar.offsetWidth // relance l'animation si elle a déjà eu lieu
  avatar.classList.add(REBOND)
  avatar.addEventListener("animationend", () => avatar.classList.remove(REBOND), { once: true })
}

function heure() {
  return new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
}

function cloner(idModele) {
  return document.getElementById(idModele).content.firstElementChild.cloneNode(true)
}

function defiler() {
  fil.scrollTop = fil.scrollHeight
}

function majCompteur() {
  compteur.textContent = `${champ.value.trim().length} / 1000`
}

function ajouterMessageUtilisateur(question) {
  const message = cloner("modele-utilisateur")
  // textContent : la question s'affiche telle quelle, sans être interprétée.
  message.querySelector(".texte").textContent = question
  message.querySelector(".heure").textContent = heure()
  messages.append(message)
}

function ajouterMessageAssistant() {
  const message = cloner("modele-assistant")
  messages.append(message)
  return {
    avatar: message.querySelector(".avatar"),
    contenu: message.querySelector(".contenu"),
    heure: message.querySelector(".heure"),
    details: message.querySelector(".details"),
    copier: message.querySelector(".copier"),
    reessayer: message.querySelector(".reessayer")
  }
}

function afficherErreur(bulle, texte, reessayable) {
  bulle.contenu.className = STYLES.erreur
  bulle.contenu.textContent = texte
  bulle.reessayer.hidden = !reessayable
}

// Envoie la question et remplit la bulle de l'assistant (aussi utilisé par « Réessayer »).
async function demander(question, nomPrompt, bulle) {
  enCours = true
  bouton.disabled = true
  boutonNouvelle.disabled = true
  bulle.contenu.className = STYLES.attente
  // Pendant l'attente, la grenouille de l'avatar sautille à côté du texte.
  bulle.avatar.classList.add(SAUTILLE)
  bulle.contenu.textContent = "Recherche de la réponse en cours…"
  bulle.heure.textContent = heure()
  bulle.details.textContent = ""
  bulle.copier.hidden = true
  bulle.reessayer.hidden = true
  defiler()

  const controleur = new AbortController()
  const minuteur = setTimeout(() => controleur.abort(), DELAI_MS)

  try {
    const res = await fetch("/api/question", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, prompt: nomPrompt }),
      signal: controleur.signal
    })
    const donnees = await res.json().catch(() => ({}))

    if (!res.ok) {
      // Une erreur 400 vient de la question elle-même : réessayer à l’identique ne sert à rien.
      afficherErreur(bulle, donnees.erreur || `Erreur ${res.status}.`, res.status !== 400)
      return
    }
    if (typeof donnees.reponse !== "string" || donnees.reponse.trim() === "") {
      afficherErreur(bulle, "Le modèle a renvoyé une réponse vide. Réessayez.", true)
      return
    }

    // Le Markdown est rendu élément par élément (createElement + textContent) :
    // le texte du modèle n’est jamais interprété comme du HTML. Voir markdown.js.
    bulle.contenu.className = STYLES.reponse
    afficherMarkdown(bulle.contenu, donnees.reponse)
    bulle.avatar.classList.remove(SAUTILLE)
    faireRebondir(bulle.avatar)

    const tokens = typeof donnees.tokens === "object" ? `${donnees.tokens.total} tokens` : "tokens non disponibles"
    bulle.details.textContent = `Prompt ${donnees.prompt} · ${donnees.modele} · ${donnees.duree_ms} ms · ${tokens}`
      + (donnees.simulee ? " · RÉPONSE SIMULÉE" : "")
    bulle.copier.hidden = false
    bulle.copier.onclick = async () => {
      await navigator.clipboard.writeText(donnees.reponse)
      // L’étoile se remplit en orange pendant un instant : la réponse est copiée.
      const etoile = bulle.copier.querySelector("svg")
      bulle.copier.title = "Copié"
      bulle.copier.classList.add("text-orange")
      etoile.setAttribute("fill", "currentColor")
      setTimeout(() => {
        bulle.copier.title = "Copier la réponse"
        bulle.copier.classList.remove("text-orange")
        etoile.setAttribute("fill", "none")
      }, 1500)
    }
  } catch (err) {
    afficherErreur(
      bulle,
      err.name === "AbortError"
        ? `Pas de réponse après ${DELAI_MS / 1000} secondes.`
        : "Impossible de joindre le serveur.",
      true
    )
  } finally {
    clearTimeout(minuteur)
    bulle.avatar.classList.remove(SAUTILLE)
    enCours = false
    bouton.disabled = false
    boutonNouvelle.disabled = false
    defiler()
  }
}

function envoyer() {
  if (enCours) return
  const question = champ.value.trim()
  if (!question) {
    etat.textContent = "Écrivez une question avant d’envoyer."
    return
  }
  etat.textContent = ""
  accueil.hidden = true

  const nomPrompt = choixPrompt.value
  ajouterMessageUtilisateur(question)
  const bulle = ajouterMessageAssistant()
  bulle.reessayer.onclick = () => { if (!enCours) demander(question, nomPrompt, bulle) }

  champ.value = ""
  majCompteur()
  demander(question, nomPrompt, bulle)
}

formulaire.addEventListener("submit", event => {
  event.preventDefault()
  envoyer()
})

// Entrée envoie, Maj+Entrée va à la ligne.
champ.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault()
    envoyer()
  }
})

champ.addEventListener("input", majCompteur)

boutonNouvelle.addEventListener("click", () => {
  if (enCours) return
  messages.replaceChildren(accueil)
  accueil.hidden = false
  etat.textContent = ""
  champ.focus()
})
