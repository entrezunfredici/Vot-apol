"""Tests ALG-15 : exemples et cas limites de la fiche, table de corrections, export par texte."""

import json
import sqlite3
import zipfile
from pathlib import Path

import pytest

from etl.algos.alg15_rattachement_texte import (
    ErreurCorrectionsTextes,
    charger_corrections_textes,
    corrections_sans_effet,
    identifiant_texte,
    rattacher_texte,
    suggerer_rapprochements,
)
from etl.cli import main
from etl.io.db import appliquer_migrations
from etl.models import CorrectionTexte

FIXTURES = Path(__file__).parents[1] / "fixtures"
TABLE = Path(__file__).parents[2] / "corrections_textes.json"

CULTURES = (
    "Proposition de loi visant à améliorer le traitement des maladies affectant les cultures "
    "végétales à l'aide d'aéronefs télépilotés"
)


def _correction(source: str, retenu: str) -> CorrectionTexte:
    return CorrectionTexte(source, retenu, "motif", "2026-11-29", "test")


@pytest.mark.parametrize(
    ("titre", "attendu"),
    [
        (
            (
                "l'amendement de suppression n° 1 de Mme Batho à l'article premier de la proposition "
                "de loi visant à améliorer le traitement des maladies affectant les cultures végétales "
                "à l'aide d'aéronefs télépilotés (première lecture). "
            ),
            CULTURES,
        ),
        (
            (
                "l'article unique de la proposition de résolution tendant à la création d'une "
                "commission d'enquête sur les effets psychologiques de TikTok sur les mineurs."
            ),
            (
                "Proposition de résolution tendant à la création d'une commission d'enquête sur les "
                "effets psychologiques de TikTok sur les mineurs"
            ),
        ),
        (
            (
                "La demande de suspension de séance (proposition de loi visant à limiter à deux ans le "
                "versement du RSA pour les personnes aptes à travailler) (première lecture)."
            ),
            (
                "Proposition de loi visant à limiter à deux ans le versement du RSA pour les "
                "personnes aptes à travailler"
            ),
        ),
        (
            (
                "l'ensemble de la proposition de loi, adoptée par le Sénat, relative à l'instauration "
                "d'un nombre minimum de soignants par patient hospitalisé (première lecture)."
            ),
            (
                "Proposition de loi relative à l'instauration d'un nombre minimum de soignants par "
                "patient hospitalisé"
            ),
        ),
        ("la motion de censure déposée en application de l'article 49, alinéa 2.", None),
    ],
)
def test_ALG_15_exemples_de_la_fiche(titre, attendu):
    assert rattacher_texte(titre).libelle == attendu


def test_ALG_15_les_lectures_forment_un_seul_texte():
    ids = {
        rattacher_texte(f"l'ensemble du projet de loi de finances pour 2026 ({lecture}).").texte_id
        for lecture in ("première lecture", "nouvelle lecture", "lecture définitive")
    }
    assert ids == {identifiant_texte("projet de loi de finances pour 2026")}


def test_ALG_15_apostrophes_et_espaces_ne_creent_pas_deux_textes():
    a = rattacher_texte("l'article 2 du projet de loi d’urgence agricole.")
    b = rattacher_texte("l'article 3 du projet de loi  d'urgence\xa0agricole (première lecture).")
    assert a.texte_id == b.texte_id


def test_ALG_15_parenthese_inconnue_conservee_et_signalee():
    r = rattacher_texte("l'ensemble du projet de loi de finances (lettre rectificative).")
    assert r.libelle == "Projet de loi de finances (lettre rectificative)"
    assert r.avertissements == ("parenthese_inconnue (lettre rectificative)",)


def test_ALG_15_deux_occurrences_la_premiere_et_un_signalement():
    r = rattacher_texte("le projet de loi A modifiant la proposition de loi B.")
    assert r.libelle == "Projet de loi A modifiant la proposition de loi B"
    assert "plusieurs_textes_dans_le_titre" in r.avertissements


def test_ALG_15_correction_manuelle_reunit_deux_libelles():
    corrections = charger_corrections_textes(TABLE)
    fautif = rattacher_texte(
        "l'article 1 du projet de loi de finances de fin des gestion pour 2024.", corrections
    )
    juste = rattacher_texte(
        "l'article 1 du projet de loi de finances de fin de gestion pour 2024.", corrections
    )
    assert fautif.texte_id == juste.texte_id
    assert fautif.libelle == juste.libelle


def test_ALG_15_correction_sans_effet_signalee():
    c = [_correction("projet de loi disparu", "projet de loi retenu")]
    assert corrections_sans_effet(["l'article 1 du projet de loi A."], c) == [
        "projet de loi disparu"
    ]
    assert corrections_sans_effet(["l'article 1 du projet de loi disparu."], c) == []


def test_ALG_15_jamais_de_suggestion_entre_deux_annees():
    assert (
        suggerer_rapprochements(
            ["projet de loi de finances pour 2025", "projet de loi de finances pour 2026"]
        )
        == []
    )
    proches = [
        "projet de loi de finances de fin de gestion pour 2024",
        "projet de loi de finances de fin des gestion pour 2024",
    ]
    assert suggerer_rapprochements(proches) == [tuple(proches)]


@pytest.mark.parametrize(
    ("contenu", "motif"),
    [
        ("{", "illisible"),
        ("{}", "liste"),
        ('[{"libelle_source": "a"}]', "champs attendus"),
        ([("a", "b"), ("A", "c")], "double"),
        ([("a", "b"), ("b", "c")], "chaîne"),
    ],
)
def test_ALG_15_table_illisible_ou_incoherente_refusee(tmp_path, contenu, motif):
    if isinstance(contenu, list):
        contenu = json.dumps(
            [
                {
                    "libelle_source": s, "libelle_retenu": r, "motif": "m",
                    "valide_le": "2026-11-29", "valide_par": "test",
                }
                for s, r in contenu
            ]
        )  # fmt: skip
    chemin = tmp_path / "t.json"
    chemin.write_text(contenu, encoding="utf-8")
    with pytest.raises(ErreurCorrectionsTextes, match=motif):
        charger_corrections_textes(chemin)


def test_ALG_15_export_par_texte(tmp_path):
    archive = tmp_path / "Scrutins.json.zip"
    with zipfile.ZipFile(archive, "w") as z:
        for n in (1, 2, 3, 489, 1017, 1302):
            z.write(FIXTURES / f"VTANR5L17V{n}.json", f"json/VTANR5L17V{n}.json")
    db = tmp_path / "v.db"
    conn = sqlite3.connect(db)
    appliquer_migrations(conn)
    conn.close()
    main(["import", "--zip", str(archive), "--db", str(db), "--journal-dir", str(tmp_path / "j")])
    out = tmp_path / "out"
    assert main(["export", "--db", str(db), "--out", str(out)]) == 0

    def lire(chemin):
        return json.loads((out / chemin).read_text(encoding="utf-8"))

    lignes = [
        ligne
        for f in lire("scrutins-index.json")["fragments"]
        for ligne in lire(f["fichier"])["scrutins"]
    ]
    textes = lire("textes.json")["textes"]
    # invariant : scrutins rattachés + hors texte = tous les scrutins
    hors = sum(ligne["texte_id"] is None for ligne in lignes)
    assert sum(t["nombre_scrutins"] for t in textes) + hors == len(lignes) == 6
    dates = [t["derniere_date"] for t in textes]
    assert dates == sorted(dates, reverse=True)
    for t in textes:
        detail = lire(f"textes/{t['id']}.json")
        attendus = [ligne["id"] for ligne in lignes if ligne["texte_id"] == t["id"]]
        assert sorted(detail["scrutins"]) == sorted(attendus)
        assert detail["libelle"] == t["libelle"]
        assert all(g["nb_scrutins"] <= t["nombre_scrutins"] for g in detail["groupes"])
