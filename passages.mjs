// Jour 2 : les deux passages sont écrits en dur.
// Au jour 3, ils seront remplacés par corpus.json et la recherche documentaire.
export const PASSAGES = [
  {
    id: "AUTH-01",
    titre: "Durée du lien",
    version: 1,
    texte: "Un lien de réinitialisation du mot de passe expire après 30 minutes. La création d’un nouveau lien invalide le lien précédent."
  },
  {
    id: "AUTH-02",
    titre: "Lien invalide",
    version: 1,
    texte: "Si le lien a expiré ou a déjà été utilisé, demandez un nouveau lien depuis la page de connexion. Le message affiché est « Ce lien n’est plus valide »."
  }
]
