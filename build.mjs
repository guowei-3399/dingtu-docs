import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SITE_ORIGIN = (process.env.SITE_ORIGIN || 'https://docs.dingtu.noyapi.cn').replace(/\/+$/, '')
const CONTENT_DIR = path.join(__dirname, 'content')
const ASSETS_DIR = path.join(__dirname, 'assets')
const DIST_DIR = path.join(__dirname, 'dist')

const GITHUB_URL = 'https://github.com/guowei-3399/dingtu-client'
const INDEXNOW_KEY = '4f8e9c2a1b7d6e3f0a5c8b2d4e6f1a9c'
const MAIN_DOWNLOAD_URL = 'https://dingtu.noyapi.cn/download?utm_source=docs&utm_medium=seo_guide&utm_campaign=docs_v1'
const MAIN_DEMO_URL = 'https://dingtu.noyapi.cn/demo?utm_source=docs&utm_medium=seo_guide&utm_campaign=docs_v1'
const MAIN_PRICING_URL = 'https://dingtu.noyapi.cn/pricing?utm_source=docs&utm_medium=seo_guide&utm_campaign=docs_v1'

const AI_TOOLS_17 = [
  'Claude Code', 'Codex CLI', 'Codex Desktop', 'Cursor', 'Windsurf',
  'Kiro', 'GitHub Copilot', 'Gemini CLI', 'Grok CLI', 'Antigravity',
  'Claude Desktop', 'Meta Muse', 'Manus', 'ChatGPT', 'Claude Web',
  'Gemini', 'Grok',
]

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function escapeXml(str) {
  return escapeHtml(str).replace(/'/g, '&apos;')
}

function stripQuotes(val) {
  const s = val.trim()
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1)
  }
  return s
}

function parseFrontmatter(raw) {
  const normalized = raw.replace(/\r\n/g, '\n')
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!match) {
    throw new Error('Missing YAML frontmatter block')
  }
  const meta = { faqs: [] }
  const lines = match[1].split('\n')
  let inFaqs = false
  let currentFaq = null

  for (const line of lines) {
    if (/^faqs:\s*$/.test(line)) {
      inFaqs = true
      continue
    }
    if (inFaqs) {
      const qMatch = line.match(/^\s*-\s+q:\s*(.+)$/)
      if (qMatch) {
        if (currentFaq) meta.faqs.push(currentFaq)
        currentFaq = { q: stripQuotes(qMatch[1]), a: '' }
        continue
      }
      const aMatch = line.match(/^\s+a:\s*(.+)$/)
      if (aMatch && currentFaq) {
        currentFaq.a = stripQuotes(aMatch[1])
        continue
      }
      if (/^[a-zA-Z0-9_]+:/.test(line)) {
        if (currentFaq) {
          meta.faqs.push(currentFaq)
          currentFaq = null
        }
        inFaqs = false
      } else {
        continue
      }
    }
    const kv = line.match(/^([a-zA-Z0-9_]+):\s*(.*)$/)
    if (kv) {
      meta[kv[1]] = stripQuotes(kv[2])
    }
  }
  if (currentFaq) meta.faqs.push(currentFaq)

  for (const req of ['slug', 'title', 'description', 'keywords', 'category', 'date', 'ogImage']) {
    if (!meta[req]) throw new Error(`Frontmatter missing required field "${req}"`)
  }
  return { meta, body: match[2].trim() }
}

function slugifyHeading(text, usedIds) {
  const base = text
    .toLowerCase()
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-') || 'section'
  let id = base
  let n = 2
  while (usedIds.has(id)) {
    id = `${base}-${n}`
    n += 1
  }
  usedIds.add(id)
  return id
}

function renderInline(text) {
  const codeTokens = []
  let s = text.replace(/`([^`]+)`/g, (_, code) => {
    const idx = codeTokens.length
    codeTokens.push(`<code>${escapeHtml(code)}</code>`)
    return `\u0000CODE${idx}\u0000`
  })

  s = escapeHtml(s)
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
    const isExternal = /^https?:\/\//i.test(url)
    const rel = isExternal ? ' target="_blank" rel="noopener noreferrer"' : ''
    return `<a href="${escapeHtml(url)}"${rel}>${label}</a>`
  })
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>')
  s = s.replace(/\u0000CODE(\d+)\u0000/g, (_, i) => codeTokens[Number(i)])
  return s
}

function isTableSeparator(line) {
  return /^\s*\|(?:\s*:?-+:?\s*\|)+\s*$/.test(line)
}

function splitTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map(cell => cell.trim())
}

function renderMarkdown(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  const out = []
  const toc = []
  const usedIds = new Set()
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) {
      i += 1
      continue
    }

    // Fenced code block
    const fence = line.match(/^```([\w-]*)\s*$/)
    if (fence) {
      const lang = fence[1] ? ` class="language-${escapeHtml(fence[1])}"` : ''
      const codeLines = []
      i += 1
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i])
        i += 1
      }
      i += 1
      out.push(`<pre><code${lang}>${escapeHtml(codeLines.join('\n'))}</code></pre>`)
      continue
    }

    // Standalone image line
    const imgMatch = line.match(/^!\[([^\]]*)\]\(([^)\s]+)\)\s*$/)
    if (imgMatch) {
      const alt = escapeHtml(imgMatch[1])
      const src = escapeHtml(imgMatch[2])
      out.push(
        `<figure><img src="${src}" alt="${alt}" loading="lazy" />${alt ? `<figcaption>${alt}</figcaption>` : ''}</figure>`,
      )
      i += 1
      continue
    }

    // Headings
    const hMatch = line.match(/^(#{1,4})\s+(.+)$/)
    if (hMatch) {
      const level = hMatch[1].length
      const rawText = hMatch[2].trim()
      const id = slugifyHeading(rawText, usedIds)
      if (level === 2 || level === 3) {
        toc.push({ level, id, text: rawText.replace(/`([^`]+)`/g, '$1') })
      }
      out.push(`<h${level} id="${id}">${renderInline(rawText)}</h${level}>`)
      i += 1
      continue
    }

    // Blockquote
    if (/^>\s?/.test(line)) {
      const quoteLines = []
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^>\s?/, ''))
        i += 1
      }
      out.push(`<blockquote><p>${quoteLines.map(renderInline).join('<br />')}</p></blockquote>`)
      continue
    }

    // Table
    if (line.trim().startsWith('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(line)
      i += 2
      const rows = []
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(splitTableRow(lines[i]))
        i += 1
      }
      const thead = `<thead><tr>${headers.map(h => `<th>${renderInline(h)}</th>`).join('')}</tr></thead>`
      const tbody = `<tbody>${rows.map(r => `<tr>${r.map(c => `<td>${renderInline(c)}</td>`).join('')}</tr>`).join('')}</tbody>`
      out.push(`<div class="table-wrap"><table>${thead}${tbody}</table></div>`)
      continue
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items = []
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''))
        i += 1
      }
      out.push(`<ul>${items.map(it => `<li>${renderInline(it)}</li>`).join('')}</ul>`)
      continue
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = []
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''))
        i += 1
      }
      out.push(`<ol>${items.map(it => `<li>${renderInline(it)}</li>`).join('')}</ol>`)
      continue
    }

    // Paragraph
    const paraLines = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^```/.test(lines[i]) &&
      !/^#{1,4}\s+/.test(lines[i]) &&
      !/^>\s?/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !(lines[i].trim().startsWith('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim())
      i += 1
    }
    out.push(`<p>${renderInline(paraLines.join(' '))}</p>`)
  }

  return { html: out.join('\n'), toc }
}

function themeScript() {
  return `<script>
(function(){
  try{
    var t=localStorage.getItem('dingtu-docs-theme');
    var dark=t==='dark'||(!t&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);
    if(dark)document.documentElement.classList.add('dark');
  }catch(e){}
})();
</script>`
}

function themeToggleScript() {
  return `<script>
(function(){
  var btn=document.getElementById('theme-toggle');
  if(!btn)return;
  function sync(){
    var isDark=document.documentElement.classList.contains('dark');
    btn.textContent=isDark?'浅色模式':'深色模式';
  }
  sync();
  btn.addEventListener('click',function(){
    var isDark=document.documentElement.classList.toggle('dark');
    try{localStorage.setItem('dingtu-docs-theme',isDark?'dark':'light');}catch(e){}
    sync();
  });
})();
</script>`
}

function renderLayout({ title, description, keywords, canonicalUrl, ogType, ogImage, jsonLdList, bodyHtml, extraScript = '' }) {
  const ldScripts = jsonLdList
    .map(obj => `<script type="application/ld+json">${JSON.stringify(obj)}</script>`)
    .join('\n  ')
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="keywords" content="${escapeHtml(keywords)}" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <meta name="google-site-verification" content="hehvUAt14RsjiPxZ1jHi9Br7PUQYoIf7LIsjlqjOdS4" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <link rel="icon" type="image/svg+xml" href="/assets/dingtu-favicon.svg" />
  <link rel="alternate" type="application/rss+xml" title="定途技术与使用指南 RSS" href="/feed.xml" />
  <meta property="og:site_name" content="定途 Dingtu 指南站" />
  <meta property="og:type" content="${escapeHtml(ogType)}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:image" content="${escapeHtml(SITE_ORIGIN + ogImage)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(SITE_ORIGIN + ogImage)}" />
  <link rel="stylesheet" href="/styles.css" />
  ${themeScript()}
  ${ldScripts}
</head>
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="/">
        <img src="/assets/dingtu-round-transparent.png" alt="定途 Dingtu Logo" />
        <span>定途指南站</span>
        <span class="brand-badge">Docs &amp; Guides</span>
      </a>
      <nav class="header-nav" aria-label="主导航">
        <a href="/">全部指南</a>
        <a href="${GITHUB_URL}" target="_blank" rel="noopener noreferrer">GitHub 开源仓</a>
        <a href="${MAIN_DEMO_URL}" target="_blank" rel="noopener noreferrer">免登录演示</a>
        <a href="${MAIN_PRICING_URL}" target="_blank" rel="noopener noreferrer">套餐方案</a>
        <a class="btn btn-primary" href="${MAIN_DOWNLOAD_URL}" target="_blank" rel="noopener noreferrer">下载完整版</a>
        <button type="button" id="theme-toggle" class="btn theme-btn">深色模式</button>
      </nav>
    </div>
  </header>
  ${bodyHtml}
  <footer class="site-footer">
    <div class="container footer-inner">
      <span>© 2026 定途（Dingtu）· 面向 AI 开发者与团队的多账号工作台技术指南</span>
      <div class="footer-links">
        <a href="/llms.txt">llms.txt</a>
        <a href="/llms-full.txt">llms-full.txt</a>
        <a href="/sitemap.xml">sitemap.xml</a>
        <a href="/feed.xml">RSS</a>
        <a href="${GITHUB_URL}" target="_blank" rel="noopener noreferrer">GitHub (MIT)</a>
        <a href="${MAIN_DOWNLOAD_URL}" target="_blank" rel="noopener noreferrer">官网下载</a>
      </div>
    </div>
  </footer>
  ${themeToggleScript()}
  ${extraScript}
</body>
</html>
`
}

function buildSite() {
  fs.rmSync(DIST_DIR, { recursive: true, force: true })
  fs.mkdirSync(path.join(DIST_DIR, 'assets'), { recursive: true })
  fs.mkdirSync(path.join(DIST_DIR, 'guides'), { recursive: true })

  for (const file of fs.readdirSync(ASSETS_DIR)) {
    fs.copyFileSync(path.join(ASSETS_DIR, file), path.join(DIST_DIR, 'assets', file))
  }
  fs.copyFileSync(path.join(__dirname, 'styles.css'), path.join(DIST_DIR, 'styles.css'))

  const mdFiles = fs.readdirSync(CONTENT_DIR).filter(f => f.endsWith('.md')).sort()
  const guides = mdFiles.map(file => {
    const raw = fs.readFileSync(path.join(CONTENT_DIR, file), 'utf8')
    const { meta, body } = parseFrontmatter(raw)
    const { html, toc } = renderMarkdown(body)
    return { file, raw, meta, body, html, toc }
  })

  const categories = ['全部', ...Array.from(new Set(guides.map(g => g.meta.category)))]

  // 1. Render Guide Pages + Raw Markdown copies for GEO/LLM bots
  guides.forEach((guide, idx) => {
    const { meta, html, toc, raw } = guide
    const canonical = `${SITE_ORIGIN}/guides/${meta.slug}/`
    const guideDir = path.join(DIST_DIR, 'guides', meta.slug)
    fs.mkdirSync(guideDir, { recursive: true })
    fs.writeFileSync(path.join(guideDir, 'index.md'), raw.replace(/\r\n/g, '\n'), 'utf8')

    const prev = idx > 0 ? guides[idx - 1] : null
    const next = idx < guides.length - 1 ? guides[idx + 1] : null

    const tocHtml = toc.length > 0
      ? `<aside class="toc-aside" aria-label="文章目录">
          <p class="toc-title">本页目录</p>
          <ul class="toc-list">
            ${toc.map(item => `<li class="toc-h${item.level}"><a href="#${escapeHtml(item.id)}">${escapeHtml(item.text)}</a></li>`).join('')}
          </ul>
        </aside>`
      : ''

    const faqHtml = meta.faqs.length > 0
      ? `<section class="faq-section" aria-labelledby="faq-heading">
          <h2 id="faq-heading">常见问题（FAQ）</h2>
          ${meta.faqs.map(f => `<details class="faq-item"><summary>${escapeHtml(f.q)}</summary><p>${escapeHtml(f.a)}</p></details>`).join('')}
        </section>`
      : ''

    const prevNextHtml = (prev || next)
      ? `<nav class="prev-next" aria-label="相关指南">
          ${prev ? `<a href="/guides/${escapeHtml(prev.meta.slug)}/"><span>← 上一篇</span><strong>${escapeHtml(prev.meta.title)}</strong></a>` : '<div></div>'}
          ${next ? `<a href="/guides/${escapeHtml(next.meta.slug)}/"><span>下一篇 →</span><strong>${escapeHtml(next.meta.title)}</strong></a>` : '<div></div>'}
        </nav>`
      : ''

    const articleBody = `
      <main class="container article-layout">
        <article>
          <nav class="breadcrumbs" aria-label="面包屑导航">
            <a href="/">首页</a><span>/</span>
            <span>${escapeHtml(meta.category)}</span><span>/</span>
            <span>${escapeHtml(meta.title)}</span>
          </nav>
          <header class="article-header">
            <span class="card-cat">${escapeHtml(meta.category)}</span>
            <h1>${escapeHtml(meta.title)}</h1>
            <p class="article-desc">${escapeHtml(meta.description)}</p>
            <div class="article-info">
              <span>发布日期：${escapeHtml(meta.date)}</span>
              <span>关键词：${escapeHtml(meta.keywords)}</span>
              <a href="/guides/${escapeHtml(meta.slug)}/index.md">查看纯 Markdown 原文</a>
            </div>
          </header>
          <div class="prose">
            ${html}
          </div>
          ${faqHtml}
          <section class="cta-banner">
            <div>
              <h3>立即体验定途（Dingtu）17 款 AI 统一工作台</h3>
              <p>MIT 开源工作台免费审计与基础多开；官网正式版内置按进程强代理与全维环境指纹自检。</p>
            </div>
            <div class="cta-actions">
              <a class="btn" href="${GITHUB_URL}" target="_blank" rel="noopener noreferrer">GitHub 开源版</a>
              <a class="btn" href="${MAIN_DEMO_URL}" target="_blank" rel="noopener noreferrer">免登录演示</a>
              <a class="btn btn-primary" href="${MAIN_DOWNLOAD_URL}" target="_blank" rel="noopener noreferrer">下载官网完整版</a>
            </div>
          </section>
          ${prevNextHtml}
        </article>
        ${tocHtml}
      </main>
    `

    const jsonLdList = [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: meta.title,
        description: meta.description,
        datePublished: meta.date,
        dateModified: meta.date,
        inLanguage: 'zh-CN',
        image: SITE_ORIGIN + meta.ogImage,
        author: { '@type': 'Organization', name: '定途 Dingtu' },
        publisher: {
          '@type': 'Organization',
          name: '定途 Dingtu',
          logo: { '@type': 'ImageObject', url: `${SITE_ORIGIN}/assets/dingtu-round-transparent.png` },
        },
        mainEntityOfPage: canonical,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '首页', item: `${SITE_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: meta.category, item: `${SITE_ORIGIN}/` },
          { '@type': 'ListItem', position: 3, name: meta.title, item: canonical },
        ],
      },
    ]

    if (meta.faqs.length > 0) {
      jsonLdList.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: meta.faqs.map(f => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      })
    }

    const fullHtml = renderLayout({
      title: `${meta.title} | 定途 Dingtu 指南站`,
      description: meta.description,
      keywords: meta.keywords,
      canonicalUrl: canonical,
      ogType: 'article',
      ogImage: meta.ogImage,
      jsonLdList,
      bodyHtml: articleBody,
    })

    fs.writeFileSync(path.join(guideDir, 'index.html'), fullHtml, 'utf8')
  })

  // 2. Render Index Page
  const indexCanonical = `${SITE_ORIGIN}/`
  const indexBody = `
    <main>
      <section class="hero">
        <div class="container hero-grid">
          <div>
            <span class="hero-kicker">定途（Dingtu）实践与文档知识库</span>
            <h1>17 款 AI 工具多账号切换、并发多开与环境隔离完整指南</h1>
            <p>汇集 Claude Code、Codex CLI、Cursor、Windsurf、ChatGPT、Manus 等主流 AI 工具的同机隔离实践、5h/周额度监控方法、OS 原生密钥存储与双端快速上手教程。</p>
            <div class="hero-actions">
              <a class="btn btn-primary" href="${MAIN_DOWNLOAD_URL}" target="_blank" rel="noopener noreferrer">下载官网完整版</a>
              <a class="btn" href="${MAIN_DEMO_URL}" target="_blank" rel="noopener noreferrer">免登录 UI 演示</a>
              <a class="btn" href="${GITHUB_URL}" target="_blank" rel="noopener noreferrer">GitHub 开源版 (MIT)</a>
            </div>
          </div>
          <div class="hero-preview">
            <img src="/assets/desktop-17-ai-plaza.png" alt="定途 2.0 应用广场全收录 17 款 AI 应用与容器" />
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-head">
            <h2>专题攻略与工程实践（共 ${guides.length} 篇）</h2>
            <div class="filter-pills" role="tablist" aria-label="按分类筛选">
              ${categories.map((cat, idx) => `<button type="button" class="pill${idx === 0 ? ' active' : ''}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`).join('')}
            </div>
          </div>
          <div class="cards-grid" id="guides-grid">
            ${guides.map(({ meta }) => `
              <article class="card" data-category="${escapeHtml(meta.category)}">
                <div>
                  <div class="card-meta">
                    <span class="card-cat">${escapeHtml(meta.category)}</span>
                    <time datetime="${escapeHtml(meta.date)}">${escapeHtml(meta.date)}</time>
                  </div>
                  <h3><a href="/guides/${escapeHtml(meta.slug)}/">${escapeHtml(meta.title)}</a></h3>
                  <p>${escapeHtml(meta.description)}</p>
                </div>
                <a class="card-link" href="/guides/${escapeHtml(meta.slug)}/">阅读全文 →</a>
              </article>
            `).join('')}
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="matrix-box">
            <h2 style="margin:0 0 8px;font-size:20px;">原生覆盖 17 款主流 AI 编程 IDE、CLI 与网页工作台</h2>
            <p style="margin:0;color:var(--fg-muted);font-size:14.5px;">支持桌面端（Electron）与 Android 移动端（Kotlin + Jetpack Compose），核心工作台已在 GitHub 以 MIT 协议开源。</p>
            <div class="matrix-tags">
              ${AI_TOOLS_17.map(name => `<span class="matrix-tag">${escapeHtml(name)}</span>`).join('')}
            </div>
          </div>
        </div>
      </section>
    </main>
  `

  const filterScript = `<script>
(function(){
  var pills=document.querySelectorAll('.pill[data-cat]');
  var cards=document.querySelectorAll('#guides-grid .card');
  pills.forEach(function(btn){
    btn.addEventListener('click',function(){
      var cat=btn.getAttribute('data-cat');
      pills.forEach(function(p){p.classList.remove('active');});
      btn.classList.add('active');
      cards.forEach(function(card){
        var match=cat==='全部'||card.getAttribute('data-category')===cat;
        card.style.display=match?'flex':'none';
      });
    });
  });
})();
</script>`

  const indexJsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: '定途（Dingtu）指南与攻略站',
      url: indexCanonical,
      description: '面向 AI 开发者与效率团队的 17 款 AI 工具多账号切换、多开隔离、5h/周额度监控与双端快速上手指南。',
      inLanguage: 'zh-CN',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: '定途 Dingtu',
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Windows, macOS, Android',
      url: 'https://dingtu.noyapi.cn',
      downloadUrl: 'https://dingtu.noyapi.cn/download',
      softwareVersion: '0.2.2',
      license: 'https://opensource.org/licenses/MIT',
      description: '支持 Claude Code、Codex CLI、Cursor、Windsurf、ChatGPT 等 17 款 AI 工具的多账号无缝切号、隔离多开与额度看板工作台。',
    },
  ]

  fs.writeFileSync(
    path.join(DIST_DIR, 'index.html'),
    renderLayout({
      title: '定途 Dingtu 指南站 · 17 款 AI 工具多账号切换与隔离多开完全攻略',
      description: '面向 AI 开发者与团队的定途（Dingtu）实战文档库：Claude Code / Codex 多开防覆盖、5h 与周额度监控、Chrome/Edge 独立容器、OS 原生安全存储与双端教程。',
      keywords: '定途, Dingtu, Claude Code 多账号, Codex 多开, Cursor 多开, AI 工具工作台, 5h额度监控, 容器隔离',
      canonicalUrl: indexCanonical,
      ogType: 'website',
      ogImage: '/assets/desktop-17-ai-plaza.png',
      jsonLdList: indexJsonLd,
      bodyHtml: indexBody,
      extraScript: filterScript,
    }),
    'utf8',
  )

  // 3. Render 404.html
  fs.writeFileSync(
    path.join(DIST_DIR, '404.html'),
    renderLayout({
      title: '页面未找到 | 定途 Dingtu 指南站',
      description: '请求的指南页面不存在，请返回首页查看全部攻略。',
      keywords: '定途, Dingtu, 404',
      canonicalUrl: `${SITE_ORIGIN}/404.html`,
      ogType: 'website',
      ogImage: '/assets/desktop-17-ai-plaza.png',
      jsonLdList: [],
      bodyHtml: `<main class="container section" style="text-align:center;padding:72px 20px;"><h1>页面不存在 (404)</h1><p style="color:var(--fg-muted);margin-bottom:20px;">你可以返回指南站首页浏览全部 10 篇实践攻略，或直接体验定途官网。</p><div class="hero-actions" style="justify-content:center;"><a class="btn btn-primary" href="/">返回指南站首页</a><a class="btn" href="${MAIN_DOWNLOAD_URL}" target="_blank" rel="noopener noreferrer">前往官网下载</a></div></main>`,
    }),
    'utf8',
  )

  // 4. Generate sitemap.xml
  const today = new Date().toISOString().slice(0, 10)
  const urls = [
    { loc: `${SITE_ORIGIN}/`, lastmod: today, priority: '1.0' },
    ...guides.map(g => ({
      loc: `${SITE_ORIGIN}/guides/${g.meta.slug}/`,
      lastmod: g.meta.date,
      priority: '0.8',
    })),
  ]
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(u => `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${escapeXml(u.lastmod)}</lastmod>\n    <priority>${u.priority}</priority>\n  </url>`)
    .join('\n')}\n</urlset>\n`
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf8')

  // 5. Generate robots.txt (GEO-friendly)
  const robotsTxt = [
    'User-agent: *',
    'Allow: /',
    '',
    'User-agent: GPTBot',
    'Allow: /',
    '',
    'User-agent: ClaudeBot',
    'Allow: /',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    '',
    'User-agent: Google-Extended',
    'Allow: /',
    '',
    `Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
    '',
  ].join('\n')
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), robotsTxt, 'utf8')

  // 6. Generate llms.txt & llms-full.txt (GEO)
  const llmsLines = [
    '# 定途（Dingtu）指南与攻略站',
    '',
    '> 面向 AI 开发者与效率团队的 17 款 AI 工具统一工作台技术知识库（桌面端 Electron + 原生 Android Kotlin/Compose）。涵盖多账号原子切换、CLI/IDE/Web 三层物理多开隔离、5h/周额度实时看板、OS 原生密钥存储与本地 TOTP，以及官网完整版与 MIT 开源版选型对照。',
    '',
    `- 官网首页: https://dingtu.noyapi.cn`,
    `- 完整版下载: https://dingtu.noyapi.cn/download`,
    `- 在线交互演示: https://dingtu.noyapi.cn/demo`,
    `- GitHub 开源仓 (MIT): ${GITHUB_URL}`,
    `- 完整合并版全文文档: ${SITE_ORIGIN}/llms-full.txt`,
    '',
    '## 指南索引（HTML 与原始 Markdown）',
    ...guides.map(
      g => `- [${g.meta.title}](${SITE_ORIGIN}/guides/${g.meta.slug}/index.md): ${g.meta.description} (HTML: ${SITE_ORIGIN}/guides/${g.meta.slug}/)`,
    ),
    '',
  ]
  fs.writeFileSync(path.join(DIST_DIR, 'llms.txt'), llmsLines.join('\n'), 'utf8')

  const llmsFull = guides
    .map(g => `# ${g.meta.title}\n\nURL: ${SITE_ORIGIN}/guides/${g.meta.slug}/\nCategory: ${g.meta.category}\nKeywords: ${g.meta.keywords}\n\n${g.body}\n`)
    .join('\n---\n\n')
  fs.writeFileSync(path.join(DIST_DIR, 'llms-full.txt'), llmsFull, 'utf8')

  // 7. Generate feed.xml (RSS 2.0)
  const rssItems = guides
    .map(g => {
      const link = `${SITE_ORIGIN}/guides/${g.meta.slug}/`
      return `    <item>\n      <title>${escapeXml(g.meta.title)}</title>\n      <link>${escapeXml(link)}</link>\n      <guid>${escapeXml(link)}</guid>\n      <pubDate>${new Date(`${g.meta.date}T08:00:00Z`).toUTCString()}</pubDate>\n      <description>${escapeXml(g.meta.description)}</description>\n    </item>`
    })
    .join('\n')
  const feedXml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n  <channel>\n    <title>定途 Dingtu 指南与攻略站</title>\n    <link>${escapeXml(SITE_ORIGIN)}/</link>\n    <description>17 款 AI 工具多账号切换、多开隔离与环境最佳实践</description>\n    <language>zh-CN</language>\n${rssItems}\n  </channel>\n</rss>\n`
  fs.writeFileSync(path.join(DIST_DIR, 'feed.xml'), feedXml, 'utf8')

  // 8. Generate Cloudflare Pages _headers and IndexNow verification key file
  const headersContent = `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n`
  fs.writeFileSync(path.join(DIST_DIR, '_headers'), headersContent, 'utf8')
  fs.writeFileSync(path.join(DIST_DIR, `${INDEXNOW_KEY}.txt`), `${INDEXNOW_KEY}\n`, 'utf8')
  fs.writeFileSync(path.join(DIST_DIR, 'google20d20c1c57b1ea47.html'), 'google-site-verification: google20d20c1c57b1ea47.html\n', 'utf8')

  console.log(`Built ${guides.length} guides + index + 404 + sitemap.xml + robots.txt + llms.txt + llms-full.txt + feed.xml + IndexNow key -> ${DIST_DIR}`)
}

buildSite()
