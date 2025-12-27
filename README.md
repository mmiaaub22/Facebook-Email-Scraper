
# Facebook Search Scraper (Demo)

> **Warning:** Automating Facebook with headless browsers and scraping search results may violate Facebook's Terms of Service and, depending on jurisdiction and usage, local law.  
> This project is for **educational, personal, and experimental use only**.  
> Use it **only** on accounts and data you are legally allowed to access. You are responsible for how you use it.

This demo shows how you can:

- Open `https://m.facebook.com/search/top` in a **mobile‑emulated** Chromium browser
- Inject your own **session cookies** (`c_user`, `xs`, etc.) to run logged‑in searches
- Auto‑scroll through the search feed
- Extract **pattern‑matched results** (emails, phone numbers, or a custom regex)
- Sort results **A → Z** or **Z → A**

---

## 1. Requirements

- Node.js 18+ installed
- A command line (Terminal, PowerShell, etc.)
- (Optional) Your own Facebook cookies for a logged‑in search session

---

## 2. Install & Run

1. Unzip this folder somewhere on your machine.
2. In a terminal, `cd` into the folder:

   ```bash
   cd facebook-search-scraper
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Install the Chromium binary for Playwright:

   ```bash
   npx playwright install chromium
   ```

5. Start the server:

   ```bash
   npm start
   ```

6. Open the web UI in your browser:

   ```text
   http://localhost:3000
   ```

---

## 3. Using the Web UI

In the browser app:

1. **Keyword** – What you want to search on Facebook, e.g. `Lagos makeup artist`
2. **Pattern mode**
   - `Emails` – Extracts email‑looking strings
   - `Phone numbers` – Extracts phone‑looking strings
   - `Custom regex` – Any regex pattern you want (JavaScript syntax)
3. **Scroll depth** – How many times to auto‑scroll the page (more = slower but more results)
4. **Sort** – A → Z or Z → A

### Optional: Cookies

If you need Facebook to treat the browser as logged‑in:

- Grab your cookies (`c_user`, `xs`, `datr`, `sb`, etc.) from your own real browser
- Paste them into the fields in the UI

> ⚠️ **Never** share these cookie values with other people or services.  
> Whoever has them can act as you on Facebook while they are valid.

The backend converts these to proper cookie objects for `m.facebook.com` and injects them into the Playwright context before navigation.

---

## 4. How It Works (High Level)

- `server.js` exposes `POST /api/scrape`
- The frontend sends JSON like:

  ```json
  {
    "keyword": "Lagos photographer",
    "patternMode": "emails",
    "maxScrolls": 20,
    "sortOrder": "asc",
    "cookies": [
      { "name": "c_user", "value": "..." },
      { "name": "xs", "value": "..." }
    ]
  }
  ```

- The backend:
  1. Launches Chromium (Playwright)
  2. Creates a **mobile‑emulated** context (iPhone‑like viewport, user agent, touch, etc.)
  3. Injects your cookies (if provided)
  4. Goes to `https://m.facebook.com/search/top/?q=<keyword>`
  5. Scrolls down repeatedly until the scroll limit or no new content
  6. Grabs the HTML and runs a `RegExp` over it
  7. Deduplicates and sorts the matches A–Z or Z–A
  8. Returns JSON with the matches

---

## 5. Customisation Ideas

You can extend this demo to:

- Export results to CSV / JSON files
- Add filters for specific languages or locations in the keyword
- Run batch searches over multiple keywords
- Use a proxy / different IPs (check legal + TOS implications)
- Integrate with your own dashboard

---

## 6. Legal & Ethical Notes

- Respect **Facebook's Terms of Service**
- Respect **robots.txt** and rate‑limits where applicable
- Respect user privacy and applicable data protection laws (GDPR, etc.)
- Use this only on data you are explicitly allowed to process

You are fully responsible for any use of this code. This repository is provided **as‑is with no warranty**.
