# dyaz - static demo

dyaz - satellite SOS bracelet (Ideathon UNIZA 2026).
# DyaZ – static demo

DyaZ – satellite SOS bracelet (Ideathon UNIZA 2026).
This is the public, **static** version of our hackathon prototype. There is no server and no database:
`js/demo-backend.js` answers the same requests the real Node/Express backend did, with the same data,
and keeps every change in the visitor's own browser (localStorage). Nothing is sent anywhere.

## Pages

| URL         | What |
|-------------|------|
| `/`         | landing page, open the responder demo or register |
| `/map`      | responder map - pick a kraj, no password |
| `/register` | registration with a map to pick the home location |
| `/sos`      | SOS button and the flood question on the band |

## Demo tips

- Open `/map` (Žilinský kraj) in one tab and `/sos` in another, in the same browser. Changes appear live in both.
- "Simulovať povodeň" puts everyone living along the Váh around Žilina at risk. Register a person with a home near the river to get the flood question on the SOS page.
- "Obnoviť demo" in the top banner resets everything to the starting data.

## Files

```
index.html, register.html, sos.html, map.html
css/style.css
js/demo-data.js      fake people and calls (edit coordinates here)
js/demo-backend.js   fake backend: same routes and data shapes as the real API
js/shared.js         helpers; sendRequest() now asks demo-backend.js instead of the server
js/index.js, register.js, sos.js, map.js   page code (unchanged apart from the demo login)
```

All people, names, phone numbers and calls are invented. This is not an emergency service - in an emergency call 112.
