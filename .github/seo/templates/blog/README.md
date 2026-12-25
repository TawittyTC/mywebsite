# How to write an article (for AI-SEO) — what to do, where to do it

Every website file is in your working copy of TawittyTC/mywebsite (branch `ai/seo-<date>` in seo-state)
1 article = complete every item in the checklist below; missing any item fails the tests, and that day's work is discarded entirely

## Checklist per article

| # | What to do | File |
|---|---|---|
| 1 | Create the Thai article page | `th/blog/<slug>/index.html` (copy from `.github/seo/templates/blog/article-th.html.template`) |
| 2 | Create the English article page (should be done as a pair) | `blog/<slug>/index.html` (copy from `.github/seo/templates/blog/article-en.html.template`) |
| 3 | Put the article card at the top of the list | `th/blog/index.html` and `blog/index.html` in `<ul id="blog-list">` |
| 4 | Update the 5 most-read articles | home pages `th/index.html` and `index.html` in `<ul id="popular-items">` (above the banner `id="explore"`) |
| 5 | Add the article URL to the sitemap | `sitemap.xml` |
| 6 | (First article in that language only) open the article index page for Google to index | `th/blog/index.html` / `blog/index.html` + `sitemap.xml` |
| 6.5 | Add the article to `llms.txt` (the site summary file for AI) under `### English` and `### ภาษาไทย` as the top line, format `- [หัวข้อ](URL เต็ม): description ของหน้า` | `llms.txt` |
| 7 | Summarize what was done in 1 line | `seo/queue/<date>.txt` in seo-state (step 4 of AI-SEO.md) |

Never touch: any other part of the home pages `index.html` / `th/index.html` besides `<section id="popular">` (and both languages must be edited to have the same elements), `assets/`, `tests/`, `sw.js`, `build.sh`

## Items 1–2: article pages
- `<slug>` uses only lowercase English letters and hyphens, e.g. `crm-vs-no-crm`; both languages use the same slug
- Replace every `__ตัวแปร__` (`__VARIABLE__`) placeholder, then search the file to confirm no `__` remains
  - `__SLUG__` · `__PATH__` (e.g. `th/blog/crm-vs-no-crm/`) · `__HEADLINE__` · `__DESCRIPTION__` (120–160 characters)
  - `__DATE__` (YYYY-MM-DD) · `__DATE_TEXT__` (Thai `3 ธันวาคม 2569`, English `December 3, 2026`) · `__CATEGORY__` (AI / เว็บไซต์ / ระบบ)
  - `__LEAD__` lead paragraph of 1–2 sentences
  - `__ASSET_VERSION__` = the number after `style.min.css?v=` in `index.html` at that time (must match on every page)
  - Content variables (`__SECTION_HEADING__`, `__PARAGRAPH__`, `__POINT__`, `__LEFT_HEADING__`, `__RIGHT_HEADING__`, `__REAL_PROJECT_EXAMPLE__`) → replace with real content, or delete the whole block if unused
- Content inside `<div class="article-body">` may use only `<h2>` `<h3>` `<p>` `<ul>` and the ready-made boxes:
  - `article-compare` = compare 2 sides (no system / with system); may be used several times or deleted
  - `article-callout` = an example from real work already on the site; never invent one
- Write so AI (ChatGPT, Google AI Overviews, Perplexity, Claude) can lift it into answers (GEO/AEO):
  - `<h1>` and `<h2>` headings are questions customers actually type ("… ต่างจาก … อย่างไร", "ธุรกิจแบบไหนควร …", "ต้องเตรียมอะไร")
  - The first paragraph under the first `<h2>` answers the heading's question directly and self-contained in 40–60 words (Thai: 2–3 sentences), understandable when read apart from the article
  - Use the full name of what is discussed (CRM, IVR, AI Voice Bot, real customer names that are on the site) instead of "มัน/ระบบนี้" in key sentences
  - The `คำถามที่พบบ่อย` / `Questions` section at the end of article-body: 3 items `<h3>คำถาม</h3><p>คำตอบ 40–60 คำ</p>`; answers come only from the article content, and put the same question-answer set, character for character, into the FAQPage schema in the head (the template already has it; add `Question` rows to make 3). Never have an FAQ that exists only in schema but is not shown on the page
- Never invent statistics, figures, research, customer names or prices — use only what is already on the site
- Never write a price or a per-day / man-day rate (removed from the site by the owner on 2026-12-25)
- Articles following news trends: news facts may use only what the headline in google_trends_today says, and put the source news link `<a href="<url>" rel="noopener">ชื่อสำนักข่าว</a>` in the paragraph that cites it
- Write Thai the way Thai people write, not a literal translation · the template already has the contact section at the end of the article
- Contact channels are only LinkedIn, email, number +66 96 243 7210 (the template already has them; never add other channels)
- Never add new images, videos, scripts or CSS files · at most 100 KB per page
- Never remove the language switcher at the top (the script after skip-link) or the top bar's menu script right after `</header>`; both work by themselves (the switcher from hreflang)
- If only one language is written: delete the `<link rel="alternate" hreflang=...>` of the other language and x-default, leaving only its own language, and change the language-switch links (the globe `.site-bar-lang` in the top bar, and the footer) to point to the other language's article index (`../../../blog/` or `../../th/blog/`)

## Item 3: card in the article list (newest on top)
Place it in `<ul class="blog-grid" id="blog-list">` of that language:
```html
          <li>
            <a class="blog-tile" href="<slug>/">
              <p class="blog-tile-category">ระบบ</p>
              <h2 class="blog-tile-title">หัวข้อบทความ</h2>
              <p class="blog-tile-summary">สรุป 1–2 ประโยคว่าบทความตอบคำถามอะไร</p>
              <time class="blog-tile-date" datetime="2026-12-03">3 ธันวาคม 2569</time>
            </a>
          </li>
```

## Item 4: most-read articles (gallery on the home page above the article banner, at most 5 articles)
- Lives in `<section class="section blog-popular" id="popular" hidden>` of the home pages `index.html` (English, links `blog/<slug>/`) and `th/index.html` (Thai, links `blog/<slug>/`, which point to `th/blog/`)
- The 2 language home pages must have the same number of slides (the test compares every element) — if an article exists in only one language, include only articles that exist in both languages
- At least 1 article exists → remove `hidden`, then put slides in `<ul class="highlights-gallery-items" id="popular-items">`
- Order: clicks of the article page in the raw data's `search_console.pages_28_days`, highest first (equal clicks → use impressions); if there is no data yet, newest first; never invent numbers · any day with new data may be re-ordered
- Do not add dot buttons; the system generates them from the number of slides
- Copy `<svg>` from `.service-icon` of the service cards in `index.html`: เว็บไซต์ = card 1, ระบบ = card 2, AI = card 4
```html
            <li class="gallery-item" aria-roledescription="slide" aria-label="1 จาก 5">
              <div class="caption-container">
                <span class="caption-eyebrow">ระบบ · 3 ธันวาคม 2569</span>
                <h3 class="caption-headline">หัวข้อบทความ</h3>
                <p class="caption-copy">สรุป 1–2 ประโยค</p>
                <a class="more caption-link" href="blog/<slug>/">อ่านบทความ<span class="icon-chevron" aria-hidden="true"></span></a>
              </div>
              <div class="gallery-item-media gallery-item-icon" aria-hidden="true"><svg ...></svg></div>
            </li>
```
(English: `aria-label="1 of 5"`, link `Read the article`) — never use generic link text like Read more / อ่านต่อ / คลิกที่นี่, because Google gives incomplete SEO credit and the system will roll the work back

## Item 5: sitemap.xml
- Add a `<url>` for the article in every language written (`https://tawittytc.github.io/mywebsite/th/blog/<slug>/` and `.../blog/<slug>/`)
- Add paired-language `<xhtml:link rel="alternate" hreflang=...>` only when both languages exist (same format as the home-page pair in the sitemap)

## Item 6: first article in that language only
- In the article index page: delete the line `<p class="blog-empty" id="blog-empty">…</p>` and change `noindex, follow` to `index, follow`
- Add `th/blog/` and/or `blog/` (only languages that already have articles) to sitemap.xml
- Never add an article section to the home page (the banner `id="explore"` already links to it; never edit or delete this banner)

## What the tests check (failing any = that day's work is discarded)
- No `__ตัวแปร__` (`__VARIABLE__`) left · every referenced link/file really exists · `?v=` matches the home page · JSON-LD parses
- A page that is `index` must be in the sitemap, and pages in the sitemap must not be `noindex` · hreflang points to pages that really exist
- Page at most 100 KB · has title, description (50+ characters), canonical matching the page's address
- After push, the system measures speed on the live site itself; performance below 90 or SEO below 100 = all changes rolled back automatically
