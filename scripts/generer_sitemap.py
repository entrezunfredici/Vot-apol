#!/usr/bin/env python3
"""Écrit `sitemap.xml` à la racine du site construit, d'après les données qu'il va publier.

Usage : python3 scripts/generer_sitemap.py web/dist
L'adresse du site est lue dans la ligne `Sitemap:` de `robots.txt` (une seule source).
Bibliothèque standard seule ; les données ne sont que lues.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path
from urllib.parse import quote
from xml.sax.saxutils import escape

PAGES = (
    "/", "/scrutins", "/groupes", "/textes", "/comparateur", "/statistiques",
    "/methodologie", "/qualite", "/accessibilite",
)
MAX_URLS = 50_000  # limite du protocole sitemaps.org pour un fichier


class Refus(Exception):
    """Le sitemap ne peut pas être produit sans risque d'être faux ou incomplet."""


def adresse_du_site(dist: Path) -> str:
    """Racine publique du site, sans barre finale, d'après `robots.txt`."""
    for ligne in (dist / "robots.txt").read_text(encoding="utf-8").splitlines():
        cle, _, valeur = ligne.partition(":")
        url = valeur.strip()
        if cle.strip().lower() == "sitemap" and url.startswith("https://") and url.endswith("/sitemap.xml"):
            return url.removesuffix("/sitemap.xml")
    raise Refus("robots.txt : ligne « Sitemap: https://…/sitemap.xml » absente")


def chemins(donnees: Path) -> list[str]:
    """Chemins des pages à indexer : pages fixes, puis scrutins, groupes et textes publiés."""
    manifeste = json.loads((donnees / "manifeste.json").read_text(encoding="utf-8"))
    groupes = json.loads((donnees / "groupes.json").read_text(encoding="utf-8"))["groupes"]
    textes = donnees / "textes.json"  # absent des publications antérieures aux textes
    liste = json.loads(textes.read_text(encoding="utf-8"))["textes"] if textes.exists() else []
    return [
        *PAGES,
        *(f"/scrutins/{quote(s)}" for s in sorted(manifeste["scrutins"])),
        *(f"/groupes/{quote(g['id'])}" for g in groupes),
        *(f"/textes/{quote(t['id'])}" for t in liste),
    ]


def generer(dist: Path) -> int:
    """Écrit `dist/sitemap.xml` et renvoie le nombre d'adresses."""
    racine = adresse_du_site(dist)
    urls = chemins(dist / "data" / "v1")
    if len(urls) > MAX_URLS:
        raise Refus(f"{len(urls)} adresses : au-delà de {MAX_URLS}, il faut découper le sitemap")
    corps = "".join(f"  <url><loc>{escape(racine + c)}</loc></url>\n" for c in urls)
    (dist / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{corps}</urlset>\n",
        encoding="utf-8",
        newline="\n",
    )
    return len(urls)


def main(argv: list[str]) -> int:
    if len(argv) != 1:
        print("Usage : generer_sitemap.py <dossier du site construit>", file=sys.stderr)
        return 2
    try:
        n = generer(Path(argv[0]))
    except (Refus, OSError, ValueError, KeyError, TypeError) as e:
        print(f"Sitemap non produit : {e}", file=sys.stderr)
        return 1
    print(f"sitemap.xml : {n} adresses")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
