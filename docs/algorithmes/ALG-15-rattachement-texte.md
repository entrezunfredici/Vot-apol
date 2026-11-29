# ALG-15 — Rattachement d'un scrutin à un texte de loi
Statut : Validé    Version : 3    Date : 2026-11-29

## But
Rattacher chaque scrutin au texte (projet ou proposition) nommé dans son titre officiel, pour filtrer et regrouper les votes par texte. Aucun thème, aucune interprétation : le libellé du texte est recopié du titre.

## Périmètre
Inclus : extraction du libellé depuis le titre, regroupement des lectures, identifiant stable, corrections manuelles, export des textes.
Exclus : thèmes (santé, agriculture…) : étape ultérieure, à partir d'une source officielle à inspecter (fiche séparée) ; champ `dossierLegislatif` de la source (renseigné pour 3 051 scrutins sur 8 877 dans l'archive locale) ; tout rapprochement par ressemblance de libellés.

## Décisions du responsable (2026-11-29)
- D'abord le texte de loi, les thèmes ensuite.
- Thèmes : source officielle.
- Toutes les lectures d'un texte forment une seule entrée.
- Usages : page Scrutins, page par texte, comparateur et statistiques. Ces deux derniers ont deux modes au choix du visiteur : avec ou sans regroupement par texte.

## Règles de neutralité
- Le libellé est celui du titre officiel, jamais raccourci ni reformulé (pas de « loi Untel »).
- Un texte n'est pas une loi adoptée, et plusieurs scrutins sur un texte ne sont pas plusieurs lois.
- Voter « contre » un amendement ne dit rien de la position sur le texte : à rappeler partout où des votes sont regroupés par texte.
- Les textes sont triés par date du dernier scrutin (puis libellé), jamais selon un indicateur de vote.

## Constats (mesurés le 2026-11-29 sur un export local de 9 895 scrutins, avec un prototype de la règle)
- 9 865 titres contiennent exactement une fois « projet de loi », « proposition de loi » ou « proposition de résolution » ; 30 n'en contiennent aucun (23 motions de censure, 4 déclarations du Gouvernement, 3 votes de procédure).
- 288 textes distincts, dont 91 avec un seul scrutin.
- Parenthèses finales rencontrées : lecture (première, deuxième, nouvelle, définitive), « texte de la commission mixte paritaire », « seconde délibération », « article 34-1 de la Constitution » (et « art. 34-1 »).
- Dans les demandes de procédure, le texte est cité entre parenthèses : une « ) » sans « ( » reste après le retrait de la lecture.
- Mention insérée dans le libellé : « , adoptée par le Sénat, ».
- Des libellés différents se ressemblent à plus de 95 % (« loi de finances pour 2025 » et « pour 2026 ») : tout rapprochement automatique les confondrait.
- Coquille de la source : « loi de finances de fin des gestion pour 2024 » (7 scrutins), à côté de « fin de gestion pour 2024 » (2 scrutins).

## Entrées / Sorties
- Entrées : pour chaque scrutin `{id, numero, date, titre}` ; table `etl/corrections_textes.json` = liste de `{libelle_source, libelle_retenu, motif, valide_le, valide_par}`.
- Sortie, par scrutin : `texte_id` (chaîne ou `null`).
- Sortie, par texte : `{id, libelle, nombre_scrutins, premiere_date, derniere_date}`.

## Algorithme logique (vue d'ensemble)
```text
pour chaque scrutin, par numéro croissant :
    t = titre normalisé (NFC, apostrophe droite, espaces uniques)                    [1]
    si t ne contient pas « (projet|proposition) de (loi|résolution) » : texte = null [2]
    r = t à partir de la première occurrence                                         [3]
    répéter : retirer la ponctuation finale, puis une parenthèse finale connue,
              ou une « ) » orpheline                                                 [4]
    retirer « , adopté(e)|modifié(e) par le Sénat|l'Assemblée nationale, »           [5]
    appliquer la correction manuelle si r figure dans la table                       [6]
    clé = r en minuscules ; id = « t » + 12 premiers hex de SHA-256(clé)             [7]
    libellé du texte = r du premier scrutin de la clé, première lettre en majuscule  [8]
agréger nombre_scrutins, premiere_date, derniere_date par clé                        [9]
```

## Algorithme
| # | Étape | Justification |
|---|---|---|
| 1 | Normaliser en NFC, remplacer « ’ » par « ' », réduire les espaces (insécables compris), retirer ceux des extrémités | Deux graphies d'un même titre ne doivent pas créer deux textes |
| 2 | Chercher `\b(projet\|proposition) de (loi\|résolution)\b` sans tenir compte de la casse ; absent : `texte_id = null` | Un scrutin sans texte nommé reste « hors texte » ; on ne devine pas |
| 3 | Garder la fin du titre à partir de la première occurrence | Ce qui précède désigne l'objet du vote (amendement, article, motion) |
| 4 | En boucle : retirer `. , ;` et espaces en fin ; retirer une parenthèse finale **de la liste connue** ; retirer une « ) » finale en trop | Les lectures se regroupent (décision). Une parenthèse inconnue est conservée : au pire un texte distinct, jamais une fusion abusive |
| 5 | Retirer la mention « , adopté(e) / modifié(e) par le Sénat / l'Assemblée nationale, » | C'est une étape de la navette, pas un autre texte |
| 6 | Remplacer le libellé s'il figure dans `corrections_textes.json` (comparaison exacte, en minuscules) | Les coquilles et changements d'intitulé sont réunis par une décision humaine, publique et datée |
| 7 | Calculer la clé et l'identifiant | Identifiant stable d'une synchronisation à l'autre, utilisable dans une adresse |
| 8 | Prendre le libellé du scrutin de plus petit numéro | Choix déterministe |
| 9 | Agréger par clé | Alimente la liste des textes |

## Export (changement d'un format public : à valider)
| Fichier | Changement |
|---|---|
| `scrutins-index/AAAA-MM.json` | champ ajouté à chaque ligne : `texte_id` (chaîne ou `null`) |
| `textes.json` (nouveau) | `regles_version`, `textes` : `{id, libelle, nombre_scrutins, premiere_date, derniere_date}`, triés par `derniere_date` décroissante puis libellé |
| `textes/<id>.json` (nouveau, un par texte) | `{id, libelle, scrutins: [ids], groupes}` ; `groupes` suit ALG-10 appliqué à la sélection de ce texte |

- Ajouts seulement : le schéma reste `v1`, un front ancien ignore les nouveautés.
- Statistiques par texte dans des fichiers séparés : les mettre dans `stats.json` (72 Ko aujourd'hui) le ferait grossir d'environ 1,5 Mo (estimation).
- Environ 289 fichiers de plus (limite Cloudflare : 20 000 ; environ 10 600 aujourd'hui, estimation).
- À adapter : ALG-11 et ALG-12 (fiches à réviser ; ALG-14 ne lit pas l'index et ne change pas), validateur, `docs/data-dictionary.md`, `scripts/recuperer_donnees_publiees.py`.
- **Transition** : le front doit fonctionner sans ces fichiers (données publiées avant la prochaine synchronisation) en masquant les fonctions par texte.

## Usage dans le front (hors traitement, pour mémoire)
- Scrutins : champ « Texte » avec saisie assistée, combinable avec les autres filtres.
- Pages `/textes` et `/textes/:id`.
- Comparateur : mode « Tous les scrutins » (actuel) ou « Par texte » (une ligne par texte : scrutins communs, même position, positions différentes, sans position).
- Statistiques : mode « Tous les scrutins » (actuel) ou « Par texte » (choix d'un texte).

## Gestion des corrections manuelles
Fichier `etl/corrections_textes.json`, versionné dans le dépôt, sur le modèle de `corrections_classification.json` :

```json
[
  {
    "libelle_source": "projet de loi de finances de fin des gestion pour 2024",
    "libelle_retenu": "projet de loi de finances de fin de gestion pour 2024",
    "motif": "faute de frappe de la source (« fin des gestion »)",
    "valide_le": "AAAA-MM-JJ",
    "valide_par": "responsable du projet"
  }
]
```

1. **Repérer** : le rapport d'export liste les parenthèses inconnues, les titres à deux occurrences, les corrections sans effet et, à titre de suggestion, les paires de libellés très proches (ressemblance supérieure à 0,93) qui contiennent les mêmes nombres. Ces signalements sont des avertissements : ils ne changent pas la décision de publication. Une suggestion n'est jamais appliquée.
2. **Décider** : le responsable ajoute une entrée au fichier par un commit ; l'historique Git garde la trace de chaque décision.
3. **Contrôler** : un test refuse un fichier mal formé, un `libelle_source` en double et une chaîne de corrections (A vers B puis B vers C).
4. **Appliquer** : à la synchronisation suivante. L'empreinte SHA-256 de son contenu fait partie des entrées d'ALG-12.1 : sans cela, une correction ne serait pas appliquée tant que l'archive ne change pas (la synchro répondrait « rien à faire »). Révision d'ALG-12 nécessaire.
5. **Publier** : la publication reste soumise à l'approbation habituelle.
6. **Effets** : l'identifiant conservé est celui de `libelle_retenu` ; l'adresse de la variante supprimée ne répond plus. Retirer une entrée du fichier annule la correction.

## Cas limites et erreurs
| Cas | Comportement attendu | Pourquoi |
|---|---|---|
| Motion de censure sans texte nommé | `texte_id = null`, « Hors texte » | Pas d'invention |
| Parenthèse finale inconnue | Conservée dans le libellé et signalée dans le rapport d'export | Un humain décide |
| Deux occurrences dans un titre | La première (aucun cas observé) ; signalé dans le rapport | Déterminisme et visibilité |
| Correction dont le libellé source n'existe plus | Signalée, sans erreur | La table ne doit pas bloquer la synchro |
| Table de corrections illisible | Arrêt avec code 2, comme pour la classification | Ne pas publier un regroupement différent en silence |
| Intitulé modifié entre deux lectures | Deux textes tant qu'aucune correction n'est validée | Pas de rapprochement automatique |

## Exemples (sorties du prototype, utilisés comme tests)
| Titre (extrait) | Libellé obtenu |
|---|---|
| n° 489 : « l'amendement de suppression n° 1 … à l'article premier de la proposition de loi visant à améliorer le traitement des maladies affectant les cultures végétales à l'aide d'aéronefs télépilotés (première lecture). » | Proposition de loi visant à améliorer le traitement des maladies affectant les cultures végétales à l'aide d'aéronefs télépilotés |
| n° 1017 : « l'article unique de la proposition de résolution tendant à la création d'une commission d'enquête sur les effets psychologiques de TikTok sur les mineurs. » | Proposition de résolution tendant à la création d'une commission d'enquête sur les effets psychologiques de TikTok sur les mineurs |
| « La demande de suspension de séance … (proposition de loi visant à limiter à deux ans le versement du RSA pour les personnes aptes à travailler) (première lecture). » | Proposition de loi visant à limiter à deux ans le versement du RSA pour les personnes aptes à travailler |
| n° 597 : « … la proposition de loi, adoptée par le Sénat, relative à l'instauration d'un nombre minimum de soignants par patient hospitalisé (première lecture). » | Proposition de loi relative à l'instauration d'un nombre minimum de soignants par patient hospitalisé |
| n° 1 : « la motion de censure déposée en application de l'article 49, alinéa 2, de la Constitution par … » | `null` |

## Invariants vérifiés
- Chaque scrutin a au plus un texte ; tout `texte_id` existe dans `textes.json`.
- Somme des `nombre_scrutins` + scrutins hors texte = nombre de scrutins.
- Deux libellés différents après correction n'ont jamais le même identifiant (contrôlé à l'export).
- Même entrée : mêmes octets en sortie.

## Validations
- 2026-11-29 : changements du format des données publiées acceptés ; modes « Tous les scrutins » / « Par texte » du comparateur et des statistiques conformes à l'attente.
- 2026-11-29 : gestion des corrections et première correction validées ; l'empreinte de `corrections_classification.json` entre aussi dans les entrées d'ALG-12.1.

## Sources et constats
`docs/analyse-donnees-sources.md` (titres, `objet.dossierLegislatif`) ; `docs/revue-maquette.md`, écart 3 ; ALG-08 (titres et corrections manuelles) ; ALG-10 ; ALG-11.

## Historique
- v1 (2026-11-29) : première rédaction.
- v2 (2026-11-29) : export et modes validés ; gestion des corrections détaillée.
- v3 (2026-11-29) : fiche validée ; seuil des suggestions précisé.
