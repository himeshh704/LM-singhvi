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
│       ├── hospital-exterior.jpg         # Official exterior photo (eyehospitaljodhpur.com)
│       ├── hospital-lobby.jpg            # Official reception hall photo (eyehospitaljodhpur.com)
│       ├── hospital-clinical-ot.jpg      # Official OT clinical team photo (eyehospitaljodhpur.com)
│       ├── hospital-medical-staff.jpg    # Official medical staff photo (eyehospitaljodhpur.com)
│       ├── hospital-community-assembly.jpg
│       ├── hospital-community-event.jpg
│       ├── hospital-training.jpg
│       ├── dr-lm-singhvi-portrait.jpg    # 4:5 archival portrait (Wikimedia Commons / PIB 2006)
│       ├── glyph-care.jpg
│       ├── glyph-compassion.jpg
│       └── care-*.jpg
├── RESEARCH_REPORT.md          # Verified public records & biography sources
└── PENDING_VERIFICATION.md     # Unverified statistics, WhatsApp, & photo replacement checklist
```

## Content & Verification Workflow
1. Verified clinical statistics can be entered into `data/content.json` (`impact.metrics[]`, setting `"verified": true` and a numeric `"value"`) and mirrored in `js/content-db.js`. When verified numbers exist, Section 04 automatically displays the editorial count-up grid.
2. Verified WhatsApp contact can be entered in `contact.whatsappNumber` to automatically activate the mobile-only floating WhatsApp button.
3. Hospital exterior, interior, staff, and community photographs are sourced from `eyehospitaljodhpur.com`, and Dr. L.M. Singhvi's archival portrait is sourced from Wikimedia Commons (PIB 2006). Dialysis-specific care frames (`care-*.jpg`) remain ready to swap when site-specific hemodialysis photographs are provided.
