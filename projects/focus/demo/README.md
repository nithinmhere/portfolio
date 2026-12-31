# Focus (demo)

A working prototype of the Focus app, built from the designs in `../Screens` and the case study.

**Run it:** open `index.html`. There is nothing to install.
**Test it:** run `node --test` in this folder.
**Open on a screen:** add `#onboarding`, `#signup`, `#home`, `#join`, `#new-community`, `#chat`, `#goal` or `#ask-ai` to the address.

| File | What it holds |
| --- | --- |
| `js/data.js` | People, communities (yours and the ones you can join), messages and replies. Start here to change content. |
| `js/logic.js` | Ask Ai plans: reading a goal, splitting the time, follow-ups. Also the rules for joining |
| `js/app.js` | Screens, navigation and the on-screen keyboard |
| `css/styles.css` | Page around the phone, light and dark app themes. The page follows the portfolio's homepage |

## Joining a community

Every community has one `admin` in `data.js`, and only the admin's answer makes someone a member.

- **You ask:** Home, Find more, pick a community, Request to join. You can add a note, and cancel while you wait. Only members can read the chat.
- **You answer:** you are the admin of UIUX Study and of every community you create. Requests show in the bell, on the community's card and at the top of its chat. Tap one to admit or decline.

## What is simulated

- **Ask Ai** uses templates and rules in `logic.js`. No AI service is called.
- **Requests to join** are always accepted, after five seconds. Someone asks to join a community you create after nine.
- **Community replies** are fixed text from `data.js`.
- **Voice notes** show a timer and moving bars. The microphone is never used and there is no sound.
- **The on-screen keyboard** is a picture. It opens with a field, and you type on your computer's keyboard. Phones and tablets show their own.
- **Sign up** accepts any details. Nothing is stored or sent, and a reload starts again.

A real version would hold accounts, messages and health-related goals such as weight loss, so GDPR would need review first.

## Images

The three onboarding illustrations are SVG drawings, so they stay sharp at any size. The rest of `assets/img` was cropped from the exported screens, so it is low resolution. Replace the files with the originals, keeping the names, for a sharper result. Check that the photos and illustrations are licensed for web use.
