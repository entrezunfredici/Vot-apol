# ALG-16 — Thèmes des textes
Statut : Validé    Version : 5    Date : 2026-11-29

## But
Classer chaque texte (ALG-15) par thème, à partir de sources officielles consultées en cascade, pour filtrer les scrutins.

## Périmètre
Inclus : lecture des thèmes du Sénat et des dossiers législatifs de l'Assemblée, cascade, thèmes manuels, export, filtre « Thème » de la page Scrutins.
Exclus : classement par mots-clés, par ressemblance ou par modèle ; thèmes dans le comparateur et les statistiques.

## Sources
| Étage | Source | Adresse |
|---|---|---|
| 1 | Thèmes du Sénat (CSV, 3,6 Mo, Windows-1252, séparateur `;`, colonnes `Titre`, `URL du dossier`, `Thèmes`) | `https://data.senat.fr/data/dosleg/dossiers-legislatifs.csv` |
| 2 | Commission permanente de l'Assemblée saisie au fond | `https://data.assemblee-nationale.fr/static/openData/repository/17/loi/dossiers_legislatifs/Dossiers_Legislatifs.json.zip` |
| 3 | Champ `indexation` (`libelleTheme`) de la même archive | idem |

Licence des données du Sénat : compatible Licence Ouverte, mention de la source obligatoire (`https://data.senat.fr/licence/`).

## Constats (mesurés le 2026-11-29, prototype approché sur 9 895 scrutins)
- Étage 1 : 217 textes sur 293, 9 008 scrutins. Étage 2 seul : 238 textes, 8 455 scrutins. Étage 3 : 5 dossiers sur 3 472 dans l'archive.
- L'archive de l'Assemblée donne le lien vers le dossier du Sénat (`titreDossier.senatChemin`) : 11 288 entrées, ratio de compression maximal 20.
- Le champ `Thèmes` du Sénat sépare les thèmes par « , », et trois libellés contiennent eux-mêmes une virgule : une liste fermée des 30 libellés est nécessaire.

- **Mesure avec le code réel** (synchro du 2026-11-29, 10 175 scrutins, 297 textes) : Sénat 217 textes (9 279 scrutins), commission 33 (338), champ de l'Assemblée 0, « Autres » 47 (528), plus 30 scrutins sans texte.

## Règles de neutralité
- La source de chaque thème est affichée (Sénat, commission de l'Assemblée, Assemblée, classement du site).
- Les libellés officiels sont recopiés. Les thèmes sont listés par ordre alphabétique, « Autres » en dernier, jamais selon un indicateur de vote.
- Un thème attribué à la main est signalé comme tel, avec son motif publié.

## Thèmes manuels
`etl/themes_manuels.json`, modifié par commit, vide au départ :

```json
{
  "themes": [{ "id": "m-exemple", "libelle": "Exemple" }],
  "attributions": [
    { "texte_id": "t…", "themes": ["m-exemple"], "motif": "…", "valide_le": "AAAA-MM-JJ", "valide_par": "responsable du projet" }
  ]
}
```

Une attribution vise un thème **existant** (liste du Sénat ou des commissions, par son identifiant, ex. `energie`) ou un thème **déclaré** dans ce fichier (identifiant commençant par `m-`). Elle ajoute et ne retire rien : un thème déjà officiel pour ce texte reste officiel. Un thème déclaré qui reprend le libellé d'un thème existant est refusé (doublon dans le filtre).

## Entrées / Sorties
- Entrées : textes d'ALG-15 ; `objet.dossierLegislatif.dossierRef` des scrutins ; archive des dossiers ; CSV du Sénat ; thèmes manuels.
- Sortie par texte : `themes`, liste de `{id, origine, motif}` ; `origine` = `senat`, `commission`, `assemblee`, `manuel` ou `defaut` ; `motif` seulement pour `manuel`.
- Identifiant : libellé sans accents, en minuscules, mots reliés par des tirets. Le même libellé donné par deux sources est un seul thème (ex. « Défense »).

## Algorithme
| # | Étape | Justification |
|---|---|---|
| 1 | Lire le CSV ; découper `Thèmes` avec la liste fermée ; un reste non reconnu est signalé, jamais inventé | Libellés contenant des virgules |
| 2 | Lire les dossiers : commissions saisies au fond (`COM-FOND-SAISIE`, liste fermée des huit), thèmes `libelleTheme`, page du Sénat, titres des documents normalisés par ALG-15 | Une seule lecture de l'archive |
| 3 | Dossiers d'un texte : ceux que ses scrutins citent ; puis ceux dont un document porte **exactement** son libellé | Le lien explicite passe avant le titre |
| 4 | Étage 1 : thèmes du Sénat par la page liée aux dossiers cités ; sinon aux dossiers trouvés par le titre ; sinon par titre exactement égal dans le CSV | Du lien le plus sûr au moins sûr |
| 5 | Étage 2, si l'étage 1 est vide : commissions des dossiers cités, sinon trouvés par le titre. Titre menant à des commissions différentes : rien, et signalement | Ne pas choisir à la place de la source |
| 6 | Étage 3, si les étages 1 et 2 sont vides : `libelleTheme` des dossiers cités, sinon trouvés par le titre | Dernier recours officiel |
| 7 | Ajouter les thèmes manuels du texte | Décision humaine, publique et datée |
| 8 | Aucun thème : `autres` | Tout scrutin est trouvable |
| 9 | Trier par identifiant | Sortie déterministe |

## Export (ajouts : le schéma reste `v1`)
- `textes.json` : `liste_themes` = `{id, libelle}` (thèmes utilisés, thèmes manuels, « Autres ») ; `themes` sur chaque texte.
- `textes/<id>.json` : `themes`.
- Un front sans ces champs masque le filtre. Les scrutins sans texte sont dans « Autres ».

## Effets sur les autres fiches
- ALG-13 : deux téléchargements de plus ; signature attendue paramétrable (le CSV n'est pas un ZIP) ; hôte `data.senat.fr` autorisé.
- ALG-01 : profil `dossiers`.
- ALG-12 : `themes_sources_sha256` (contenu **extrait** des deux sources, pas les fichiers) et `themes_manuels_sha256` dans les entrées.
- ALG-11 : export. ALG-14 : ne contrôle pas les thèmes.

## Cas limites et erreurs
| Cas | Comportement |
|---|---|
| Scrutin sans texte | « Autres » |
| Texte avec plusieurs thèmes | Présent sous chacun ; les totaux par thème ne s'additionnent pas |
| Dossier refusé à la lecture | Compté et journalisé, les autres sont traités |
| Source indisponible, archive illisible, CSV sans les colonnes attendues ou sans aucun thème | Synchronisation bloquée, la version publiée reste en ligne |
| Fichier manuel mal formé, thème inconnu, thème déclaré en doublon d'un existant | Arrêt avec code 2 |
| Attribution à un texte absent | Signalée, sans erreur |

## Validation
2026-11-29 : cascade Sénat → commission → champ thème de l'Assemblée → « Autres » décidée par le responsable. Les thèmes manuels, demandés le même jour, s'ajoutent avant « Autres ».

## Historique
- v5 (2026-11-29) : classement manuel possible dans un thème existant, validé par le responsable avec dix premières attributions.
- v1 à v3 (2026-11-29) : commissions, puis thèmes manuels et champ de l'administration.
- v4 (2026-11-29) : cascade à trois étages avec les thèmes du Sénat en premier.
