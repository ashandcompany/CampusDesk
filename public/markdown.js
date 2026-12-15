// Affichage du Markdown renvoyé par le modèle, sans jamais interpréter de HTML.
//
// 1. analyserMarkdown(texte) découpe le texte en un arbre d'objets simples
//    ({ type: "paragraphe", enfants: [...] }, { type: "gras", ... }, etc.).
//    Cette étape ne touche pas au DOM : elle est testée dans Node (tests/markdown.test.mjs).
// 2. afficherMarkdown(conteneur, texte) crée les éléments un par un avec
//    document.createElement et y place le texte avec textContent / createTextNode.
//    Aucun innerHTML : une balise <script> écrite par le modèle s'affiche comme du texte.
//
// Sous-ensemble géré : paragraphes, sauts de ligne, titres, listes (à puces et
// numérotées, sans imbrication), citations, blocs de code, séparateurs,
// gras, italique et code en ligne. Le reste (tableaux, liens, images) reste du texte brut :
// les liens ne sont volontairement pas rendus cliquables.

// ---------- Analyse des blocs ----------

const FENCE = /^\s*```/
const TITRE = /^\s*(#{1,6})\s+(.*)$/
const SEPARATEUR = /^\s*(\*\s*\*\s*\*|-\s*-\s*-|_\s*_\s*_)[\s*_-]*$/
const PUCE = /^\s*[-*+•]\s+(.*)$/
const NUMERO = /^\s*(\d+)[.)]\s+(.*)$/
const CITATION = /^\s*>\s?(.*)$/

function debutDeBloc(ligne) {
  return FENCE.test(ligne) || TITRE.test(ligne) || SEPARATEUR.test(ligne)
    || PUCE.test(ligne) || NUMERO.test(ligne) || CITATION.test(ligne)
}

export function analyserMarkdown(texte) {
  const lignes = String(texte ?? "").replace(/\r\n?/g, "\n").split("\n")
  const blocs = []
  let i = 0

  while (i < lignes.length) {
    const ligne = lignes[i]

    if (ligne.trim() === "") { i++; continue }

    if (FENCE.test(ligne)) {
      const contenu = []
      i++
      while (i < lignes.length && !FENCE.test(lignes[i])) contenu.push(lignes[i++])
      i++ // ligne ``` de fermeture (absente si le bloc n'est pas fermé)
      blocs.push({ type: "bloc-code", texte: contenu.join("\n") })
      continue
    }

    let m
    if ((m = ligne.match(TITRE))) {
      blocs.push({ type: "titre", niveau: m[1].length, enfants: analyserEnLigne(m[2].trim()) })
      i++
      continue
    }

    if (SEPARATEUR.test(ligne)) {
      blocs.push({ type: "separateur" })
      i++
      continue
    }

    if (PUCE.test(ligne) || NUMERO.test(ligne)) {
      const ordonnee = !PUCE.test(ligne)
      const motif = ordonnee ? NUMERO : PUCE
      const debut = ordonnee ? Number(ligne.match(NUMERO)[1]) : 1
      const elements = []
      while (i < lignes.length && motif.test(lignes[i])) {
        const contenu = lignes[i].match(motif)
        elements.push(analyserEnLigne((ordonnee ? contenu[2] : contenu[1]).trim()))
        i++
      }
      blocs.push({ type: "liste", ordonnee, debut, elements })
      continue
    }

    if (CITATION.test(ligne)) {
      const contenu = []
      while (i < lignes.length && CITATION.test(lignes[i])) contenu.push(lignes[i++].match(CITATION)[1])
      blocs.push({ type: "citation", enfants: analyserMarkdown(contenu.join("\n")) })
      continue
    }

    // Paragraphe : lignes consécutives jusqu'à une ligne vide ou un autre bloc.
    const contenu = [ligne]
    i++
    while (i < lignes.length && lignes[i].trim() !== "" && !debutDeBloc(lignes[i])) contenu.push(lignes[i++])
    blocs.push({ type: "paragraphe", enfants: analyserEnLigne(contenu.map(l => l.trim()).join("\n")) })
  }

  return blocs
}

// ---------- Analyse en ligne (gras, italique, code) ----------

const CODE_EN_LIGNE = /^`([^`]+)`/
// (?!\*) : dans « **très *important*** », le gras se ferme sur les deux derniers astérisques.
const GRAS = /^(\*\*|__)(?=\S)([\s\S]*?\S)\1(?!\*)/
const ITALIQUE = /^\*(?=[^\s*])([\s\S]*?[^\s*])\*/

export function analyserEnLigne(texte) {
  const noeuds = []
  let tampon = ""
  const viderTampon = () => {
    if (tampon) noeuds.push({ type: "texte", texte: tampon })
    tampon = ""
  }

  let i = 0
  while (i < texte.length) {
    const reste = texte.slice(i)
    let m

    if (reste[0] === "\n") {
      viderTampon()
      noeuds.push({ type: "saut" })
      i++
    } else if ((m = reste.match(CODE_EN_LIGNE))) {
      viderTampon()
      noeuds.push({ type: "code", texte: m[1] })
      i += m[0].length
    } else if ((m = reste.match(GRAS))) {
      viderTampon()
      noeuds.push({ type: "gras", enfants: analyserEnLigne(m[2]) })
      i += m[0].length
    } else if ((m = reste.match(ITALIQUE))) {
      viderTampon()
      noeuds.push({ type: "italique", enfants: analyserEnLigne(m[1]) })
      i += m[0].length
    } else {
      tampon += reste[0]
      i++
    }
  }
  viderTampon()
  // Les espaces en fin de ligne (« saut de ligne Markdown ») ne servent plus.
  return noeuds.map((n, k) =>
    n.type === "texte" && noeuds[k + 1]?.type === "saut" ? { ...n, texte: n.texte.trimEnd() } : n
  )
}

// ---------- Rendu dans le DOM ----------

const BALISES = {
  paragraphe: "p", gras: "strong", italique: "em", code: "code",
  citation: "blockquote", separateur: "hr", saut: "br"
}

function creerNoeud(doc, noeud) {
  switch (noeud.type) {
    case "texte":
      return doc.createTextNode(noeud.texte)
    case "code": {
      const el = doc.createElement("code")
      el.textContent = noeud.texte
      return el
    }
    case "bloc-code": {
      const pre = doc.createElement("pre")
      const code = doc.createElement("code")
      code.textContent = noeud.texte
      pre.append(code)
      return pre
    }
    case "titre": {
      // La réponse est déjà sous le titre « Réponse » (h2) : on commence à h3.
      const el = doc.createElement(`h${Math.min(noeud.niveau + 2, 6)}`)
      ajouterEnfants(doc, el, noeud.enfants)
      return el
    }
    case "liste": {
      const el = doc.createElement(noeud.ordonnee ? "ol" : "ul")
      if (noeud.ordonnee && noeud.debut !== 1) el.start = noeud.debut
      for (const element of noeud.elements) {
        const li = doc.createElement("li")
        ajouterEnfants(doc, li, element)
        el.append(li)
      }
      return el
    }
    default: {
      const el = doc.createElement(BALISES[noeud.type])
      if (noeud.enfants) ajouterEnfants(doc, el, noeud.enfants)
      return el
    }
  }
}

function ajouterEnfants(doc, parent, noeuds) {
  for (const noeud of noeuds) parent.append(creerNoeud(doc, noeud))
}

export function afficherMarkdown(conteneur, texte) {
  conteneur.replaceChildren()
  ajouterEnfants(conteneur.ownerDocument, conteneur, analyserMarkdown(texte))
}
