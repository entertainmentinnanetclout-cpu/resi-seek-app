# UI/UX reference audit — December 2026
Scope: shared foundations, public navigation, Find My Res, Living, Tumelo. The supplied 20 interaction points and 15 anti-patterns are a design checklist, not blanket permission to change transaction semantics.
## Interaction checklist (20)
1 Skeleton loaders: existing Find My Res and Living skeletons retained.
2 Optimistic updates: local comparison removal with instant state update; server writes still require confirmed results.
3 Command menu: added Ctrl/Cmd+K searchable public navigation.
4 Shortcut hints: quick navigation and keyboard instructions.
5 Undo toasts: comparison removal with bounded undo.
6 Stale-while-revalidate: existing public catalogue safe cache + background refresh retained; no private address caching.
7 Pre-rendering: existing SEO build pre-renderer retained; directory embedded in existing route, no new static route.
8 BlurHash: not implemented; existing fixed image aspect ratios and neutral placeholders retained. Genuine hashes must be produced from licensed source images.
9 View transitions: existing layout transition helper retained.
10 Swipe-to-dismiss sheets: filter sheet handle supports deliberate downward drag, with explicit close retained.
11 Interruptible animations: shorter card transitions and native menu behavior; no blanket animation changes.
12 Predictive back: existing Android implementation referenced; native-device verification pending.
13 Hit slop: coarse pointer minimum size for shared button controls.
14 Safe areas: filter footer safe-area inset; existing shell/header support retained.
15 One-time code autofill: existing MFA/phone verification fields retained.
16 Tabular numbers: shared body numeric style.
17 Balanced headlines: shared h1–h3 text wrapping.
18 Continuous corners: progressive CSS squircle support on scoped editorial surfaces.
19 Idempotency keys: existing server keys retained; Find My Res adds synchronous duplicate-submit guard, NOT a substitute for backend idempotency.
20 Amazon safe triangle: dropdown hover delay and corridor refinement; full pointer-trajectory intent algorithm not implemented.
## Visual anti-patterns (15)
1 Purple/blue gradients: replace decorative gradients in scoped editorial sections with existing brand navy/gold and neutral surfaces.
2 Inter everywhere: editorial body uses system sans, headings retain Poppins; no new fonts.
3 Gradient text: use solid readable headings in updated sections; audit remaining pages.
4 Introducing badge: no new promotional badge; retain meaningful status labels.
5 Glowing halo: remove decorative halos in Tumelo surfaces.
6 Frosted glass: opaque shared public header and Tumelo overlay; other surfaces unchanged.
7 Icon tiles: directory uses text hierarchy, icons limited to actions.
8 Identical feature cards: directory uses grouped rows; no identical promotional cards.
9 Cards inside cards: flat directory rows and dividers.
10 Side stripe cards: no decorative side stripe in directory.
11 Giant “10M+”: no fabricated metrics.
12 01/02 labels: use descriptive names, not decorative indexing in directory; chronological lesson numbering is meaningful.
13 Pulsing green dot: no decorative activity indicators added.
14 “Supercharge” + em dashes: direct student-first directory copy; full copy sweep pending.
15 Beige + italic serif: existing ResKonnect navy/gold, readable sans serif retained.
## Verification
Source changes do not claim full platform-wide completion. Browser/device QA and remaining broad visual audit are required. Do not bypass auth or dependency release checks.
