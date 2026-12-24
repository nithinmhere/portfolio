# Aimo (demo)

A calm learning app for autistic children. The child makes an avatar that looks like them, then plays and learns with it.

**Run it:** open `index.html` in Chrome or Edge. There is nothing to install.
**Test it:** run `node --test` in this folder.

| File | What it holds |
| --- | --- |
| `js/data.js` | All words, pictures and choices. Start here to change content. |
| `js/avatar.js` | Draws the avatar, its hair, clothes and feelings |
| `js/logic.js` | Matching typed answers, building rounds, checking saved data |
| `js/speech.js` | Talking and listening |
| `js/app.js` | Screens and activities |

Avatar replies are fixed text from `data.js` and `app.js`. No AI service is used.

## Before real children use it

- **Clinical review:** the wording and activities have not been checked by an autism specialist, autistic people or families.
- **Privacy:** name, avatar, settings and activity counts stay in the browser. If accounts, analytics or a server are added, this becomes children's data that may reveal a health condition, so GDPR, COPPA and possibly HIPAA need review.
- **Microphone:** off by default. Chrome and Edge may send recordings to Google or Microsoft to turn speech into text. The sum that opens Settings slows a child down, but it is not legal parental consent.

## Licences

Pictures are from Microsoft Fluent Emoji (MIT, see `assets/pictures/LICENSE.txt`). There are no other dependencies.
