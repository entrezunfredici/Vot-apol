"""Sitemap du site construit (scripts/generer_sitemap.py)."""

import importlib.util
import json
import xml.etree.ElementTree as ET
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[2] / "scripts" / "generer_sitemap.py"
spec = importlib.util.spec_from_file_location("generer_sitemap", SCRIPT)
S = importlib.util.module_from_spec(spec)
spec.loader.exec_module(S)

NS = "{http://www.sitemaps.org/schemas/sitemap/0.9}"


def site(tmp_path: Path, avec_textes: bool = True, robots: str = "Sitemap: https://exemple.test/sitemap.xml") -> Path:
    donnees = tmp_path / "data" / "v1"
    donnees.mkdir(parents=True)
    (tmp_path / "robots.txt").write_text(f"User-agent: *\n{robots}\n", encoding="utf-8")
    (donnees / "manifeste.json").write_text(json.dumps({"scrutins": {"VTANR5L17V2": "b", "VTANR5L17V1": "a"}}))
    (donnees / "groupes.json").write_text(json.dumps({"groupes": [{"id": "PO1"}]}))
    if avec_textes:
        (donnees / "textes.json").write_text(json.dumps({"textes": [{"id": "t0123456789ab"}]}))
    return tmp_path


def adresses(dist: Path) -> list[str]:
    return [e.text for e in ET.parse(dist / "sitemap.xml").iter(f"{NS}loc")]


def test_generer_sitemap_nominal(tmp_path):
    dist = site(tmp_path)
    assert S.main([str(dist)]) == 0
    urls = adresses(dist)
    assert len(urls) == len(S.PAGES) + 4
    assert urls[0] == "https://exemple.test/"
    assert urls[len(S.PAGES) :] == [
        "https://exemple.test/scrutins/VTANR5L17V1",
        "https://exemple.test/scrutins/VTANR5L17V2",
        "https://exemple.test/groupes/PO1",
        "https://exemple.test/textes/t0123456789ab",
    ]


def test_generer_sitemap_publication_sans_textes(tmp_path):
    dist = site(tmp_path, avec_textes=False)
    assert S.generer(dist) == len(S.PAGES) + 3


def test_generer_sitemap_refuse_robots_sans_adresse(tmp_path, capsys):
    dist = site(tmp_path, robots="Disallow:")
    assert S.main([str(dist)]) == 1
    assert not (dist / "sitemap.xml").exists()
    assert "Sitemap" in capsys.readouterr().err


def test_generer_sitemap_refuse_donnees_absentes(tmp_path):
    (tmp_path / "robots.txt").write_text("Sitemap: https://exemple.test/sitemap.xml\n", encoding="utf-8")
    assert S.main([str(tmp_path)]) == 1
