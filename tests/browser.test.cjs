'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const prefix = '/rep-theory/';
const storageKey = 'rep-theory.v1.workouts';
const files = {
  '': ['index.html', 'text/html; charset=utf-8'],
  'index.html': ['index.html', 'text/html; charset=utf-8'],
  'src/app.js': ['src/app.js', 'text/javascript; charset=utf-8'],
  'src/model.js': ['src/model.js', 'text/javascript; charset=utf-8'],
  'src/styles.css': ['src/styles.css', 'text/css; charset=utf-8']
};
let server, browser, baseURL;

before(async () => {
  server = http.createServer(async (req, res) => {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    const entry = pathname.startsWith(prefix) &&
      Object.hasOwn(files, pathname.slice(prefix.length)) &&
      files[pathname.slice(prefix.length)];
    if (!entry) { res.writeHead(404); res.end(); return; }
    try {
      const data = await fs.readFile(path.join(root, entry[0]));
      res.writeHead(200, { 'Content-Type': entry[1], 'Cache-Control': 'no-store' });
      res.end(data);
    } catch { res.writeHead(500); res.end(); }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  baseURL = 'http://127.0.0.1:' + server.address().port + prefix;
  browser = await chromium.launch();
});

after(async () => {
  try { if (browser) await browser.close(); }
  finally {
    if (server) {
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
    }
  }
});

function localDate(daysAgo = 0) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}
function fixture({ id, name, type, age = 0, demo = false, ...values }) {
  return { id, name, type, date: localDate(age), duration: 30, effort: 7,
    demo, notes: '', ...values };
}

async function session(fixtures, run, mobile = false) {
  const context = await browser.newContext({
    timezoneId: 'UTC', locale: 'en-US',
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 }
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    if (fixtures !== undefined) {
      await page.addInitScript(({ key, data }) => {
        if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(data));
      }, { key: storageKey, data: fixtures });
    }
    await page.goto(baseURL);
    await run(page);
    assert.deepEqual(errors, [], 'Uncaught browser errors');
  } finally { await context.close(); }
}

const nav = (page, name) => page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name, exact: true });
const metric = (page, label) => page.locator('.metric').filter({ has: page.locator('label', { hasText: label }) }).locator('.number');
async function assertMetric(page, label, value) {
  const locator = metric(page, label);
  await locator.waitFor();
  assert.equal((await locator.innerText()).trim(), value);
}
const row = (page, name) => page.getByRole('row').filter({ has: page.getByText(name, { exact: true }) });
async function createWorkout(page, workout) {
  await page.getByRole('button', { name: 'Log workout' }).click();
  const dialog = page.getByRole('dialog', { name: 'Log a workout' });
  await dialog.getByLabel('Discipline').selectOption(workout.type);
  await dialog.getByLabel('Date', { exact: true }).fill(localDate());
  await dialog.getByLabel('Duration (min)').fill(String(workout.duration));
  await dialog.getByLabel('Workout / movement name').fill(workout.name);
  if (workout.type === 'Running') await dialog.getByLabel('Distance (miles)').fill(String(workout.distance));
  if (workout.type === 'Weightlifting') {
    await dialog.getByLabel('Weight (lb)').fill(String(workout.weight));
    await dialog.getByLabel('Reps in set').fill(String(workout.reps));
  }
  if (workout.type === 'CrossFit') await dialog.getByLabel('Benchmark time (optional)').fill(workout.score);
  await dialog.getByRole('button', { name: 'Save workout' }).click();
  await dialog.waitFor({ state: 'hidden' });
}

test('default demo loads at repository subpath and charts render', { timeout: 30000 }, async () => {
  await session(undefined, async page => {
    await page.getByRole('heading', { name: 'Training rhythm' }).waitFor();
    assert.equal(await page.locator('.metric').count(), 4);
    assert.equal(await page.locator('.demo-pill').innerText(), 'DEMO DATA');
    assert.match(await page.locator('.data-notice').innerText(), /Synthetic demo entries: [1-9]/);
    assert.ok(Number(await metric(page, 'Sessions').innerText()) > 0);
    await nav(page, 'Training log').click();
    assert.ok(await page.getByRole('row').filter({ hasText: 'Demo' }).count() > 0);
    await page.getByLabel('Data source').selectOption('Personal');
    await page.getByText('Nothing logged in this view.', { exact: false }).waitFor();
  });
});

test('discipline, date and source filters recalculate metrics', { timeout: 30000 }, async () => {
  await session([
    fixture({ id: 'run', name: 'QA run', type: 'Running', distance: 3 }),
    fixture({ id: 'lift', name: 'QA lift', type: 'Weightlifting', weight: 100, reps: 5 }),
    fixture({ id: 'older', name: 'QA older run', type: 'Running', distance: 4, age: 20, demo: true }),
    fixture({ id: 'wod', name: 'QA demo WOD', type: 'CrossFit', score: '8:00', demo: true })
  ], async page => {
    await assertMetric(page, 'Sessions', '4');
    await assertMetric(page, 'Distance', '7 mi');
    await assertMetric(page, 'Logged lift volume', '500 lb');
    await page.getByRole('button', { name: 'Running', exact: true }).click();
    await assertMetric(page, 'Sessions', '2');
    await page.getByLabel('Date range').selectOption('14');
    await assertMetric(page, 'Sessions', '1');
    await assertMetric(page, 'Distance', '3 mi');
    await page.getByLabel('Data source').selectOption('Demo');
    await assertMetric(page, 'Sessions', '0');
    await page.getByLabel('Data source').selectOption('Personal');
    await assertMetric(page, 'Sessions', '1');
    await nav(page, 'Training log').click();
    await row(page, 'QA run').waitFor();
    assert.equal(await row(page, 'QA older run').count(), 0);
    assert.match(await row(page, 'QA run').innerText(), /Your entry/);
  });
});

test('add all disciplines, edit, search, persist, inspect records and delete', { timeout: 60000 }, async () => {
  await session([], async page => {
    await nav(page, 'Training log').click();
    await createWorkout(page, { type: 'Running', name: 'QA tempo run', duration: 30, distance: 3 });
    await createWorkout(page, { type: 'Weightlifting', name: 'QA squat', duration: 40, weight: 125, reps: 5 });
    await createWorkout(page, { type: 'CrossFit', name: 'QA benchmark', duration: 12, score: '9:30' });
    await row(page, 'QA tempo run').waitFor();
    assert.match(await row(page, 'QA squat').innerText(), /125 lb × 5/);
    assert.match(await row(page, 'QA benchmark').innerText(), /9:30/);
    assert.equal(await page.getByRole('row').filter({ hasText: 'Your entry' }).count(), 3);
    await page.getByRole('button', { name: 'Edit QA tempo run' }).click();
    const edit = page.getByRole('dialog', { name: 'Edit workout' });
    await edit.getByLabel('Distance (miles)').fill('4');
    await edit.getByRole('button', { name: 'Save workout' }).click();
    await edit.waitFor({ state: 'hidden' });
    assert.match(await row(page, 'QA tempo run').innerText(), /4 mi/);
    await page.getByRole('textbox', { name: 'Search workouts' }).fill('QA tempo');
    assert.equal(await page.getByRole('row').filter({ hasText: 'Your entry' }).count(), 1);
    await page.reload();
    await row(page, 'QA tempo run').waitFor();
    assert.match(await row(page, 'QA tempo run').innerText(), /4 mi/);
    assert.equal(await page.getByRole('row').filter({ hasText: 'Your entry' }).count(), 3);
    await nav(page, 'Personal records').click();
    await page.getByRole('heading', { name: 'QA squat', exact: true }).waitFor();
    assert.match(await page.locator('.record-card').filter({ hasText: 'QA squat' }).innerText(), /125 lb/);
    const runCards = page.locator('.record-card').filter({ hasText: 'QA tempo run' });
    assert.equal(await runCards.count(), 2);
    assert.ok((await runCards.allTextContents()).some(text => text.includes('4 mi')));
    await nav(page, 'Training log').click();
    page.once('dialog', dialog => dialog.dismiss());
    await page.getByRole('button', { name: 'Delete QA tempo run' }).click();
    await row(page, 'QA tempo run').waitFor();
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('button', { name: 'Delete QA tempo run' }).click();
    await row(page, 'QA tempo run').waitFor({ state: 'detached' });
    await page.reload();
    assert.equal(await row(page, 'QA tempo run').count(), 0);
    assert.equal(await page.getByRole('row').filter({ hasText: 'Your entry' }).count(), 2);
  });
});

test('theme persists and mobile navigation retains distinct demo and personal entries', { timeout: 30000 }, async () => {
  await session([
    fixture({ id: 'demo', name: 'QA demo lift', type: 'Weightlifting', weight: 100, reps: 5, demo: true }),
    fixture({ id: 'personal', name: 'QA personal run', type: 'Running', distance: 3 })
  ], async page => {
    await page.getByRole('button', { name: 'Dark mode' }).click();
    assert.equal(await page.locator('body').evaluate(el => el.classList.contains('dark')), true);
    await page.reload();
    await page.getByRole('button', { name: 'Light mode' }).waitFor();
    assert.equal(await page.locator('body').evaluate(el => el.classList.contains('dark')), true);
    await page.getByRole('button', { name: 'Light mode' }).click();
    await page.reload();
    await page.getByRole('button', { name: 'Dark mode' }).waitFor();
    assert.equal(await page.locator('body').evaluate(el => el.classList.contains('dark')), false);
    await nav(page, 'Training log').click();
    assert.match(await row(page, 'QA demo lift').innerText(), /Demo/);
    assert.match(await row(page, 'QA personal run').innerText(), /Your entry/);
    await page.getByLabel('Data source').selectOption('Demo');
    assert.equal(await row(page, 'QA personal run').count(), 0);
    await page.getByRole('button', { name: 'Edit QA demo lift' }).click();
    const edit = page.getByRole('dialog', { name: 'Edit workout' });
    await edit.getByLabel('Weight (lb)').fill('110');
    await edit.getByRole('button', { name: 'Save workout' }).click();
    await edit.waitFor({ state: 'hidden' });
    assert.match(await row(page, 'QA demo lift').innerText(), /Demo/);
    assert.match(await row(page, 'QA demo lift').innerText(), /110 lb/);
    await page.getByLabel('Data source').selectOption('Personal');
    assert.equal(await row(page, 'QA demo lift').count(), 0);
    await row(page, 'QA personal run').waitFor();
    await nav(page, 'Insights').click();
    await page.getByRole('heading', { name: 'Training time trend' }).waitFor();
  }, true);
});

test('calendar filters, month navigation and heatmap drill-down share the selected date', { timeout: 30000 }, async () => {
  const today = localDate(), yesterday = localDate(1);
  await session([
    fixture({ id: 'run-cal', name: 'Calendar run', type: 'Running', distance: 3 }),
    fixture({ id: 'lift-cal', name: 'Calendar demo lift', type: 'Weightlifting', weight: 100, reps: 5, demo: true }),
    fixture({ id: 'older-cal', name: 'Calendar previous run', type: 'Running', distance: 2, age: 1 })
  ], async page => {
    await nav(page, 'Calendar').click();
    const detail = page.locator('.calendar-detail');
    const month = page.locator('#calendar-month');
    const todayCell = page.locator('[data-calendar-date="' + today + '"]');
    const todayHeat = page.locator('[data-heat-date="' + today + '"]');
    await todayCell.waitFor();
    assert.match(await todayCell.getAttribute('aria-label'), /2 workouts, 60 minutes/);
    assert.match(await todayHeat.getAttribute('class'), /heat-3/);
    assert.match(await detail.innerText(), /Calendar demo lift/);
    await page.getByLabel('Data source').selectOption('Personal');
    assert.match(await todayCell.getAttribute('aria-label'), /1 workout, 30 minutes/);
    assert.equal(await detail.getByText('Calendar demo lift', { exact: true }).count(), 0);
    await page.getByRole('button', { name: 'Weightlifting', exact: true }).click();
    assert.match(await todayHeat.getAttribute('aria-label'), /0 workouts, 0 minutes/);
    await page.getByRole('button', { name: 'All training', exact: true }).click();
    const currentMonth = await month.innerText();
    await page.getByRole('button', { name: 'Previous month' }).click();
    assert.notEqual(await month.innerText(), currentMonth);
    await page.getByRole('button', { name: 'Today', exact: true }).click();
    assert.equal(await month.innerText(), currentMonth);
    await page.locator('[data-heat-date="' + yesterday + '"]').click();
    assert.equal(await page.locator('[data-calendar-date="' + yesterday + '"]').getAttribute('aria-pressed'), 'true');
    await detail.getByText('Calendar previous run', { exact: true }).waitFor();
  });
});

test('calendar logging, edit, delete and persistence refresh heatmap on mobile and dark mode', { timeout: 45000 }, async () => {
  const date = localDate(1);
  await session([], async page => {
    await nav(page, 'Calendar').click();
    await page.getByRole('button', { name: 'Dark mode' }).click();
    assert.equal(await page.locator('body').evaluate(el => el.classList.contains('dark')), true);
    await page.locator('[data-heat-date="' + date + '"]').click();
    await page.getByRole('button', { name: 'Log on this date' }).click();
    const dialog = page.getByRole('dialog', { name: 'Log a workout' });
    assert.equal(await dialog.getByLabel('Date', { exact: true }).inputValue(), date);
    await dialog.getByLabel('Discipline').selectOption('Running');
    await dialog.getByLabel('Duration (min)').fill('35');
    await dialog.getByLabel('Workout / movement name').fill('Calendar QA run');
    await dialog.getByLabel('Distance (miles)').fill('3');
    await dialog.getByRole('button', { name: 'Save workout' }).click();
    await dialog.waitFor({ state: 'hidden' });
    const heat = page.locator('[data-heat-date="' + date + '"]');
    const detail = page.locator('.calendar-detail');
    await detail.getByText('Calendar QA run', { exact: true }).waitFor();
    assert.match(await heat.getAttribute('class'), /heat-2/);
    await page.getByRole('button', { name: 'Edit Calendar QA run' }).click();
    const edit = page.getByRole('dialog', { name: 'Edit workout' });
    await edit.getByLabel('Duration (min)').fill('65');
    await edit.getByRole('button', { name: 'Save workout' }).click();
    await edit.waitFor({ state: 'hidden' });
    assert.match(await heat.getAttribute('class'), /heat-3/);
    await page.reload();
    await heat.click();
    await detail.getByText('Calendar QA run', { exact: true }).waitFor();
    assert.match(await heat.getAttribute('aria-label'), /1 workout, 65 minutes/);
    assert.equal(await page.locator('body').evaluate(el => el.classList.contains('dark')), true);
    page.once('dialog', d => d.accept());
    await page.getByRole('button', { name: 'Delete Calendar QA run' }).click();
    assert.match(await heat.getAttribute('aria-label'), /0 workouts, 0 minutes/);
    assert.equal(await detail.getByText('Calendar QA run', { exact: true }).count(), 0);
  }, true);
});
