# Project notes for Claude

## SEO and GEO: always run the skills

Any change that touches what search engines or AI answer engines see (page copy, titles, meta, headings, structured data, new pages, blog posts, sitemap) must go through these skills:

- `small-business:seo-ai-visibility` — SEO plus GEO: being found on Google and quoted in AI answers (ChatGPT, Gemini, Perplexity, AI Overviews). Run it on every new page or major copy change.
- `marketing:seo-audit` — keyword, on-page, content-gap and technical SEO audit. Run it alongside the above for new pages and before releases that change content.

If either skill is missing in a session, say so instead of skipping the check silently.

## English copy: run unslop

`unslop` (project skill in `.claude/skills/unslop`, v1.8.5 from github.com/jlwin/unslop_ai, MIT) checks English prose for AI-sounding words, rhythm and structure. Run it on English page copy, articles and meta descriptions you write. On copy that is already live, use check mode only: list the findings and proposed wording for the owner and change nothing until they approve (owner, v2.117.8: wording-only changes to existing copy are not wanted). It does not cover Thai, so Thai copy is not run through it. Its guardrails apply: never invent facts, figures or names to make a line sound specific; flag the gap instead.
