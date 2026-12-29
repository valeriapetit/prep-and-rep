# Cadence (alpha)

**Your week of meals and workouts, timed to your routine.** A personal trainer and home cook in your pocket, for very busy people.
Free, ad-free, private, and built only on open-source tools and open data.

👉 **Try it:** https://valeriapetit.github.io/cadence/ (open on your phone; add it to your home screen)

> ⚠️ **Alpha prototype.** Things will break, macros are estimates, and nothing here is medical advice.
> Found a bug or have an idea? Use **"Found a bug? Have an idea?"** at the bottom of the app, or open an [issue](../../issues/new/choose).

Current version: **alpha 0.2** (shown at the bottom of the app and added to every report).

## What it does
- **Setup in a few taps**, every answer pre-filled: morning or night person; work days and when you leave and get home (or your shift); workout days, when, how long and where; prep day and goal; what you eat. "Skip" uses the defaults.
- **A weekly plan timed to your routine.** On a workout night, a hands-off dish starts first, you train while it cooks, and you eat when it's ready: *"6:10 Start the sheet pan · 6:20 Train 45 min · 7:15 Eat"*. A slow-cooker dish starts before you leave. Quick dishes are cooked after training. Big batches turn into a leftovers night (no cooking).
- **What you eat** (setup step 5, and **Me → What I eat**): a diet (everything, pescatarian, vegetarian, vegan, no pork), allergies from Health Canada's priority list, and a quick taste quiz where each food is *fine*, *once in a while* or *never*.
  - **Allergies are never planned, no exceptions.** Each ingredient is checked by its food tag *and* by the words in its line (so imported recipes are checked too). It is swapped for a safe food with the same role (pasta → gluten-free pasta, milk → soy milk, cheese → left out), or the recipe is hidden and never planned. The app reminds you that it can't see inside packaged foods: always read labels.
  - **Never** works the same way. **Once in a while**: such a dinner comes up at most once a week, with a "Swap it anyway" button.
- **Pick your dinners**: the plan fills itself, and you can tap any night to choose from a short list that still fits that night (cooks on its own on a workout night; slow cooker or quick only on gym nights). Leftovers nights can be swapped too. The prep list and shopping list follow your picks.
- **Swap an ingredient in one tap**: on a recipe, tap an ingredient with ⇄ to pick a swap with the same role (chicken thighs → tofu, chickpeas…). Macros, the plan and the shopping list update.
- **Leftovers become tomorrow's lunch**, automatically. When there are none, a prep-ahead lunch (salad jars) fills in.
- **Prep day** shows what to make ahead for the next 7 days (breakfast jars, lunch jars, chopping for each dinner), about how long it takes, and a shopping list.
- **Today**: the next thing to do in big type, the day's timeline, the meals with their macros, and the day's total from the plan. No logging.
- **Protein**: a target from your weight and goal (general guide: 1.6 g/kg to get stronger, 1.8 to build muscle or lose fat, 1.2 otherwise), and a gentle nudge with one tap ("Add a protein snack every day") when the week is low.
- **Recipes database designed to grow**: ingredients, steps, hands-on and hands-off time, prep-ahead, tags, and estimated macros per portion. 15 sample recipes in English and French.
- **Import your recipes**: paste one recipe as text, or many as JSON. "Copy the ChatGPT prompt" gives ChatGPT the exact format to answer in. Ingredients not in the nutrient table are listed, and one tap can look them up on Open Food Facts (only the ingredient name is sent).
- **Me**: goal, body numbers (weight, height, optional body fat and waist; BMI with a note that it misreads people who build muscle), a simple supplements list with general information, their times in the plan, and a "check with a doctor or pharmacist" line.
- **Workouts tab**: today's or the next session, this week's sessions with a one-tap "Mark as done", a rest timer (60 s to 3 min, vibrates at the end), and the strength A/B sessions with sets, reps, rest and one cue per exercise. Or "my own program" (just the times); adding your own program is on the roadmap.
- **French and English**, one tap to switch. Light and dark follow the phone.
- Tip jar (the same as Trajet's), Roadmap page (`roadmap.html`).

## Privacy
No account, no ads, no tracking, no analytics. Everything you enter (routine, goal, body numbers, food choices and allergies, supplements, workouts done, your recipes) stays in your phone's browser (local storage) and never leaves it. **Me → Erase all my data on this phone** removes everything (tap twice).
The only network request the app can make is the optional Open Food Facts lookup, which sends ingredient names only.

## Macros: where the numbers come from
`data/foods.js` holds about 80 common foods with typical values per 100 g, of the kind published in Health Canada's free
[Canadian Nutrient File](https://food-nutrition.canada.ca/cnf-fce/). They were entered by hand for this prototype:
**checking each line against the CNF download is still to do** (the CNF site couldn't be reached from the build machine).
Missing foods can be looked up on [Open Food Facts](https://world.openfoodfacts.org) (ODbL) from the import screen.

## Add a recipe to the database
Copy a block in `data/recipes.js`. Each ingredient is `[grams, food key, English text, French text]`; macros are calculated, never typed.
To add a food, copy a line in `data/foods.js` and give it its tags (`t: ['dairy']`, `t: ['gluten']`…) so diets and allergies work. Swaps live in `SWAPS` in `index.html`.

## Run it yourself
Static files, no build: `index.html`, `roadmap.html`, `data/*.js`, `icons/`. Serve the folder from any web host.
Tests: `npm install`, then `npm test` (Playwright). If your Chromium doesn't match, `PW_CHROMIUM=/path/to/chrome npm test`.

## Credits
- Nutrient values: typical values in line with the Canadian Nutrient File, Health Canada (Open Government Licence – Canada)
- Optional lookups: Open Food Facts, ODbL
- Look and feel: the shared "Liquid Glass" design book of Trajet and Home Sweet Home
