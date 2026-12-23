# LIFE OS

LIFE OS landing page (`https://ryvekt.github.io/life-os/`).

Built as static HTML + modular CSS + native ES Modules (no build step required for GitHub Pages).

## Structure

```text
.
├── index.html               # Semantic page markup
├── styles/
│   ├── tokens.css           # Design tokens (colors, typography, radii)
│   ├── base.css             # Reset, Japanese typography rules, utilities
│   ├── layout.css           # Header, section rhythm, footer
│   ├── components.css       # Shared UI (CTA, phone frame, cards, chips, rail)
│   ├── sections.css         # Section-specific styles (Hero, Integration, Demo, Architecture)
│   └── responsive.css       # Breakpoints & prefers-reduced-motion
└── js/
    ├── main.js              # Entry point
    ├── demo.js              # Interactive domain/time-preset demo controller
    ├── sprite-renderer.js   # 24x24 pixel art canvas renderer & animation loop
    ├── day-scene.js         # Footer pixel animation: a day planned with LIFE OS
    └── data/
        ├── demo-data.js     # Logistics / Sports / Personal demo scenarios
        └── sprites.js       # 4-frame 24x24 pixel sprite definitions
```

## Local Preview

Because ES Modules require HTTP(S), serve the directory with a local static server:

```bash
python3 -m http.server 8080
```
