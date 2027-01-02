# Obverse

The homepage of a company that represents models and actors. The obverse is the side of a coin with the face on it. The name and logo are made up, and replace the ones in the original design.

**Run it:** open `index.html` in a browser. There is nothing to install.
**Test it:** run `node --test` in this folder.

| File | What it holds |
| --- | --- |
| `index.html` | All sections, the blog posts and the login message |
| `css/styles.css` | Layout. `--seam` is the line where black meets grey in the hero. Every section hangs from it |
| `js/data.js` | The people in Featured Talent. To add one, also add `assets/img/<id in lower case>.webp` at 800 by 1000 |
| `js/logic.js` | Talent search, age and form checks |
| `js/app.js` | Menu, filters, talent cards, stories and the application form |

## What is simulated

- **People, stories and company details** are invented. The phone number and `.example` addresses are reserved for fiction and do not work.
- **The application form** checks what was typed, then shows a message. Nothing is sent or saved.
- **Login** only explains that accounts are not part of this version.

## Before real use

- Replace the photos with ones that have model releases, and confirm where the hero portrait came from (see `assets/img/CREDITS.md`).
- The form asks for names, emails, dates of birth and a guardian's details for under-18s. Once it is connected to a server, GDPR and children's privacy rules apply, so have it reviewed first.

## Licences

Poppins and Figtree are under the SIL Open Font License (see `assets/fonts`). There are no other dependencies.
