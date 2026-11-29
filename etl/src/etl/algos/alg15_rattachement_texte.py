"""ALG-15 : Rattachement d'un scrutin à un texte de loi.

Spécification : docs/algorithmes/ALG-15-rattachement-texte.md (statut « Validé », version 3).
Fonctions pures, hors lecture de la table de corrections. Le libellé est recopié du titre officiel :
aucun thème, aucune reformulation, aucun rapprochement automatique par ressemblance.
Chaque bloc de code est précédé de « # ALG-15.k : <résumé> ».
"""

import hashlib
import json
import re
import unicodedata
from collections.abc import Iterable
from difflib import SequenceMatcher
from pathlib import Path

from ..models import CorrectionTexte, Rattachement

# CHOIX: version publiée dans textes.json ; à incrémenter à chaque changement de règle
VERSION_REGLES_TEXTES = "alg15-v1"
SEUIL_SUGGESTION = 0.93  # ressemblance à partir de laquelle une paire est proposée à la relecture

_TEXTE = re.compile(r"\b(?:projet|proposition) de (?:loi|résolution)\b", re.IGNORECASE)
_PARENTHESE_FINALE = re.compile(r"\(([^()]*)\)$")
_PARENTHESES_CONNUES = frozenset(
    {
        "première lecture", "deuxième lecture", "nouvelle lecture", "lecture définitive",
        "texte de la commission mixte paritaire", "seconde délibération",
        "article 34-1 de la constitution", "art. 34-1 de la constitution",
    }
)  # fmt: skip
_MENTION_NAVETTE = re.compile(
    r", (?:adoptée?|modifiée?) par (?:le sénat|l'assemblée nationale),", re.IGNORECASE
)
_ESPACES = re.compile(r"\s+")


class ErreurCorrectionsTextes(Exception):
    """Table de corrections illisible ou mal formée : arrêt (jamais « aucune correction »)."""


def charger_corrections_textes(chemin: Path | str) -> list[CorrectionTexte]:
    """Lit la table ; refuse un fichier mal formé, un doublon et une chaîne de corrections."""
    try:
        brut = json.loads(Path(chemin).read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        raise ErreurCorrectionsTextes(f"fichier illisible : {exc}") from exc
    if not isinstance(brut, list):
        raise ErreurCorrectionsTextes("la racine doit être une liste")
    champs = {"libelle_source", "libelle_retenu", "motif", "valide_le", "valide_par"}
    corrections, sources = [], set()
    for i, e in enumerate(brut):
        if not isinstance(e, dict) or set(e) != champs:
            raise ErreurCorrectionsTextes(f"entrée {i} : champs attendus {sorted(champs)}")
        if not all(isinstance(e[c], str) and e[c].strip() for c in champs):
            raise ErreurCorrectionsTextes(f"entrée {i} : tous les champs sont des textes non vides")
        source = e["libelle_source"].lower()
        if source in sources:
            raise ErreurCorrectionsTextes(f"entrée {i} : libellé source en double")
        sources.add(source)
        corrections.append(CorrectionTexte(**e))
    if any(c.libelle_retenu.lower() in sources for c in corrections):
        raise ErreurCorrectionsTextes("chaîne de corrections : un libellé retenu est aussi corrigé")
    return corrections


def identifiant_texte(cle: str) -> str:
    """ALG-15.7 : « t » suivi des 12 premiers caractères du SHA-256 de la clé."""
    return "t" + hashlib.sha256(cle.encode("utf-8")).hexdigest()[:12]


def rattacher_texte(titre: str, corrections: Iterable[CorrectionTexte] = ()) -> Rattachement:
    """Texte nommé dans un titre officiel, ou « hors texte » (tout nul)."""
    avertissements: list[str] = []

    # ALG-15.1 : NFC, apostrophe droite, espaces (insécables compris) réduits
    t = unicodedata.normalize("NFC", titre).replace("’", "'").replace("‘", "'")
    t = _ESPACES.sub(" ", t).strip()

    # ALG-15.2 : pas de texte nommé : on ne devine pas ; plusieurs occurrences : signalé
    occurrences = list(_TEXTE.finditer(t))
    if not occurrences:
        return Rattachement(None, None, None)
    if len(occurrences) > 1:
        avertissements.append("plusieurs_textes_dans_le_titre")

    # ALG-15.3 : ce qui précède désigne l'objet du vote (amendement, article, motion)
    r = t[occurrences[0].start() :]

    # ALG-15.4 : ponctuation, parenthèses connues et « ) » orpheline ; une inconnue est conservée
    while True:
        r = r.rstrip(" .,;")
        finale = _PARENTHESE_FINALE.search(r)
        if finale and finale[1].strip().lower() in _PARENTHESES_CONNUES:
            r = r[: finale.start()]
        elif r.endswith(")") and r.count(")") > r.count("("):
            r = r[:-1]
        else:
            break
    inconnue = _PARENTHESE_FINALE.search(r)
    if inconnue:
        avertissements.append(f"parenthese_inconnue ({inconnue[1]})")

    # ALG-15.5 : « , adoptée par le Sénat, » est une étape de la navette, pas un autre texte
    r = _MENTION_NAVETTE.sub("", r)

    # ALG-15.6 : correction manuelle, comparaison exacte en minuscules
    for c in corrections:
        if c.libelle_source.lower() == r.lower():
            r = c.libelle_retenu
            break

    # ALG-15.7 : clé et identifiant stables
    cle = r.lower()
    # ALG-15.8 : libellé affiché, première lettre en majuscule (celui du premier scrutin est retenu)
    return Rattachement(r[0].upper() + r[1:], cle, identifiant_texte(cle), tuple(avertissements))


def corrections_sans_effet(
    titres: Iterable[str], corrections: Iterable[CorrectionTexte]
) -> list[str]:
    """Libellés sources qu'aucun titre ne produit plus : signalés, jamais bloquants."""
    corrections = list(corrections)
    if not corrections:
        return []
    obtenues = {rattacher_texte(t).cle for t in titres}
    return [c.libelle_source for c in corrections if c.libelle_source.lower() not in obtenues]


def suggerer_rapprochements(cles: Iterable[str]) -> list[tuple[str, str]]:
    """Paires très proches aux mêmes nombres, à relire par une personne : jamais appliquées."""
    triees = sorted(cles)
    nombres = {c: re.findall(r"\d+", c) for c in triees}
    paires = []
    for i, a in enumerate(triees):
        comparateur = SequenceMatcher(None, autojunk=False)
        comparateur.set_seq2(a)
        for b in triees[i + 1 :]:
            if nombres[a] != nombres[b]:
                continue
            comparateur.set_seq1(b)
            if (
                comparateur.real_quick_ratio() > SEUIL_SUGGESTION
                and comparateur.quick_ratio() > SEUIL_SUGGESTION
                and comparateur.ratio() > SEUIL_SUGGESTION
            ):
                paires.append((a, b))
    return paires
