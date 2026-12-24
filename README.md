# Yalcin Tapijt & Woninginrichting

Website met webshop en projecten voor Yalcin Tapijt & Woninginrichting.

| | |
|---|---|
| Soort | Klantsite |
| Stack | Statische HTML, CSS en JavaScript, geen build-stap |
| Hosting | Nog Vercel (`vercel.json`), wordt Cloudflare Workers (`wrangler.jsonc`, taak 01 in `systeem-team-taken`). |

## Waar staat wat

- `index.html`, `webshop.html`, `product.html`, `projecten/`: pagina's
- `products.json`: productgegevens van de webshop
- `admin.html`: beheer
- `assets/`, `uploads/`: afbeeldingen (niet doorlezen)
- `404.html`: foutpagina, gebruikt alleen links die met `/` beginnen
- `.assetsignore` (Cloudflare) en `.vercelignore` (Vercel): wat niet online mag. De hele map is de website, dus zet elk nieuw intern bestand in allebei.

Deze repo is tijdelijk public vanwege Vercel. Zet hier nooit offertes, prijzen of andere interne stukken in; die horen niet in een klant-repo.

Handboek voor het hele bouwproces: repo `Studio-Velora/systeem-website-bouw-proces`. Openstaande teamtaken: `Studio-Velora/systeem-team-taken`.
