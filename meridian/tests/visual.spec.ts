import { test, expect } from '@playwright/test';

test.describe('MERIDIAN FILE 04-A Comprehensive Phase 14 Visual Audit Captures', () => {
  test('Capture all Phase 14 Desktop Views: Home, Globes, 404 Arrival/Idle/Lock/Cleaned/Recovered, Receiver Presets, Scroll Anatomy & Trilingual', async ({
    browser,
  }) => {
    test.setTimeout(90_000);
    const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await desktopCtx.newPage();

    // 1. Home Hero & Earth Preview Globe
    await page.goto('/');
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'tests/artifacts/home-1440.png', fullPage: false });
    const homeGlobeBox = page.locator('main > section:first-child > .grid > div').nth(1);
    await homeGlobeBox.screenshot({ path: 'tests/artifacts/globe-home-preview.png' });

    // 2. Research Lab: Global Magnetosphere & Near-Earth Particle Inspection
    await page.goto('/research');
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'tests/artifacts/globe-research-lab.png', fullPage: false });

    await page.getByRole('button', { name: /NEAR-EARTH/i }).click();
    await page.getByRole('button', { name: 'LER (BGS)' }).click();
    await page.evaluate(() => {
      const lab = document.querySelector('canvas')?.closest('section');
      if (lab) lab.scrollIntoView({ behavior: 'instant', block: 'start' });
    });
    await page.waitForTimeout(650);
    await page.screenshot({ path: 'tests/artifacts/globe-particle-inspection.png', fullPage: false });

    // 3. 404 Arrival (captured live inside non-blocking 1450ms sweep) & Idle Static First Screen
    const res404 = await page.goto('/archive/field-data/sector-404');
    expect(res404?.status()).toBe(404);
    await page.waitForTimeout(280);
    await page.screenshot({ path: 'tests/artifacts/404-arrival-1440.png', fullPage: false });

    await page.waitForTimeout(1500);
    await page.screenshot({ path: 'tests/artifacts/404-idle-1440.png', fullPage: false });
    await page.screenshot({ path: 'tests/artifacts/404-idle-full-1440.png', fullPage: true });

    // Capture Side and Rear 3D receiver framing
    await page.getByRole('button', { name: 'SIDE', exact: true }).click();
    await page.waitForTimeout(550);
    await page.screenshot({ path: 'tests/artifacts/rx-side-1440.png', fullPage: false });

    await page.getByRole('button', { name: 'REAR', exact: true }).click();
    await page.waitForTimeout(550);
    await page.screenshot({ path: 'tests/artifacts/rx-rear-1440.png', fullPage: false });

    await page.getByRole('button', { name: 'FRONT', exact: true }).click();
    await page.waitForTimeout(450);

    // 4. Carrier Found (Locked), Signal Cleaned (Narrow Filter + Stage Chain), and Transmission Recovered
    await page.getByRole('button', { name: '[SWEEP BAND]' }).click();
    const tunerSlider = page.getByRole('slider', { name: /Receiver Frequency Tuner/i });
    await expect(tunerSlider).toBeEnabled({ timeout: 8000 });
    await page.getByRole('button', { name: '+0.10 MHz' }).click();
    await expect(page.getByText('CARRIER LOCKED', { exact: true })).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'tests/artifacts/404-carrier-found.png', fullPage: false });

    await page.getByRole('button', { name: 'NARROW 500 Hz' }).click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'tests/artifacts/404-signal-cleaned.png', fullPage: true });

    await page.getByRole('button', { name: '[DECODE BROADCAST]' }).click();
    await expect(
      page.getByText(/FINAL BROADCAST CAPTURED · NIGHT WATCH TRANSCRIPT/i)
    ).toBeVisible({ timeout: 8000 });
    await page.getByRole('button', { name: /\[\+\] INSPECT SUB-CARRIER BEACON PATTERN/i }).click();
    await page.waitForTimeout(450);
    await page.screenshot({ path: 'tests/artifacts/404-transmission-recovered.png', fullPage: true });

    // 4b. Haunted Addendum States: Reflection + Phantom Waterfall + 6-Chapter Scroll Stops
    await page.getByTestId('operator-reflection-toggle').click();
    await page.waitForTimeout(600);
    await page.getByTestId('chapter-1-listening-room').scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    await page.screenshot({ path: 'tests/artifacts/404-phantom-reflection.png', fullPage: false });

    for (const [label, frac] of [
      ['20', 0.2],
      ['40', 0.4],
      ['60', 0.6],
      ['80', 0.8],
      ['100', 1.0],
    ] as const) {
      await page.evaluate((f) => window.scrollTo(0, document.body.scrollHeight * f), frac);
      await page.waitForTimeout(300);
      await page.screenshot({ path: `tests/artifacts/404-chapters-${label}.png`, fullPage: false });
    }

    // 5. Actual Scroll-Driven Anatomy Explode Captures: Assembled -> Mid -> Full
    await page.getByRole('tab', { name: 'RECEIVER ANATOMY' }).click();
    await page.waitForTimeout(700);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'tests/artifacts/anatomy-assembled.png', fullPage: false });

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.55));
    await page.waitForTimeout(650);
    await page.screenshot({ path: 'tests/artifacts/anatomy-mid-explode.png', fullPage: false });

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.96));
    await page.waitForTimeout(650);
    await page.screenshot({ path: 'tests/artifacts/anatomy-full-explode.png', fullPage: false });

    // 6. Trilingual Verification
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByRole('tab', { name: 'SIGNAL TUNING' }).click();
    await page.getByRole('button', { name: /தமிழ்/i }).click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: 'tests/artifacts/404-tamil-1440.png', fullPage: false });

    await page.getByRole('button', { name: /हिन्दी/i }).click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: 'tests/artifacts/404-hindi-1440.png', fullPage: false });

    await desktopCtx.close();
  });

  test('Capture Phase 14 Mobile 360px Home, 404 Idle & Scroll Anatomy Screenshots', async ({
    browser,
  }) => {
    const mobileCtx = await browser.newContext({ viewport: { width: 360, height: 800 } });
    const page = await mobileCtx.newPage();

    await page.goto('/');
    await page.waitForTimeout(900);
    await page.screenshot({ path: 'tests/artifacts/home-360.png', fullPage: false });

    const res404 = await page.goto('/meridian-missing-record');
    expect(res404?.status()).toBe(404);
    await page.waitForTimeout(1600);
    await page.screenshot({ path: 'tests/artifacts/404-idle-360.png', fullPage: false });

    await page.getByRole('tab', { name: 'RECEIVER ANATOMY' }).click();
    await page.waitForTimeout(700);
    await page.evaluate(() => window.scrollTo(0, 900));
    await page.waitForTimeout(600);
    await page.screenshot({ path: 'tests/artifacts/anatomy-mobile.png', fullPage: false });

    await mobileCtx.close();

    // Reduced-Motion Verification Capture
    const reducedCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    const reducedPage = await reducedCtx.newPage();
    const resReduced = await reducedPage.goto('/archive/field-data/sector-404');
    expect(resReduced?.status()).toBe(404);
    await reducedPage.waitForTimeout(450);
    await reducedPage.screenshot({ path: 'tests/artifacts/404-reduced-motion.png', fullPage: false });
    await reducedCtx.close();
  });
});
