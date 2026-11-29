"""Modèles propres à ALG-16 (thèmes des textes)."""

from dataclasses import dataclass, field


@dataclass(frozen=True)
class IndexDossiers:
    """Ce qui est retenu de l'archive des dossiers législatifs de l'Assemblée."""

    commissions: dict[str, list[str]] = field(default_factory=dict)  # dossier -> commissions
    themes_assemblee: dict[str, list[str]] = field(default_factory=dict)  # dossier -> libellés
    pages_senat: dict[str, str] = field(default_factory=dict)  # dossier -> page du Sénat
    titres: dict[str, list[str]] = field(default_factory=dict)  # clé de texte -> dossiers


@dataclass(frozen=True)
class ThemesSenat:
    """Thèmes lus dans le fichier du Sénat."""

    par_page: dict[str, list[str]] = field(default_factory=dict)  # page du dossier -> libellés
    par_titre: dict[str, list[str]] = field(default_factory=dict)  # clé de texte -> libellés
    non_reconnus: list[str] = field(default_factory=list)


@dataclass(frozen=True)
class ThemesManuels:
    """Thèmes ajoutés par le responsable : déclarations et attributions par texte."""

    themes: dict[str, str] = field(default_factory=dict)  # identifiant -> libellé
    attributions: dict[str, list[tuple[str, str]]] = field(default_factory=dict)  # texte -> (thème, motif)


@dataclass(frozen=True)
class ThemeTexte:
    id: str
    libelle: str
    origine: str  # senat | commission | assemblee | manuel | defaut
    motif: str | None = None
