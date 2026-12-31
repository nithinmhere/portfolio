# Organizational Charts

An interactive demo of the Organizational Charts page of the Medtech eQMS: set up positions, give them roles, assign people and see the result as a chart. It is built from `../org-chart.txt`, the blueprint of the current front end.

**Run it:** open `index.html` in a browser. There is nothing to install.
**Test it:** run `node --test` in this folder.

| File | What it holds |
| --- | --- |
| `js/data.js` | Sample departments, people, positions and roles. Start here to change what the demo shows. |
| `js/logic.js` | All rules: form checks, assignments, counts, chart filter and chart layout. No page code. |
| `js/ui.js` | State, dialogs, menus, toasts and small html helpers |
| `js/dialogs.js` | User details, department details, assign and edit user |
| `js/positions.js` | Tab 1, Position Setup, with job titles |
| `js/roles.js` | Tab 2, Role Assignment |
| `js/assignments.js` | Tab 3, User Assignment |
| `js/chart.js` | Tab 4, Org Chart View: canvas, detail panel and export |
| `js/pdf.js` | Writes the PDF export |
| `js/app.js` | Tabs, address, account menu and events |

## Links

`index.html#n=0` to `#n=3` open a tab. The number counts visible tabs, so the admin's only tab is `#n=0`. `&pid=p8` filters User Assignment by position, `&jt=t5` filters Position Setup by job title.

## Account menu (top right)

- **Act as** a super admin (all tabs), an admin (chart only) or anyone else (no access).
- **Demo data** resets the sample, or starts with an empty organization.

## Different from the blueprint

The known gaps in section 12 are fixed here:

1. Assigning from Position Setup makes a user's first position primary, as User Assignment does.
2. The header counts refresh after every change.
3. The selected chart card shows its highlight ring.
4. Cards are grouped under the position they report to, so lines do not cross.
5. "Report" is shown as not available yet, and cannot be selected.
6. Switching position with unsaved role ticks asks first.
7. Removing and resetting roles shows a message.
8. The job title note says that titles in use can be renamed but not deleted.

Also different:

- The chart and the role columns fill the window height instead of a fixed 600px.
- The Role Assignment list is sorted by level.
- When a position is deleted, the positions reporting to it move up to its manager. The blueprint does not say what happens to them.
- A position cannot be moved to a level at or below the positions that report to it.

## What is simulated

There is no server. Changes are kept in this browser, and the short loading states are only for show. All people and data are fictional.

## Licences

Geist and JetBrains Mono are under the SIL Open Font License (see `assets/fonts`). Icons are in the style of Lucide (ISC). There are no other dependencies.
