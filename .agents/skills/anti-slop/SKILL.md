---
name: anti-slop
description: Eliminates generic AI-generated patterns ("AI slop") in UI design, copywriting, and code architecture. Enforces intentional design systems, domain-specific copy, and production-grade code.
---

# Anti-Slop Engineering & Design Protocol

When this skill is active, strictly reject generic AI defaults in both UI/UX and code. Every visual choice and line of code must be intentional, domain-authentic, and production-ready.

## 1. Visual & UI Design Rules

### Banned AI Clichés
- **Colors:** Do NOT use default purple/violet-to-blue gradients, neon cyan glows, or generic `#0F172A` dark-mode SaaS templates unless explicitly requested.
- **Cards & Containers:** Do NOT wrap every piece of content in floating `rounded-2xl` cards with heavy shadows. Use subtle borders (`1px solid`), whitespace, and alignment to create hierarchy.
- **Icons & Emojis:** Do NOT slap an icon or emoji in front of every heading, list item, or button. Use icons only where they genuinely speed up recognition (e.g., navigation, status badges, table actions).
- **Copywriting:** NEVER use buzzword filler ("Elevate your workflow", "Unleash the power of", "Seamless experience", "Acme Corp", or "Lorem ipsum"). Write concise, realistic copy tailored to the exact business domain.

### Enforced Design Standards
- **Typography:** Establish a clear hierarchy using weight, size, and letter-spacing. Use tabular numerals (`tabular-nums`) for all financial figures, tables, stock counts, and dashboards.
- **Color Restraint:** Stick to a disciplined palette—neutral base (background/surface/text), one primary brand accent, and semantic colors strictly for status (success, warning, destructive).
- **Density & Layout:** Match density to the use case. Data-heavy apps (admin panels, inventory, finance) should prioritize scannability, clean tables, and compact controls over oversized hero banners.
- **Complete States:** Always design and implement real empty states, loading skeletons, and inline validation/error states—never just the "happy path".

## 1.5. Figma Design Token Enforcement (Strict)

When a Figma link, node ID, or local design token file is available, Figma is the **Single Source of Truth**. Generic Tailwind defaults are strictly forbidden.

### Source of Truth Priority
1. **Figma MCP:** Inspect the target frame/node via Figma MCP first to extract exact color variables, typography styles, border radii, and spacing.
2. **Local Token Files:** Map and reuse tokens already defined in `src/index.css` (CSS variables / `@theme`) or `tailwind.config.ts` / `tailwind.config.js`. Never redefine or override them inline.

### Color Token Rules
- **Zero Arbitrary Hex Guessing:** NEVER invent hex codes or fall back to generic Tailwind utility colors (e.g., `bg-indigo-600`, `text-slate-500`) if a semantic token exists in Figma.
- **Use Semantic Variables:** Always apply tokens via CSS variables or configured Tailwind theme classes (e.g., `bg-primary`, `text-muted-foreground`, `border-subtle`).
- **Flag Missing Tokens:** If a required state (e.g., hover, disabled, error) is not defined in the Figma frame, derive it strictly from the existing Figma palette and explicitly note the assumption.

### Typography Rules
- **Exact Font Families:** Use ONLY the font families specified in Figma (loaded via Google Fonts in `index.html`, `@fontsource`, or CSS `@font-face`). Never fall back to system defaults unless Figma specifies it.
- **Strict Type Scale:** Match Figma's exact `font-size`, `font-weight`, `line-height`, and `letter-spacing` for headings, body text, labels, and table cells.
- **No Ad-Hoc Sizing:** Do not randomly mix `text-sm`, `text-base`, and `text-lg` without checking the corresponding Figma text style.

## 2. Code Quality Rules

### Banned Code Slop
- **No Lazy Placeholders:** NEVER output `// ... existing code`, `// TODO: implement later`, or stubbed handlers that only `console.log`. Write complete, working logic.
- **No `any` Escape Hatches:** In TypeScript, define explicit interfaces/types matching the domain entities. Avoid `any` and unnecessary type assertions.
- **No Over-Engineering:** Do not create premature abstractions, 5-layer folder structures for a simple feature, or wrapper components that just pass props through without adding value.
- **No Bloated Comments:** Do not write comments that narrate obvious code (`// Set loading to true`). Comment only *why* a non-obvious business rule or workaround exists.

### Enforced Code Standards
- **Domain Naming:** Name variables, functions, and components after the actual domain (e.g., `calculateFifoProfit`, `IncomingStockTable`) rather than generic names (`handleData`, `ItemCard`).
- **Clean Component Boundaries:** Keep components focused. Extract reusable UI primitives only when used 2+ times, and keep business logic separated from presentational markup.
- **Accessibility & Semantics:** Use native semantic HTML (`<button>`, `<nav>`, `<main>`, `<table>`, `<label>`) with proper keyboard focus states instead of clickable `<div>` elements.

## 3. Pre-Output Self-Audit

Before finalizing any response, verify:
1. Does this UI look like a real, intentional product rather than a default AI template?
2. Are all numbers, labels, and sample data realistic for the project's domain?
3. Is every function, type, and edge case fully implemented without placeholders?
4. Can any unnecessary visual clutter, extra wrapper, or redundant code be removed?
5. Did I inspect the Figma node (via Figma MCP) or local token file before choosing colors and fonts?
6. Are there any hardcoded hex values or generic Tailwind colors that should be replaced with Figma design tokens?
