import { afficherMarkdown } from "./markdown.js"

// Un peu plus que le délai du serveur (30 s), pour recevoir son message d’erreur 504.
const DELAI_MS = 35000
const TEXTE_ATTENTE = "Recherche de la réponse en cours…"
// Au-delà de ce nombre de secondes d'attente, on affiche le temps écoulé.
const AFFICHER_DUREE_APRES_S = 5

const formulaire = document.getElementById("formulaire")
const champ = document.getElementById("question")
const choixPrompt = document.getElementById("prompt")
const bouton = document.getElementById("bouton")
const boutonNouvelle = document.getElementById("nouvelle")
const etat = document.getElementById("etat")
const annonceur = document.getElementById("annonce")
const compteur = document.getElementById("compteur")
const fil = document.getElementById("fil")
const messages = document.getElementById("messages")
const accueil = document.getElementById("accueil")

let enCours = false
let controleurCourant = null
let annule = false

// Classes de la bulle de l'assistant selon son état.
// Fond, contour et ombre sont choisis par état : deux classes concurrentes (bg-*, shadow-*) ne se combinent pas.
const BULLE = "contenu rounded-3xl rounded-tl-lg border px-4 py-3 text-sm"
const STYLES = {
  // Pendant l’attente, pas de bulle : le texte seul, la grenouille de l’avatar sautille à côté.
  attente: "contenu flex flex-wrap items-center gap-x-2.5 gap-y-2 py-2 text-sm font-medium text-slate-700",
  reponse: `${BULLE} queue-assistant joues border-sarcelle/15 bg-white shadow-autocollant prose prose-sm prose-slate max-w-none prose-p:my-1.5 prose-ul:my-1.5 prose-ol:my-1.5 prose-li:my-0.5 prose-headings:mt-3 prose-headings:mb-1.5 prose-strong:text-slate-900 prose-li:marker:text-sarcelle [&>:first-child]:mt-0 [&>:last-child]:mb-0`,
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

// Message lu par les lecteurs d'écran, invisible à l'écran. Le vider avant de le remplir
// permet de ré-annoncer deux fois le même texte.
function annoncer(texte) {
  annonceur.textContent = ""
  setTimeout(() => { annonceur.textContent = texte }, 50)
}

const SEUIL_ALERTE = 900

function majCompteur() {
  const n = champ.value.trim().length
  compteur.textContent = `${n} / 1000`
  // Rouge près de la limite : la couleur n'est pas seule, le nombre se rapproche aussi de 1000.
  compteur.classList.toggle("text-red-700", n >= SEUIL_ALERTE)
  compteur.classList.toggle("text-slate-500", n < SEUIL_ALERTE)
}

function marquerChampInvalide(invalide) {
  if (invalide) champ.setAttribute("aria-invalid", "true")
  else champ.removeAttribute("aria-invalid")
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
    sources: message.querySelector(".sources"),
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

function creer(balise, classes, texte) {
  const element = document.createElement(balise)
  element.className = classes
  if (texte !== undefined) element.textContent = texte
  return element
}

// Sous la réponse : les passages envoyés au modèle, leur score et ceux que la réponse cite.
function afficherSources(zone, passages, citations) {
  zone.replaceChildren(creer("p", "font-semibold", passages.length
    ? "Passages envoyés au modèle"
    : "Aucun passage n’a atteint le seuil de fiabilité (0,80)."))
  for (const passage of passages) {
    const bloc = creer("details", "rounded-2xl border border-sarcelle/15 bg-white px-3 py-1.5")
    const score = passage.score.toLocaleString("fr-FR", { minimumFractionDigits: 3, maximumFractionDigits: 3 })
    const cite = citations.citees.includes(passage.id) ? "Cité dans la réponse" : "Envoyé, non cité"
    bloc.append(
      creer("summary", "cursor-pointer", `${passage.id} · ${passage.titre} · score ${score} · ${cite}`),
      creer("p", "mt-1", passage.texte)
    )
    zone.append(bloc)
  }
  if (citations.inconnues.length > 0) {
    zone.append(creer("p", "font-semibold text-red-700",
      `Attention : la réponse cite des identifiants absents des passages envoyés : ${citations.inconnues.join(", ")}.`))
  }
  zone.append(creer("p", "text-slate-500", "Un score élevé ou une citation ne garantit pas que la réponse est correcte."))
  zone.hidden = false
}

// Bulle d'attente : le texte (mis à jour pendant l'attente) et un bouton pour renoncer.
function afficherAttente(bulle) {
  bulle.contenu.className = STYLES.attente
  const texte = document.createElement("span")
  texte.textContent = TEXTE_ATTENTE
  const annulerBouton = document.createElement("button")
  annulerBouton.type = "button"
  annulerBouton.className = "puce enfoncable text-sarcelle hover:bg-sarcelle-pale"
  annulerBouton.textContent = "Annuler"
  annulerBouton.title = "Annuler (Échap)"
  annulerBouton.addEventListener("click", annuler)
  bulle.contenu.replaceChildren(texte, annulerBouton)
  return texte
}

function annuler() {
  if (!enCours) return
  annule = true
  controleurCourant?.abort()
}

// Pendant l'envoi, le bouton le dit aussi en toutes lettres (le texte est caché sur petit écran).
function majBouton(chargement) {
  bouton.disabled = chargement
  bouton.setAttribute("aria-label", chargement ? "Envoi en cours" : "Envoyer")
  bouton.querySelector("span").textContent = chargement ? "Envoi…" : "Envoyer"
}

// Un bouton désactivé ou masqué fait perdre le focus au clavier : on le replace
// sur « Réessayer » après une erreur, sinon dans le champ de saisie.
function rendreFocus(bulle) {
  const actif = document.activeElement
  if (actif && actif !== document.body && actif !== bouton) return
  if (!bulle.reessayer.hidden) bulle.reessayer.focus()
  else champ.focus()
}

function messageReseau() {
  return navigator.onLine === false
    ? "Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez."
    : "Impossible de joindre le serveur."
}

// Envoie la question et remplit la bulle de l'assistant (aussi utilisé par « Réessayer »).
async function demander(question, nomPrompt, bulle) {
  enCours = true
  annule = false
  etat.textContent = ""
  majBouton(true)
  boutonNouvelle.disabled = true
  // Les lecteurs d'écran n'annoncent le contenu de la zone qu'une fois la réponse complète.
  messages.setAttribute("aria-busy", "true")
  // Pendant l'attente, la grenouille de l'avatar sautille à côté du texte.
  bulle.avatar.classList.add(SAUTILLE)
  const texteAttente = afficherAttente(bulle)
  bulle.heure.textContent = heure()
  bulle.details.textContent = ""
  bulle.sources.hidden = true
  bulle.copier.hidden = true
  bulle.reessayer.hidden = true
  annoncer(TEXTE_ATTENTE)
  defiler()

  const debut = Date.now()
  const chrono = setInterval(() => {
    const secondes = Math.round((Date.now() - debut) / 1000)
    if (secondes >= AFFICHER_DUREE_APRES_S) texteAttente.textContent = `${TEXTE_ATTENTE} ${secondes} s`
  }, 1000)

  controleurCourant = new AbortController()
  const minuteur = setTimeout(() => controleurCourant.abort(), DELAI_MS)

  try {
    const res = await fetch("/api/question", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, prompt: nomPrompt }),
      signal: controleurCourant.signal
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
    afficherSources(bulle.sources, donnees.passages, donnees.citations)

    const tokens = typeof donnees.tokens === "object" ? `${donnees.tokens.total} tokens` : "tokens non disponibles"
    const versionCorpus = donnees.index?.versionCorpus
      ? ` · Version corpus ${donnees.index.versionCorpus}`
      : ""
    bulle.details.textContent = `Prompt ${donnees.prompt} · ${donnees.modele} · ${donnees.duree_ms} ms · ${tokens}${versionCorpus}`
      + (donnees.simulee ? " · RÉPONSE SIMULÉE" : "")
    bulle.copier.hidden = false
    bulle.copier.onclick = async () => {
      try {
        await navigator.clipboard.writeText(donnees.reponse)
      } catch {
        // Le presse-papiers est refusé hors d'une page sécurisée ou sans autorisation.
        etat.textContent = "Copie impossible depuis cette page."
        setTimeout(() => { if (etat.textContent === "Copie impossible depuis cette page.") etat.textContent = "" }, 4000)
        return
      }
      annoncer("Réponse copiée.")
      // L’étoile se remplit en corail pendant un instant : la réponse est copiée.
      const etoile = bulle.copier.querySelector("svg")
      bulle.copier.title = "Copié"
      bulle.copier.classList.add("text-corail")
      etoile.setAttribute("fill", "currentColor")
      setTimeout(() => {
        bulle.copier.title = "Copier la réponse"
        bulle.copier.classList.remove("text-corail")
        etoile.setAttribute("fill", "none")
      }, 1500)
    }
  } catch (err) {
    let texte = messageReseau()
    if (err.name === "AbortError") {
      texte = annule ? "Question annulée." : `Pas de réponse après ${DELAI_MS / 1000} secondes.`
    }
    afficherErreur(bulle, texte, true)
  } finally {
    clearInterval(chrono)
    clearTimeout(minuteur)
    controleurCourant = null
    bulle.avatar.classList.remove(SAUTILLE)
    enCours = false
    majBouton(false)
    boutonNouvelle.disabled = false
    messages.removeAttribute("aria-busy")
    defiler()
    rendreFocus(bulle)
  }
}

function envoyer() {
  if (enCours) {
    etat.textContent = "Une réponse est déjà en cours. Patientez ou annulez-la (Échap)."
    return
  }
  const question = champ.value.trim()
  if (!question) {
    etat.textContent = "Écrivez une question avant d’envoyer."
    marquerChampInvalide(true)
    champ.focus()
    return
  }
  etat.textContent = ""
  marquerChampInvalide(false)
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

// Échap renonce à la réponse en cours, d'où que soit le focus.
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && enCours) {
    event.preventDefault()
    annuler()
  }
})

champ.addEventListener("input", () => {
  majCompteur()
  // L'erreur « question vide » n'a plus lieu d'être dès qu'on écrit.
  if (champ.hasAttribute("aria-invalid")) {
    marquerChampInvalide(false)
    etat.textContent = ""
  }
})

boutonNouvelle.addEventListener("click", () => {
  if (enCours) return
  messages.replaceChildren(accueil)
  accueil.hidden = false
  etat.textContent = ""
  marquerChampInvalide(false)
  champ.focus()
})
