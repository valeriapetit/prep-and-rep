# Privacy review (CAD-5)

Checked on 2026-12-23. The rule: health data never leaves the phone. Two outside requests are allowed, both only when the person taps for them: the Open Food Facts lookup, which sends an ingredient name only, and a bug or idea report, which sends only what the person writes. (Updated 2026-12-31, alpha 0.4: reports moved from public GitHub to a private Jotform form.)

| What | Where it goes | What it sends |
|---|---|---|
| Routine, goal, weight, waist, body fat, height, supplements, plans, workouts | `localStorage` on the phone (`cadence.v1`) | Nothing |
| "Save a copy of my data" | A file the person saves themselves (share sheet or download) | Nothing, unless they choose to send the file |
| Open Food Facts lookup (only when the person taps it while importing a recipe) | world.openfoodfacts.org | One ingredient name per request, such as "tahini" |
| "Found a bug? Have an idea?" (only when the person presses Send) | submit.jotform.com, a private Jotform form (id 263645590667066) | Bug or idea, the message the person writes, the app version, and browser and screen size only if they tick the box. No name, no email, no stored data. The form warns: "Please don't include health details". |
| Tip jar | Opens PayPal or copies an e-mail address | The amount the person picks |

## How it's enforced

- A Content-Security-Policy in `index.html` makes the browser block any connection except to this site, `world.openfoodfacts.org` and `submit.jotform.com`. A new tracker, font or analytics script would be refused.
- There are no outside fonts, images, scripts or analytics.
- An automatic test, "privacy: … sends nothing anywhere", saves health numbers, visits every tab, and checks that no request leaves the site. It also checks that the browser refuses a request to another host.
- An automatic test, "reports: …", checks that opening the report form sends nothing, that nothing goes until Send, that a report holds only the form's fields (no weight, waist or other stored data), and that browser details go only when ticked.
