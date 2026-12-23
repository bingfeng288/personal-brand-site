# 柳秉含 · 个人品牌官网

> AI 加速的测试交付服务专家 · 持证软件评测师 · 7 年实战经验 · 一人全栈交付
> 所在地：广东深圳（支持深圳面谈与异地远程交付）

纯静态、零构建的个人品牌站，配双语切换、深浅双主题、SEO/GEO 基础设施，以及接入本地 Ollama 的「AI 咨询」分身。

## 在线入口

| 入口 | 地址 |
|---|---|
| 官网主页 | https://www.one-person-testing.top/ |
| AI 咨询 | https://www.one-person-testing.top/chat.html |
| GitHub 仓库 | https://github.com/bingfeng288/personal-brand-site |
| GitHub Pages 镜像 | https://bingfeng288.github.io/personal-brand-site/ |
| 固定 AI 隧道 | https://ai.one-person-testing.top/health |

## 核心特性

- **中英双语**：导航、正文、表单提示、复制反馈、主题无障碍文案全量双语，偏好保存在 `localStorage['lang']`。
- **深浅双主题**：设计令牌来自 Ardot《柳秉含个人品牌站 · 多端 UI 设计》，支持 `跟随系统 → 浅色 → 深色` 三态循环；无首屏闪烁（FOUC），主页与 AI 咨询页共享偏好。
- **响应式与多端适配**：PC / 平板 / H5 自适应，配套手表 / TV 设计稿见 Ardot 文件 `760820686100918`。
- **AI 咨询分身**：前端仅发 `{ messages }`，后端锁定本地 Ollama 模型与系统人设，支持 Markdown 表格与代码块一键复制。
- **SEO / GEO 就绪**：Open Graph、Twitter Card、Schema.org `Person` JSON-LD、`robots.txt`、`sitemap.xml`、`llms.txt`，面向搜索引擎与 AI 搜索双重优化。
- **流量监测**：Cloudflare Web Analytics（token `98a7cc3588b74c8e8f66ef983af2d77c`）+ Microsoft Clarity（项目 ID `zx0t1xbz15`），均无第三方 Cookie / 设备指纹；自建匿名计数默认关闭。

## 页面板块

1. **Hero 主视觉** — 姓名、头衔、软件评测师证书、核心数据（7 年经验 / 3 次基建 / 1 人交付）
2. **我能为您做什么** — 测试报告与验收（推荐）、测试基建一站式搭建、信息无障碍测试
3. **为什么是「我」** — 持证、基建、无障碍、AI 加速四大卖点
4. **差异化优势** — 一人全栈交付对比外包公司 + 服务行业标签云
5. **AI 交付效率** — AI 工具链如何压缩测试与交付成本
6. **职业经历** — 2017–2026 时间线
7. **交付案例** — 项目类型与可见成果
8. **合作流程** — 四步交付
9. **常见问题（FAQ）** — 可展开折叠
10. **CTA 与联系方式** — 电话直拨、微信号一键复制、企业微信 / 飞书 / 钉钉二维码、需求表单

## 目录结构

```text
.
├── index.html                   # 主页（单页，含双语字典、结构化数据、内联样式）
├── chat.html                    # AI 咨询页（Markdown 渲染 + 代码块复制）
├── theme.css                    # Ardot 双主题设计令牌（--Theme-* 与站点语义别名）
├── theme.js                     # 主题三态切换、localStorage 持久化、theme-color 联动
├── analytics.js                 # Microsoft Clarity + 可选自建匿名计数（三个页面另直接引入 Cloudflare Web Analytics）
├── brand-logo/                  # Ardot 设计的个人品牌 Logo（图标、横版/竖版、深浅双主题 PNG + SVG）
├── favicon.svg / favicon.ico    # 网站圆形标签页图标（正圆底板「认证之盾」，与圆角方形品牌 Logo 区分）
├── apple-touch-icon.png         # iOS 主屏图标（180×180，满铺背景）
├── icon-192.png / icon-512.png  # PWA / 搜索引擎应用图标
├── favicon-ai.png               # AI 版图标（历史素材，页面未引用）
├── certificate.png / .jpg       # 软件评测师资格证书（敏感信息已模糊）
├── qr-wechat-work.png           # 联系二维码（企业微信 / 飞书 / 钉钉共 3 张）
├── robots.txt / sitemap.xml     # 爬虫与站点地图
├── llms.txt                     # 面向 AI 搜索 / LLM 的结构化站点摘要
├── overview.md                  # 站点概览简稿
├── sections-kit.html            # 可复用的 4 大板块 HTML 组件包
├── seo-geo-brief.html           # SEO / GEO 一页说明（可对外发送）
├── traffic-monitor-guide.html   # 流量监测接入与查看指南
├── local-ai-guide.html          # 本地 AI 咨询链路说明
├── thanks.html                  # 表单提交致谢页
├── start-local-ai.sh            # 一键启停本地 AI 代理与隧道（备用/迁移用）
├── local-ai-server/
│   ├── proxy.js                 # 零依赖 Node 安全代理（:8787）
│   └── system-prompt.txt        # 柳秉含 AI 分身人设（服务端强制注入）
├── .github/workflows/deploy.yml # 推送 main 自动部署到 gh-pages
└── README.md                    # 本文件
```

> 被 `.gitignore` 排除、**不会进入仓库**的本地/敏感内容：`.env`、`.edgeone/`、`.tef_dist/`、`edge-functions/`（含云端 API Key，仅 CLI 部署）、`opc-doc/`（个人规划与财务）、`ima-upload/`、`.workbuddy/`（会话记忆）、`local-ai-server/config.json`（随机 accessToken）与 `*.log`、`.DS_Store`。

## 本地预览

无需安装依赖或构建，任选其一：

```bash
python3 -m http.server 8080
# 打开 http://localhost:8080/
```

或直接双击打开 `index.html`（`file://` 下双语、主题、复制功能均可用；AI 咨询需通过 HTTP(S) 源以满足跨域白名单）。

## 部署

### 正式站点（EdgeOne Pages）

正式域名 `https://www.one-person-testing.top/` 由 EdgeOne Pages 托管，当前已与仓库保持同步。若遇到线上样式与本地不一致（多为浏览器或 CDN 缓存旧版 `theme.css`），先强制刷新；仍不同步时执行：

```bash
npx edgeone pages deploy . -n mars-ai-chat
```

### GitHub Pages（自动）

推送到 `main` 分支后，`.github/workflows/deploy.yml` 会自动发布到 `gh-pages` 分支，镜像地址为 `https://bingfeng288.github.io/personal-brand-site/`。

### 其他静态托管

Cloudflare Pages / Vercel / Netlify / 对象存储 + CDN 均可直接部署本目录；只需保证 `robots.txt`、`sitemap.xml`、`llms.txt`、`theme.css`、`theme.js`、`analytics.js` 一同上传。

## AI 咨询链路（本地 Ollama）

当前链路：

```text
chat.html
  → https://ai.one-person-testing.top        (Cloudflare Named Tunnel: mars-local-ai)
  → 127.0.0.1:8787                           (local-ai-server/proxy.js，零依赖 Node)
  → 127.0.0.1:11434                          (本地 Ollama)
  → lfm3-omni:2b-nvfp4
```

前置条件：本机已运行 Ollama 并拉取 `lfm3-omni:2b-nvfp4`，Cloudflare Named Tunnel `mars-local-ai` 已运行且 `ai.one-person-testing.top` 解析到该隧道。

```bash
# 启动/检查本机代理
node local-ai-server/proxy.js

# 健康检查
curl https://ai.one-person-testing.top/health
```

`start-local-ai.sh` 用于切换到临时隧道做迁移测试（`--provider=localhost.run|cloudflared|ngrok`），**不要在不带 `--stop` 或 `--revert` 的情况下直接重复运行**，否则会把 `chat.html` 的 `AI_API_BASE` 回写为随机的临时域名。

安全边界（详见 `local-ai-guide.html`）：
- 前端不保存任何 API Key，请求体仅含 `{ messages }`；
- Origin 白名单、单 IP 20 次/分钟、每日 500 次硬顶；
- 服务端强制注入 `system-prompt.txt`，前端无法绕过人设；
- 模型锁定 `lfm3-omni:2b-nvfp4`，`num_ctx=4096` 防止大上下文占满统一内存；
- 管理接口 `/release` 使用 `config.json` 中的本地随机 token，不记录对话正文。

## 内容维护

| 要改什么 | 改哪里 |
|---|---|
| 中文/英文文案 | `index.html` 中的 `data-i18n` 对应字典，或 `chat.html` 的 `i18n` / `chatI18n` |
| 电话 / 微信号 | `index.html` 联系区（`tel:` 链接、`wechatId` 变量、JSON-LD `telephone`） |
| 二维码图片 | 替换 `qr-*.png`，保持文件名即可免改引用 |
| 证书图片 | 替换 `certificate.png`（保持模糊处理） |
| 主题色与圆角 | `theme.css` 中的 `--Theme-*` 权威令牌与语义别名；**深色与自动暗色两块须保持等价** |
| 新增/复用板块 | 参考 `sections-kit.html` |
| 站点摘要与关键词 | `llms.txt`、`sitemap.xml`、主页 `<meta>` |

## 监测与 SEO

- **Cloudflare Web Analytics**：入口 https://dash.cloudflare.com/ → 对应域名 → Web Analytics；token `98a7cc3588b74c8e8f66ef983af2d77c`，以 `<script type="module" data-cf-beacon>` 形式直接加在 index / chat / thanks 三页 `</body>` 前，查看 PV、访客、来源、热门页面与国家，无 Cookie。
- **Microsoft Clarity**：入口 https://clarity.microsoft.com/ ，项目 ID `zx0t1xbz15`，在 `analytics.js` 配置；查看来源、搜索词、热力图与录屏。
- **自建匿名计数**：`analytics.js` 中 `selfTrack: false` 默认关闭；待 EdgeOne 鉴权解除并绑定 KV 后再改为 `true`。
- **百度站长验证**：`index.html` 已加两条 `<meta name="baidu-site-verification">`（`codeva-04gp1YD1ur`、`codeva-2nQkvXVFin`），可在百度搜索资源平台完成站点归属验证与 sitemap 提交。
- **对外说明**：`seo-geo-brief.html` 汇总了关键词、GEO 策略与提交入口，可直接发给合作方。

## 安全与同步约定

1. **密钥绝不入库**：任何 API Key、accessToken、`.env` 与边缘函数代码均不得提交到 GitHub；旧云端 MiMo 边缘函数仅通过 CLI 单独部署。
2. **隐私资料不入库**：个人财务、履历细节、OPC 规划与会话记忆均留在本地并由 `.gitignore` 排除。
3. **每次改动后自动同步校验**：完成 `git push` 后运行一次本地与 `origin/main` 的提交与文件树对比，确认 `HEAD` 一致、tree diff 为 0、工作区干净。

## 相关文档

- `seo-geo-brief.html` — SEO / GEO 一页说明
- `traffic-monitor-guide.html` — 流量监测指南
- `local-ai-guide.html` — 本地 AI 咨询部署与安全说明
- `sections-kit.html` — 可插拔板块组件包
