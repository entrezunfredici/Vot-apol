"""ALG-16 : cascade des thèmes (Sénat, commission, champ de l'Assemblée, manuel, « Autres »)."""

import json

import pytest

from etl.algos.alg16_theme_texte import (
    ErreurSenat,
    ErreurThemes,
    charger_themes_manuels,
    indexer_dossiers,
    lire_themes_senat,
    liste_themes,
    themes_du_texte,
)
from etl.models import EntreeAcceptee, IndexDossiers, ThemesManuels, ThemesSenat

CLE = "projet de loi relatif aux essais"
VIDE = ThemesManuels()


def _index(**kw) -> IndexDossiers:
    return IndexDossiers(**kw)


def _themes(cites=("D1",), index=None, senat=None, manuels=VIDE):
    themes, signalement = themes_du_texte(
        CLE, "t1", cites, index or _index(), senat or ThemesSenat(), manuels
    )
    return [(t.id, t.origine) for t in themes], signalement


def test_ALG_16_le_senat_passe_avant_la_commission():
    index = _index(commissions={"D1": ["PO59051"]}, pages_senat={"D1": "pjl1"})
    senat = ThemesSenat(par_page={"pjl1": ["Défense", "Société"]})
    assert _themes(index=index, senat=senat)[0] == [("defense", "senat"), ("societe", "senat")]


def test_ALG_16_senat_par_titre_egal_quand_aucun_lien():
    assert _themes(cites=(), senat=ThemesSenat(par_titre={CLE: ["Sports"]}))[0] == [("sports", "senat")]


def test_ALG_16_commission_a_defaut_du_senat_puis_champ_assemblee():
    index = _index(commissions={"D1": ["PO59051"]}, themes_assemblee={"D1": ["SANTE PUBLIQUE"]})
    assert _themes(index=index)[0] == [("lois", "commission")]
    index = _index(themes_assemblee={"D1": ["SANTE PUBLIQUE"]})
    assert _themes(index=index)[0] == [("sante-publique", "assemblee")]


def test_ALG_16_titre_ambigu_signale_sans_choisir():
    index = _index(titres={CLE: ["D1", "D2"]}, commissions={"D1": ["PO59051"], "D2": ["PO59048"]})
    themes, signalement = _themes(cites=(), index=index)
    assert themes == [("autres", "defaut")]
    assert signalement and signalement.startswith("theme_ambigu")


def test_ALG_16_manuel_remplace_autres_avec_son_motif():
    manuels = ThemesManuels({"m-essai": "Essai"}, {"t1": [("m-essai", "motif publié")]})
    themes, _ = themes_du_texte(CLE, "t1", (), _index(), ThemesSenat(), manuels)
    assert [(t.id, t.origine, t.motif) for t in themes] == [("m-essai", "manuel", "motif publié")]


def test_ALG_16_manuel_dans_un_theme_existant(tmp_path):
    chemin = tmp_path / "t.json"
    attribution = {"texte_id": "t1", "themes": ["energie", "defense"], "motif": "m", "valide_le": "x", "valide_par": "x"}
    chemin.write_text(json.dumps({"themes": [], "attributions": [attribution]}), encoding="utf-8")
    manuels = charger_themes_manuels(chemin)
    senat = ThemesSenat(par_titre={CLE: ["Défense"]})
    themes, _ = themes_du_texte(CLE, "t1", (), _index(), senat, manuels)
    # le thème déjà officiel reste attribué au Sénat
    assert [(t.id, t.libelle, t.origine) for t in themes] == [
        ("defense", "Défense", "senat"),
        ("energie", "Énergie", "manuel"),
    ]


def test_ALG_16_theme_declare_en_doublon_refuse(tmp_path):
    chemin = tmp_path / "t.json"
    doublon = {"themes": [{"id": "m-energie", "libelle": "Énergie"}], "attributions": []}
    chemin.write_text(json.dumps(doublon), encoding="utf-8")
    with pytest.raises(ErreurThemes, match="déjà existant"):
        charger_themes_manuels(chemin)


def test_ALG_16_liste_alphabetique_autres_en_dernier():
    liste = liste_themes({"societe": "Société", "economie": "Économie", "autres": "Autres"}, VIDE)
    assert [t["id"] for t in liste] == ["economie", "societe", "autres"]


def _csv(*lignes: tuple[str, str, str]) -> bytes:
    corps = "".join(f'"{t}";"{u}";"{th}"\n' for t, u, th in lignes)
    return ("Titre;URL du dossier;Thèmes\n" + corps).encode("cp1252")


def test_ALG_16_csv_libelles_a_virgule_et_reste_inconnu():
    senat = lire_themes_senat(
        _csv(
            (
                "projet de loi relatif aux essais",
                "http://www.senat.fr/dossier-legislatif/pjl25-1.html",
                "Budget, Économie et finances, fiscalité, Inconnu",
            )
        )
    )
    assert senat.par_page == {"pjl25-1": ["Budget", "Économie et finances, fiscalité"]}
    assert senat.par_titre == {CLE: senat.par_page["pjl25-1"]}
    assert senat.non_reconnus == ["Inconnu"]


@pytest.mark.parametrize("octets", [b"Titre;Autre\n", _csv()])
def test_ALG_16_csv_inexploitable(octets):
    with pytest.raises(ErreurSenat):
        lire_themes_senat(octets)


def test_ALG_16_index_des_dossiers():
    dossier = {
        "uid": "D1",
        "titreDossier": {"senatChemin": "http://www.senat.fr/dossier-legislatif/PJL25-1.html"},
        "actesLegislatifs": {"acteLegislatif": [
            {"codeActe": "AN1-COM-FOND-SAISIE", "organeRef": "PO59051"},
            {"codeActe": "SN1-COM-FOND-SAISIE", "organeRef": "PO211495"},
        ]},
        "indexation": {"themes": {"theme": {"libelleTheme": "SANTE PUBLIQUE"}}},
    }  # fmt: skip
    document = {"uid": "X1", "dossierRef": "D1", "titres": {"titrePrincipal": "Projet de loi relatif aux essais"}}
    entrees = [
        EntreeAcceptee("a", 1, "", 0, {"dossierParlementaire": dossier}),
        EntreeAcceptee("b", 1, "", 0, {"document": document}),
    ]
    index = indexer_dossiers(entrees)
    assert index.commissions == {"D1": ["PO59051"]}
    assert index.pages_senat == {"D1": "pjl25-1"}
    assert index.themes_assemblee == {"D1": ["SANTE PUBLIQUE"]}
    assert index.titres == {CLE: ["D1"]}


def test_ALG_16_fichier_manuel_du_depot_valide(tmp_path):
    from etl.pipeline import THEMES_MANUELS

    charger_themes_manuels(THEMES_MANUELS)
    chemin = tmp_path / "t.json"
    attribution = {"texte_id": "t1", "themes": ["m-absent"], "motif": "x", "valide_le": "x", "valide_par": "x"}
    chemin.write_text(json.dumps({"themes": [], "attributions": [attribution]}), encoding="utf-8")
    with pytest.raises(ErreurThemes, match="inconnus"):
        charger_themes_manuels(chemin)
