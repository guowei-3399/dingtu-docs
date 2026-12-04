import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST_DIR = path.join(__dirname, 'dist')
const CONTENT_DIR = path.join(__dirname, 'content')

const failures = []
const assert = (cond, msg) => {
  if (!cond) failures.push(msg)
}

const mdFiles = fs.readdirSync(CONTENT_DIR).filter(f => f.endsWith('.md'))
assert(mdFiles.length >= 15, `Expected at least 15 markdown guides, got ${mdFiles.length}`)

const requiredRootFiles = ['index.html', '404.html', 'styles.css', 'sitemap.xml', 'robots.txt', 'llms.txt', 'llms-full.txt', 'feed.xml', '_headers', '4f8e9c2a1b7d6e3f0a5c8b2d4e6f1a9c.txt']
for (const file of requiredRootFiles) {
  const full = path.join(DIST_DIR, file)
  assert(fs.existsSync(full) && fs.statSync(full).size > 0, `Missing or empty dist/${file}`)
}

const sitemap = fs.readFileSync(path.join(DIST_DIR, 'sitemap.xml'), 'utf8')
const llmsTxt = fs.readFileSync(path.join(DIST_DIR, 'llms.txt'), 'utf8')
const llmsFull = fs.readFileSync(path.join(DIST_DIR, 'llms-full.txt'), 'utf8')
assert(llmsFull.length > 5000, 'llms-full.txt appears unexpectedly short')

const htmlFiles = []
function collectHtml(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) collectHtml(full)
    else if (entry.name.endsWith('.html') && !/^google[a-f0-9]+\.html$/i.test(entry.name)) htmlFiles.push(full)
  }
}
collectHtml(DIST_DIR)
assert(htmlFiles.length === mdFiles.length + 2, `Expected ${mdFiles.length + 2} HTML pages (index + 404 + ${mdFiles.length} guides), got ${htmlFiles.length}`)

const forbiddenPatterns = [
  /\bTODO\b/i,
  /\bTBD\b/i,
  /待补充/,
  /占位符/,
  /127\.0\.0\.1:417/,
]

for (const htmlPath of htmlFiles) {
  const html = fs.readFileSync(htmlPath, 'utf8')
  const rel = path.relative(DIST_DIR, htmlPath)

  // Validate JSON-LD blocks
  const ldMatches = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  if (!rel.endsWith('404.html')) {
    assert(ldMatches.length >= 2, `${rel}: expected at least 2 JSON-LD blocks`)
  }
  for (const m of ldMatches) {
    try {
      JSON.parse(m[1])
    } catch (err) {
      failures.push(`${rel}: invalid JSON-LD (${err.message})`)
    }
  }

  // Validate local src/href targets exist in dist
  const refMatches = [...html.matchAll(/(?:src|href)="(\/[^"#?]+)"/g)]
  for (const m of refMatches) {
    const target = m[1]
    const clean = target.replace(/^\/+/, '')
    const candidates = [
      path.join(DIST_DIR, clean),
      path.join(DIST_DIR, clean, 'index.html'),
    ]
    assert(candidates.some(c => fs.existsSync(c)), `${rel}: broken local reference ${target}`)
  }

  // Ensure no unrendered markdown headings/tables/fences inside article prose
  const proseMatch = html.match(/<div class="prose">([\s\S]*?)<\/div>\s*(?:<section|<nav|<\/article>)/)
  if (proseMatch) {
    assert(!proseMatch[1].includes('```'), `${rel}: unrendered code fence in prose`)
    assert(!/\*\*[^*]+\*\*/.test(proseMatch[1]), `${rel}: unrendered bold syntax in prose`)
  }

  for (const pat of forbiddenPatterns) {
    assert(!pat.test(html), `${rel}: forbidden placeholder/internal pattern matched ${pat}`)
  }
}

// Verify every guide slug is listed in sitemap.xml and llms.txt
const guideDirs = fs.readdirSync(path.join(DIST_DIR, 'guides'))
assert(guideDirs.length === mdFiles.length, `Expected ${mdFiles.length} guide output directories, got ${guideDirs.length}`)
for (const slug of guideDirs) {
  assert(sitemap.includes(`/guides/${slug}/`), `sitemap.xml missing /guides/${slug}/`)
  assert(llmsTxt.includes(`/guides/${slug}/index.md`), `llms.txt missing /guides/${slug}/index.md`)
  assert(fs.existsSync(path.join(DIST_DIR, 'guides', slug, 'index.html')), `Missing index.html for ${slug}`)
  assert(fs.existsSync(path.join(DIST_DIR, 'guides', slug, 'index.md')), `Missing index.md for ${slug}`)
}

if (failures.length > 0) {
  console.error('VERIFY FAILED:')
  for (const f of failures) console.error(' -', f)
  process.exit(1)
}

console.log(`PASS: verified ${htmlFiles.length} HTML pages, ${guideDirs.length} guide slugs, JSON-LD, assets, sitemap.xml, robots.txt, llms.txt, llms-full.txt, and feed.xml.`)
