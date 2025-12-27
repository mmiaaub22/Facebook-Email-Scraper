const express = require('express');
const cors = require('cors');
const { chromium } = require('playwright');

const app = express();
const PORT = process.env.PORT || 10000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

app.post('/api/scrape', async (req, res) => {
  const { keyword, maxScrolls = 10 } = req.body || {};
  if (!keyword) return res.status(400).json({ success:false, error:'Missing keyword' });

  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox','--disable-dev-shm-usage']
    });

    const context = await browser.newContext({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true
    });

    const page = await context.newPage();
    await page.goto(`https://m.facebook.com/search/top/?q=${encodeURIComponent(keyword)}`, { waitUntil:'networkidle' });
    await page.waitForTimeout(4000);

    let last = 0;
    for (let i=0;i<maxScrolls;i++){
      await page.evaluate(()=>window.scrollBy(0, document.body.scrollHeight));
      await page.waitForTimeout(2000);
      const h = await page.evaluate(()=>document.body.scrollHeight);
      if (h===last) break;
      last=h;
    }

    const html = await page.content();
    await browser.close();

    res.json({ success:true, length: html.length });
  } catch (e) {
    if (browser) try{await browser.close();}catch{}
    res.status(500).json({ success:false, error: e.message });
  }
});

app.listen(PORT, ()=>console.log('Listening on', PORT));

