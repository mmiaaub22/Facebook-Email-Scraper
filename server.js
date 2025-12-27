
const express = require('express');
const cors = require('cors');
const { chromium } = require('playwright');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Very simple input sanitization / defaults
function buildPattern(patternMode, customPattern) {
  if (patternMode === 'emails') {
    // basic email pattern
    return String('([a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\\.[a-zA-Z0-9-.]+)');
  }
  if (patternMode === 'phones') {
    // basic international-ish phone pattern
    return String('\\+?\\d[\\d\\s().-]{7,}');
  }
  if (patternMode === 'custom' && customPattern && customPattern.trim()) {
    return customPattern.trim();
  }
  // fallback - very generic word-like chunks
  return String('[A-Za-z0-9_.@-]{4,}');
}

app.post('/api/scrape', async (req, res) => {
  const {
    keyword,
    patternMode = 'emails',
    customPattern = '',
    maxScrolls = 15,
    sortOrder = 'asc',
    cookies = []
  } = req.body || {};

  if (!keyword || typeof keyword !== 'string') {
    return res.status(400).json({ success: false, error: 'Missing keyword.' });
  }

  const scrollLimit = Math.max(1, Math.min(Number(maxScrolls) || 15, 80));
  const pattern = buildPattern(patternMode, customPattern);

  console.log('[SCRAPE] keyword="%s" mode=%s scrolls=%d', keyword, patternMode, scrollLimit);

  let browser;

  try {
    browser = await chromium.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-dev-shm-usage'
      ]
    });

    const context = await browser.newContext({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
      locale: 'en-US',
      timezoneId: 'Africa/Lagos'
    });

    if (Array.isArray(cookies) && cookies.length > 0) {
      const mappedCookies = cookies
        .filter(c => c && c.name && c.value)
        .map(c => ({
          name: String(c.name),
          value: String(c.value),
          domain: '.facebook.com',
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'Lax'
        }));

      if (mappedCookies.length > 0) {
        console.log('[SCRAPE] adding %d cookies to context', mappedCookies.length);
        await context.addCookies(mappedCookies);
      }
    }

    const page = await context.newPage();
    const encoded = encodeURIComponent(keyword);
    const searchUrl = `https://m.facebook.com/search/top/?q=${encoded}`;

    console.log('[SCRAPE] navigating to', searchUrl);
    await page.goto(searchUrl, { waitUntil: 'networkidle', timeout: 60000 });

    // Initial wait to let FB paint content
    await page.waitForTimeout(5000);

    // Auto-scroll loop
    let lastHeight = await page.evaluate(() => document.body.scrollHeight);
    for (let i = 0; i < scrollLimit; i++) {
      await page.evaluate(() => window.scrollBy(0, document.body.scrollHeight));
      await page.waitForTimeout(2500);

      const newHeight = await page.evaluate(() => document.body.scrollHeight);
      if (newHeight === lastHeight) {
        console.log('[SCRAPE] reached end of page at iteration', i);
        break;
      }
      lastHeight = newHeight;
    }

    const content = await page.content();
    const regex = new RegExp(pattern, 'gi');
    const matches = content.match(regex) || [];
    const unique = Array.from(new Set(matches));

    unique.sort((a, b) => {
      if (sortOrder === 'desc') {
        return b.localeCompare(a);
      }
      return a.localeCompare(b);
    });

    await browser.close();
    browser = null;

    console.log('[SCRAPE] found %d unique matches', unique.length);

    return res.json({
      success: true,
      count: unique.length,
      results: unique,
      meta: {
        keyword,
        patternMode,
        scrollLimit,
        sortOrder
      }
    });
  } catch (err) {
    console.error('[SCRAPE ERROR]', err);
    if (browser) {
      try { await browser.close(); } catch (_) {}
    }
    return res.status(500).json({
      success: false,
      error: err.message || 'Scrape error'
    });
  }
});

app.listen(PORT, () => {
  console.log(`Facebook search scraper server listening on http://localhost:${PORT}`);
  console.log('Remember: use only on your own account & within Facebook terms / local law.');
});
