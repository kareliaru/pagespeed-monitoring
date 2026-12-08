import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

import { compareResult } from '../utils/compare.mjs';
import { KEY_MAP, DISPLAY_NAMES } from '../utils/labels.mjs';
import { createReportHelpers } from '../utils/reportHelpers.mjs';
import { getProjectTitle, getProjectUrl } from '../utils/projects.mjs';

const project = process.env.PAGE_SPEED_PROJECT || process.env.PROJECT || 'example';
const targetUrl = process.env.PAGE_SPEED_URL || getProjectUrl(project);
const projectTitle = getProjectTitle(project);


test.setTimeout(300000);

/**
 * Первый прогревочный запуск PageSpeed.
 * Данные не собираются и не записываются.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} url
 */
async function prevRunTest(page, url) {
  await page.goto('https://pagespeed.web.dev');

  await page.getByRole('button', { name: 'Ok, Got it' }).click();

  await page.locator('#i2').fill(url);
  await page.getByRole('button', { name: 'Analyze' }).click();

  const mobileTab = page.getByRole('tab', { name: 'Mobile' });
  const desktopTab = page.getByRole('tab', { name: 'Desktop' });

  await expect(mobileTab).toBeVisible({ timeout: 100000 });
  await expect(desktopTab).toBeVisible({ timeout: 100000 });

  const reports = page.locator('.lh-vars');

  const mobileRoot = reports.nth(0);
  const desktopRoot = reports.nth(1);

  
  await mobileTab.click();

  await expect(mobileTab).toHaveAttribute(
    'aria-selected',
    'true',
    { timeout: 100000 }
  );

  await expect(
    mobileRoot
      .locator(
        '.lh-scores-header a[href="#performance"] .lh-gauge__percentage'
      )
      .first()
  ).toHaveText(/\d+/, { timeout: 100000 });

  await expect(
    mobileRoot
      .locator('.lh-metrics-container .lh-metric__value')
      .first()
  ).toHaveText(/\S+/, { timeout: 100000 });

  await page.waitForTimeout(2000);

 
  await desktopTab.click();

  await expect(desktopTab).toHaveAttribute(
    'aria-selected',
    'true',
    { timeout: 100000 }
  );

  await expect(
    desktopRoot
      .locator(
        '.lh-scores-header a[href="#performance"] .lh-gauge__percentage'
      )
      .first()
  ).toHaveText(/\d+/, { timeout: 100000 });

  await expect(
    desktopRoot
      .locator('.lh-metrics-container .lh-metric__value')
      .first()
  ).toHaveText(/\S+/, { timeout: 100000 });

  await page.waitForTimeout(2000);
}

test(`${project.toUpperCase()} – метрики`, async ({ page }) => {

  await prevRunTest(page, targetUrl);

  const DATA_DIR = 'runPageSpeed';
  const CURRENT = path.join(DATA_DIR, `runs${projectTitle}Data.json`);
  const PREV = path.join(DATA_DIR, `prev${projectTitle}Data.json`);
  const SUMMARY_DIR = path.join(DATA_DIR, 'summary', project);

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(SUMMARY_DIR, { recursive: true });

  if (fs.existsSync(CURRENT)) {
    fs.copyFileSync(CURRENT, PREV);
  }

  const prevSnapshot = fs.existsSync(PREV)
    ? JSON.parse(fs.readFileSync(PREV, 'utf-8'))
    : null;

  // Второй запуск — рабочий, с последующим сбором данных.
  await page.goto('https://pagespeed.web.dev');

  // Cookie уже приняты во время прогревочного запуска,
  // поэтому повторно кнопку Ok, Got it не нажимаем.
  await page.locator('#i2').fill(targetUrl);
  await page.getByRole('button', { name: 'Analyze' }).click();

  const date = new Date();

  const runDate = new Intl.DateTimeFormat('ru-RU', {
    timeZone: process.env.TZ || 'Europe/Amsterdam',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);

  const runId = date.toISOString();

  const mobileTab = page.getByRole('tab', { name: 'Mobile' });
  const desktopTab = page.getByRole('tab', { name: 'Desktop' });

  await expect(mobileTab).toBeVisible({ timeout: 100000 });
  await expect(desktopTab).toBeVisible({ timeout: 100000 });

  const reports = page.locator('.lh-vars');

  function norm(s) {
    return s
      ?.replace(/\u00A0/g, ' ')
      .replace(',', '.')
      .replace(/\s*(сек\.?|с|sec|s)\s*$/i, '')
      .replace(/\s*(мс|ms|m)\s*$/i, '')
      .replace(/^н\/д$/i, '–')
      .trim();
  }

  async function readScoresFrom(reportRoot) {
    const header = reportRoot.locator('.lh-scores-header').first();

    const getScore = async (href) => {
      return (
        await header
          .locator(`a[href="${href}"] .lh-gauge__percentage`)
          .innerText()
      )?.trim();
    };

    return {
      performance: await getScore('#performance'),
      accessibility: await getScore('#accessibility'),
      bestPractices: await getScore('#best-practices'),
      seo: await getScore('#seo'),
    };
  }

  async function readMetricsFrom(reportRoot) {
    const container = reportRoot.locator('.lh-metrics-container').first();
    const items = container.locator(':scope > .lh-metric');
    const count = await items.count();
    const result = {};

    if (count === 0) {
      return null;
    }

    for (let i = 0; i < count; i++) {
      const item = items.nth(i);

      const title = (
        await item.locator('.lh-metric__title').innerText()
      )?.trim();

      const rawValue = (
        await item.locator('.lh-metric__value').innerText()
      )?.trim();

      result[title] = norm(rawValue);
    }

    return result;
  }

  async function readExtraBlock(root) {
    const items = root.locator(':scope > .PZeSbe');
    const count = await items.count();
    const result = {};

    if (count === 0) {
      return null;
    }

    for (let i = 0; i < count; i++) {
      const item = items.nth(i);

      const key = (
        await item.locator('a.eNGozb').first().innerText()
      )?.trim();

      const rawValue = (
        await item.locator('.QKDQJb .cOTkPe').first().innerText()
      )?.trim();

      result[key] = norm(rawValue);
    }

    return result;
  }

  async function waitForTabData(tab, reportRoot, extraRoot) {
    await tab.click();

    await expect(tab).toHaveAttribute(
      'aria-selected',
      'true',
      { timeout: 100000 }
    );

    await expect(
      reportRoot
        .locator(
          '.lh-scores-header a[href="#performance"] .lh-gauge__percentage'
        )
        .first()
    ).toHaveText(/\d+/, { timeout: 100000 });

    await expect(
      reportRoot
        .locator('.lh-metrics-container .lh-metric__value')
        .first()
    ).toHaveText(/\S+/, { timeout: 100000 });

    await page.waitForTimeout(2000);

    if (await extraRoot.count()) {
      await page.waitForTimeout(500);
    }
  }

  const mobileRoot = reports.nth(0);
  const desktopRoot = reports.nth(1);

  const container = page.locator('.OyzgL');

  const mobileContainer = container.nth(0);
  const desktopContainer = container.nth(1);

  await waitForTabData(
    mobileTab,
    mobileRoot,
    mobileContainer
  );

  const mobileScores = await readScoresFrom(mobileRoot);
  const mobileMetrics = await readMetricsFrom(mobileRoot);
  const mobileMetricsExtra = await readExtraBlock(mobileContainer);

  await waitForTabData(
    desktopTab,
    desktopRoot,
    desktopContainer
  );

  const desktopScores = await readScoresFrom(desktopRoot);
  const desktopMetrics = await readMetricsFrom(desktopRoot);
  const desktopMetricsExtra = await readExtraBlock(desktopContainer);

  const url = page.locator('a[href*="cruxvis.withgoogle.com"]').nth(2);
  let historyUrl = null;

  if (await url.isVisible()) {
    historyUrl = await url.getAttribute('href');
  }

  let data = {};

  if (fs.existsSync(CURRENT)) {
    data = JSON.parse(fs.readFileSync(CURRENT, 'utf-8'));
  }

  data[project] = {
    runId,
    runDate,
    exchange: project,
    reportUrl: page.url(),
    historyUrl,
    mobile: {
      scores: mobileScores,
      lab: mobileMetrics,
      extra: mobileMetricsExtra,
    },
    desktop: {
      scores: desktopScores,
      lab: desktopMetrics,
      extra: desktopMetricsExtra,
    },
  };

  fs.writeFileSync(
    CURRENT,
    JSON.stringify(data, null, 2),
    'utf-8'
  );

  const current = JSON.parse(
    fs.readFileSync(CURRENT, 'utf-8')
  );

  const diff = compareResult(
    prevSnapshot,
    current,
    project
  );

  const summaryJsonFile = path.join(
    SUMMARY_DIR,
    `${project}Summary.json`
  );

  fs.writeFileSync(
    summaryJsonFile,
    JSON.stringify(diff, null, 2),
    'utf-8'
  );

  function getLabel(key) {
    const shortKey = KEY_MAP[key] || key;
    return DISPLAY_NAMES[shortKey] || shortKey;
  }

  const { renderBlock } = createReportHelpers({ getLabel });

  const summaryMdFile = path.join(
    SUMMARY_DIR,
    `${project}Summary.md`
  );

  const currentProject = current?.[project] ?? {};

  const md = [
    `# ${projectTitle} — сводка PageSpeed`,
    `**Дата предыдущего прогона:** ${diff.prevRunDate ?? '—'}`,
    `**Дата текущего прогона:** ${diff.currentRunDate ?? '—'}`,
    `Ссылка на отчёт: ${currentProject.reportUrl ?? '—'}`,
    `CrUX история: ${currentProject.historyUrl ?? '—'}`,

    `## Desktop`,
    renderBlock(
      'Оценки (scores) Выше- лучше',
      diff.desktop?.scores
    ).trimEnd(),

    renderBlock(
      'Лаб. метрики (lab) Ниже- лучше',
      diff.desktop?.lab
    ).trimEnd(),

    renderBlock(
      'Полевые метрики (extra) Ниже- лучше',
      diff.desktop?.extra
    ).trimEnd(),

    `## Mobile`,
    renderBlock(
      'Оценки (scores) Выше- лучше',
      diff.mobile?.scores
    ).trimEnd(),

    renderBlock(
      'Лаб. метрики (lab) Ниже- лучше',
      diff.mobile?.lab
    ).trimEnd(),

    renderBlock(
      'Полевые метрики (extra) Ниже- лучше',
      diff.mobile?.extra
    ).trimEnd(),
  ].join('\n');

  fs.writeFileSync(
    summaryMdFile,
    md,
    'utf-8'
  );
});