# ClassNote AI — static website

Pure static site (HTML/CSS/JS, no build step, no external requests). Ready for Cloudflare Pages or GitHub Pages.

## Deploy
- Cloudflare Pages: upload this folder (or connect a repo with this folder as the root). Build command: none. Output directory: `/`.
- GitHub Pages: put the contents of this folder at the repo root (or /docs) and enable Pages.

Local preview: `python3 -m http.server 8765` then open http://127.0.0.1:8765/

## Set the contact email (one place)
Edit `assets/js/config.js`:

    window.CLASSNOTE_CONFIG = { CONTACT_EMAIL: "founder@classnote.dpdns.org" };

Every email shown on every page (footer, contact, about, FAQ, CTA, privacy, terms) is filled from this one constant.
The HTML also carries `founder@classnote.dpdns.org` as a no-JavaScript fallback, so run
`grep -rl founder@<domain> .` and replace it there too if you want the fallback to match.

## Files
- index.html — landing page (hero with real v2.2 card, embedded live demo, 3-step workflow, privacy architecture, roadmap, about, FAQ)
- demo.html — full interactive studio: comment drafting, card / A4 cut-line preview, custom cm sizes, sample class roster with real .docx/.xlsx downloads, signature background removal
- privacy.html, terms.html
- assets/css/site.css, assets/js/{config,site,demo}.js, assets/fonts/*, assets/img/* (stationery artwork from the v2.2 product)
