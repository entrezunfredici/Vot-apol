---
name: Voteapol
description: Le relevé de séance des scrutins publics, en version accueillante pour un non-spécialiste
colors:
  bg: "light-dark(#e9f3f2, #0c1b1c)"
  surface: "light-dark(#ffffff, #142829)"
  surface-alt: "light-dark(#d3e9e7, #1f3a3b)"
  line: "light-dark(#c4dad8, #2d4a4b)"
  ink: "light-dark(#10292b, #e6f2f1)"
  ink-2: "light-dark(#3f5a5c, #a9c4c4)"
  ink-3: "light-dark(#48666a, #9ab8b8)"
  accent: "light-dark(#0b5f63, #7fd0d0)"
  accent-600: "light-dark(#084a4d, #a6e0e0)"
  accent-100: "light-dark(#d3e9e7, #1f3a3b)"
  accent-50: "light-dark(#f1f8f7, #1a3132)"
  on-accent: "light-dark(#ffffff, #06191a)"
  pour: "light-dark(#13693d, #6bd69c)"
  pour-bg: "light-dark(#e3f2e9, #123222)"
  contre: "light-dark(#a51f15, #ff9a90)"
  contre-bg: "light-dark(#fbeae8, #3a1d1a)"
  abstention: "light-dark(#4c5563, #b6c0cc)"
  abstention-bg: "light-dark(#ebeef1, #262f37)"
  nonvotant: "light-dark(#70468a, #cfaae6)"
  nonvotant-bg: "light-dark(#f2ebf6, #2d2339)"
typography:
  headline:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 800
    lineHeight: 1.18
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 800
    lineHeight: 1.25
  summary:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "23px"
    fontWeight: 400
    lineHeight: 1.45
  body:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.6
  secondary:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
  data:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    fontFeature: "tnum"
rounded:
  md: "14px"
  lg: "16px"
  xl: "24px"
  pill: "999px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.md}"
    padding: "0 26px"
    height: "56px"
  button-primary-hover:
    backgroundColor: "{colors.accent-600}"
  button-theme:
    textColor: "{colors.accent-600}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "56px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "12px 16px"
  card-summary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "24px 22px"
  badge-resultat:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "2px 14px"
---

# Design System: Voteapol

## Overview

**Creative North Star: "Le relevé de séance"**

Voteapol reste le compte rendu fidèle d'un vote (qui, combien, quand, avec la source), présenté pour une personne qui n'est pas spécialiste. Le ton est accueillant et factuel : une phrase dit d'abord ce qui s'est passé, les chiffres complets suivent, et des explications sont à portée de main. Rien dans la forme ne commente le résultat.

Cette direction a été retenue sur maquette (`maquettes/accueillant.html`) puis appliquée au site dans `web/`. En cas d'écart avec la maquette, le site et ce document font foi.

**Key Characteristics:**
- Accueillant, clair, factuel.
- Texte grand et cibles larges, pensés pour le mobile.
- Couleur sémantique réservée aux positions de vote.
- Chiffres complets avec leurs dénominateurs, jamais masqués.
- Thème clair et thème sombre, avec bouton de bascule.
- Relief plat : la séparation vient des fonds.

## Colors

Des neutres teintés de sarcelle, une couleur d'action et quatre couleurs de vote. Chaque jeton porte sa valeur claire puis sa valeur sombre avec `light-dark()`.

### Primary
- **Sarcelle** (`accent`) : liens, bouton principal, bascule active, contour de focus. `accent-600` pour le survol et le texte sur fond `surface-alt`.

### Tertiary
- **Vert pour** (`pour`), **rouge contre** (`contre`), **gris abstention** (`abstention`), **violet non-votant** (`nonvotant`). Chacune a un fond pâle (`-bg`) pour les badges.

### Neutral
- **Fond de page** (`bg`), **surface** (`surface`) des cartes et de l'en-tête, **surface douce** (`surface-alt`) des encarts d'aide, pastilles et fonds de survol, **filet** (`line`), **encre** (`ink`) et **encre secondaire** (`ink-2`).

Les paires de texte sont vérifiées à 4,5:1 au moins dans les deux thèmes par `web/src/theme.test.ts`.

### Named Rules
**La règle des couleurs de vote.** Vert, rouge, gris abstention et violet désignent une position de vote, rien d'autre.

**La règle du résultat neutre.** « Adopté » et « Rejeté » restent neutres : un résultat n'est pas un vote.

**La règle des groupes sans couleur.** Aucun groupe politique n'a de teinte propre.

## Typography

**Display Font:** Atkinson Hyperlegible Next (repli `system-ui`)
**Body Font:** Atkinson Hyperlegible Next

**Character:** une seule famille, conçue pour la lisibilité, du titre au chiffre.

### Hierarchy
- **Headline** (800, 34px ; 25px sous 560px) : titre de page.
- **Title** (800, 24px) : titres de section ; 18px pour un nom de groupe.
- **Summary** (23px ; 19px sous 560px) : la phrase qui résume un scrutin, résultat en gras.
- **Body** (18px, interligne 1.6) : texte courant, 66ch au plus.
- **Secondary** (16px) : métadonnées, aides.
- **Data** (15px, chiffres tabulaires) : effectifs des cartes de groupe et tableaux.

### Named Rules
**La règle des chiffres alignés.** Les effectifs qui se comparent utilisent les chiffres tabulaires de la même famille.

## Layout

Pensée d’abord pour le mobile : une colonne centrée de 760px au plus, marge latérale de 16px. À partir de 1100px, l’accueil et la fiche scrutin passent sur deux colonnes dans 1360px, alignés sur l’en-tête (accueil : votes récents puis repères ; fiche : résultat puis groupes). La fiche scrutin se lit dans l'ordre : titre, résumé, explication à déplier, groupes, lien officiel. Les groupes s'affichent en cartes resserrées ou en tableau, au choix. Sur petit écran, le bouton de recherche prend toute la largeur.

Les autres pages gardent leur organisation (explorateur à filtres latéraux, grilles et tableaux, jusqu'à 1360px) avec les mêmes jetons. Sur grand écran, l'en-tête tient sur deux rangs ; sous 1280px la navigation se replie en menu et le bouton de thème reste visible (icône seule sous 640px, libellé lu par les lecteurs d'écran). Les titres et les introductions de page prennent la largeur du contenu qu'ils annoncent, sans largeur maximale propre ; les lignes des titres ne sont équilibrées que sous 768px.

## Elevation & Depth

Le système est plat, sans ombre. La profondeur vient de trois niveaux de fond (`bg`, `surface`, `surface-alt`).

### Named Rules
**La règle des fonds d'abord.** On sépare avec un fond ou un filet, pas avec une ombre.

## Shapes

Formes douces : 14px (boutons, champs), 16px (cartes de groupe, tableau, encarts), 20px (cartes de la liste des scrutins), 24px (carte de résumé), pilule pour la navigation, les bascules, les pastilles et les barres de répartition.

## Components

Doux et précis : généreux à toucher, sobres à regarder.

### Buttons
- **Primary:** fond sarcelle, 56px de haut, coins 14px.
- **Segmented:** bascule « Cartes / Tableau » en pilule sur `surface-alt`, option active en sarcelle avec `aria-pressed`, 44px de haut.
- **Theme:** pilule à filet, icône et libellé du mode à activer (« Mode sombre » ou « Mode clair »).
- **Focus:** contour sarcelle de 3px décalé de 3px.

### Theme switch
Sans choix du visiteur, le thème du système s'applique. Le choix est mémorisé dans le navigateur et appliqué avant l'affichage. La logique vit dans `web/src/theme.ts`.

### Cards / Containers
Fond `surface`, sans bordure ni ombre. Les lignes de la liste des scrutins sont des liens entiers avec un contour sarcelle au survol.

### Inputs / Fields
Libellé visible formulé comme une question, 56px de haut, bordure sarcelle de 2px.

### Navigation
En-tête sur `surface` : marque avec icône de case cochée, bouton de thème, liens en pilules de 48px, page courante sur `surface-alt`.

### Résumé de scrutin
Phrase descriptive générée à partir des effectifs, barre de répartition des suffrages exprimés, légende avec icône, libellé et dénominateur, puis non-votants et sans vote enregistré.

### Carte de groupe
Nom, position majoritaire avec son dénominateur (ou « Pas de position majoritaire »), barre fine, puis tous les effectifs visibles.

### Tableau des groupes
Nom en colonne fixe, position majoritaire en deuxième colonne, défilement horizontal sur mobile.

### Encart d'aide
Question en langage courant, à déplier, avec chevron, sur `surface-alt`.

## Do's and Don'ts

### Do:
- **Do** accompagner chaque couleur de vote d'un libellé et d'une icône ou d'un titre.
- **Do** afficher les effectifs avec leur dénominateur.
- **Do** garder les non-votants et les sans vote enregistré visibles.
- **Do** vérifier chaque écran en thème clair et en thème sombre.
- **Do** viser WCAG 2.2 AA et des cibles d'au moins 44px.

### Don't:
- **Don't** donner une couleur à un groupe politique.
- **Don't** colorer en vert ou en rouge un résultat « Adopté » ou « Rejeté ».
- **Don't** employer les couleurs de vote pour un succès, une erreur ou une décoration.
- **Don't** écrire une aide ou un résumé qui interprète une intention politique.
