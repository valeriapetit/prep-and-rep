// Cadence checks: run with  npm test  (needs Playwright's Chromium).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium, devices } from 'playwright';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const TYPES = { js: 'text/javascript', svg: 'image/svg+xml', html: 'text/html; charset=utf-8', png: 'image/png', webmanifest: 'application/json' };
let server, base, browser;
before(async () => {
  server = http.createServer(async (req, res) => {
    const p = req.url.split('?')[0], f = p === '/' ? 'index.html' : p.slice(1);
    try { res.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'text/plain' }).end(await readFile(ROOT + f)); } catch { res.writeHead(404).end(); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}/`;
  // on a machine whose Chromium doesn't match this Playwright version, set PW_CHROMIUM to its path
  browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
});
after(async () => { await browser?.close(); server?.close(); });

/* a phone that already finished setup, on Monday 15:00, with a sheet-pan dinner planned for Monday */
async function phone({ now = '2026-12-14T15:00', state } = {}) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], locale: 'en-CA' });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
  const s = state !== undefined ? state : { lang: 'en', setup: { done: true, chrono: 'morning', workDays: [0, 1, 2, 3, 4], leave: '08:00', home: '18:00', trainDays: [0, 2, 4], trainWhen: 'after', trainLen: 45, prepDay: 6, people: 1 },
    plans: { '2026-12-14': { d: ['sheet-pan-chicken', 'shrimp-stirfry', 'tofu-tray', 'burrito-bowl', 'sheet-pan-salmon', 'chicken-pasta', 'lentil-dal'], b: 'overnight-oats', s: [true, false, true, false, true, false, false] } } };
  await page.addInitScript(([n, st]) => { window.__cadenceNow = n; if (st && !localStorage.getItem('cadence.v1')) localStorage.setItem('cadence.v1', JSON.stringify(st)); }, [now, s]);
  await page.goto(base);
  return { ctx, page, errors };
}

test('first visit opens the 5-step setup, and Next ×5 plans the week', async () => {
  const { ctx, page, errors } = await phone({ state: null });
  await page.evaluate(() => localStorage.clear()); await page.reload();
  assert.ok(await page.locator('#setup[open]').count());
  for (let i = 0; i < 5; i++) await page.click('#sNext');
  assert.equal(await page.locator('#setup[open]').count(), 0);
  assert.equal(await page.locator('#v-week .day').count(), 7);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('workout night: start the sheet pan at 6:10, train, eat at 7:15', async () => {
  const { ctx, page, errors } = await phone();
  const tl = await page.locator('#v-today .tl').innerText();
  assert.match(tl, /6:10 p\.m\.\s+🔥\s+Start Sheet-pan chicken/);
  assert.match(tl, /6:20 p\.m\.\s+🏋️\s+Train · 45 min/);
  assert.match(tl, /7:15 p\.m\.\s+🍽️\s+Eat: Sheet-pan chicken/);
  // leftovers of Monday's dinner are Tuesday's lunch
  await page.click('#tab-week'); await page.click('[data-day="2026-12-15"]');
  assert.match(await page.locator('#v-week .daybody').innerText(), /Leftovers: Sheet-pan chicken/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('HIG: every visible button, chip, menu and link is at least 44 px tall, on every tab', async () => {
  const { ctx, page } = await phone();
  for (const tab of ['today', 'week', 'workouts', 'recipes', 'me']) {
    await page.click(`#tab-${tab}`);
    const small = await page.evaluate(() => [...document.querySelectorAll('button,select,summary,.chip,a.link,input')]
      .filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height && !e.closest('dialog:not([open])'); })
      .map(e => ({ what: e.id || e.className || e.tagName, h: Math.round(e.getBoundingClientRect().height) })).filter(x => x.h < 44));
    assert.deepEqual(small, [], tab);
  }
  await ctx.close();
});

test('import: a pasted text recipe is read, macros estimated, unknown ingredients listed', async () => {
  const { ctx, page } = await phone();
  await page.click('#tab-recipes'); await page.click('#importOpen');
  await page.fill('#impTxt', 'Garlic chicken\nServes 3\nPrep time: 10 min\nCook time: 25 min\nIngredients\n- 700 g chicken breast\n- 2 tbsp butter\n- 1 cup rice\n- 1 bunch asparagus\n- salt\nSteps\n1. Bake.');
  await page.click('#impRead');
  const out = await page.locator('#impOut').innerText();
  assert.match(out, /Makes 3 portions · 10 min hands-on · 25 min on its own/);
  assert.match(out, /Not counted in the macros: 1 bunch asparagus/);
  await page.click('#impSave');
  assert.match(await page.locator('#v-recipes').innerText(), /Garlic chicken/);
  await ctx.close();
});

test('import: ChatGPT JSON', async () => {
  const { ctx, page } = await phone();
  await page.click('#tab-recipes'); await page.click('#importOpen');
  await page.fill('#impTxt', JSON.stringify({ recipes: [{ name: 'Salmon bowl', kind: 'dinner', serves: 2, handsOn: 10, handsOff: 20, method: 'oven', ingredients: [{ text: '300 g salmon', grams: 300 }, { text: '150 g rice', grams: 150 }, { text: 'salt', grams: 0 }], steps: ['Bake.'] }] }));
  await page.click('#impRead');
  const out = await page.locator('#impOut').innerText();
  assert.match(out, /586 kcal · 35 g protein per portion/);
  assert.doesNotMatch(out, /Not counted/);
  await ctx.close();
});

test('protein: a target from the weight, and a gentle nudge when the week is low', async () => {
  const { ctx, page } = await phone();
  await page.click('#tab-me'); await page.fill('#wIn', '90'); await page.fill('#hIn', '170'); await page.click('#saveBody');
  assert.match(await page.locator('#v-me').innerText(), /BMI/);
  await page.click('#tab-week');
  assert.match(await page.locator('#v-week').innerText(), /under your 144 g target/);
  await ctx.close();
});

test('erase: two taps remove everything on the phone', async () => {
  const { ctx, page } = await phone();
  await page.click('#tab-me'); await page.click('[data-qs=creatine]');
  await page.click('#eraseBtn'); await page.click('#eraseBtn');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('cadence.v1') || 'null')?.supps?.length || 0), 0);
  assert.ok(await page.locator('#setup[open]').count());
  await ctx.close();
});

test('French: one tap switches every word', async () => {
  const { ctx, page } = await phone();
  await page.click('#langBtn');
  const tl = await page.locator('#v-today .tl').innerText();
  assert.match(tl, /18 h 10/); assert.match(tl, /Lance Plaque de poulet/);
  await ctx.close();
});

test('gym nights: nothing cooks while you are out', async () => {
  const st = { lang: 'en', setup: { done: true, chrono: 'morning', workDays: [0, 1, 2, 3, 4], leave: '08:00', home: '18:00', trainDays: [0, 2, 4], trainWhen: 'after', trainWhere: 'gym', trainLen: 45, prepDay: 6, people: 1 } };
  const { ctx, page, errors } = await phone({ state: st });
  for (const day of ['2026-12-14', '2026-12-16', '2026-12-18']) {
    await page.click('#tab-week'); await page.click(`[data-day="${day}"]`);
    const tl = await page.locator('#v-week .daybody .tl').innerText();
    const train = tl.indexOf('Train'), oven = tl.search(/🔥/);
    assert.ok(oven === -1 || oven > train, `${day}: something is started before training\n${tl}`);
    await page.click(`[data-day="${day}"]`);
  }
  assert.deepEqual(errors, []);
  await ctx.close();
});

/* ---------- alpha 0.2: what you eat, swaps, picking dinners, workouts ---------- */
const ME = { lang: 'en', setup: { done: true, chrono: 'morning', workDays: [0, 1, 2, 3, 4], leave: '08:00', home: '18:00', trainDays: [0, 2, 4], trainWhen: 'after', trainWhere: 'home', trainLen: 45, prepDay: 6, people: 1 } };
const withFood = food => ({ ...ME, food: { diet: 'all', allergens: [], prefs: {}, swapOn: {}, ingSwaps: {}, ...food } });
/* every meal planned this week and next, with the tags of each ingredient as the app sees them */
const planned = page => page.evaluate(() => {
  const out = [];
  for (const w of [0, 7]) for (const m of weekMeals(addDays(monday(NOW()), w)))
    for (const x of [m.b, m.l, m.d, m.s]) { const r = x && x.id && R(x.id); if (r) out.push({ id: r.id, kind: r.kind, left: !!x.left, blocked: r._fit.blocked, some: r._fit.some, tags: r.ing.flatMap(i => [...ingMarks(i)]) }); }
  return out;
});

test('allergens: never planned, swapped for a safe food or left out', async () => {
  const { ctx, page, errors } = await phone({ state: withFood({ allergens: ['dairy', 'gluten'] }) });
  const meals = await planned(page);
  assert.ok(meals.length > 20);
  for (const m of meals) { assert.equal(m.blocked, false, m.id); assert.deepEqual(m.tags.filter(t => t === 'dairy' || t === 'gluten'), [], m.id); }
  await page.click('#tab-recipes'); await page.click('#v-recipes [data-open="chicken-pasta"]');
  const sheet = await page.locator('#recipeIn').innerText();
  assert.match(sheet, /Made for you: .*gluten-free pasta instead of pasta.*no parmesan/);
  assert.match(sheet, /always read the labels/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('vegan: no meat, fish, eggs, dairy or honey in the plan', async () => {
  const { ctx, page, errors } = await phone({ state: withFood({ diet: 'vegan' }) });
  for (const m of await planned(page)) assert.deepEqual(m.tags.filter(t => ['poultry', 'meat', 'fish', 'shellfish', 'egg', 'dairy', 'honey'].includes(t)), [], m.id);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('no safe swap: the recipe is hidden from Recipes and never planned', async () => {
  const { ctx, page, errors } = await phone({ state: withFood({ diet: 'vegan', allergens: ['soy'], prefs: { legume: 'never' } }) });
  for (const m of await planned(page)) assert.equal(m.blocked, false, m.id);
  await page.click('#tab-recipes');
  assert.match(await page.locator('#v-recipes').innerText(), /hidden: they don’t fit what you eat/);
  assert.equal(await page.locator('#v-recipes [data-open="sheet-pan-chicken"]').count(), 0);
  await page.click('#showBlocked');
  assert.equal(await page.locator('#v-recipes [data-open="sheet-pan-chicken"]').count(), 1);
  await page.click('[data-open="sheet-pan-chicken"]');
  assert.match(await page.locator('#recipeIn').innerText(), /Not for you/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('once in a while: at most one such dinner a week; never: swapped out', async () => {
  const { ctx, page, errors } = await phone({ state: withFood({ prefs: { chicken: 'some', fish: 'never' } }) });
  const meals = await planned(page);
  for (const w of [0, 1]) {
    const dinners = await page.evaluate(w => weekPlan(addDays(monday(NOW()), 7 * w)).d.filter(id => id && id !== 'left'), w);
    const withChicken = [...new Set(dinners)].filter(id => meals.find(m => m.id === id)?.some.includes('chicken'));
    assert.ok(withChicken.length <= 1, `week ${w}: ${withChicken}`);
  }
  for (const m of meals) assert.ok(!m.tags.includes('fish'), m.id);
  // "Swap it anyway" turns a once-in-a-while recipe into a swapped one
  await page.click('#tab-recipes'); await page.click('#v-recipes [data-open="chicken-pasta"]');
  assert.match(await page.locator('#recipeIn').innerText(), /only once in a while/);
  await page.click('[data-swapon="chicken-pasta"]');
  assert.match(await page.locator('#recipeIn').innerText(), /Made for you: chicken thighs instead of chicken breasts|Made for you: firm tofu/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('ingredient swap: one tap on chicken thighs → tofu, macros and shopping list follow', async () => {
  const { ctx, page, errors } = await phone();
  await page.click('#tab-recipes'); await page.click('#v-recipes [data-open="sheet-pan-chicken"]');
  const before = await page.locator('#recipeIn p.num').innerText();
  await page.click('#recipeIn [data-ing="0"]');
  const chips = page.locator('#recipeIn [data-iswap="0"]');
  assert.ok(await chips.count() >= 3);
  for (const h of await chips.evaluateAll(es => es.map(e => e.getBoundingClientRect().height))) assert.ok(h >= 44);
  await page.click('#recipeIn [data-iswap="0"][data-to="tofu"]');
  const sheet = await page.locator('#recipeIn').innerText();
  assert.match(sheet, /firm tofu · 600 g/); assert.match(sheet, /instead of 600 g boneless chicken thighs/);
  assert.notEqual(await page.locator('#recipeIn p.num').innerText(), before);
  const shop = await page.evaluate(() => shoppingList(addDays(monday(NOW()), -1)).map(x => x.name).join('|'));
  assert.match(shop, /tofu/); assert.doesNotMatch(shop, /chicken thigh/);
  // back to the original
  await page.click('#recipeIn [data-ing="0"]'); await page.click('#recipeIn [data-iswap="0"][data-to="orig"]');
  assert.doesNotMatch(await page.locator('#recipeIn').innerText(), /firm tofu/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('pick a dinner: a short list that fits the night, kept after reload', async () => {
  const { ctx, page, errors } = await phone();
  await page.click('#tab-week'); await page.click('[data-day="2026-12-16"]'); await page.click('[data-pick="2"]');
  const ids = await page.locator('#pickIn [data-choose]:not([data-choose="*"])').evaluateAll(es => es.map(e => e.dataset.choose));
  assert.ok(ids.length >= 2 && ids.length <= 8);
  const ok = await page.evaluate(ids => ids.every(id => dinnerOk(R(id), 2)), ids);   // a workout night: cooks on its own
  assert.ok(ok);
  const pickId = ids.find(id => id !== 'tofu-tray');
  await page.click(`#pickIn [data-choose="${pickId}"]`);
  const name = await page.evaluate(id => rn(R(id)), pickId);
  assert.match(await page.locator('#toast').innerText(), /Prep and shopping list updated/);
  await page.reload(); await page.click('#tab-week');
  assert.match(await page.locator('#v-week .day').nth(2).innerText(), new RegExp(name));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('workouts tab: today’s session, mark it done, rest timer', async () => {
  const { ctx, page, errors } = await phone();
  await page.click('#tab-workouts');
  const v = await page.locator('#v-workouts').innerText();
  assert.match(v, /Today's session/i); assert.match(v, /Strength [AB]/); assert.match(v, /0 of 3 done this week/);
  await page.click('#v-workouts .btn[data-done="2026-12-14"]');
  assert.match(await page.locator('#v-workouts').innerText(), /1 of 3 done this week/);
  await page.click('[data-rest="90"]');
  assert.match(await page.locator('#restOut').innerText(), /^1:(30|29)$/);
  await page.click('[data-rest="0"]');
  assert.equal(await page.locator('#restOut').count(), 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('setup step 5: diet, allergens and tastes are saved', async () => {
  const { ctx, page, errors } = await phone({ state: null });
  await page.evaluate(() => localStorage.clear()); await page.reload();
  for (let i = 0; i < 4; i++) await page.click('#sNext');
  await page.click('[data-fdiet="veg"]'); await page.click('[data-falg="peanut"]');
  await page.click('[data-fpref="mushroom"]'); await page.click('[data-fpref="mushroom"]');
  await page.click('#sNext');
  const f = await page.evaluate(() => JSON.parse(localStorage.getItem('cadence.v1')).food);
  assert.equal(f.diet, 'veg'); assert.deepEqual(f.allergens, ['peanut']); assert.equal(f.prefs.mushroom, 'never');
  assert.deepEqual(errors, []);
  await ctx.close();
});
