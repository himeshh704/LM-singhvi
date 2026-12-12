# Dr. L.M. Singhvi Hospital — Institutional Website

A cinematic, single-page institutional website for **Dr. L.M. Singhvi Hospital, Jodhpur, Rajasthan**, inspired by the Monte Filmes editorial documentary design system and built with zero framework bloat.

## Stack
- HTML5 (semantic sections, WCAG-conscious landmark & contrast structure)
- Tailwind CSS CDN + Custom CSS (`css/styles.css`)
- Vanilla JavaScript (`js/main.js`) + Intersection Observer API
- Iconify (minimal usage)
- Google Fonts: `Cormorant Garamond` & `Inter`

## Directory Structure
```text
dr-lm-singhvi-hospital/
├── index.html                  # Complete single-page editorial experience
├── css/
│   └── styles.css              # Design tokens, dark/light themes, film grain, reveal motion
├── js/
│   ├── content-db.js           # Client-side mirror of data/content.json (file:// safe)
│   └── main.js                 # Theme persistence, Intersection Observer, count-up, DB hydration
├── data/
│   └── content.json            # Structured institutional content & impact metrics database
├── assets/
│   └── images/
│       ├── hero-healthcare.jpg
│       ├── glyph-care.jpg
│       ├── glyph-compassion.jpg
│       ├── care-*.jpg
│       ├── dr-lm-singhvi-portrait.svg  # Replaceable 4:5 archival portrait slot
│       └── slots/                      # Replaceable authentic facility photography plates
├── RESEARCH_REPORT.md          # Verified public records & biography sources
└── PENDING_VERIFICATION.md     # Unverified statistics, WhatsApp, & photo replacement checklist
```

## Content & Verification Workflow
1. Verified clinical statistics can be entered into `data/content.json` (`impact.metrics[]`, setting `"verified": true` and a numeric `"value"`) and mirrored in `js/content-db.js`. When verified numbers exist, Section 04 automatically displays the editorial count-up grid.
2. Verified WhatsApp contact can be entered in `contact.whatsappNumber` to automatically activate the mobile-only floating WhatsApp button.
3. Replaceable local SVG plates in `assets/images/slots/` and `dr-lm-singhvi-portrait.svg` are designed to be swapped directly with consented, authentic hospital photographs.
