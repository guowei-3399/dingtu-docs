# 独立 SEO + GEO 攻略站 3 分钟部署指南（零改动主站）

`04-docs-seo-site` 是一个 **零外部依赖** 的 Node.js 静态站点生成器，可直接生成纯静态 HTML、`sitemap.xml`、`robots.txt`、`llms.txt`、`llms-full.txt` 与 `feed.xml`，完全独立部署在 Cloudflare Pages 或 GitHub Pages 上，**不需要修改 `ops-integration` 主站代码或重新发版主站**。

---

## 方式 A：Cloudflare Pages 部署（最推荐，国内与海外访问兼顾）

1. 先在本机生成并校验静态产物：
   ```powershell
   cd d:\singbox\dingtu-marketing\04-docs-seo-site
   node build.mjs
   node verify.mjs
   ```
2. 登录 Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Upload assets**（或连接一个独立文档 GitHub 仓并设置 Build command 为 `node build.mjs && node verify.mjs`，Build output directory 为 `dist`）。
3. 如果手动上传，直接把生成的 `dist/` 文件夹拖入上传即可秒级上线。
4. 在 **Custom domains** 中绑定子域名 `docs.dingtu.noyapi.cn`（Cloudflare 会自动签发 HTTPS 证书）。
   > 若绑定其他域名（例如 `guides.dingtu.noyapi.cn`），只需构建时传入环境变量：
   > `$env:SITE_ORIGIN="https://guides.dingtu.noyapi.cn"; node build.mjs`

---

## 方式 B：GitHub Pages 部署（零服务器成本）

1. 将 `04-docs-seo-site/` 作为一个独立 GitHub 仓库（例如 `guowei-3399/dingtu-docs`）推送到 `main` 分支；
2. 进入仓库 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**；
3. 内置的 `.github/workflows/deploy-pages.yml` 会自动执行 `node build.mjs && node verify.mjs` 并发布；
4. 如需自定义域名，在仓库 Pages 设置中填入 `docs.dingtu.noyapi.cn` 并在 DNS 添加 CNAME 记录指向 `<你的用户名>.github.io`。

---

## 上线后必做的 3 个收录加速动作

1. **Google Search Console**：添加属性 `https://docs.dingtu.noyapi.cn`，提交 `https://docs.dingtu.noyapi.cn/sitemap.xml`。
2. **Bing Webmaster Tools**：一键导入 GSC 站点并提交 `sitemap.xml`（ChatGPT Search 高度依赖 Bing 索引）。
3. **验证 AI 爬虫文件可达**：上线后确认以下 4 个地址均可正常返回 `200 OK`：
   - `https://docs.dingtu.noyapi.cn/robots.txt`
   - `https://docs.dingtu.noyapi.cn/sitemap.xml`
   - `https://docs.dingtu.noyapi.cn/llms.txt`
   - `https://docs.dingtu.noyapi.cn/llms-full.txt`
