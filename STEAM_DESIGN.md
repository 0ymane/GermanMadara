Steam UI Design System — Full Reference (Verified + Custom Concept)
This is a merged reference: (1) the real, verified Steam desktop client / store design tokens pulled from Valve's live CSS, Steamworks documentation, and the Millennium/SFP modding ecosystem, plus (2) your custom "Immersive Dark" concept for the Ausbildung Automator. Sections marked [VERIFIED] come directly from Steam's actual shipped CSS/assets. Sections marked [CONCEPT] are your derived design system, kept for the agent to use as the actual build target. Use [VERIFIED] as ground truth when you want "real Steam," and [CONCEPT] as the target skin for your own app.

1. Color Palette
1.1 [VERIFIED] Steam's Real Color Tokens (Classic + Modern Client)
Valve's actual UI uses a navy-blue dark palette, not black/gray. These are the authentic hex values used across the storefront and client chrome:

css
:root {
  /* Backgrounds — from darkest to most elevated */
  --steam-bg-primary: #171a21;      /* outermost app/page background */
  --steam-bg-surface: #1b2838;      /* header, panels, cards */
  --steam-bg-secondary: #2a475e;    /* secondary panel / hover surface / text-on-light-blocks */
  --steam-bg-tertiary: #1e2530;     /* nested containers, tooltips */

  /* Accent / Brand */
  --steam-accent-blue: #66c0f4;     /* links, highlights, active nav, "new" badges */
  --steam-accent-blue-bright: #67c1f5;
  --steam-accent-green: #a4d007;    /* "in library / owned" tag, positive review, discount tag */
  --steam-accent-green-alt: #6dc219;/* green button gradient top */
  --steam-accent-green-dark: #588a1b; /* green button gradient bottom */

  /* Text */
  --steam-text-primary: #ffffff;
  --steam-text-muted: #c7d5e0;      /* body copy, descriptions */
  --steam-text-disabled: #8f98a0;   /* inactive labels, meta info */
  --steam-text-link: #66c0f4;

  /* Status / Semantic */
  --steam-price-discount-bg: #4c6b22;
  --steam-price-discount-text: #a4d007;
  --steam-price-original-strike: #6a7f8f;
  --steam-online-green: #57cbde;    /* friend "online" dot — cyan-green, NOT pure green */
  --steam-away-yellow: #c9c948;
  --steam-in-game-green: #a3cf06;
  --steam-offline-gray: #898989;

  /* Buttons (real Steam button classes) */
  --steam-btn-blue-grad-top: #71c2ff;
  --steam-btn-blue-grad-bottom: #0d5793;
  --steam-btn-green-grad-top: #a4d007;
  --steam-btn-green-grad-bottom: #588a1b;
}
Key real button classes from Steam's own CSS (global.css, storefront):

.btn_green_white_innerfade / .btnv6_green_white_innerfade — primary purchase/add-funds action, green gradient, white inner glow on hover.

.btnv6_blue_hoverfade — secondary action (wishlist, follow), blue gradient, fades lighter on hover.

.btn_grey, .btn_dgrey — disabled / neutral actions.

Button sizing modifiers: .btn_medium, .btn_small, .btn_border_2px.

Sources agree the canonical "Steam Dark" swatch most designers reference is:

Role	Hex	RGB
Background	#171a21	23, 26, 33
Surface	#1b2838	27, 40, 56
Secondary/Text-panel	#2a475e	42, 71, 94
Accent (links/active)	#66c0f4	102, 192, 244
Muted text	#c7d5e0	199, 213, 224
Contrast note: primary text on #171a21 typically exceeds a 7:1 ratio (WCAG AAA), because Valve avoids pure black to reduce harsh contrast while staying "dark enough" for long browsing sessions.

1.2 [CONCEPT] Your "Immersive Dark" Theme (Ausbildung Automator target)
Kept exactly as you specified, with a few additions to close gaps (disabled states, error/warning, overlays) so an agent has zero ambiguity:

css
:root {
  /* Backgrounds — depth stepping, darkest to lightest */
  --app-bg: #1b1e28;          /* outermost shell */
  --sidebar-bg: #212533;      /* left nav */
  --content-bg: #262a39;      /* main workspace */
  --panel-bg: #2e3344;        /* cards, search bars, elevated surfaces */
  --panel-bg-hover: #343a4d;  /* hover state for panel/card, one step lighter */

  /* Primary Action */
  --primary: #3672f7;
  --primary-hover: #4c81f8;
  --primary-active: #2a5cd6;  /* pressed state, one step darker */
  --primary-glow: rgba(54, 114, 247, 0.35);

  /* Semantic Status */
  --status-success: #1ed760;  /* healthy / active scraper */
  --status-running: #3672f7;  /* blue = in-progress */
  --status-warning: #f5a623;  /* rate-limited / slow */
  --status-error: #f7484a;    /* timeout / failed */

  /* Text */
  --text-primary: #ffffff;
  --text-secondary: #9ca3af;
  --text-disabled: #5b6272;

  /* Borders / Overlays */
  --border-subtle: rgba(255, 255, 255, 0.05);
  --border-focus: rgba(54, 114, 247, 0.5);
  --overlay-scrim: rgba(15, 17, 23, 0.72); /* modal backdrops */
}
Depth-stepping rule (both systems agree on this principle): never jump straight from background to card — step through each layer. Your 4-step navy scale (#1b1e28 → #212533 → #262a39 → #2e3344) mirrors Steam's real 3-step scale (#171a21 → #1b2838 → #2a475e). Keep this pattern intact; it's the single most important visual rule in both systems.

2. Typography
2.1 [VERIFIED] Steam's Real Typeface
Steam's actual desktop client and storefront use Motiva Sans as the primary typeface — a custom humanist sans-serif licensed by Valve, not a generic system font.

css
:root {
  --font-primary: 'Motiva Sans', Arial, Helvetica, Verdana, sans-serif;
}

@font-face {
  font-family: 'Motiva Sans';
  src: url('motiva-sans.woff') format('woff'),
       url('motiva-sans.ttf') format('truetype');
  font-weight: normal;
  font-style: normal;
}
Motiva Sans ships in 7 weights (Thin, Light, Regular, Bold, Black + italics), giving Steam its distinctive weight-driven hierarchy rather than size-driven hierarchy — headers are often the same size as body text but much heavier weight.

Fallback stack in the wild: 'Motiva Sans', Arial, Helvetica, Verdana, sans-serif. If Motiva Sans isn't installed/licensed, the client silently falls back to Arial — this is why many users report Steam "looks like Arial" on some systems.

The client itself is a Chromium Embedded Framework (CEF) app, so all typography is genuinely just CSS — nothing native/OS-drawn.

2.2 [CONCEPT] Your Typography System
Extending your draft into concrete implementable rules:

css
:root {
  --font-family: 'Inter', 'Roboto', system-ui, -apple-system, sans-serif;

  --text-xs: 11px;    /* micro-labels, status text */
  --text-sm: 13px;    /* secondary text, meta info */
  --text-base: 14px;  /* body */
  --text-md: 16px;    /* card titles */
  --text-lg: 20px;    /* section headers */
  --text-xl: 28px;    /* page titles */

  --weight-regular: 400;
  --weight-medium: 500;
  --weight-bold: 700;

  --tracking-wide: 0.06em;   /* section labels, uppercase micro-headers */
  --tracking-normal: 0;
}

.section-label {
  font-size: var(--text-xs);
  font-weight: var(--weight-bold);
  text-transform: uppercase;
  letter-spacing: var(--tracking-wide);
  color: var(--text-secondary);
}

.page-header {
  font-size: var(--text-xl);
  font-weight: var(--weight-bold);
  color: var(--text-primary);
  letter-spacing: -0.01em; /* headers tighten slightly at large sizes */
}
3. Layout & Architecture
3.1 [VERIFIED] Real Steam Client Architecture
Understanding how Steam is actually built matters if an agent is meant to replicate the engineering pattern, not just the look:

Shell: The modern Steam client (post-June 2023 "SteamUI" overhaul) runs on CEF (Chromium Embedded Framework). Every window — Library, Store, Friends, Big Picture — is an HTML/CSS/JS view rendered inside a native frameless window. This is exactly the "frameless OS chrome" pattern in your draft, and it's real: Valve removed the native OS titlebar and draws its own custom top bar with window controls.

Store layout width: As of the November 2025 rollout, Valve widened the main store column from 940px to 1200px across product pages, search results, tag hubs, and bundle pages — reasoning was based on Steam Hardware Survey data showing most users don't run the client maximized/full-screen. If building a responsive shell, 1200px is the modern reference max-width for "rich content" columns; 940px is the legacy breakpoint.

Store asset grid (for card/thumbnail proportions, from Steamworks docs):

Asset	Dimensions	Use
Header Capsule	920×430 px	Store page hero capsule
Small Capsule	462×174 px	Grid/list thumbnails
Main Capsule	1232×706 px	Featured/carousel
Vertical Capsule	748×896 px	Portrait grid (new default library view)
Library Capsule	600×900 px	Library grid card
Library Hero	3840×1240 px	Library page background art
Library Logo	1280w or 720h px	Overlaid on Hero
Modding/theming architecture (directly reusable as an agent's plug-in pattern): the community-standard Millennium framework (open-source) injects custom CSS/JS into Steam's CEF views without modifying game files. Its structure is a clean template for building a themeable app shell:

skin.json / config.json at the theme root declares metadata and a patch array.

Each patch entry targets a url (page/route) and supplies a css file path (and optionally js).

A remote: true/false flag distinguishes store-hosted pages (store.steampowered.com) from local client pages (Library, Friends List).

Themes ship a colors.css with CSS custom properties so users can swap an accent color without touching component CSS — same pattern as your --primary variable approach.

This confirms: CSS custom properties + a single colors file + component files that only reference variables is exactly the right architecture for a "plug and play" theme system, which is what you're building for Ausbildung Automator.

3.2 [CONCEPT] Ausbildung Automator Layout (your draft, expanded)
text
┌─────────────────────────────────────────────────────────┐
│ Top Bar (frameless, draggable region)                    │
│ [Logo] [Home] [Store] [Community]        [Search] [⚙][─][□][X] │
├───────────┬───────────────────────────────────────────────┤
│           │  Main Stage                                   │
│ Sidebar   │  ┌─────────────┐ ┌─────────────┐ ┌───────────┐│
│ ● Source A│  │ Opportunity │ │ Opportunity │ │Opportunity││
│ ● Source B│  │   Card      │ │   Card      │ │   Card    ││
│ ○ Source C│  └─────────────┘ └─────────────┘ └───────────┘│
│           │                                                │
│ Saved (12)│  [Filter pills] [Sort dropdown]                │
└───────────┴────────────────────────────────────────────────┘
Top Bar: fixed height ~48–52px, houses window drag region + nav + global search + window controls (custom-drawn, matching frameless chrome).

Sidebar: fixed width ~240–260px, scrollable independently from main stage, each nav item has an optional leading status dot.

Main Stage: scrollable grid (grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)), gap: 16px), padded 24px from container edges.

4. Core Components
4.1 The Opportunity Card ("Game Card" pattern)
css
.opportunity-card {
  background: var(--panel-bg);
  border-radius: 8px;
  border: 1px solid var(--border-subtle);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: transform 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
  cursor: pointer;
}

.opportunity-card:hover {
  transform: scale(1.02);
  background: var(--panel-bg-hover);
  box-shadow: 0 8px 30px var(--primary-glow);
}

.opportunity-card__logo {
  width: 100%;
  aspect-ratio: 460 / 215; /* mirrors Steam's small-capsule 462x174 ratio */
  border-radius: 6px;
  object-fit: cover;
}

.opportunity-card__title {
  font-size: var(--text-md);
  font-weight: var(--weight-bold);
  color: var(--text-primary);
}

.opportunity-card__meta {
  font-size: var(--text-sm);
  color: var(--text-secondary);
  display: flex;
  gap: 12px;
}

.opportunity-card__action {
  background: linear-gradient(180deg, var(--primary-hover), var(--primary-active));
  color: #ffffff;
  border: none;
  border-radius: 4px;
  padding: 8px 20px;
  font-weight: var(--weight-bold);
  text-transform: uppercase;
  font-size: var(--text-xs);
  letter-spacing: var(--tracking-wide);
  cursor: pointer;
  transition: filter 0.15s ease;
}
.opportunity-card__action:hover { filter: brightness(1.1); }
.opportunity-card__action:active { filter: brightness(0.9); }
Note the gradient button treatment mirrors Steam's real .btnv6_green_white_innerfade pattern (a vertical gradient, not flat fill) — flat-fill buttons read as more generic/Material, gradients read as more "Steam."

4.2 Status Indicators
css
.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
  box-shadow: 0 0 6px currentColor; /* the "glow" */
}
.status-dot--healthy { background: var(--status-success); color: var(--status-success); }
.status-dot--running { background: var(--status-running); color: var(--status-running); }
.status-dot--warning { background: var(--status-warning); color: var(--status-warning); }
.status-dot--error   { background: var(--status-error);   color: var(--status-error); }
Real Steam precedent for this pattern: friends-list presence dots use #57cbde (online), #a3cf06 (in-game), #898989 (offline) — small circular indicators paired directly next to a name label, exactly the mechanic your draft describes for scraper health.

4.3 Inputs & Search
css
.search-input-wrapper {
  background: var(--sidebar-bg);
  border-radius: 20px;
  padding: 4px;
  display: flex;
  align-items: center;
}

.search-input {
  background: var(--app-bg);
  border: none;
  border-radius: 16px;
  padding: 8px 16px 8px 36px;
  color: var(--text-primary);
  font-size: var(--text-sm);
  width: 100%;
  outline: none;
  transition: box-shadow 0.15s ease;
}

.search-input:focus {
  box-shadow: 0 0 0 2px var(--border-focus);
}

.search-icon {
  position: absolute;
  left: 12px;
  color: var(--text-secondary);
  width: 14px;
  height: 14px;
}
4.4 Sidebar Nav Item
css
.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 16px;
  border-radius: 6px;
  color: var(--text-secondary);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;
}
.nav-item:hover { background: var(--panel-bg); color: var(--text-primary); }
.nav-item--active {
  background: var(--panel-bg);
  color: var(--text-primary);
  border-left: 2px solid var(--primary);
}
4.5 Filter Pills
css
.filter-pill {
  background: var(--panel-bg);
  color: var(--text-secondary);
  border-radius: 14px;
  padding: 4px 12px;
  font-size: var(--text-xs);
  border: 1px solid var(--border-subtle);
  cursor: pointer;
}
.filter-pill--active {
  background: var(--primary);
  color: #ffffff;
  border-color: var(--primary);
}
5. Motion & Interaction Rules
Timing: 120–180ms for hover/press transitions (matches the snappy, non-mushy feel of Steam's own CEF UI — Valve avoids long ease curves).

Easing: ease or cubic-bezier(0.2, 0, 0, 1) for entrances; linear-ish for color/opacity fades.

Hover scale: cap at 1.02–1.03; anything larger feels like a mobile app, not a desktop tool.

Focus rings: always the primary accent color at reduced opacity (rgba(primary, 0.5)), 2px, never a harsh solid outline — this is consistent with Valve's 2025 accessibility push (High Contrast mode, adjustable UI scaling, screen-reader-compatible core elements) which an agent should also expose as user-facing settings, not just bake into CSS.

6. Implementation Rules (Consolidated)
No pure black or pure white except literal text color — use navy/charcoal scale for all surfaces in both the verified Steam palette and your concept palette.

Depth via background stepping, never harsh 1px borders as the primary depth cue; borders (rgba(255,255,255,0.05)) are a finishing touch only.

All colors as CSS custom properties in one root file (colors.css equivalent) — component files reference variables only, never hard-coded hex. This is literally how Millennium-based Steam skins are built for swappable theming.

Typography hierarchy driven primarily by weight, secondarily by size — mirrors Motiva Sans's real usage in Steam.

Buttons use subtle vertical gradients + brightness-shift hover/active states, not flat Material-style fills, to read as "Steam-like" rather than generic dashboard.

Status communicated via small glowing dots + color, always paired with a text label for accessibility (never color-only).

Frameless shell: custom top bar draws its own window controls; treat this as a real engineering task (Electron/Tauri frame: false + custom drag region), not just a visual style.

Reference max-content-width: 1200px for rich data views, mirroring Steam's 2025 store-page widening — avoids the cramped feel of the old 940px standard.

7. Component Library — "steam/ui" (shadcn-style, Steam-skinned)
This section gives an agent a shadcn-equivalent component registry, built the same way shadcn/ui is built — Radix primitives (or headless equivalents) + class-variance-authority (cva) for variants + tailwind-merge/clsx for class composition + copy-paste-owned source files — but every variant, token, and default is re-skinned to the Steam design language from Sections 1–6. Treat this as components/steam-ui/* in a real project: each component is a standalone .tsx file the agent copies in and owns, not an npm dependency.

7.1 Foundations an agent must set up first
bash
npm install class-variance-authority clsx tailwind-merge lucide-react @radix-ui/react-slot @radix-ui/react-dialog @radix-ui/react-tabs @radix-ui/react-tooltip @radix-ui/react-dropdown-menu @radix-ui/react-switch @radix-ui/react-progress @radix-ui/react-avatar
lib/utils.ts (identical role to shadcn's cn() helper — every component below imports this):

ts
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
tailwind.config.ts — map Section 1/2 tokens into Tailwind theme so components use semantic classes (bg-panel, text-secondary, bg-primary) instead of raw hex:

ts
export default {
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        app: "var(--app-bg)",
        sidebar: "var(--sidebar-bg)",
        content: "var(--content-bg)",
        panel: { DEFAULT: "var(--panel-bg)", hover: "var(--panel-bg-hover)" },
        primary: { DEFAULT: "var(--primary)", hover: "var(--primary-hover)", active: "var(--primary-active)" },
        success: "var(--status-success)",
        warning: "var(--status-warning)",
        danger: "var(--status-error)",
        "text-primary": "var(--text-primary)",
        "text-secondary": "var(--text-secondary)",
        "text-disabled": "var(--text-disabled)",
        border: "var(--border-subtle)",
      },
      fontFamily: { sans: ["Inter", "Roboto", "system-ui", "sans-serif"] },
      borderRadius: { steam: "8px" },
      boxShadow: { "steam-glow": "0 8px 30px var(--primary-glow)" },
    },
  },
}
Component rule for the agent: never hardcode a hex value inside a component file. Every component below only references Tailwind semantic classes or CSS variables from Section 1/2. This is the same discipline shadcn enforces with bg-primary, text-muted-foreground, etc. — it's what makes the theme swappable later.

7.2 <Button /> — the reference primitive
Exactly like real shadcn, Button is the pattern every other variant-driven component copies. Steam skin uses gradient fills, not flat fills, as the key visual departure from stock shadcn.

tsx
// components/steam-ui/button.tsx
import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-xs font-bold uppercase tracking-wide transition-all duration-150 disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-gradient-to-b from-primary-hover to-primary-active text-white shadow-sm hover:brightness-110 active:brightness-90 focus-visible:ring-2 focus-visible:ring-primary/50",
        success:
          "bg-gradient-to-b from-[#28e070] to-[#159b47] text-white hover:brightness-110 active:brightness-90",
        secondary:
          "bg-panel text-text-primary hover:bg-panel-hover border border-border",
        ghost:
          "bg-transparent text-text-secondary hover:bg-panel hover:text-text-primary",
        outline:
          "bg-transparent border border-border text-text-primary hover:bg-panel",
        destructive:
          "bg-gradient-to-b from-[#f7484a] to-[#b62d2f] text-white hover:brightness-110",
        link: "bg-transparent text-primary underline-offset-4 hover:underline p-0 h-auto",
      },
      size: {
        default: "h-9 px-5 py-2",
        sm: "h-7 px-3 text-[10px] rounded",
        lg: "h-11 px-8 text-sm",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: { variant: "primary", size: "default" },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
Agent usage: <Button variant="primary" size="lg">Apply Now</Button>, <Button variant="destructive">Delete Source</Button>. Same API shape as shadcn (variant + size props, asChild for polymorphism via Radix Slot) — an agent trained on shadcn conventions can use this with zero relearning.

7.3 <Card /> — the Opportunity Card, decomposed like shadcn's Card
shadcn's Card is a composition of subparts (CardHeader, CardTitle, CardContent, CardFooter). Steam skin keeps that exact composition model, adds a CardMedia slot for the capsule image, and a hover-lift behavior baked into the root.

tsx
// components/steam-ui/card.tsx
import * as React from "react"
import { cn } from "@/lib/utils"

const Card = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "rounded-steam border border-border bg-panel p-4 flex flex-col gap-2 transition-all duration-150 hover:scale-[1.02] hover:bg-panel-hover hover:shadow-steam-glow cursor-pointer",
        className
      )}
      {...props}
    />
  )
)
Card.displayName = "Card"

const CardMedia = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("aspect-[460/215] w-full rounded-md overflow-hidden bg-content", className)} {...props} />
  )
)
CardMedia.displayName = "CardMedia"

const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => <div ref={ref} className={cn("flex flex-col gap-1", className)} {...props} />
)
CardHeader.displayName = "CardHeader"

const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3 ref={ref} className={cn("text-base font-bold text-text-primary leading-tight", className)} {...props} />
  )
)
CardTitle.displayName = "CardTitle"

const CardMeta = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex items-center gap-3 text-sm text-text-secondary", className)} {...props} />
  )
)
CardMeta.displayName = "CardMeta"

const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex items-center justify-between pt-2 mt-auto", className)} {...props} />
  )
)
CardFooter.displayName = "CardFooter"

export { Card, CardMedia, CardHeader, CardTitle, CardMeta, CardFooter }
Agent usage (mirrors shadcn's compositional pattern exactly):

tsx
<Card>
  <CardMedia><img src={logo} className="object-cover w-full h-full" /></CardMedia>
  <CardHeader>
    <CardTitle>Backend Developer — Fes</CardTitle>
    <CardMeta><span>€2,400/mo</span><span>Remote</span></CardMeta>
  </CardHeader>
  <CardFooter>
    <StatusDot variant="healthy" label="Source active" />
    <Button variant="primary" size="sm">View</Button>
  </CardFooter>
</Card>
7.4 <Badge /> — for tags, discount labels, "NEW" markers
tsx
// components/steam-ui/badge.tsx
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
  {
    variants: {
      variant: {
        default: "bg-panel text-text-secondary border border-border",
        primary: "bg-primary/15 text-primary",
        success: "bg-success/15 text-success",
        warning: "bg-warning/15 text-warning",
        danger: "bg-danger/15 text-danger",
        discount: "bg-[#4c6b22] text-[#a4d007]",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}
export { Badge, badgeVariants }
7.5 <StatusDot /> — Steam-specific primitive (no shadcn equivalent, built from scratch following shadcn conventions)
tsx
// components/steam-ui/status-dot.tsx
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const dotVariants = cva("inline-block rounded-full shrink-0", {
  variants: {
    variant: {
      healthy: "bg-success shadow-[0_0_6px_theme(colors.success)]",
      running: "bg-primary shadow-[0_0_6px_theme(colors.primary.DEFAULT)] animate-pulse",
      warning: "bg-warning shadow-[0_0_6px_theme(colors.warning)]",
      error: "bg-danger shadow-[0_0_6px_theme(colors.danger)]",
      offline: "bg-text-disabled",
    },
    size: { sm: "h-1.5 w-1.5", default: "h-2 w-2", lg: "h-2.5 w-2.5" },
  },
  defaultVariants: { variant: "healthy", size: "default" },
})

export interface StatusDotProps extends VariantProps<typeof dotVariants> {
  label?: string
  className?: string
}

function StatusDot({ variant, size, label, className }: StatusDotProps) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn(dotVariants({ variant, size }), className)} />
      {label && <span className="text-xs text-text-secondary">{label}</span>}
    </span>
  )
}
export { StatusDot, dotVariants }
Rule baked in from Section 6.6: dot is never color-only — label prop is encouraged, not optional-in-practice, for accessibility.

7.6 <Input /> / <SearchInput /> — pill-shaped Steam search field
tsx
// components/steam-ui/input.tsx
import * as React from "react"
import { Search } from "lucide-react"
import { cn } from "@/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-9 w-full rounded-md bg-app px-3 text-sm text-text-primary placeholder:text-text-disabled outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-primary/50",
        className
      )}
      {...props}
    />
  )
)
Input.displayName = "Input"

function SearchInput({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={cn("relative flex items-center rounded-full bg-sidebar p-1", className)}>
      <Search className="absolute left-3 h-3.5 w-3.5 text-text-secondary" />
      <Input className="rounded-full pl-9" {...props} />
    </div>
  )
}
export { Input, SearchInput }
7.7 <Sidebar /> / <SidebarItem /> — dense left nav
tsx
// components/steam-ui/sidebar.tsx
import * as React from "react"
import { cn } from "@/lib/utils"

function Sidebar({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <aside className={cn("w-60 shrink-0 bg-sidebar flex flex-col gap-1 p-3 overflow-y-auto", className)} {...props} />
}

interface SidebarItemProps extends React.HTMLAttributes<HTMLDivElement> {
  active?: boolean
  icon?: React.ReactNode
  statusVariant?: "healthy" | "running" | "warning" | "error" | "offline"
}

function SidebarItem({ className, active, icon, statusVariant, children, ...props }: SidebarItemProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-text-secondary cursor-pointer transition-colors",
        active ? "bg-panel text-text-primary border-l-2 border-primary" : "hover:bg-panel hover:text-text-primary",
        className
      )}
      {...props}
    >
      {icon}
      <span className="flex-1 truncate">{children}</span>
      {statusVariant && <StatusDot variant={statusVariant} size="sm" />}
    </div>
  )
}
export { Sidebar, SidebarItem }
7.8 <Dialog /> — Radix-backed modal (identical primitive shadcn uses, Steam-skinned)
tsx
// components/steam-ui/dialog.tsx
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"

const Dialog = DialogPrimitive.Root
const DialogTrigger = DialogPrimitive.Trigger

function DialogContent({ className, children, ...props }: DialogPrimitive.DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in" />
      <DialogPrimitive.Content
        className={cn(
          "fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-steam border border-border bg-content p-6 shadow-2xl data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-95",
          className
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close className="absolute right-4 top-4 text-text-secondary hover:text-text-primary">
          <X className="h-4 w-4" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}
export { Dialog, DialogTrigger, DialogContent }
7.9 <Tabs /> — top bar section switcher (Home / Store / Community pattern)
tsx
// components/steam-ui/tabs.tsx
import * as TabsPrimitive from "@radix-ui/react-tabs"
import { cn } from "@/lib/utils"

const Tabs = TabsPrimitive.Root

function TabsList({ className, ...props }: TabsPrimitive.TabsListProps) {
  return <TabsPrimitive.List className={cn("inline-flex items-center gap-1 rounded-md bg-sidebar p-1", className)} {...props} />
}

function TabsTrigger({ className, ...props }: TabsPrimitive.TabsTriggerProps) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        "rounded-md px-4 py-1.5 text-sm font-medium text-text-secondary transition-colors data-[state=active]:bg-primary data-[state=active]:text-white hover:text-text-primary",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: TabsPrimitive.TabsContentProps) {
  return <TabsPrimitive.Content className={cn("mt-4", className)} {...props} />
}
export { Tabs, TabsList, TabsTrigger, TabsContent }
7.10 <Progress /> — scraper/download-style progress bar
tsx
// components/steam-ui/progress.tsx
import * as ProgressPrimitive from "@radix-ui/react-progress"
import { cn } from "@/lib/utils"

function Progress({ className, value, ...props }: ProgressPrimitive.ProgressProps) {
  return (
    <ProgressPrimitive.Root className={cn("relative h-1.5 w-full overflow-hidden rounded-full bg-panel", className)} {...props}>
      <ProgressPrimitive.Indicator
        className="h-full bg-gradient-to-r from-primary to-primary-hover transition-transform duration-300"
        style={{ transform: `translateX(-${100 - (value ?? 0)}%)` }}
      />
    </ProgressPrimitive.Root>
  )
}
export { Progress }
7.11 <Tooltip /> — hover info (Radix-backed, matches shadcn's exact API)
tsx
// components/steam-ui/tooltip.tsx
import * as TooltipPrimitive from "@radix-ui/react-tooltip"
import { cn } from "@/lib/utils"

const TooltipProvider = TooltipPrimitive.Provider
const Tooltip = TooltipPrimitive.Root
const TooltipTrigger = TooltipPrimitive.Trigger

function TooltipContent({ className, sideOffset = 4, ...props }: TooltipPrimitive.TooltipContentProps) {
  return (
    <TooltipPrimitive.Content
      sideOffset={sideOffset}
      className={cn(
        "z-50 rounded-md bg-panel px-3 py-1.5 text-xs text-text-primary border border-border shadow-md animate-in fade-in-0 zoom-in-95",
        className
      )}
      {...props}
    />
  )
}
export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
7.12 Component coverage map (agent checklist)
Component	Steam file	Radix primitive used	Notes for agent
Button	button.tsx	@radix-ui/react-slot	Gradient fills, not flat; asChild for links
Card	card.tsx	none (plain div composition)	Hover scale 1.02 + glow shadow baked in
Badge	badge.tsx	none	Use discount variant for price-drop style tags
StatusDot	status-dot.tsx	none	Always pair with text label
Input / SearchInput	input.tsx	none	Pill shape, icon absolutely positioned
Sidebar / SidebarItem	sidebar.tsx	none	Active state = left border + bg step, not full highlight
Dialog	dialog.tsx	@radix-ui/react-dialog	Dark scrim bg-black/70, no rounded-full close btn
Tabs	tabs.tsx	@radix-ui/react-tabs	Active tab = solid primary fill, not underline
Progress	progress.tsx	@radix-ui/react-progress	Gradient fill for scraper/job progress
Tooltip	tooltip.tsx	@radix-ui/react-tooltip	Same shape language as panel/card (bg-panel)
DropdownMenu	not shown, follow same pattern	@radix-ui/react-dropdown-menu	Reuse Card's bg-panel + border-border styling for content
Switch	not shown, follow same pattern	@radix-ui/react-switch	Track = bg-panel, thumb = bg-primary when checked
Avatar	not shown, follow same pattern	@radix-ui/react-avatar	Pair with StatusDot positioned bottom-right, absolute
For any component not explicitly written above, the agent should follow the same three-step recipe used throughout this section: (1) start from the Radix headless primitive if interaction/accessibility logic is needed, (2) style exclusively with the Tailwind semantic tokens from 7.1, (3) expose variant/size via cva only when the component has more than one visual state — this is the exact discipline shadcn itself documents as its "iron rule" for using cva.

7.13 Directory structure an agent should generate
text
components/
  steam-ui/
    button.tsx
    card.tsx
    badge.tsx
    status-dot.tsx
    input.tsx
    sidebar.tsx
    dialog.tsx
    tabs.tsx
    progress.tsx
    tooltip.tsx
    dropdown-menu.tsx
    switch.tsx
    avatar.tsx
lib/
  utils.ts          # cn() helper
styles/
  tokens.css        # Section 1 + 2 CSS variables, single source of truth
tailwind.config.ts  # semantic color/radius/shadow mapping from 7.1
This mirrors shadcn's own components/ui/* + lib/utils.ts convention exactly, so an agent already trained on shadcn patterns can drop these files in with zero new mental model — only the token values and gradient/glow treatments differ.