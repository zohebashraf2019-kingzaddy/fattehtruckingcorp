# Fatteh Trucking Corp — website

Static multi-page site for **Fatteh Trucking Corp** (Reno, NV · USDOT 4300705 · MC 1674857).
Plain HTML / CSS / JS, no build step or dependencies. Same stack as the Valley Brothers site.

## Pages
| File | What's on it |
|---|---|
| `index.html` | Hero, credentials strip, scroll-driven truck scene, services, popular lanes, how it works, owner legacy, CTA |
| `services.html` | 6 services, freight we haul, coverage regions, FAQ |
| `fleet.html` | Fleet series: FT-01 tractor, FT-53 dry van (specs + pallet map), FT-02 coming soon, standards |
| `estimator.html` | **Load Estimator**: city-to-city miles, linehaul, fuel, tolls, est. taxes & fees, transit and ETA, route map, shareable quote link, copy summary, "Request exact quote" |
| `about.html` | Founder bio (Port of Subs, named after his son), timeline, values |
| `contact.html` | Quote form (24–48 hr response), call / text / email, carries the estimate over from the estimator |
| `404.html` | Not-found page |

## Things to edit
- **Owner name and quote:** search for `EDIT:` in `about.html` / `index.html`.
- **Truck make, model and year:** `fleet.html` (search `EDIT:`).
- **Estimator pricing:** the `RATES` block at the top of `js/estimator.js` (per-mile tiers, minimum, diesel price, tax/fee %, extras).
- **Cities in the estimator:** add rows to `js/cities.js`.
- **Form delivery:** by default the contact form opens the visitor's email app pre-filled to `fatehtrucking@yahoo.com`.
  To get submissions straight to the inbox, create a free Formspree or Web3Forms form and paste its URL into `FORM_ENDPOINT` at the top of `js/contact.js`.
- **Phone and email** appear in every page's header and footer and in `js/contact.js`.

## Shared quote links
The estimator writes every input into the URL (`?f=Reno, NV&t=Chicago, IL&w=38000…`). "Copy quote link" shares that URL,
and opening it rebuilds the same estimate. "Request an exact quote" opens `contact.html` with the estimate attached.

## Deploy
```bash
git remote add origin https://github.com/zohebashraf2019-kingzaddy/fattehtruckingcorp.git
git push -u origin main
```
Then import the repo on Vercel. No framework preset or build command is needed; `vercel.json` turns on clean URLs.

Website by [Nexora Digital](https://www.nexoradigital.live).
