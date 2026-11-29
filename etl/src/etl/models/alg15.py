"""Modèles propres à ALG-15 (rattachement d'un scrutin à un texte)."""

from dataclasses import dataclass


@dataclass(frozen=True)
class CorrectionTexte:
    """Réunion de deux libellés, décidée par une personne (ALG-15, « corrections manuelles »)."""

    libelle_source: str
    libelle_retenu: str
    motif: str
    valide_le: str
    valide_par: str


@dataclass(frozen=True)
class Rattachement:
    """Texte lu dans un titre : tout est nul pour un scrutin « hors texte »."""

    libelle: str | None
    cle: str | None
    texte_id: str | None
    avertissements: tuple[str, ...] = ()
