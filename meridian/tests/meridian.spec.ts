import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('MERIDIAN FILE 04-A Containment, Global Audio, Digital Twin, IGRF-14 Lab & Accessibility QA', () => {
  test('Gate 1 & 2: Valid routes/assets return HTTP 200; shallow, nested, fuzz & invalid slug URLs return genuine HTTP 404', async ({
    request,
  }) => {
    const validRoutes = [
      '/',
      '/observatory',
      '/archive',
      '/research',
      '/field-notes',
      '/archive/anomaly-1992-03',
      '/field-notes/night-watch-march-1992',
      '/favicon.ico',
      '/models/meridian-receiver-07a.glb',
    ];

    for (const route of validRoutes) {
      const res = await request.get(route, { maxRedirects: 0 });
      expect(res.status(), `Expected 200 for ${route}`).toBe(200);
    }

    const missingRoutes = [
      '/meridian-missing-record',
      '/archive/field-data/sector-404',
      '/observatory/1992/unknown-section',
      '/a/b/c/deeply/missing/route',
      '/archive/nonexistent-record-slug',
      '/field-notes/nonexistent-note-slug',
      '/fuzz%20path/probe-%E0%A4%A/deep',
      '/unicode-probe-%CE%BB/sector-99',
    ];

    for (const route of missingRoutes) {
      const resGet = await request.get(route, { maxRedirects: 0 });
      expect(resGet.status(), `Expected direct HTTP 404 GET for ${route}`).toBe(404);
      const html = await resGet.text();
      expect(html).toContain('MERIDIAN');
      expect(html).toContain('RETURN HOME');

      const resHead = await request.head(route, { maxRedirects: 0 });
      expect(resHead.status(), `Expected direct HTTP 404 HEAD for ${route}`).toBe(404);
    }
  });

  test('Global Audio Default-OFF, Home Alignment, Arrival Skip, WAI-ARIA Tabs, Digital Twin -> Anatomy Jump & Overload E2E', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const failedAssets: string[] = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (!text.includes('the server responded with a status of 404 (Not Found)')) {
          consoleErrors.push(text);
        }
      }
    });
    page.on('response', (res) => {
      const url = res.url();
      if (res.status() >= 400 && !url.includes('/archive/field-data/sector-404')) {
        failedAssets.push(`${res.status()} ${url}`);
      }
    });

    // 1. Check Homepage top alignment + preview mode (no heavy inspector on /) + shared sound toggle OFF by default
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('button', { name: /Enable station sound synthesizer/i })).toBeVisible();
    expect(await page.evaluate(() => window.__meridianAudioState?.())).toBe('disposed');

    await expect(page.getByText(/NEAR-EARTH IGRF-14 INSET/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /OPEN MAGNETOSPHERE LAB/i })).toBeVisible();
    await expect(page.getByText(/SOLAR WIND P_sw/i)).toHaveCount(0);

    const alignmentDelta = await page.evaluate(() => {
      const heroCols = document.querySelectorAll('main > section:first-child > .grid > div');
      if (heroCols.length < 2) return 999;
      return Math.abs(heroCols[0].getBoundingClientRect().top - heroCols[1].getBoundingClientRect().top);
    });
    expect(alignmentDelta).toBeLessThan(14);

    // 2. Navigate to 404 console: verify zero-CLS Arrival Skip overlay, above-the-fold FIND CARRIER + HTTP 404 preservation
    const response = await page.goto('/archive/field-data/sector-404');
    expect(response?.status()).toBe(404);
    await expect(page.getByText(/HTTP 404 · STATION OFF AIR/i)).toBeVisible();
    await expect(page.getByText('/archive/field-data/sector-404').first()).toBeVisible();

    const findCarrierBtn = page.getByRole('button', { name: '[FIND CARRIER]' });
    await expect(findCarrierBtn).toBeVisible();
    const findCarrierBox = await findCarrierBtn.boundingBox();
    expect(findCarrierBox).not.toBeNull();
    expect((findCarrierBox?.y ?? 9999) + (findCarrierBox?.height ?? 0)).toBeLessThanOrEqual(900);

    const skipBtn = page.getByRole('button', { name: /SKIP .*ACQUISITION/i });
    try {
      if (await skipBtn.isVisible()) {
        await skipBtn.click({ timeout: 900 });
      }
    } catch {
      // Bounded 1.15s arrival choreography completed naturally during click
    }
    await expect(skipBtn).toBeHidden({ timeout: 2500 });

    const reloadRes = await page.reload();
    expect(reloadRes?.status()).toBe(404);
    await expect(page.getByText('/archive/field-data/sector-404').first()).toBeVisible();

    // 3. Trilingual Switching live on active 404 page
    await page.getByRole('button', { name: /தமிழ்/i }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ta');
    await expect(page.getByRole('heading', { name: /நிலையம் 07/ })).toBeVisible();

    await page.getByRole('button', { name: /हिन्दी/i }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
    await expect(page.getByRole('heading', { name: /श्रवण केंद्र 07/ })).toBeVisible();

    await page.getByRole('button', { name: /^EN/ }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByText(/HTTP 404 · STATION OFF AIR/i)).toBeVisible();

    // 4. Single Global Header Audio Control: no duplicate deck toggle, starts disposed -> click enables shared context -> mute silences -> return Home keeps single context cleanly
    await expect(page.getByRole('button', { name: /AUDIO:/i })).toHaveCount(0);
    const headerSoundBtn = page
      .getByRole('button', { name: /SOUND: OFF|SOUND: ON|Enable station sound|Mute all station audio/i })
      .first();
    await expect(headerSoundBtn).toBeVisible();
    await expect(headerSoundBtn).toHaveAttribute('aria-pressed', 'false');
    await expect(headerSoundBtn).toHaveAttribute('title', /Sound is off until enabled/i);
    await expect(page.getByText('Sound is off until enabled')).toBeVisible();
    expect(await page.evaluate(() => window.__meridianAudioState?.())).toBe('disposed');

    await headerSoundBtn.click();
    await expect(headerSoundBtn).toHaveAttribute('aria-pressed', 'true');
    const stateAfterEnable = await page.evaluate(() => window.__meridianAudioState?.());
    expect(['running', 'suspended']).toContain(stateAfterEnable);

    await headerSoundBtn.click();
    await expect(headerSoundBtn).toHaveAttribute('aria-pressed', 'false');
    expect(await page.evaluate(() => window.__meridianAudioState?.())).toBe('muted');

    // Re-enable, then verify tab-visibility suspension mutes immediately & never auto-resumes on return
    await headerSoundBtn.click();
    await expect(headerSoundBtn).toHaveAttribute('aria-pressed', 'true');
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect.poll(async () => page.evaluate(() => window.__meridianAudioState?.())).toBe('muted');
    await expect(headerSoundBtn).toHaveAttribute('aria-pressed', 'false');
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect.poll(async () => page.evaluate(() => window.__meridianAudioState?.())).toBe('muted');

    // Re-enable before returning Home later
    await headerSoundBtn.click();
    await expect(headerSoundBtn).toHaveAttribute('aria-pressed', 'true');

    // 5. Check RF overload clipping alert when RF Gain pushed > 0.91, then recover cleanly
    const rfGainSlider = page.getByRole('slider', { name: 'RF GAIN' });
    await rfGainSlider.fill('1');
    await rfGainSlider.dispatchEvent('change');
    await expect(page.getByText(/FRONT-END OVERLOAD \/ CLIPPING/i).first()).toBeVisible();
    await rfGainSlider.fill('0.78');
    await rfGainSlider.dispatchEvent('change');
    await expect(page.getByText(/FRONT-END OVERLOAD \/ CLIPPING/i)).toHaveCount(0);

    // 6. Tuning + NARROW 500 Hz IF filter + Sweep + Lock + Decode + CRC Pass + Secret Beacon
    const narrowBtn = page.getByRole('button', { name: 'NARROW 500 Hz' });
    await narrowBtn.click();
    await expect(narrowBtn).toHaveAttribute('aria-pressed', 'true');

    await page.getByRole('button', { name: '[SWEEP BAND]' }).click();
    const tunerSlider = page.getByRole('slider', { name: /Receiver Frequency Tuner/i });
    await expect(tunerSlider).toBeEnabled({ timeout: 8000 });

    await page.getByRole('button', { name: '+0.10 MHz' }).click();
    await expect(page.getByText('CARRIER LOCKED', { exact: true })).toBeVisible();
    await expect(page.getByText(/Carrier locked at .* megahertz/i)).toBeAttached();

    await page.getByRole('button', { name: '[DECODE BROADCAST]' }).click();
    await expect(
      page.getByText(/FINAL BROADCAST CAPTURED · NIGHT WATCH TRANSCRIPT/i)
    ).toBeVisible({ timeout: 8000 });
    await expect(page.getByText('COHERENT PHOSPHOR LOCK')).toBeVisible();
    await expect(page.getByText(/CRC-16\/CCITT: 0x/i).first()).toBeVisible();

    await page.getByRole('button', { name: /\[\+\] INSPECT SUB-CARRIER BEACON PATTERN/i }).click();
    await expect(page.getByText(/L-07 \/\/ Watching in quiet/i)).toBeVisible();

    // 7. SignalChainTwin <- / -> Stage Stepper & Baseband Waveform Switch -> Inspect Stage in 3D Anatomy
    await page.getByRole('button', { name: 'Next signal stage' }).click();
    await expect(page.getByText('USB AF')).toBeVisible();
    await expect(page.getByRole('img', { name: 'TIME-DOMAIN IF CARRIER WAVEFORM' })).toBeVisible();
    await page.getByRole('button', { name: 'Previous signal stage' }).click();
    await expect(page.getByRole('img', { name: 'POST-FILTER IF SPECTRUM (FFT)' })).toBeVisible();
    await page.getByRole('button', { name: /INSPECT STAGE IN 3D ANATOMY/i }).click();
    await expect(page.getByRole('tab', { name: 'RECEIVER ANATOMY' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('Stage 7 of 10').first()).toBeVisible();

    // 8. WAI-ARIA Tablist ArrowLeft / ArrowRight / Home keyboard navigation
    const anatomyTab = page.getByRole('tab', { name: 'RECEIVER ANATOMY' });
    await anatomyTab.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'FINAL TRANSMISSION' })).toBeFocused();
    await expect(page.getByRole('tab', { name: 'FINAL TRANSMISSION' })).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Home');
    await expect(page.getByRole('tab', { name: 'SIGNAL TUNING' })).toBeFocused();

    // Jump back to Anatomy for Prev/Next/Isolate/Reassemble + Actual Scroll-Driven Stage Progression & Reversal
    await page.getByRole('tab', { name: 'RECEIVER ANATOMY' }).click();
    await page.getByRole('button', { name: 'ISOLATE PART' }).first().click();
    await expect(page.getByRole('button', { name: 'SHOW IN CONTEXT' }).first()).toBeVisible();
    await page.getByRole('button', { name: 'SHOW IN CONTEXT' }).first().click();
    await page.getByRole('button', { name: 'REASSEMBLE RECEIVER' }).click();

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.55));
    await expect
      .poll(async () => page.locator('h2:has-text("RECEIVER ANATOMY")').locator('..').innerText(), {
        timeout: 4000,
      })
      .toMatch(/Stage [4-8] of 10/);

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.96));
    await expect(page.getByText('Stage 10 of 10').first()).toBeVisible({ timeout: 4000 });

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.getByText('Stage 1 of 10').first()).toBeVisible({ timeout: 4000 });

    // 9. Return Home & verify shared sound state persists gently without duplicate contexts and can mute in SiteNav
    await page.getByRole('link', { name: /RETURN HOME/i }).first().click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'MERIDIAN LISTENING STATION 07' })).toBeVisible();
    const homeSoundBtn = page.getByRole('button', { name: /Mute all station audio/i }).first();
    await expect(homeSoundBtn).toHaveAttribute('aria-pressed', 'true');
    await homeSoundBtn.click();
    await expect.poll(async () => page.evaluate(() => window.__meridianAudioState?.())).toBe('muted');

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(failedAssets).toEqual([]);
  });

  test('Auto-Find Reset Race E2E: Pressing [RESET] mid-sweep keeps console in IDLE_STATIC forever', async ({
    page,
  }) => {
    const res = await page.goto('/reset-race-probe');
    expect(res?.status()).toBe(404);

    await page.getByRole('button', { name: '[FIND CARRIER]' }).click();
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: '[RESET]' }).click();

    await expect(page.getByText('STATIC FLOOR', { exact: true })).toBeVisible();
    await page.waitForTimeout(1600);
    await expect(page.getByText('STATIC FLOOR', { exact: true })).toBeVisible();
    await expect(page.getByText(/FINAL BROADCAST CAPTURED/i)).toBeHidden();
  });

  test('Automated Axe-Core WCAG 2.1 AA Scan Across All 8 Microsite & 404 Routes', async ({
    page,
  }) => {
    const routesToAudit = [
      { path: '/', expectedStatus: 200 },
      { path: '/observatory', expectedStatus: 200 },
      { path: '/archive', expectedStatus: 200 },
      { path: '/research', expectedStatus: 200 },
      { path: '/field-notes', expectedStatus: 200 },
      { path: '/archive/anomaly-1992-03', expectedStatus: 200 },
      { path: '/field-notes/night-watch-march-1992', expectedStatus: 200 },
      { path: '/meridian-missing-record', expectedStatus: 404 },
    ];

    for (const item of routesToAudit) {
      const res = await page.goto(item.path);
      expect(res?.status()).toBe(item.expectedStatus);
      await page.waitForTimeout(250);

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();

      const criticalOrSerious = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious'
      );
      expect(
        criticalOrSerious,
        `Axe violations on ${item.path}: ${JSON.stringify(
          criticalOrSerious.map((v) => ({ id: v.id, nodes: v.nodes.length })),
          null,
          2
        )}`
      ).toEqual([]);
    }
  });

  test('Magnetosphere Lab IGRF-14 Controls, Global vs Near-Earth Presets, Keyboard Tab Flow & Slow 3G 404 Delivery', async ({
    browser,
  }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    await page.goto('/research');
    await expect(page.getByText(/IGRF-14 INTERNAL MAIN FIELD \+ BORIS LORENTZ/i)).toBeVisible();
    await expect(page.getByText(/PHYSICAL SCALE IN EARTH RADII/i)).toBeVisible();

    await page.getByRole('button', { name: 'NEAR-EARTH (1–4 R_E)' }).click();
    await expect(page.getByRole('button', { name: 'NEAR-EARTH (1–4 R_E)' })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'GLOBAL (10–30 R_E)' }).click();
    await page.getByRole('button', { name: 'TAIL VIEW (-X)' }).click();

    await page.getByRole('button', { name: 'LER (BGS)' }).click();
    await expect(page.getByText(/Lerwick Magnetic Observatory/i)).toBeVisible();
    await expect(page.getByText(/B⃗:/)).toBeVisible();

    const pauseBtn = page.getByRole('button', { name: 'PAUSE LAB' });
    await pauseBtn.click();
    await expect(page.getByRole('button', { name: 'RESUME LAB' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await page.getByRole('button', { name: 'RESUME LAB' }).click();

    await page.getByRole('button', { name: 'POL', exact: true }).click();
    await expect(page.getByText(/VECTOR PROBE \(POLAR\):/)).toBeVisible();

    const pswSlider = page.getByRole('slider', { name: /SOLAR WIND P_sw/i });
    const standoffBefore = await page.getByText(/SHUE R₀:/).textContent();
    await pswSlider.fill('10');
    await pswSlider.dispatchEvent('change');
    const standoffAfter = await page.getByText(/SHUE R₀:/).textContent();
    expect(standoffAfter).not.toEqual(standoffBefore);

    await page.getByRole('button', { name: 'IGRF RK4 LINES' }).click();
    await page.getByRole('button', { name: 'IGRF RK4 LINES' }).click();

    // Slow 3G 404 delivery + Keyboard navigation
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: Math.floor((1.6 * 1024 * 1024) / 8),
      uploadThroughput: Math.floor((750 * 1024) / 8),
    });

    const res404 = await page.goto('/observatory/1992/unknown-section', { timeout: 25_000 });
    expect(res404?.status()).toBe(404);
    await expect(page.getByText(/HTTP 404 · STATION OFF AIR/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /RETURN HOME/i }).first()).toBeVisible();

    const focusedTags: string[] = [];
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      const tag = await page.evaluate(() => {
        const el = document.activeElement;
        return el ? `${el.tagName}:${(el.textContent || '').trim().slice(0, 24)}` : 'NONE';
      });
      focusedTags.push(tag);
    }
    expect(new Set(focusedTags).size).toBeGreaterThanOrEqual(4);

    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1,
    });
    await context.close();
  });

  test('Mobile 360px/390px EN/TA/HI Overflow Check, Reduced Motion Arrival Bypass & Microsite Search', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 360, height: 740 },
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();

    // Under reducedMotion: 'reduce', arrival banner bypasses immediately and shows 404 console right away
    const res = await page.goto('/meridian-missing-record');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('button', { name: /SKIP .*ACQUISITION/i })).toHaveCount(0);

    for (const langBtn of [/^EN/, /தமிழ்/, /हिन्दी/]) {
      await page.getByRole('button', { name: langBtn }).click();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(overflow, `Unexpected 360px overflow under locale`).toBe(false);
    }
    await page.getByRole('button', { name: /^EN/ }).click();

    await page.getByRole('button', { name: '[FIND CARRIER]' }).click();
    await expect(
      page.getByText(/FINAL BROADCAST CAPTURED · NIGHT WATCH TRANSCRIPT/i)
    ).toBeVisible({ timeout: 3000 });

    // Microsite Search & Cross-navigation
    await page.goto('/archive');
    await expect(page.getByText('MATCHING RECORDS: 6')).toBeVisible();
    await page.getByLabel(/SEARCH ACCESSION, TITLE, OR OBSERVER/i).fill('Lorne');
    await expect(page.getByText('MATCHING RECORDS: 1')).toBeVisible();
    await page.getByRole('link', { name: /READ ENTRY/i }).click();
    await expect(page).toHaveURL(/\/archive\/anomaly-1992-03$/);

    await page.goto('/research');
    await expect(
      page.getByText(/IGRF-14 INTERNAL FIELD \+ NORMALIZED LORENTZ MODEL \(STATIC FALLBACK\)/i)
    ).toBeVisible();
    await expect(page.getByText(/NORMALIZED RELATIVE AMPLITUDE PLOT/i)).toBeVisible();
    await page.getByRole('button', { name: '1989 CME STORM (Kp=9)' }).click();
    await expect(page.getByText('MRO-ARC-1989-07D')).toBeVisible();

    const demo404Links = new Set(['/meridian-missing-record', '/archive/field-data/sector-404']);
    const pagesToCrawl = ['/', '/observatory', '/archive', '/research', '/field-notes'];
    const checkedHrefs = new Set<string>();
    for (const p of pagesToCrawl) {
      await page.goto(p);
      const hrefs = await page.evaluate(() =>
        Array.from(document.querySelectorAll('a[href^="/"]')).map((a) => a.getAttribute('href') || '')
      );
      for (const h of hrefs) {
        if (!h || demo404Links.has(h) || checkedHrefs.has(h)) continue;
        checkedHrefs.add(h);
        const linkRes = await page.request.get(h, { maxRedirects: 0 });
        expect(linkRes.status(), `Broken internal link ${h} linked from ${p}`).toBe(200);
      }
    }

    await context.close();
  });

  test('V3 Integration: Graphics Assets HTTP 200, Lenis PageUp/PageDown/Home/End, Trilingual [slug] & 6-Viewport Zero Overflow', async ({
    page,
  }) => {
    // 1. Original SVG Graphic Pack returns HTTP 200
    for (const asset of [
      '/graphics/station-07-insignia.svg',
      '/graphics/station-07-atmosphere.svg',
      '/graphics/listening-room-depth.svg',
      '/graphics/r07a-dial-plate.svg',
      '/graphics/receiver-r07a-fallback.svg',
      '/graphics/rf-superhet-schematic.svg',
    ]) {
      const assetRes = await page.request.get(asset);
      expect(assetRes.status(), `Asset ${asset} must return HTTP 200`).toBe(200);
    }

    // 2. Lenis keyboard scroll compatibility (PageDown / PageUp / End / Home) on 404 Anatomy
    await page.setViewportSize({ width: 1440, height: 900 });
    const res404 = await page.goto('/missing-v3-lenis-probe');
    expect(res404?.status()).toBe(404);
    await expect(page.getByText('/missing-v3-lenis-probe').first()).toBeVisible();

    // Optional RDF Crossed-Loop Null Bearing Align button
    await page.getByRole('button', { name: /\[ALIGN LOOP NULL\]/i }).click();
    await expect(page.getByText(/±3° FIX/i)).toBeVisible();

    await page.getByRole('tab', { name: 'RECEIVER ANATOMY' }).click();
    await expect(page.getByTestId('gsap-anatomy-progress')).toBeVisible();

    // Move focus off WAI-ARIA TabsTrigger so PageDown/End/Home drive document viewport scroll via Lenis
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('PageDown');
    await page.waitForTimeout(450);
    const yAfterPageDown = await page.evaluate(() => window.scrollY);
    expect(yAfterPageDown).toBeGreaterThan(100);

    await page.keyboard.press('End');
    await page.waitForTimeout(550);
    const explodeEnd = await page.getByTestId('gsap-anatomy-progress').innerText();
    expect(explodeEnd).toMatch(/EXPLODE (9[0-9]|100)%/);

    await page.keyboard.press('Home');
    await page.waitForTimeout(550);
    const yAfterHome = await page.evaluate(() => window.scrollY);
    expect(yAfterHome).toBeLessThan(80);

    // 3. Trilingual live switching on dynamic [slug] routes & /observatory
    await page.goto('/archive/anomaly-1992-03');
    await page.getByRole('button', { name: /தமிழ்/i }).click();
    await expect(page.getByRole('link', { name: /ஆவணப் பட்டியலுக்குத் திரும்பு/i })).toBeVisible();
    await page.getByRole('button', { name: /हिन्दी/i }).click();
    await expect(page.getByRole('link', { name: /अभिलेखागार निर्देशिका/i })).toBeVisible();
    await page.getByRole('button', { name: /^EN/ }).click();

    await page.goto('/field-notes/night-watch-march-1992');
    await page.getByRole('button', { name: /தமிழ்/i }).click();
    await expect(page.getByText(/இயக்குநர் காவல் குறிப்பேடு/)).toBeVisible();
    await page.getByRole('button', { name: /^EN/ }).click();

    // 4. Strict 6-Viewport Zero Horizontal Overflow Gate
    const viewports = [
      { width: 360, height: 800 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
      { width: 1920, height: 1080 },
    ];
    for (const vp of viewports) {
      await page.setViewportSize(vp);
      for (const route of ['/', '/missing-responsive-check']) {
        await page.goto(route);
        await page.waitForTimeout(250);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(overflow, `Overflow at ${vp.width}x${vp.height} on ${route}`).toBe(false);
      }
    }
  });

  test('Haunted Addendum E2E: Environmental Canvas, 6-Chapter Flow, Recorder Anomaly, Reflection Toggle, Phantom Trace & Audio Preview', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (!text.includes('the server responded with a status of 404 (Not Found)')) {
          consoleErrors.push(text);
        }
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    const res = await page.goto('/archive/field-data/sector-404');
    expect(res?.status()).toBe(404);

    // Environmental atmosphere canvas + layered aperture mount cleanly and resize to viewport
    const envCanvas = page.locator('[data-testid="haunted-environment-canvas"]');
    await expect(envCanvas).toBeVisible();
    await expect
      .poll(async () =>
        envCanvas.evaluate((el) => {
          const c = el as HTMLCanvasElement;
          return { width: c.width, height: c.height };
        })
      )
      .toEqual(expect.objectContaining({ width: expect.any(Number), height: expect.any(Number) }));
    await expect
      .poll(async () => envCanvas.evaluate((el) => (el as HTMLCanvasElement).width))
      .toBeGreaterThanOrEqual(1360);
    await expect
      .poll(async () => envCanvas.evaluate((el) => (el as HTMLCanvasElement).height))
      .toBeGreaterThanOrEqual(700);

    // Check all 6 chapter anchors present on 404 console scroll flow
    for (const id of [
      'chapter-1-listening-room',
      'chapter-2-carrier-search',
      'chapter-3-quiet',
      'chapter-4-receiver-remembers',
      'chapter-5-transmission',
      'chapter-6-way-back',
    ]) {
      await expect(page.getByTestId(id)).toBeAttached();
    }

    // Recorder anomaly & impossible timestamp 02:17:04 UTC materialize without manual prompt
    const recAnomaly = page.getByTestId('recorder-anomaly-note');
    await expect(recAnomaly).toBeVisible({ timeout: 6000 });
    await expect(recAnomaly).toContainText('02:17:04 UTC');

    // Optional operator reflection toggle updates live accessible text & reflection layer
    const reflectionBtn = page.getByTestId('operator-reflection-toggle');
    await reflectionBtn.click();
    await expect(reflectionBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('haunted-reflection-silhouette')).toHaveAttribute(
      'data-reflection-state',
      'examined'
    );

    // Check duplicate input ID fix: RF gain & AF gain each resolve cleanly to distinct ids
    const idCheck = await page.evaluate(() => {
      const rf = document.getElementById('r07a-rf-gain');
      const af = document.getElementById('r07a-af-gain');
      const dupRfs = document.querySelectorAll('[id="r07a-rf-gain"]').length;
      return { hasRf: !!rf, hasAf: !!af, dupRfs };
    });
    expect(idCheck).toEqual({ hasRf: true, hasAf: true, dupRfs: 1 });

    // Recover carrier -> unlock hidden beacon -> activate phantom waterfall trace -> play transmission fragment -> mute cleanly
    await page.getByRole('button', { name: '[FIND CARRIER]' }).click();
    await expect(page.getByText(/FINAL BROADCAST CAPTURED · NIGHT WATCH TRANSCRIPT/i)).toBeVisible({
      timeout: 8000,
    });
    await page.getByRole('button', { name: /\[\+\] INSPECT SUB-CARRIER BEACON PATTERN/i }).click();
    await expect(page.getByTestId('phantom-trace-badge')).toBeVisible();

    const playTxBtn = page.getByRole('button', { name: /PLAY TRANSMISSION/i });
    await expect(playTxBtn).toBeVisible();
    await playTxBtn.click();
    await expect(page.getByRole('button', { name: /STOP TRANSMISSION/i })).toBeVisible();

    // Global mute stops active fragment & sets __meridianAudioState to muted immediately
    await page.getByRole('button', { name: /Mute all station audio/i }).first().click();
    await expect.poll(async () => page.evaluate(() => window.__meridianAudioState?.())).toBe('muted');
    await expect(page.getByRole('button', { name: /PLAY TRANSMISSION/i })).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('Section 6A Original Score, Voice Fragments, Independent Layer Mixer, Ducking & Unmount Cleanup', async ({
    page,
  }) => {
    // 1. Original composed score + 3 filtered voice assets serve HTTP 200
    for (const audioPath of [
      '/audio/meridian-nocturne-score.ogg',
      '/audio/transmission-watch-01.ogg',
      '/audio/transmission-watch-02.ogg',
      '/audio/transmission-watch-03.ogg',
    ]) {
      const aRes = await page.request.get(audioPath);
      expect(aRes.status(), `Expected 200 for ${audioPath}`).toBe(200);
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    const res404 = await page.goto('/missing-section-6a-probe');
    expect(res404?.status()).toBe(404);

    // Starts muted & disposed; transcripts readable even with SOUND: OFF
    await expect
      .poll(async () => page.evaluate(() => window.__meridianAudioState?.()))
      .toBe('disposed');
    await expect(page.getByTestId('voice-transcript-box')).toBeVisible();
    await expect(page.getByTestId('voice-transcript-box')).toContainText('02:17:04 UTC');

    // Scroll to Chapter 5 without enabling voice: voice must NEVER autoplay on load or scroll
    await page.getByTestId('chapter-5-transmission').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const detailsWhileMuted = await page.evaluate(() => window.__meridianAudioDetails?.());
    expect(detailsWhileMuted?.activeFragmentId).toBeNull();
    expect(detailsWhileMuted?.duckingActive).toBe(false);

    // Enable global audio -> enables score + receiver, still zero autoplayed voice
    await page
      .getByRole('button', { name: /Enable station sound synthesizer/i })
      .first()
      .click();
    const detailsAfterOn = await page.evaluate(() => window.__meridianAudioDetails?.());
    expect(detailsAfterOn?.activeFragmentId).toBeNull();
    expect(detailsAfterOn?.scoreEnabled).toBe(true);
    expect(detailsAfterOn?.receiverEnabled).toBe(true);

    // Open Mixer & independently mute SCORE without muting RECEIVER
    await page.getByTestId('audio-mixer-toggle').first().click();
    await expect(page.getByTestId('audio-mixer-panel')).toBeVisible();
    await page.getByTestId('mixer-toggle-score').click();
    const detailsScoreMuted = await page.evaluate(() => window.__meridianAudioDetails?.());
    expect(detailsScoreMuted?.scoreEnabled).toBe(false);
    expect(detailsScoreMuted?.scoreGain).toBe(0);
    expect(detailsScoreMuted?.receiverEnabled).toBe(true);
    expect(detailsScoreMuted?.receiverGain).toBeGreaterThan(0);

    // Re-enable SCORE, record baseline gains before explicit Voice Play
    await page.getByTestId('mixer-toggle-score').click();
    const baseline = await page.evaluate(() => window.__meridianAudioDetails?.());
    expect(baseline?.scoreGain).toBeGreaterThan(0);

    // Explicit Play Transmission starts voice-01 & triggers smooth Score/Receiver ducking
    await page.getByTestId('play-transmission-btn').click();
    await expect(page.getByTestId('voice-ducking-badge')).toBeVisible();
    const duringVoice = await page.evaluate(() => window.__meridianAudioDetails?.());
    expect(duringVoice?.duckingActive).toBe(true);
    expect(duringVoice?.activeFragmentId).toBe('watch-01');
    expect(duringVoice?.scoreGain ?? 99).toBeLessThan(baseline?.scoreGain ?? 0);
    expect(duringVoice?.receiverGain ?? 99).toBeLessThan(baseline?.receiverGain ?? 0);

    // Selecting Watch 02 stops current fragment and displays localized Watch 02 transcript
    await page.getByTestId('voice-fragment-watch-02').click();
    await expect(page.getByTestId('voice-transcript-box')).toContainText('500 Hz crystal filter');

    // Explicit Play on Watch 02 -> Master Mute stops voice & score immediately
    await page.getByTestId('play-transmission-btn').click();
    await page.getByTestId('audio-mixer-panel').getByRole('button', { name: 'MUTE ALL' }).click();
    await expect.poll(async () => page.evaluate(() => window.__meridianAudioState?.())).toBe('muted');
    const afterMute = await page.evaluate(() => window.__meridianAudioDetails?.());
    expect(afterMute?.activeFragmentId).toBeNull();
    expect(afterMute?.duckingActive).toBe(false);
    expect(afterMute?.scoreGain).toBe(0);
    expect(afterMute?.receiverGain).toBe(0);

    // Close mixer & verify Tamil/Hindi transcripts & fallback notice update cleanly
    await page.getByRole('button', { name: /தமிழ்/i }).click();
    await expect(page.getByTestId('voice-transcript-box')).toContainText(/தேய்ந்த காடியில்/);
    await expect(page.getByTestId('voice-transcript-box')).toContainText(/MIT\/CC0/);
    await page.getByRole('button', { name: /^EN/ }).click();

    // Navigate Home -> audio stays cleanly muted with zero active voice leaks
    await page.getByRole('link', { name: /RETURN HOME/i }).first().click();
    await expect(page).toHaveURL(/\/$/);
    expect(await page.evaluate(() => window.__meridianAudioState?.())).toBe('muted');
    expect(await page.evaluate(() => window.__meridianAudioDetails?.()?.activeFragmentId)).toBeNull();
  });
});
