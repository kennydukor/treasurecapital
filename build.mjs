// Static site build for treasurecapitalng.com
// Reads JSON content (edited in Decap CMS at /admin) and writes plain HTML to dist/.
// One dependency: marked (Markdown to HTML). Run: npm run build

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { marked } from "marked";
import crypto from "node:crypto";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, "dist");
const CONTENT = path.join(ROOT, "content");

// ---------------------------------------------------------------- helpers
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const readDir = (dir) =>
  fs.existsSync(path.join(CONTENT, dir))
    ? fs.readdirSync(path.join(CONTENT, dir))
        .filter((f) => f.endsWith(".json"))
        .map((f) => ({ slug: f.replace(/\.json$/, ""), ...readJson(path.join(CONTENT, dir, f)) }))
    : [];
const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const md = (s = "") => marked.parse(String(s));
const byOrder = (a, b) => (a.order ?? 99) - (b.order ?? 99);
const fmtDate = (iso) =>
  new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const write = (rel, html) => {
  const p = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, html);
};
const copyDir = (from, to) => {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    e.isDirectory() ? copyDir(a, b) : fs.copyFileSync(a, b);
  }
};

// ---------------------------------------------------------------- content
const S = readJson(path.join(CONTENT, "settings.json"));
const page = (n) => readJson(path.join(CONTENT, "pages", n + ".json"));
const home = page("home"), about = page("about");
const services = readDir("services").sort(byOrder);
const leaders = readDir("leadership").sort(byOrder);
const SHOW_DRAFTS = S.showDraftContent !== false;
const transactions = readDir("transactions").filter((t) => SHOW_DRAFTS || !t.sample).sort(byOrder);
const insights = readDir("insights").filter((i) => !i.draft).sort((a, b) => b.date.localeCompare(a.date));
const news = readDir("news").filter((n) => SHOW_DRAFTS || !n.draft).sort((a, b) => b.date.localeCompare(a.date));
const careers = readDir("careers").sort((a, b) => (a.closingDate || "").localeCompare(b.closingDate || ""));
const openRoles = careers.filter((r) => r.open !== false && (!r.closingDate || r.closingDate >= new Date().toISOString().slice(0, 10)));
const documents = readDir("documents").sort((a, b) => (b.date || "").localeCompare(a.date || ""));
const SHOW_DOCS = documents.length > 0 || SHOW_DRAFTS;
const GROUPS = [...new Set(services.map((s) => s.group))];
const SITE = S.siteUrl.replace(/\/$/, "");
const ver = (f) => crypto.createHash("md5").update(fs.readFileSync(path.join(ROOT, "src", "assets", f))).digest("hex").slice(0, 8);
const CSS_V = ver("styles.css"), JS_V = ver("site.js");
// Local images get a content version in their URL, so a replaced photo with the same file name is never served stale
const assetV = (u) => {
  if (!u || !u.startsWith("/assets/")) return u;
  const f = path.join(ROOT, "src", u.split("?")[0]);
  if (!fs.existsSync(f)) return u;
  return u + "?v=" + crypto.createHash("md5").update(fs.readFileSync(f)).digest("hex").slice(0, 8);
};
const YEAR = new Date().getFullYear();
const sitemap = [];

// ---------------------------------------------------------------- shared markup
const markSvg = `<svg class="mark" viewBox="0 0 100 100" aria-hidden="true"><path d="M3 0H26A14 14 0 0 1 40 14V37A3 3 0 0 1 37 40H14A14 14 0 0 1 0 26V3A3 3 0 0 1 3 0Z" class="leaf-b" fill="#1477C5" transform="translate(6 4) scale(1.12)"/><path d="M3 0H26A14 14 0 0 1 40 14V37A3 3 0 0 1 37 40H14A14 14 0 0 1 0 26V3A3 3 0 0 1 3 0Z" class="leaf-y" fill="#F2D21B" transform="translate(58 14) scale(0.86)"/><path d="M3 0H26A14 14 0 0 1 40 14V37A3 3 0 0 1 37 40H14A14 14 0 0 1 0 26V3A3 3 0 0 1 3 0Z" class="leaf-r" fill="#D7261E" transform="translate(16 56) scale(0.9)"/></svg>`;

// Main menu: About us and Services open into a short list of their pages
const NAV = [
  { href: "/about/", label: "About us", match: ["/about/", "/news/", "/careers/", "/documents/"], sub: [
    ["/about/", "The firm", "Who we are, our registrations and how we work"],
    ["/about/leadership/#board", "Board of Directors", "The people who govern the firm"],
    ["/about/leadership/#management", "Management team", "The team that runs it day to day"],
    ...(news.length ? [["/news/", "Newsroom", "Market updates, appointments and announcements"]] : []),
    ["/careers/", "Careers", "Working at Treasure Capital"],
    ...(SHOW_DOCS ? [["/documents/", "Documents", "Reports, policies and disclosures"]] : []),
  ] },
  { href: "/services/", label: "Services", match: ["/services/"], sub: [
    ...services.map((s) => [`/services/${s.slug}/`, s.title, s.menuText || ""]),
    ["/services/", "All services", "How our three services fit together"],
  ] },
  ...(transactions.length ? [{ href: "/transactions/", label: "Transactions", match: ["/transactions/"] }] : []),
  { href: "/insights/", label: "Insights", match: ["/insights/"] },
];

const orgLd = {
  "@context": "https://schema.org",
  "@type": "FinancialService",
  name: S.companyName,
  url: SITE + "/",
  logo: SITE + "/assets/mark.svg",
  image: SITE + "/assets/og-default.png",
  telephone: S.phone,
  email: S.email,
  foundingDate: "2009-01-02",
  address: {
    "@type": "PostalAddress",
    streetAddress: "55G Adebisi Omotola Close, Off Samuel Adedoyin Street",
    addressLocality: "Victoria Island, Lagos",
    addressCountry: "NG",
  },
  areaServed: "NG",
  sameAs: Object.values(S.social || {}).filter(Boolean),
};

function header(active) {
  const isOn = (n) => n.match.some((m) => active.startsWith(m));
  const links = NAV.map((n, i) => {
    const cur = isOn(n) ? ' aria-current="page"' : "";
    if (!n.sub) return `<li><a class="nav-top" href="${n.href}"${cur}>${n.label}</a></li>`;
    return `<li class="has-sub"><a class="nav-top" href="${n.href}"${cur}>${n.label}</a><button class="sub-toggle" type="button" aria-expanded="false" aria-controls="sub-${i}"><span class="visually-hidden">${n.label} pages</span>${chevronDown}</button>
        <div class="sub" id="sub-${i}"><ul>${n.sub.map(([h, l, d]) => `<li><a href="${h}"><span class="sub-label">${esc(l)}</span>${d ? `<span class="sub-desc">${esc(d)}</span>` : ""}</a></li>`).join("")}</ul></div></li>`;
  }).join("");
  return `<a class="skip" href="#main">Skip to content</a>
${S.announcement?.enabled && S.announcement.text ? `<div class="announce"><div class="wrap">${esc(S.announcement.text)}${S.announcement.link ? ` <a href="${esc(S.announcement.link)}">${esc(S.announcement.linkText || "Read more")}</a>` : ""}</div></div>` : ""}
<header class="site-header${active === "/" ? " is-overlay" : ""}">
  <div class="wrap header-inner">
    <a class="brand" href="/" aria-label="${esc(S.companyName)}, home">${markSvg}<span class="brand-name">Treasure Capital <span class="amp">&amp;</span> Trusts</span></a>
    <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
    <nav id="site-nav" class="site-nav" aria-label="Main">
      <ul class="nav-list">${links}<li class="nav-cta"><a class="btn btn-small" href="/contact/"${active.startsWith("/contact/") ? ' aria-current="page"' : ""}>Contact</a></li></ul>
    </nav>
  </div>
</header>
<div class="nav-backdrop" hidden></div>`;
}

function footer() {
  return `<footer class="site-footer patterned">
  <div class="wrap">
    <div class="footer-grid">
      <div>
        <a class="brand brand-footer" href="/">${markSvg}<span class="brand-name">Treasure Capital <span class="amp">&amp;</span> Trusts</span></a>
        <address>${S.addressLines.map(esc).join("<br>")}</address>
      </div>
      <div>
        <h2 class="footer-h">Firm</h2>
        <ul><li><a href="/about/">About</a></li><li><a href="/about/leadership/">Board and management</a></li>${transactions.length ? '<li><a href="/transactions/">Transactions</a></li>' : ""}<li><a href="/insights/">Insights</a></li>${news.length ? '<li><a href="/news/">Newsroom</a></li>' : ""}<li><a href="/careers/">Careers</a></li>${SHOW_DOCS ? '<li><a href="/documents/">Documents</a></li>' : ""}</ul>
      </div>
      <div>
        <h2 class="footer-h">Services</h2>
        <ul>${services.map((s) => `<li><a href="/services/${s.slug}/">${esc(s.title)}</a></li>`).join("")}</ul>
      </div>
      <div>
        <h2 class="footer-h">Contact</h2>
        <ul><li><a href="tel:${S.phone.replace(/\s/g, "")}">${esc(S.phone)}</a></li><li><a href="mailto:${esc(S.email)}">${esc(S.email)}</a></li><li>${esc(S.officeHours)}</li>${S.social?.linkedin ? `<li><a href="${esc(S.social.linkedin)}" rel="noopener">LinkedIn</a></li>` : ""}${S.social?.x ? `<li><a href="${esc(S.social.x)}" rel="noopener">X (Twitter)</a></li>` : ""}</ul>
      </div>
    </div>
    <p class="regulatory">${esc(S.regulatoryStatement)}</p>
    <div class="footer-base">
      <p>&copy; ${YEAR} ${esc(S.companyName)}. ${esc(S.rcNumber)}.</p>
      <ul><li><a href="/privacy/">Privacy notice</a></li><li><a href="/disclaimer/">Disclaimer</a></li><li><a href="/sitemap.xml">Sitemap</a></li><li><a href="#main" class="to-top">Back to top</a></li></ul>
    </div>
  </div>
</footer>`;
}

function layout({ urlPath, title, description, body, jsonld = [], ogType = "website", image, noindex = false, identity = false }) {
  const url = SITE + urlPath;
  const ogImage = image && !image.endsWith(".svg") ? (/^https?:/.test(image) ? image : SITE + image) : SITE + (S.seo?.defaultImage || "/assets/og-default.png");
  if (!noindex) sitemap.push(urlPath);
  const ld = [orgLd, ...jsonld].map((o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join("\n");
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
${noindex ? '<meta name="robots" content="noindex">' : ""}
<meta property="og:type" content="${ogType}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ogImage}">
<meta property="og:site_name" content="${esc(S.companyName)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0B2A47">
<link rel="preconnect" href="https://images.unsplash.com" crossorigin>
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,300;6..72,400;6..72,500&family=Public+Sans:wght@400;500;600&display=swap">
<link rel="stylesheet" href="/assets/styles.css?v=${CSS_V}">
${identity ? '<script src="https://identity.netlify.com/v1/netlify-identity-widget.js" defer></script>' : ""}
${ld}
</head>
<body style="--pattern: url('${esc(assetV(S.patternImage || "/assets/pattern-adire.svg"))}')">
${header(urlPath)}
<main id="main">
${body}
</main>
${footer()}
<script src="/assets/site.js?v=${JS_V}" defer></script>
${identity ? `<script>window.addEventListener("load",function(){if(window.netlifyIdentity){netlifyIdentity.on("init",function(u){if(!u){netlifyIdentity.on("login",function(){document.location.href="/admin/";});}});}});</script>` : ""}
</body>
</html>`;
}

const crumbs = (items) => {
  const html = `<nav class="crumbs" aria-label="Breadcrumb"><ol>${items
    .map(([href, label], i) => (i < items.length - 1 ? `<li><a href="${href}">${esc(label)}</a></li>` : `<li aria-current="page">${esc(label)}</li>`))
    .join("")}</ol></nav>`;
  const ld = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([href, label], i) => ({ "@type": "ListItem", position: i + 1, name: label, item: SITE + href })),
  };
  return { html, ld };
};

const pageHead = (title, intro = "", crumbHtml = "", banner = "") => `<section class="page-head${banner ? " page-banner" : ""}">
  ${banner ? `<img class="banner-photo" src="${esc(assetV(banner))}" alt="" width="1600" height="900" fetchpriority="high">` : ""}<div class="wrap">${crumbHtml}<h1>${esc(title)}</h1>${intro ? `<p class="lead">${esc(intro)}</p>` : ""}</div>
</section>`;
const B = (k) => S.banners?.[k]?.image || "";

const licencePanel = () => `<section class="licences" aria-labelledby="licences-h">
  <div class="wrap licences-inner">
    <h2 id="licences-h" class="licences-title">Regulated in Nigeria</h2>
    <dl class="licence-list">${S.licences
      .map(
        (l) => `<div class="licence"><dt><abbr title="${esc(l.regulator)}">${esc(l.short)}</abbr> ${esc(l.type)}</dt><dd>${esc(l.number)}${l.date ? `, since ${esc(l.date)}` : ""}${
          l.registerUrl ? ` <a href="${esc(l.registerUrl)}" rel="noopener">Check the register</a>` : ""
        }</dd></div>`
      )
      .join("")}</dl>
  </div>
</section>`;

const chevronDown = `<svg class="chev-down" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 6 8 10.5 12.5 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const chevron = `<svg class="chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const serviceRow = (s) => `<li><a class="svc-row" href="/services/${s.slug}/" data-svc="${s.slug}">
  <span class="svc-title"><span class="svc-name">${esc(s.title)}</span></span>
  <span class="svc-sum">${esc(s.summary)}</span>
  <span class="svc-go" aria-hidden="true">${chevron}</span>
</a></li>`;
const serviceIndex = () => `<ul class="svc-index">${services.map(serviceRow).join("")}</ul>`;
const serviceShowcase = (title, text, link = true) => `<div class="wrap split svc-showcase">
    <div class="split-head">
      <h2>${esc(title)}</h2><p>${esc(text)}</p>${link ? '<a class="text-link" href="/services/">All services</a>' : ""}
      <figure class="svc-preview" aria-hidden="true">${services.map((s, i) => `<img src="${esc(assetV(s.banner || home.heroImage))}" alt="" width="1600" height="900" loading="lazy" data-svc="${s.slug}"${i === 0 ? ' class="is-active"' : ""}>`).join("")}</figure>
    </div>
    ${serviceIndex()}
  </div>`;

const tombstone = (t) => `<article class="tombstone">
  ${t.sample ? '<p class="sample">Sample entry, replace before launch</p>' : ""}
  ${t.logo ? `<p class="ts-logo"><img src="${esc(assetV(t.logo))}" alt="${esc(t.issuer)} logo" loading="lazy"></p>` : ""}
  <p class="ts-issuer">${esc(t.issuer)}</p>
  <p class="ts-instrument">${esc(t.instrument)}</p>
  ${t.size ? `<p class="ts-size">${esc(t.size)}</p>` : ""}
  <p class="ts-role">${esc(t.role)}</p>
  <p class="ts-year">${esc(t.year)}</p>
  ${t.service ? `<p class="ts-service"><a href="/services/${esc(t.service)}/">${esc(services.find((s) => s.slug === t.service)?.title || "")}</a></p>` : ""}
</article>`;

const insightItem = (a) => `<article class="insight">
  <a class="insight-link" href="/insights/${a.slug}/">
    <span class="insight-media"><img src="${esc(assetV(a.image))}" alt="" width="1200" height="675" loading="lazy"><span class="overlay" aria-hidden="true">Read article ${chevron}</span></span>
    <span class="insight-topic">${esc(a.topic)}</span>
    <h3>${esc(a.title)}</h3>
  </a>
  <p>${esc(a.summary)}</p>
  <p class="insight-date"><time datetime="${a.date}">${fmtDate(a.date)}</time></p>
</article>`;

const newsItem = (n) => `<article class="news-item">
  <a class="news-link" href="/news/${n.slug}/">
    ${n.image ? `<span class="news-media"><img src="${esc(assetV(n.image))}" alt="" width="800" height="600" loading="lazy"></span>` : `<span class="news-media news-fallback patterned" aria-hidden="true">${markSvg}</span>`}
    <span class="news-meta"><span class="news-type">${esc(n.type)}</span><time datetime="${n.date}">${fmtDate(n.date)}</time></span>
    <h3>${esc(n.title)}</h3>
  </a>
  ${n.draft ? '<p class="draft-note">Draft: hidden when draft content is switched off</p>' : ""}
</article>`;

const indicators = (title = "Market at a glance") => (S.indicators || []).length ? `<section class="indicators patterned" aria-labelledby="ind-h">
  <div class="wrap">
    <div class="ind-head"><h2 id="ind-h">${esc(title)}</h2></div>
    <dl class="ind-list">${S.indicators.map((i) => `<div class="ind"><dt>${esc(i.label)}</dt><dd class="ind-value">${esc(i.value)}</dd><dd class="ind-meta">${esc(i.asOf)}${i.url ? `, <a href="${esc(i.url)}" rel="noopener">${esc(i.source)}</a>` : i.source ? `, ${esc(i.source)}` : ""}</dd></div>`).join("")}</dl>
  </div>
</section>` : "";

const initials = (n) => { const w = n.split(/\s+/).filter(Boolean); return ((w[0] || "")[0] + (w.length > 1 ? w.at(-1)[0] : "")).toUpperCase(); };
const leaderCard = (l, withBio = false, idPrefix = "") => `<article class="leader${withBio ? "" : " leader-link"}" id="${idPrefix}${l.slug}">
  <span class="leader-media">${l.photo ? `<img class="leader-photo" src="${esc(assetV(l.photo))}" alt="Portrait of ${esc(l.name)}" width="600" height="750" loading="lazy" data-initials="${esc(initials(l.name))}">` : `<span class="leader-initials" aria-hidden="true">${esc(initials(l.name))}</span>`}${withBio ? "" : `<span class="overlay" aria-hidden="true">View profile ${chevron}</span>`}</span>
  <h3>${withBio ? esc(l.name) : `<a href="/about/leadership/#board-${l.slug}">${esc(l.name)}</a>`}</h3>
  <p class="leader-role${/^\[/.test(l.role) ? " is-draft" : ""}">${esc(l.role)}</p>
  ${withBio && l.summary ? `<p class="leader-summary">${esc(l.summary)}</p>` : ""}${withBio && l.bio ? `<details><summary>Full biography</summary>${md(l.bio)}</details>` : ""}${withBio && l.linkedin ? `<p><a href="${esc(l.linkedin)}" rel="noopener">LinkedIn profile</a></p>` : ""}
</article>`;
const board = () => leaders.filter((l) => (l.teams || []).includes("Board"));
const management = () => leaders.filter((l) => (l.teams || []).includes("Management"));

const closing = () => `<section class="closing patterned${home.closingImage ? " has-photo" : ""}">
  ${home.closingImage ? `<img class="closing-photo" src="${esc(assetV(home.closingImage))}" alt="" width="1800" height="1200" loading="lazy">` : ""}
  <div class="wrap closing-inner">
    <h2>${esc(home.closingTitle)}</h2>
    <p>${esc(home.closingText)}</p>
    <a class="btn btn-light" href="/contact/">Arrange a discussion</a>
  </div>
</section>`;

const trackRecord = () => {
  const items = (home.trackRecord || []).filter((t) => SHOW_DRAFTS || !t.draft);
  return items.length ? `<section class="track" aria-label="Track record">
  <div class="wrap"><dl class="track-list">${items
    .map((t) => `<div class="track-item${t.draft ? " is-draft" : ""}"><dt>${esc(t.label)}</dt><dd>${esc(t.value)}</dd></div>`)
    .join("")}</dl>${items.some((t) => t.draft) ? '<p class="draft-note track-note">Figures in brackets are placeholders: confirm with the client before launch.</p>' : ""}</div>
</section>` : "";
};

// ---------------------------------------------------------------- pages
function buildHome() {
  const [feature, ...others] = insights;
  const body = `<section class="hero hero-full${home.heroVideo ? " has-video" : ""}">
  <img class="hero-photo" src="${esc(assetV(home.heroImage))}" alt="${esc(home.heroImageAlt)}" width="1280" height="704" fetchpriority="high">
  ${home.heroVideo ? `<video class="hero-video" autoplay muted loop playsinline preload="metadata" poster="${esc(assetV(home.heroImage))}" aria-hidden="true"><source src="${esc(assetV(home.heroVideo))}" type="video/mp4"></video>` : ""}
  <div class="wrap hero-content">
    <h1>${home.heroTitle.split(/(?<=\.)\s+/).map((t) => `<span class="line">${esc(t)}</span>`).join(" ")}</h1>
    <p>${esc(home.heroText)}</p>
    <div class="actions"><a class="btn btn-light" href="/contact/">Discuss your requirements</a><a class="btn btn-ghost" href="/services/">Our services</a></div>
  </div>
</section>
${trackRecord()}
<section class="section statement-section">
  <div class="wrap statement-grid">
    <p class="statement">${esc(home.statement)}</p>
    <div class="statement-side"><p>Registered with the Securities and Exchange Commission, Nigeria, as an Issuing House and Corporate Investment Adviser.</p><a class="text-link" href="/about/">About the firm</a></div>
  </div>
</section>
<section class="section section-tint">
  ${serviceShowcase("What we do", "Three services for organisations that raise, structure and invest capital.")}
</section>
${indicators()}
${transactions.length ? `<section class="section">
  <div class="wrap">
    <div class="section-head"><h2>Selected transactions</h2><a class="text-link" href="/transactions/">All transactions</a></div>
    <div class="tombstones">${(transactions.some((t) => t.featured) ? transactions.filter((t) => t.featured) : transactions).slice(0, 3).map(tombstone).join("")}</div>
  </div>
</section>` : ""}
<section class="section section-tint">
  <div class="wrap split">
    <div class="split-head"><h2>Who we work with</h2><p>Organisations that need capital, need to deploy it well, or both.</p></div>
    <ul class="audience">${home.audiences.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>
  </div>
</section>
<section class="feature">
  <div class="feature-media"><img src="${esc(assetV(home.feature?.image || about.image))}" alt="${esc(home.feature?.imageAlt || about.imageAlt)}" width="1800" height="1200" loading="lazy"></div>
  <div class="feature-panel patterned">
    <h2>${esc(home.feature?.title || "How we work")}</h2>
    <ul class="feature-list">${about.principles.map((p) => `<li><strong>${esc(p.title)}</strong> ${esc(p.text)}</li>`).join("")}</ul>
    <a class="btn btn-light" href="/about/">About the firm</a>
  </div>
</section>
<section class="section">
  <div class="wrap">
    <div class="section-head"><h2>Board of Directors</h2><a class="text-link" href="/about/leadership/">Board and management</a></div>
    <div class="leaders leaders-board">${board().map((l) => leaderCard(l)).join("")}</div>
  </div>
</section>
${news.length ? `<section class="section">
  <div class="wrap">
    <div class="section-head"><h2>Latest news</h2><a class="text-link" href="/news/">Newsroom</a></div>
    <div class="news-grid">${(news.some((n) => n.featured) ? [...news.filter((n) => n.featured), ...news.filter((n) => !n.featured)] : news).slice(0, 3).map(newsItem).join("")}</div>
  </div>
</section>` : ""}
${feature ? `<section class="section section-tint">
  <div class="wrap">
    <div class="section-head"><h2>Insights</h2><a class="text-link" href="/insights/">All insights</a></div>
    <div class="insight-layout">
      <div class="insight-feature">${insightItem(feature)}</div>
      <ul class="insight-list">${others.slice(0, 3).map((a) => `<li><a href="/insights/${a.slug}/"><span class="insight-topic">${esc(a.topic)}</span><span class="insight-list-title">${esc(a.title)}</span><time datetime="${a.date}">${fmtDate(a.date)}</time></a></li>`).join("")}</ul>
    </div>
  </div>
</section>` : ""}
${closing()}`;
  write("index.html", layout({ urlPath: "/", title: home.seoTitle, description: home.seoDescription, body, identity: true }));
}

function buildAbout() {
  const c = crumbs([["/", "Home"], ["/about/", "About"]]);
  const body = `${pageHead(about.title, about.intro, c.html, B("about"))}
<section class="section">
  <div class="wrap about-grid">
    <div class="prose">${md(about.body)}</div>
    <figure class="photo-figure"><img src="${esc(assetV(about.image))}" alt="${esc(about.imageAlt)}" width="1200" height="800" loading="lazy"></figure>
  </div>
</section>
<section class="section section-tint">
  <div class="wrap split">
    <div class="split-head"><h2>How we work</h2><p>Four principles guide every engagement.</p></div>
    <dl class="principles">${about.principles.map((p) => `<div><dt>${esc(p.title)}</dt><dd>${esc(p.text)}</dd></div>`).join("")}</dl>
  </div>
</section>
<section class="section">
  <div class="wrap split">
    <div class="split-head"><h2>Company facts</h2></div>
    <dl class="facts-table">
      <div><dt>Registered name</dt><dd>${esc(S.companyName)}</dd></div>
      <div><dt>Incorporated</dt><dd>${esc(S.incorporated)}, under the Companies and Allied Matters Act</dd></div>
      <div><dt>Company number</dt><dd>${esc(S.rcNumber)}</dd></div>
      <div><dt>Head office</dt><dd>${S.addressLines.map(esc).join(", ")}</dd></div>
      ${S.licences.map((l) => `<div><dt>${esc(l.type)}</dt><dd>${esc(l.regulator)}, ${esc(l.number)}${l.date ? `, registered ${esc(l.date)}` : ""}</dd></div>`).join("")}
    </dl>
  </div>
</section>
<section class="section section-tint">
  <div class="wrap">
    <div class="section-head"><h2>Board of Directors</h2><a class="text-link" href="/about/leadership/">Board and management</a></div>
    <div class="leaders leaders-board">${board().map((l) => leaderCard(l)).join("")}</div>
  </div>
</section>
${closing()}`;
  write("about/index.html", layout({ urlPath: "/about/", title: about.seoTitle, description: about.seoDescription, body, jsonld: [c.ld] }));
}

function buildLeadership() {
  const c = crumbs([["/", "Home"], ["/about/", "About"], ["/about/leadership/", "Board and management"]]);
  const people = leaders.map((l) => ({
    "@context": "https://schema.org",
    "@type": "Person",
    name: l.name,
    jobTitle: l.role,
    worksFor: { "@type": "Organization", name: S.companyName },
  }));
  const body = `${pageHead("Board and management", "The people who govern Treasure Capital and the team that runs it day to day.", c.html, B("leadership"))}
<section class="section" id="board">
  <div class="wrap">
    <div class="section-head"><h2>Board of Directors</h2></div>
    <div class="leaders leaders-board">${board().map((l) => leaderCard(l, true, "board-")).join("")}</div>
    ${S.companySecretary ? `<p class="secretary"><span>Company Secretary</span> ${esc(S.companySecretary)}</p>` : ""}
  </div>
</section>
<section class="section section-tint" id="management">
  <div class="wrap">
    <div class="section-head"><h2>Management team</h2></div>
    <div class="leaders leaders-full">${management().map((l) => leaderCard(l, true)).join("")}</div>
  </div>
</section>
${closing()}`;
  write(
    "about/leadership/index.html",
    layout({
      urlPath: "/about/leadership/",
      title: "Board and management | Treasure Capital & Trusts",
      description: "Board of Directors and management team of Treasure Capital & Trusts Limited, Lagos.",
      body,
      jsonld: [c.ld, ...people],
    })
  );
}

function buildServices() {
  const c = crumbs([["/", "Home"], ["/services/", "Services"]]);
  const body = `${pageHead("Our services", "Financial and transaction services for organisations raising capital, structuring transactions or making investment decisions.", c.html, B("services"))}
<section class="section">
  ${serviceShowcase("Three services", "Raising capital, structuring transactions and investing it well, delivered under our registrations with the Securities and Exchange Commission.", false)}
</section>
${licencePanel()}
${closing()}`;
  write(
    "services/index.html",
    layout({
      urlPath: "/services/",
      title: "Services | Treasure Capital & Trusts, Lagos",
      description: "Capital raising and Issuing House services, corporate finance and transaction advisory, and corporate investment advisory, from an SEC-registered firm in Lagos.",
      body,
      jsonld: [c.ld],
    })
  );

  for (const s of services) {
    const cs = crumbs([["/", "Home"], ["/services/", "Services"], [`/services/${s.slug}/`, s.title]]);
    const related = services.filter((o) => o.group === s.group && o.slug !== s.slug);
    const svcLd = {
      "@context": "https://schema.org",
      "@type": "Service",
      name: s.title,
      description: s.summary,
      provider: { "@type": "FinancialService", name: S.companyName, url: SITE + "/" },
      areaServed: "NG",
    };
    const body = `${pageHead(s.title, s.summary, cs.html, s.banner || "").replace("</div>\n</section>", `<p class="head-cta"><a class="btn" href="/contact/?service=${s.slug}">Discuss this service</a></p></div>\n</section>`)}
<section class="section">
  <div class="wrap service-grid">
    <div class="prose">
      <p>${esc(s.intro)}</p>
      <h2>What we do</h2>
      <ul class="ticks">${s.whatWeDo.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      ${s.note ? `<p class="note">${esc(s.note)}</p>` : ""}
      ${s.whoFor?.length ? `<h2>Who it is for</h2><ul class="who">${s.whoFor.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      ${s.mandates?.length && (SHOW_DRAFTS || !s.mandatesDraft) ? `<h2>Typical mandates</h2>${s.mandatesDraft ? '<p class="draft-note">Draft list: confirm these mandate types before launch.</p>' : ""}<ul class="mandates">${s.mandates.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
    </div>
    <aside class="service-aside">
      <h2>Discuss this service</h2>
      <p>Tell us what you are planning and we will arrange an initial discussion.</p>
      <a class="btn" href="/contact/?service=${s.slug}">Send an enquiry</a>
      <p class="aside-contact"><a href="tel:${S.phone.replace(/\s/g, "")}">${esc(S.phone)}</a></p>
      ${related.length ? `<h3>Related services</h3><ul>${related.map((r) => `<li><a href="/services/${r.slug}/">${esc(r.title)}</a></li>`).join("")}</ul>` : ""}
    </aside>
  </div>
</section>
${(() => {
  const rt = transactions.filter((t) => t.service === s.slug).slice(0, 3);
  return rt.length ? `<section class="section">
  <div class="wrap"><div class="section-head"><h2>Related transactions</h2><a class="text-link" href="/transactions/">All transactions</a></div><div class="tombstones">${rt.map(tombstone).join("")}</div></div>
</section>` : "";
})()}
<section class="section section-tint">
  <div class="wrap split">
    <div class="split-head"><h2>How an engagement runs</h2></div>
    <ol class="steps">${S.engagementSteps.map((st) => `<li><h3>${esc(st.title)}</h3><p>${esc(st.text)}</p></li>`).join("")}</ol>
  </div>
</section>
${s.faq?.length ? `<section class="section">
  <div class="wrap split">
    <div class="split-head"><h2>Questions clients ask</h2></div>
    <div class="faq">${s.faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("")}</div>
  </div>
</section>` : ""}
${(() => {
  const ri = insights.filter((a) => (a.services || []).includes(s.slug)).slice(0, 3);
  return ri.length ? `<section class="section section-tint">
  <div class="wrap"><div class="section-head"><h2>Related insights</h2><a class="text-link" href="/insights/">All insights</a></div><div class="insights">${ri.map(insightItem).join("")}</div></div>
</section>` : "";
})()}
${closing()}`;
    const faqLd = s.faq?.length ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: s.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }] : [];
    write(`services/${s.slug}/index.html`, layout({ urlPath: `/services/${s.slug}/`, title: s.seoTitle, description: s.seoDescription, body, jsonld: [cs.ld, svcLd, ...faqLd] }));
  }
}

function buildTransactions() {
  const c = crumbs([["/", "Home"], ["/transactions/", "Transactions"]]);
  const cats = [...new Set(transactions.map((t) => t.category))];
  const body = `${pageHead("Transactions", "A selection of mandates we have advised on or managed. Some clients are described rather than named, at their request.", c.html, B("transactions"))}
<section class="section">
  <div class="wrap">
    <div class="filters" role="group" aria-label="Filter transactions">
      <button type="button" class="filter" aria-pressed="true" data-filter="all">All</button>
      ${cats.map((k) => `<button type="button" class="filter" aria-pressed="false" data-filter="${esc(k)}">${esc(k)}</button>`).join("")}
    </div>
    <div class="tombstones">${transactions.map((t) => tombstone(t).replace("<article", `<article data-category="${esc(t.category)}"`)).join("")}</div>
  </div>
</section>
${closing()}`;
  write(
    "transactions/index.html",
    layout({
      urlPath: "/transactions/",
      title: "Transactions | Treasure Capital & Trusts",
      description: "Capital raising, transaction structuring and advisory mandates handled by Treasure Capital & Trusts Limited.",
      body,
      jsonld: [c.ld],
    })
  );
}

function buildInsights() {
  const c = crumbs([["/", "Home"], ["/insights/", "Insights"]]);
  const topics = [...new Set(insights.map((i) => i.topic))];
  const body = `${pageHead("Insights", "Commentary on Nigerian capital markets, corporate finance, investment markets, regulation and the economy, and what developments mean for decision makers.", c.html, B("insights"))}
<section class="section">
  <div class="wrap">
    <div class="filters" role="group" aria-label="Filter by topic">
      <button type="button" class="filter" aria-pressed="true" data-filter="all">All topics</button>
      ${topics.map((k) => `<button type="button" class="filter" aria-pressed="false" data-filter="${esc(k)}">${esc(k)}</button>`).join("")}
    </div>
    <div class="insights">${insights.map((a) => insightItem(a).replace("<article", `<article data-category="${esc(a.topic)}"`)).join("")}</div>
  </div>
</section>
<section class="section section-tint">
  <div class="wrap subscribe">
    <div><h2>Get Insights by email</h2><p>One email when we publish. No other marketing.</p></div>
    <form name="insights-signup" method="POST" action="/contact/thanks/" data-netlify="true" netlify-honeypot="bot-field" class="subscribe-form">
      <input type="hidden" name="form-name" value="insights-signup">
      <p class="hp"><label>Leave blank <input name="bot-field"></label></p>
      <label for="sub-email">Email address</label>
      <div class="inline-field"><input id="sub-email" type="email" name="email" autocomplete="email" required><button class="btn" type="submit">Subscribe</button></div>
    </form>
  </div>
</section>`;
  write(
    "insights/index.html",
    layout({
      urlPath: "/insights/",
      title: "Insights | Treasure Capital & Trusts",
      description: "Analysis of Nigerian capital markets, corporate finance, investment markets, regulation and the economy.",
      body,
      jsonld: [c.ld],
    })
  );

  for (const a of insights) {
    const ca = crumbs([["/", "Home"], ["/insights/", "Insights"], [`/insights/${a.slug}/`, a.title]]);
    const art = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: a.title,
      description: a.summary,
      datePublished: a.date,
      author: { "@type": "Organization", name: a.author },
      publisher: { "@type": "Organization", name: S.companyName, logo: { "@type": "ImageObject", url: SITE + "/assets/mark.svg" } },
      mainEntityOfPage: SITE + `/insights/${a.slug}/`,
    };
    const more = insights.filter((o) => o.slug !== a.slug).slice(0, 2);
    const body = `<article class="article">
  <header class="page-head">
    <div class="wrap narrow">${ca.html}
      <p class="article-topic">${esc(a.topic)}</p>
      <h1>${esc(a.title)}</h1>
      <p class="lead">${esc(a.summary)}</p>
      <p class="byline">${esc(a.author)}, <time datetime="${a.date}">${fmtDate(a.date)}</time>. ${a.readingMinutes || 3} minute read.</p>
    </div>
  </header>
  <div class="wrap narrow"><figure class="article-figure"><img class="article-image" src="${esc(assetV(a.image))}" alt="${esc(a.imageAlt || "")}" width="1200" height="675">${a.imageCredit ? `<figcaption>${esc(a.imageCredit)}</figcaption>` : ""}</figure></div>
  <div class="wrap narrow prose article-body">${md(a.body)}</div>
</article>
${more.length ? `<section class="section section-tint"><div class="wrap"><div class="section-head"><h2>More insights</h2></div><div class="insights">${more.map(insightItem).join("")}</div></div></section>` : ""}
${closing()}`;
    write(`insights/${a.slug}/index.html`, layout({ urlPath: `/insights/${a.slug}/`, title: `${a.title} | Treasure Capital Insights`, description: a.summary, body, jsonld: [ca.ld, art], ogType: "article", image: a.image }));
  }
}

function buildNews() {
  if (!news.length) return;
  const c = crumbs([["/", "Home"], ["/news/", "Newsroom"]]);
  const types = [...new Set(news.map((n) => n.type))];
  const body = `${pageHead("Newsroom", "Market updates, appointments and announcements from Treasure Capital & Trusts.", c.html, B("news"))}
${indicators()}
<section class="section">
  <div class="wrap">
    ${types.length > 1 ? `<div class="filters" role="group" aria-label="Filter news"><button type="button" class="filter" aria-pressed="true" data-filter="all">All</button>${types.map((k) => `<button type="button" class="filter" aria-pressed="false" data-filter="${esc(k)}">${esc(k)}</button>`).join("")}</div>` : ""}
    <div class="news-grid">${news.map((n) => newsItem(n).replace("<article", `<article data-category="${esc(n.type)}"`)).join("")}</div>
  </div>
</section>
${closing()}`;
  write("news/index.html", layout({ urlPath: "/news/", title: "Newsroom | Treasure Capital & Trusts", description: "Market updates, appointments and announcements from Treasure Capital & Trusts Limited, Lagos.", body, jsonld: [c.ld] }));
  for (const n of news) {
    const cn = crumbs([["/", "Home"], ["/news/", "Newsroom"], [`/news/${n.slug}/`, n.title]]);
    const ld = { "@context": "https://schema.org", "@type": "NewsArticle", headline: n.title, datePublished: n.date, description: n.summary, publisher: { "@type": "Organization", name: S.companyName } };
    const body = `<article class="article">
  <header class="page-head"><div class="wrap narrow">${cn.html}<p class="article-topic">${esc(n.type)}</p><h1>${esc(n.title)}</h1><p class="lead">${esc(n.summary)}</p><p class="byline"><time datetime="${n.date}">${fmtDate(n.date)}</time></p>${n.draft ? '<p class="draft-note">Draft: hidden when draft content is switched off</p>' : ""}</div></header>
  ${n.image ? `<div class="wrap narrow"><figure class="article-figure"><img class="article-image" src="${esc(assetV(n.image))}" alt="${esc(n.imageAlt || "")}" width="1200" height="675">${n.imageCredit ? `<figcaption>${esc(n.imageCredit)}</figcaption>` : ""}</figure></div>` : ""}
  <div class="wrap narrow prose article-body">${md(n.body)}</div>
</article>
${closing()}`;
    write(`news/${n.slug}/index.html`, layout({ urlPath: `/news/${n.slug}/`, title: `${n.title} | Treasure Capital`, description: n.summary, body, jsonld: [cn.ld, ld], ogType: "article", image: n.image, noindex: Boolean(n.draft) }));
  }
}

function buildCareers() {
  const p = page("careers");
  const c = crumbs([["/", "Home"], ["/careers/", "Careers"]]);
  const roles = openRoles.map((r) => `<details class="role"><summary><span class="role-title">${esc(r.title)}</span><span class="role-meta">${esc(r.location || "Lagos")}${r.type ? `, ${esc(r.type)}` : ""}${r.closingDate ? `. Apply by ${fmtDate(r.closingDate)}` : ""}</span></summary><div class="prose">${md(r.description || "")}<p><a class="btn" href="mailto:${esc(r.applyEmail || S.email)}?subject=${encodeURIComponent("Application: " + r.title)}">Apply by email</a></p></div></details>`).join("");
  const body = `${pageHead(p.title, "", c.html, B("careers"))}
<section class="section">
  <div class="wrap split">
    <div class="split-head"><h2>Open roles</h2></div>
    <div>${roles || '<p class="empty">There are no open roles at the moment.</p>'}<div class="prose careers-body">${md(p.body)}</div></div>
  </div>
</section>
${closing()}`;
  write("careers/index.html", layout({ urlPath: "/careers/", title: p.seoTitle, description: p.seoDescription, body, jsonld: [c.ld] }));
}

function buildDocuments() {
  if (!SHOW_DOCS) return;
  const c = crumbs([["/", "Home"], ["/documents/", "Documents"]]);
  const cats = [...new Set(documents.map((d) => d.category || "Company"))];
  const body = `${pageHead("Documents", "Company information, regulatory disclosures and forms.", c.html, B("documents"))}
<section class="section">
  <div class="wrap">${documents.length ? cats.map((k) => `<div class="doc-group"><h2>${esc(k)}</h2><ul class="doc-list">${documents.filter((d) => (d.category || "Company") === k).map((d) => `<li><a href="${esc(assetV(d.file))}" download><span class="doc-title">${esc(d.title)}</span>${d.description ? `<span class="doc-desc">${esc(d.description)}</span>` : ""}<span class="doc-meta">${(d.file || "").split(".").pop().toUpperCase()}${d.date ? `, ${fmtDate(d.date)}` : ""}</span></a></li>`).join("")}</ul></div>`).join("") : '<p class="draft-note">No documents yet. Add them in the content editor under Documents. This page is hidden until the first one is published, or when draft content is switched off.</p>'}</div>
</section>`;
  write("documents/index.html", layout({ urlPath: "/documents/", title: "Documents | Treasure Capital & Trusts", description: "Company information, regulatory disclosures and forms from Treasure Capital & Trusts Limited.", body, jsonld: [c.ld], noindex: !documents.length }));
}

function buildContact() {
  const c = crumbs([["/", "Home"], ["/contact/", "Contact"]]);
  const body = `${pageHead("Let's discuss your requirements", "Whether you are considering a capital raise, evaluating a transaction or need support with an investment matter, tell us about it and we will arrange an initial discussion.", c.html, B("contact"))}
<section class="section">
  <div class="wrap contact-grid">
    <form class="enquiry" name="enquiry" method="POST" action="/contact/thanks/" data-netlify="true" netlify-honeypot="bot-field">
      <input type="hidden" name="form-name" value="enquiry">
      <p class="hp"><label>Leave blank <input name="bot-field"></label></p>
      <div class="field"><label for="f-name">Name</label><input id="f-name" name="name" autocomplete="name" required></div>
      <div class="field"><label for="f-org">Organisation</label><input id="f-org" name="organisation" autocomplete="organization" required></div>
      <div class="field-row">
        <div class="field"><label for="f-email">Email address</label><input id="f-email" type="email" name="email" autocomplete="email" required></div>
        <div class="field"><label for="f-phone">Telephone <span class="opt">(optional)</span></label><input id="f-phone" type="tel" name="phone" autocomplete="tel"></div>
      </div>
      <div class="field"><label for="f-area">Area of interest</label>
        <select id="f-area" name="area" required>
          <option value="">Choose one</option>
          ${services.map((s) => `<option value="${esc(s.title)}" data-slug="${s.slug}">${esc(s.title)}</option>`).join("")}
          <option value="Other">Something else</option>
        </select></div>
      <div class="field"><label for="f-msg">Message</label><textarea id="f-msg" name="message" rows="6" required></textarea></div>
      <div class="field check"><input id="f-consent" type="checkbox" name="consent" value="yes" required><label for="f-consent">I agree that Treasure Capital may use these details to respond, as described in the <a href="/privacy/">privacy notice</a>.</label></div>
      <button class="btn" type="submit">Send enquiry</button>
    </form>
    <aside class="contact-details">
      <div><h2>Telephone</h2><p><a href="tel:${S.phone.replace(/\s/g, "")}">${esc(S.phone)}</a></p></div>
      <div><h2>Email</h2><p><a href="mailto:${esc(S.email)}">${esc(S.email)}</a></p></div>
      <div><h2>Head office</h2><address>${S.addressLines.map(esc).join("<br>")}</address><p><a href="${esc(S.mapUrl)}" rel="noopener">Open in Google Maps</a></p></div>
      <div><h2>Office hours</h2><p>${esc(S.officeHours)}</p></div>
    </aside>
  </div>
</section>`;
  write("contact/index.html", layout({ urlPath: "/contact/", title: "Contact Treasure Capital & Trusts | Lagos", description: `Arrange a discussion with Treasure Capital & Trusts. ${S.addressLines.join(", ")}. ${S.phone}.`, body, jsonld: [c.ld] }));

  const thanks = `${pageHead("Thank you, we have your message", "We will review it and contact you within two working days to discuss next steps.")}
<section class="section"><div class="wrap"><a class="btn" href="/">Back to the home page</a></div></section>`;
  write("contact/thanks/index.html", layout({ urlPath: "/contact/thanks/", title: "Message received | Treasure Capital & Trusts", description: "Thank you for your enquiry.", body: thanks, noindex: true }));
}

function buildSimple(name, urlPath) {
  const p = page(name);
  const c = crumbs([["/", "Home"], [urlPath, p.title]]);
  const body = `${pageHead(p.title, "", c.html)}
<section class="section"><div class="wrap narrow prose">${p.draftNote ? `<p class="draft-note">${esc(p.draftNote)}</p>` : ""}${md(p.body)}</div></section>`;
  write(urlPath.slice(1) + "index.html", layout({ urlPath, title: p.seoTitle, description: p.seoDescription, body, jsonld: [c.ld], noindex: Boolean(p.draftNote) }));
}

function build404() {
  const body = `${pageHead("Page not found", "The page you asked for is not on this site. It may have moved when we rebuilt the site.")}
<section class="section"><div class="wrap"><p><a class="btn" href="/">Go to the home page</a> <a class="btn btn-outline" href="/contact/">Contact us</a></p></div></section>`;
  write("404.html", layout({ urlPath: "/404.html", title: "Page not found | Treasure Capital & Trusts", description: "Page not found.", body, noindex: true }));
}

// ---------------------------------------------------------------- run
fs.rmSync(OUT, { recursive: true, force: true });
copyDir(path.join(ROOT, "src", "assets"), path.join(OUT, "assets"));
copyDir(path.join(ROOT, "admin"), path.join(OUT, "admin"));
for (const f of ["_redirects", "_headers"]) if (fs.existsSync(path.join(ROOT, f))) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));

buildHome();
buildAbout();
buildLeadership();
buildServices();
if (transactions.length) buildTransactions();
buildInsights();
buildContact();
buildCareers();
buildNews();
buildDocuments();
buildSimple("privacy", "/privacy/");
buildSimple("disclaimer", "/disclaimer/");
build404();

const today = new Date().toISOString().slice(0, 10);
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap
    .map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`)
    .join("\n")}\n</urlset>\n`
);
write("robots.txt", `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${SITE}/sitemap.xml\n`);

const samples = transactions.filter((t) => t.sample).length;
const draftMandates = services.filter((s) => s.mandatesDraft).length;
if (draftMandates) console.warn(`Warning: ${draftMandates} service page(s) show a draft list of typical mandates. Confirm them before launch.`);
console.log(`Built ${sitemap.length} indexable pages to dist/.`);
if (samples) console.warn(`Warning: ${samples} sample transaction(s) still on the site. Replace them before launch.`);
