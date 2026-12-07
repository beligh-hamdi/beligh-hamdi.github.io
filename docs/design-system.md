# Material Design 3 & M3 Expressive System

Design tokens and component primitives live in `src/index.css`.

## Color System & Dynamic Palettes

- **Theme**: System / Dark / Light, chosen in the header Options menu (icon and label per choice). Default is Light (`light`); `system` follows `prefers-color-scheme` and updates live when the device switches. The choice is saved in `localStorage` under `beligh-theme` only when the user picks one; `index.html` applies it before first paint. Choices are listed in `src/data/core/navigation.json` (`themes`).
- **4 Dynamic Palettes** (defined in `src/data/core/palettes.json`, CSS tokens in `src/index.css`):
  - `indigo` (default)
  - `emerald`
  - `terracotta`
  - `ocean`
- **5 Tonal Surface Containers**: `surface-container-lowest`, `surface-container-low`, `surface-container`, `surface-container-high`, and `surface-container-highest` replace legacy drop-shadow elevation.
- **State Layers**: Derived dynamically using CSS `color-mix(in srgb, ...)` for automatic light/dark/palette consistency.

## Two-Track Motion Physics

- **Spatial Springs** (`--m3-spring-spatial-{fast,default,slow}`): Used for `transform`, `border-radius`, shape morphing, directional arrow glide, and staggered entrances (energetic overshoot allowed).
- **Effects Springs** (`--m3-spring-effects-{fast,default,slow}`): Used for `color`, `background-color`, `opacity`, `box-shadow`, and `font-variation-settings` (**zero bounce**, critically damped).
- **Reduced Motion**: `@media (prefers-reduced-motion: reduce)` disables spring bounces, morph loops, and entrance animations.

## Typography & Icons

- **Display**: `Bricolage Grotesque` (variable)
- **Body / UI**: `Plus Jakarta Sans`
- **Code**: `JetBrains Mono`
- **Icons**: `Material Symbols Rounded` variable font (`FILL`, `wght`, `GRAD`, `opsz`), with dark-mode `GRAD -25` optical adjustment and active `FILL 1` transitions.

## Tailwind CSS v4 Guardrail

All custom `.m3-*` classes are placed inside `@layer components` so Tailwind utility overrides (`!min-h-[44px]`, `rounded-full`, responsive padding) always compose cleanly.

## Brand icons

Material Symbols has no third-party logos. `src/shared/components/BrandIcon.tsx` draws the LinkedIn, GitHub, Medium and X logos as inline SVG in the current text color, from **Font Awesome Free** (`@fortawesome/free-brands-svg-icons`, icons licensed **CC BY 4.0**, https://fontawesome.com/license/free; attribution kept in that file). Each icon is imported from its own module, so only those four are bundled. Which social link gets which logo is data: `brand` on each entry of `socials` in `src/data/core/profile.json`. `SocialIconLinks` renders the icon links marked `showInLinks` (LinkedIn and GitHub) in the header (md and up) and the footer (every size); the contact page cards (all four networks) and the LinkedIn/GitHub buttons on the home and About pages use the same component.

## Motion utilities (M3 Expressive)

All live in `@layer components` in `src/index.css`; keyframes sit outside the layer.

| Class | Type | Use |
| --- | --- | --- |
| `m3-stagger-enter` | spatial spring | Entrance of cards and heroes |
| `m3-page-enter` | spatial spring | Route change wrapper in `Layout` (uses `backwards` fill so fixed descendants stay viewport-anchored) |
| `m3-route-loader` / `m3-route-progress` | spatial pop + effects fade | Route change loading indicator (`src/core/shell/RouteLoadingIndicator.tsx`): a contained morphing shape and an indeterminate top bar play for 420 ms (`ROUTE_LOADER_MS` in `Layout`), then the new page slides in. The page is mounted at once (title, focus, announcement) but `invisible` meanwhile; `<main aria-busy>` is true. Skipped under `prefers-reduced-motion`. |
| `m3-menu-in` | spatial spring | Palette menu opening from its trigger corner |
| `m3-icon-swap` | spatial spring | Theme / fullscreen icon swap; give the icon a `key` to replay |
| `m3-float` | spatial, looping | Slow drift on decorative shapes |
| `m3-reveal` | scroll-driven | Home sections reveal on scroll (`animation-timeline: view()`, progressive enhancement) |

Scroll-driven and looping classes are explicitly disabled under `prefers-reduced-motion: reduce`, because a scroll timeline ignores the global `animation-duration` override.
