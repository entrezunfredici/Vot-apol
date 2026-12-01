# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Utilisateur principal : le citoyen curieux, sans expertise parlementaire, qui veut savoir comment les groupes politiques ont voté sur un sujet entendu dans l'actualité, souvent sur mobile. Quand les besoins divergent, c'est lui qui tranche.

## Product Purpose

Voteapol est un explorateur public des scrutins de l'Assemblée nationale (XVIIe législature) : retrouver un vote, voir comment chaque groupe a voté, remonter à la source officielle.

## Positioning

La neutralité prime : des données officielles présentées de façon descriptive, jamais évaluative. Aucune note, aucun classement, aucune interprétation des intentions. Chaque chiffre reste vérifiable à la source.

## Operating Context

- Interface en français.
- Les données viennent de l'open data de l'Assemblée nationale, importées par un ETL quotidien ; la publication est soumise à validation humaine.
- Pages existantes : accueil, scrutins (liste, recherche, détail), textes, groupes (liste, détail), comparateur, statistiques, méthodologie, qualité des données, accessibilité.

## Capabilities and Constraints

- Site entièrement statique (Vue 3, Vite, Tailwind, Cloudflare Workers Static Assets) : ni API ni base de données en production ; recherche et filtres s'exécutent dans le navigateur.
- Effectifs exacts avec leurs dénominateurs (pour, contre, abstentions, non-votants).
- Une absence n'est pas une abstention.
- Groupes parlementaires ≠ partis ; l'affiliation affichée est celle enregistrée au moment du scrutin.
- Pas d'indicateur de « cohésion » ni d'indicateur non défini dans la méthodologie.
- Les couleurs de vote ne servent pas à qualifier le résultat d'un scrutin (adopté / rejeté restent neutres).
- Pas de couleur propre à chaque groupe.
- Un vote « contre » un amendement ou un article ne dit rien de la position sur le thème général du texte.
- Les scrutins publics ne couvrent pas les votes à main levée. La catégorie d'un scrutin, déduite du titre, peut être fausse et est alors signalée « à vérifier ».
- Hors périmètre actuel : IA, Sénat, Parlement européen, catégorisation sémantique, notation des partis, authentification.

## Brand Commitments

- Nom : Voteapol.
- Voix descriptive, sans jugement ; les textes de l'interface sont centralisés dans `web/src/lexique/`.

## Evidence on Hand

- Données réelles exportées par l'ETL (`web/public/data/v1/`, ignoré par Git). Les chiffres affichés viennent des données, jamais codés en dur.
- Méthodologie et dictionnaire : `docs/methodology.md`, `docs/data-dictionary.md`, `docs/algorithmes/`.
- Maquette : `Voteapol — UX UI.html` et sa revue `docs/revue-maquette.md` ; elle contient des données d'exemple fictives et décrit parfois l'objectif plutôt que l'existant.
- Aucun témoignage, aucune statistique d'audience, aucune couverture presse : ne pas en inventer.

## Product Principles

1. Décrire, ne jamais évaluer.
2. Tout chiffre a un dénominateur et une source.
3. Compréhensible par un non-spécialiste, sans déformer le vote.
4. Dire ce qu'on ne sait pas (donnée manquante, catégorie incertaine, périmètre).

## Accessibility & Inclusion

WCAG 2.2 niveau AA : contrastes, navigation au clavier, lecteurs d'écran, information jamais portée par la seule couleur.
