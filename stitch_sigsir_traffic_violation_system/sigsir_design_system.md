---
name: "SIGSIR — Design System"
description: "Système de design minimaliste et structuré inspiré des Human Interface Guidelines d'Apple pour l'application SIGSIR de gestion et de suivi des infractions routières."
---

## Overview

SIGSIR (Système Intelligent de Gestion et de Suivi des Infractions Routières) adopte une esthétique **Corporate / Modern** épurée, inspirée des *Human Interface Guidelines* d'Apple. L'interface privilégie la clarté fonctionnelle, la hiérarchie typographique, les espaces négatifs généreux et une densité maîtrisée pour les administrateurs, agents verbalisateurs et conducteurs.

### Règles de conception (Do's & Don'ts)
- **À faire :** Utiliser des surfaces blanches nettes sur fond gris neutre (`#F5F5F7`), des bordures fines, des chiffres tabulaires (`tabular-nums`) pour tous les montants et références, et réserver l'accent bleu (`#2563EB`) aux actions principales et à la navigation active.
- **À éviter :** Pas de dégradés décoratifs, pas de glassmorphisme excessif (`backdrop-blur`), pas de grandes illustrations décoratives, pas de cartes aux coins surdimensionnés, pas d'animations superflues, et ne jamais utiliser les couleurs sémantiques (vert, orange, rouge) à des fins décoratives.

## Colors

La palette repose sur un contraste élevé entre le texte principal (`#17191E`) et des surfaces claires (`#FFFFFF` sur `#F5F5F7`), avec un bleu d'action unique (`#2563EB`) et trois couleurs sémantiques strictement réservées aux statuts (Payé, En attente, En retard / Critique).

```yaml
colors:
  primary: "#2563EB"
  on-primary: "#FFFFFF"
  primary-hover: "#0053DB"
  primary-container: "#EEF0FF"
  on-primary-container: "#003EA8"
  success: "#16A36A"
  success-container: "#F5FFF5"
  on-success-container: "#005232"
  warning: "#D97706"
  warning-container: "#FFEDE3"
  on-warning-container: "#6E3900"
  critical: "#DC4444"
  critical-container: "#FFEDEB"
  on-critical-container: "#910617"
  light:
    background: "#F5F7FB"
    on-background: "#17191E"
    surface: "#FFFFFF"
    on-surface: "#17191E"
    surface-subtle: "#EEF2F9"
    on-surface-muted: "#64748B"
    border: "#E2E8F0"
    border-strong: "#CBD5E1"
  dark:
    background: "#111318"
    on-background: "#F5F5F7"
    surface: "#1A1C21"
    on-surface: "#F5F5F7"
    surface-subtle: "#2E3036"
    on-surface-muted: "#94A3B8"
    border: "#2E3036"
    border-strong: "#45474C"
```

## Typography

L'interface utilise **Inter** pour les titres et le corps de texte (proche de SF Pro par sa lisibilité à l'écran et ses chiffres tabulaires), associée à **Source Code Pro** pour les références d'infraction, immatriculations et identifiants techniques.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 44px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.25px
  title-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.15px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  title-sm:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

L'application suit une architecture desktop-first à trois zones : une barre latérale verticale repliable (256px étendue, 72px réduite), une barre supérieure fixe (64px) et un espace de travail fluide organisé sur une grille de 12 colonnes avec une échelle d'espacement stricte de 4px/8px. Sur tablette et mobile, la barre latérale se transforme en tiroir de navigation et les grilles se replient sur une ou deux colonnes.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

La hiérarchie visuelle repose sur des couches tonales nettes (`#F5F5F7` en arrière-plan, `#FFFFFF` pour les cartes et panneaux) délimitées par des bordures discrètes de 1px (`#E2E2E9`). Les ombres sont extrêmement légères et réservées aux menus déroulants, fenêtres modales et notifications flottantes.

## Shapes

Les rayons d'arrondi restent sobres et cohérents : 6px à 8px pour les champs et boutons, 10px à 12px pour les cartes et tableaux, et pilule (`9999px`) uniquement pour les badges de statut et avatars.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 10px
  lg: 12px
  xl: 16px
  full: 9999px
```

## Motion & Micro-interaction

Les transitions sont courtes, fonctionnelles et respectent `prefers-reduced-motion`. Seules les propriétés `opacity`, `transform` et les couleurs sont animées.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Ton :** Professionnel, clair, administratif et accessible, entièrement rédigé en français.
- **Casse :** Casse de phrase (*Sentence case*) pour tous les titres, libellés de boutons et en-têtes de tableaux.
- **Terminologie :** Utiliser systématiquement *Infraction*, *Conducteur*, *Véhicule*, *Amende*, *Paiement* et *Agent*.
- **Actions :** Verbes à l'infinitif précisant l'action (*Enregistrer une infraction*, *Exporter le rapport*, *Télécharger le PDF*).
- **Formats :** Dates au format français (`11 déc. 2026` ou `11/12/2026`), montants en euros avec séparateur décimal virgule et chiffres tabulaires (`135,00 €`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
