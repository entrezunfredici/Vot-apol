"""ALG-16 : Thèmes des textes (Sénat, puis commission, puis champ de l'Assemblée, puis « Autres »).

Spécification : docs/algorithmes/ALG-16-theme-texte.md (statut « Validé », version 5).
Fonctions pures, hors lecture du fichier des thèmes manuels. Aucun classement par mots-clés ni par
ressemblance. Chaque bloc de code est précédé de « # ALG-16.k : <résumé> ».
"""

import csv
import io
import json
import re
import unicodedata
from collections.abc import Iterable, Iterator
from pathlib import Path
from typing import Any

from ..models import (
    CorrectionTexte,
    EntreeAcceptee,
    IndexDossiers,
    ThemesManuels,
    ThemesSenat,
    ThemeTexte,
)
from .alg15_rattachement_texte import rattacher_texte

AUTRES = "autres"
# liste fermée : commissions permanentes, libellés abrégés du référentiel AMO30
COMMISSIONS = {
    "PO59047": "Affaires étrangères",
    "PO419610": "Affaires économiques",
    "PO419604": "Affaires culturelles et éducation",
    "PO420120": "Affaires sociales",
    "PO59046": "Défense",
    "PO419865": "Développement durable",
    "PO59048": "Finances",
    "PO59051": "Lois",
}
# liste fermée des thèmes du Sénat : trois libellés contiennent le séparateur « , »
THEMES_SENAT = (
    "Affaires étrangères et coopération", "Agriculture et pêche", "Aménagement du territoire",
    "Anciens combattants", "Budget", "Collectivités territoriales", "Culture", "Défense",
    "Économie et finances, fiscalité", "Éducation", "Énergie", "Entreprises", "Environnement",
    "Famille", "Fonction publique", "Justice", "Logement et urbanisme", "Outre-mer",
    "PME, commerce et artisanat", "Police et sécurité", "Pouvoirs publics et Constitution",
    "Questions sociales et santé", "Recherche, sciences et techniques", "Sécurité sociale",
    "Société", "Sports", "Traités et conventions", "Transports", "Travail", "Union européenne",
)  # fmt: skip
_COLONNES = {"Titre", "URL du dossier", "Thèmes"}
_ID_MANUEL = re.compile(r"m-[a-z0-9]+(?:-[a-z0-9]+)*")


class ErreurThemes(Exception):
    """Fichier des thèmes manuels illisible ou mal formé : arrêt (code 2)."""


class ErreurSenat(Exception):
    """Fichier du Sénat inexploitable : la synchronisation est bloquée."""


def identifiant_theme(libelle: str) -> str:
    """Libellé sans accents, en minuscules, mots reliés par des tirets."""
    brut = unicodedata.normalize("NFKD", libelle).encode("ascii", "ignore").decode().lower()
    return "-".join(re.findall(r"[a-z0-9]+", brut))


def _officiels() -> dict[str, str]:
    """Thèmes des listes fermées (Sénat, commissions) : identifiant -> libellé."""
    return {identifiant_theme(lib): lib for lib in (*THEMES_SENAT, *COMMISSIONS.values())}


def charger_themes_manuels(chemin: Path | str) -> ThemesManuels:
    """Lit le fichier ; refuse un thème non déclaré, un doublon ou un champ manquant."""
    try:
        brut = json.loads(Path(chemin).read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        raise ErreurThemes(f"fichier illisible : {exc}") from exc

    def texte(v: Any) -> bool:
        return isinstance(v, str) and bool(v.strip())

    if not (
        isinstance(brut, dict)
        and set(brut) == {"themes", "attributions"}
        and all(isinstance(v, list) for v in brut.values())
    ):
        raise ErreurThemes("la racine contient les listes « themes » et « attributions »")
    themes: dict[str, str] = {}
    for t in brut["themes"]:
        if not (isinstance(t, dict) and set(t) == {"id", "libelle"} and all(map(texte, t.values()))):
            raise ErreurThemes(f"thème mal formé : {t!r}")
        if not _ID_MANUEL.fullmatch(t["id"]) or t["id"] in themes:
            raise ErreurThemes(f"identifiant de thème invalide ou en double : {t['id']}")
        if identifiant_theme(t["libelle"]) in _officiels():
            raise ErreurThemes(f"thème déjà existant : {t['libelle']}")
        themes[t["id"]] = t["libelle"]
    attributions: dict[str, list[tuple[str, str]]] = {}
    champs = {"texte_id", "themes", "motif", "valide_le", "valide_par"}
    for a in brut["attributions"]:
        if not (
            isinstance(a, dict)
            and set(a) == champs
            and all(texte(a[c]) for c in champs - {"themes"})
            and isinstance(a["themes"], list)
            and a["themes"]
        ):
            raise ErreurThemes(f"attribution mal formée : {a!r}")
        if a["texte_id"] in attributions:
            raise ErreurThemes(f"texte attribué deux fois : {a['texte_id']}")
        inconnus = [i for i in a["themes"] if i not in themes and i not in _officiels()]
        if inconnus:
            raise ErreurThemes(f"thèmes inconnus : {inconnus}")
        attributions[a["texte_id"]] = [(i, a["motif"]) for i in sorted(set(a["themes"]))]
    return ThemesManuels(themes, attributions)


def _page(url: str) -> str:
    """Nom de la page d'un dossier du Sénat, commun aux deux sources (« pjl25-123 »)."""
    return url.strip().rstrip("/").rsplit("/", 1)[-1].removesuffix(".html").lower()


def _decouper(champ: str) -> tuple[list[str], list[str]]:
    """ALG-16.1 : libellés connus d'un champ `Thèmes`, et restes non reconnus."""
    reste = champ
    trouves = []
    for libelle in sorted(THEMES_SENAT, key=len, reverse=True):
        motif = rf"(?<![^,])\s*{re.escape(libelle)}\s*(?![^,])"
        reste, n = re.subn(motif, "", reste)
        if n:
            trouves.append(libelle)
    return sorted(trouves), [r.strip() for r in reste.split(",") if r.strip()]


def lire_themes_senat(octets: bytes, corrections: Iterable[CorrectionTexte] = ()) -> ThemesSenat:
    """ALG-16.1 : thèmes par page de dossier et par titre."""
    corrections = list(corrections)
    lecteur = csv.DictReader(io.StringIO(octets.decode("cp1252", "replace"), newline=""), delimiter=";")
    if not _COLONNES <= set(lecteur.fieldnames or ()):
        raise ErreurSenat(f"colonnes attendues absentes : {sorted(_COLONNES)}")
    par_page: dict[str, set[str]] = {}
    par_titre: dict[str, set[str]] = {}
    non_reconnus: set[str] = set()
    for ligne in lecteur:
        themes, restes = _decouper(ligne["Thèmes"] or "")
        non_reconnus.update(restes)
        if not themes:
            continue
        if ligne["URL du dossier"]:
            par_page.setdefault(_page(ligne["URL du dossier"]), set()).update(themes)
        cle = rattacher_texte(ligne["Titre"] or "", corrections).cle
        if cle:
            par_titre.setdefault(cle, set()).update(themes)
    if not par_page:
        raise ErreurSenat("aucun thème lu")
    return ThemesSenat(
        {k: sorted(v) for k, v in sorted(par_page.items())},
        {k: sorted(v) for k, v in sorted(par_titre.items())},
        sorted(non_reconnus),
    )


def _noeuds(v: Any) -> Iterator[dict]:
    if isinstance(v, dict):
        yield v
        for w in v.values():
            yield from _noeuds(w)
    elif isinstance(v, list):
        for w in v:
            yield from _noeuds(w)


def indexer_dossiers(
    entrees: Iterable[EntreeAcceptee], corrections: Iterable[CorrectionTexte] = ()
) -> IndexDossiers:
    """ALG-16.2 : commissions, thèmes, pages du Sénat et titres, d'après les entrées d'ALG-01."""
    corrections = list(corrections)
    commissions: dict[str, set[str]] = {}
    themes: dict[str, set[str]] = {}
    titres: dict[str, set[str]] = {}
    pages: dict[str, str] = {}
    for entree in entrees:
        racine, doc = next(iter(entree.document_json.items()))
        if racine == "dossierParlementaire":
            dossier = doc["uid"]
            chemin = (doc.get("titreDossier") or {}).get("senatChemin")
            if isinstance(chemin, str) and chemin.strip():
                pages[dossier] = _page(chemin)
            for n in _noeuds(doc.get("actesLegislatifs")):
                organe = n.get("organeRef")
                if "COM-FOND-SAISIE" in str(n.get("codeActe", "")) and organe in COMMISSIONS:
                    commissions.setdefault(dossier, set()).add(organe)
        else:
            dossier = doc.get("dossierRef")
            if not isinstance(dossier, str):
                continue
            for titre in (doc.get("titres") or {}).values():
                if isinstance(titre, str):
                    cle = rattacher_texte(titre, corrections).cle
                    if cle:
                        titres.setdefault(cle, set()).add(dossier)
        for n in _noeuds(doc.get("indexation")):
            libelle = n.get("libelleTheme")
            if isinstance(libelle, str) and libelle.strip():
                themes.setdefault(dossier, set()).add(libelle.strip())

    def trie(d: dict[str, set[str]]) -> dict[str, list[str]]:
        return {k: sorted(v) for k, v in sorted(d.items())}

    return IndexDossiers(trie(commissions), trie(themes), dict(sorted(pages.items())), trie(titres))


def _senat(cle: str, groupes: tuple[list[str], list[str]], index: IndexDossiers, senat: ThemesSenat) -> set[str]:
    """ALG-16.4 : page des dossiers cités, sinon des dossiers trouvés, sinon titre égal."""
    for dossiers in groupes:
        trouves = {t for d in dossiers for t in senat.par_page.get(index.pages_senat.get(d, ""), [])}
        if trouves:
            return trouves
    return set(senat.par_titre.get(cle, []))


def themes_du_texte(
    cle: str,
    texte_id: str,
    dossiers_cites: Iterable[str],
    index: IndexDossiers,
    senat: ThemesSenat,
    manuels: ThemesManuels,
) -> tuple[list[ThemeTexte], str | None]:
    """Thèmes d'un texte et, le cas échéant, un signalement à relire."""
    signalement = None
    # ALG-16.3 : dossiers cités par les scrutins, puis dossiers au titre exactement égal
    cites = sorted(set(dossiers_cites))
    par_titre = index.titres.get(cle, [])

    # ALG-16.4 : étage 1, le Sénat
    origine = "senat"
    libelles = _senat(cle, (cites, par_titre), index, senat)

    # ALG-16.5 : étage 2, la commission saisie au fond
    if not libelles:
        origine = "commission"
        codes = {c for d in cites for c in index.commissions.get(d, [])}
        if not codes:
            ensembles = {tuple(index.commissions[d]) for d in par_titre if d in index.commissions}
            if len(ensembles) > 1:
                signalement = f"theme_ambigu : « {cle} »"
            elif ensembles:
                codes = set(next(iter(ensembles)))
        libelles = {COMMISSIONS[c] for c in codes}

    # ALG-16.6 : étage 3, le champ thème de l'Assemblée
    if not libelles:
        origine = "assemblee"
        for dossiers in (cites, par_titre):
            libelles = {t for d in dossiers for t in index.themes_assemblee.get(d, [])}
            if libelles:
                break

    themes = {
        identifiant_theme(lib): ThemeTexte(identifiant_theme(lib), lib, origine) for lib in libelles
    }
    # ALG-16.7 : ajouts manuels ; un thème déjà officiel pour ce texte reste officiel
    for tid, motif in manuels.attributions.get(texte_id, []):
        libelle = manuels.themes.get(tid) or _officiels()[tid]
        themes.setdefault(tid, ThemeTexte(tid, libelle, "manuel", motif))

    # ALG-16.8 : aucun thème : « Autres » ; ALG-16.9 : tri par identifiant
    if not themes:
        return [ThemeTexte(AUTRES, "Autres", "defaut")], signalement
    return [themes[i] for i in sorted(themes)], signalement


def liste_themes(utilises: dict[str, str], manuels: ThemesManuels) -> list[dict]:
    """Thèmes proposés au filtre, par ordre alphabétique, « Autres » toujours présent en dernier."""
    tous = {**utilises, **manuels.themes}
    tous.pop(AUTRES, None)

    def ordre(paire: tuple[str, str]) -> tuple[str, str]:
        return identifiant_theme(paire[1]), paire[0]  # « Économie » se range à E

    liste = [{"id": i, "libelle": lib} for i, lib in sorted(tous.items(), key=ordre)]
    return [*liste, {"id": AUTRES, "libelle": "Autres"}]
