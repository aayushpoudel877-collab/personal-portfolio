// Builds the live site into _out/ so search engines and AI crawlers can read everything
// without running JavaScript: pre-rendered home page, one page per piece, sitemap, llms.txt.
//   node build.js          build (GitHub Actions runs this on every push)
//   node build.js --ping   tell IndexNow search engines (Bing, Yandex and others) about every URL
const fs = require("fs"), { execSync } = require("child_process");
const { SITE, CATS, isVid, esc, withSlugs, tile, clientItem, wallHTML } = require("./render.js");
const OUT = "_out", KEY = "7ee6550760c1782498dcd9aef77cf4af";
const NAME = "Aayush Poudel", ROLE = "Graphic Designer & Video Editor";

const data = JSON.parse(fs.readFileSync("data.json", "utf8"));
const work = (data.work || []).filter(w => CATS[w.cat] && w.src), clients = data.clients || [];
const slugs = withSlugs(work);
const abs = p => new URL(p, SITE).href;
const pageUrl = i => abs(`work/${slugs[i]}/`);
const urls = [SITE, ...work.map((_, i) => pageUrl(i))];

if (process.argv.includes("--ping")) {
  fetch("https://api.indexnow.org/indexnow", {
    method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: abs(`${KEY}.txt`), urlList: urls }),
  }).then(r => console.log("IndexNow:", r.status, urls.length, "URLs")).catch(e => console.log("IndexNow failed:", e.message));
  return;
}

// when a file first entered the repo: an honest upload date for videos and images
const added = p => { try { return execSync(`git log --diff-filter=A --format=%cI -1 -- "${p}"`).toString().trim(); } catch { return ""; } };
const today = new Date().toISOString().slice(0, 10);
const describe = w => w.desc || `${CATS[w.cat]}${w.client ? " for " + w.client : ""} by ${NAME}.`;
const image = w => abs(isVid(w) ? (w.poster || "og.jpg") : w.src);
const ld = obj => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;

const person = {
  "@type": "Person", "@id": `${SITE}#person`, name: NAME, givenName: "Aayush", familyName: "Poudel",
  jobTitle: ROLE, url: SITE, email: "mailto:aayushpoudel877@gmail.com", telephone: "+977-9767223140",
  address: { "@type": "PostalAddress", streetAddress: "Budhanilkantha-11, Kapan", addressLocality: "Kathmandu", addressRegion: "Bagmati", addressCountry: "NP" },
  worksFor: { "@type": "Organization", name: "Saral Shikshya Academy" },
  knowsAbout: ["Graphic design", "Poster design", "Social media design", "Logo design", "Brand identity", "Motion graphics", "Video editing", "Adobe Photoshop", "Adobe Illustrator", "Adobe After Effects", "Adobe Premiere Pro", "Canva", "CapCut"],
  sameAs: (data.profiles || []).filter(Boolean),
};
const personRef = { "@id": `${SITE}#person` };

function mediaLd(w, i) {
  const base = { name: w.title, description: describe(w), creator: personRef, author: personRef, url: pageUrl(i), uploadDate: added(w.src) || `${today}T00:00:00Z` };
  return isVid(w)
    ? { "@type": "VideoObject", ...base, contentUrl: abs(w.src), thumbnailUrl: image(w), genre: CATS[w.cat] }
    : { "@type": "ImageObject", ...base, contentUrl: abs(w.src), thumbnailUrl: abs(w.src), creditText: NAME, copyrightNotice: `© ${NAME}`, copyrightHolder: personRef, genre: CATS[w.cat] };
}

/* ---------- home page ---------- */
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
let home = fs.readFileSync("index.html", "utf8").replace('<html lang="en">', '<html lang="en" data-built>');
home = home.replace(/(<section class="sec[^"]*" data-cat="(\w+)"[\s\S]*?<div class="grid[^"]*">)(<\/div>)/g,
  (_, open, cat) => open + work.map((w, i) => w.cat === cat ? tile(w, i, slugs[i]) : "").join("") + "</div>");
home = home.replace('<div class="track" id="track"></div>', `<div class="track" id="track">${wallHTML(work)}</div>`);
home = home.replace('<ul class="grid co" id="co"></ul>', `<ul class="grid co" id="co">${clients.map(clientItem).join("")}</ul>`);
home = home.replace("</head>", ld({
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${SITE}#site`, url: SITE, name: NAME, description: `Portfolio of ${NAME}, ${ROLE.toLowerCase()} in Kathmandu, Nepal.`, inLanguage: "en", publisher: personRef },
    { "@type": "ProfilePage", "@id": `${SITE}#page`, url: SITE, name: `${NAME} | ${ROLE}`, isPartOf: { "@id": `${SITE}#site` }, mainEntity: personRef, dateModified: today, primaryImageOfPage: abs("og.jpg") },
    person,
    { "@type": "ItemList", name: `Work by ${NAME}`, numberOfItems: work.length, itemListElement: work.map((w, i) => ({ "@type": "ListItem", position: i + 1, url: pageUrl(i), name: w.title })) },
  ],
}) + "\n</head>");
fs.writeFileSync(`${OUT}/index.html`, home);

/* ---------- one page per piece ---------- */
const css = `html,body{background:#fff}*{box-sizing:border-box;margin:0}body{color:#000;font:400 18px/1.45 "Geist","Helvetica Neue",Arial,sans-serif}a{color:inherit}
:focus-visible{outline:2px solid #1F5BFF;outline-offset:2px}.top{display:flex;justify-content:space-between;align-items:center;gap:12px;height:56px;padding:0 clamp(14px,1.4vw,24px)}
.top a{text-decoration:none}.top .mark{font-weight:600;white-space:nowrap}.top nav{display:flex;gap:clamp(12px,2vw,28px);font-size:15px}
main{padding:12px clamp(14px,1.4vw,24px) 80px;max-width:1440px;margin:0 auto}.crumbs{font-size:14px;color:#6E6E6E;margin-bottom:20px}.crumbs a{text-decoration:none}
.piece{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:clamp(20px,3vw,48px);align-items:start}
.piece .media{background:#F1F1F1}.piece img,.piece video{display:block;width:100%;height:auto;max-height:86vh;object-fit:contain;margin:0 auto}
h1{font-size:clamp(30px,3.4vw,52px);font-weight:400;letter-spacing:-.025em;line-height:1.05;margin-bottom:16px}.info p{color:#4A4A4A;max-width:46ch}
dl{display:grid;grid-template-columns:auto 1fr;gap:6px 20px;margin:24px 0;font-size:16px}dt{color:#6E6E6E}
.btn{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border-radius:6px;background:#000;color:#fff;text-decoration:none;font-weight:500}
.pn{display:flex;justify-content:space-between;gap:20px;margin:48px 0;padding-top:20px;border-top:1px solid #DCDCDC;font-size:16px}.pn a{text-decoration:none}.pn a:hover{color:#6E6E6E}
h2{font-size:28px;font-weight:400;letter-spacing:-.02em;margin-bottom:16px}.rel{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr));gap:24px 14px}
.rel a{text-decoration:none;font-size:16px;font-weight:500}.rel img{display:block;width:100%;aspect-ratio:1;object-fit:cover;background:#F1F1F1;margin-bottom:8px}
@media(max-width:800px){.piece{grid-template-columns:1fr}}`;

work.forEach((w, i) => {
  const up = "../../", n = work.length, prev = (i - 1 + n) % n, next = (i + 1) % n;
  const title = `${w.title} | ${CATS[w.cat]} by ${NAME}`;
  const desc = `${describe(w)} ${CATS[w.cat]}${w.client ? " for " + w.client : ""} by ${NAME}, ${ROLE.toLowerCase()} in Kathmandu, Nepal.`;
  const media = isVid(w)
    ? `<video src="${up}${esc(w.src)}"${w.poster ? ` poster="${up}${esc(w.poster)}"` : ""} controls playsinline preload="metadata" aria-label="${esc(w.title)}"></video>`
    : `<img src="${up}${esc(w.src)}" alt="${esc(w.title)}${w.client ? ", " + esc(w.client) : ""} ${esc(CATS[w.cat].toLowerCase())} by ${NAME}" fetchpriority="high">`;
  const related = work.map((o, j) => [o, j]).filter(([o, j]) => j !== i && o.cat === w.cat).slice(0, 4);
  const thumb = o => up + esc(isVid(o) ? (o.poster || "og.jpg") : o.src);
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${pageUrl(i)}">
<meta name="author" content="${NAME}">
<meta name="robots" content="index, follow, max-image-preview:large, max-video-preview:-1">
<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">
<meta property="og:type" content="${isVid(w) ? "video.other" : "article"}">
<meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${pageUrl(i)}">
<meta property="og:image" content="${image(w)}">
${isVid(w) ? `<meta property="og:video" content="${abs(w.src)}">\n<meta property="og:video:type" content="video/mp4">\n` : ""}<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&display=swap" rel="stylesheet">
<style>${css}</style>
${ld({ "@context": "https://schema.org", "@graph": [
  { ...mediaLd(w, i), "@id": `${pageUrl(i)}#work`, isPartOf: { "@id": `${SITE}#site` } },
  { "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: NAME, item: SITE },
    { "@type": "ListItem", position: 2, name: CATS[w.cat], item: `${SITE}#h-${w.cat}` },
    { "@type": "ListItem", position: 3, name: w.title, item: pageUrl(i) } ] },
  { "@type": "Person", "@id": `${SITE}#person`, name: NAME, jobTitle: ROLE, url: SITE },
] })}
</head>
<body>
<header class="top"><a class="mark" href="${up}">${NAME}</a><nav aria-label="Main"><a href="${up}#work">Work</a><a href="${up}#clients">Clients</a><a href="${up}#about">About</a><a href="${up}#contact">Contact</a></nav></header>
<main>
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${up}">${NAME}</a> › <a href="${up}#h-${w.cat}">${CATS[w.cat]}</a> › <span aria-current="page">${esc(w.title)}</span></nav>
  <article class="piece">
    <div class="media">${media}</div>
    <div class="info">
      <h1>${esc(w.title)}</h1>
      <p>${esc(describe(w))}</p>
      <dl><dt>Discipline</dt><dd>${CATS[w.cat]}</dd>${w.client ? `<dt>Client</dt><dd>${esc(w.client)}</dd>` : ""}<dt>Designer</dt><dd><a href="${up}">${NAME}</a>, ${ROLE.toLowerCase()} in Kathmandu</dd></dl>
      <a class="btn" href="${up}#contact">Start a project</a>
    </div>
  </article>
  <nav class="pn" aria-label="More work"><a href="../${slugs[prev]}/" rel="prev">← ${esc(work[prev].title)}</a><a href="../${slugs[next]}/" rel="next">${esc(work[next].title)} →</a></nav>
  ${related.length ? `<section aria-labelledby="more-h"><h2 id="more-h">More ${CATS[w.cat].toLowerCase()}</h2><ul class="rel">${related.map(([o, j]) => `<li><a href="../${slugs[j]}/"><img src="${thumb(o)}" alt="" loading="lazy">${esc(o.title)}</a></li>`).join("")}</ul></section>` : ""}
</main>
</body>
</html>
`;
  fs.mkdirSync(`${OUT}/work/${slugs[i]}`, { recursive: true });
  fs.writeFileSync(`${OUT}/work/${slugs[i]}/index.html`, html);
});

/* ---------- sitemap, robots, llms.txt, IndexNow key ---------- */
const x = s => esc(s);
fs.writeFileSync(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
<url><loc>${SITE}</loc><lastmod>${today}</lastmod><image:image><image:loc>${abs("og.jpg")}</image:loc></image:image></url>
${work.map((w, i) => `<url><loc>${pageUrl(i)}</loc><lastmod>${(added(w.src) || today).slice(0, 10)}</lastmod>${isVid(w)
  ? `<video:video><video:thumbnail_loc>${x(image(w))}</video:thumbnail_loc><video:title>${x(w.title)}</video:title><video:description>${x(describe(w))}</video:description><video:content_loc>${x(abs(w.src))}</video:content_loc></video:video>`
  : `<image:image><image:loc>${x(abs(w.src))}</image:loc></image:image>`}</url>`).join("\n")}
</urlset>
`);
fs.writeFileSync(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\nDisallow: /admin.html\n\nSitemap: ${abs("sitemap.xml")}\n`);
fs.writeFileSync(`${OUT}/${KEY}.txt`, KEY);
const byCat = Object.entries(CATS).map(([k, l]) => [l, work.map((w, i) => [w, i]).filter(([w]) => w.cat === k)]).filter(([, l]) => l.length);
fs.writeFileSync(`${OUT}/llms.txt`, `# ${NAME}

> ${NAME} is a graphic designer and video editor based in Kathmandu, Nepal. Services include poster and social media design, logos and brand identities, motion graphics and edited video for education and marketing brands.

- Currently: ${ROLE}, Saral Shikshya Academy (since December 2025)
- Before: ${ROLE}, Samrajya Digital (May to December 2025)
- Services: poster and social media design, logo and brand identity design, motion graphics and reels, video editing
- Tools: Adobe Photoshop, Adobe Illustrator, Canva, Adobe After Effects, Adobe Premiere Pro, CapCut
- Brands worked with: ${clients.map(c => c.name).join(", ")}
- Contact: aayushpoudel877@gmail.com, +977 976 722 3140
- Portfolio: ${SITE}

${byCat.map(([l, items]) => `## ${l}\n\n${items.map(([w, i]) => `- [${w.title}](${pageUrl(i)}): ${describe(w)}${w.client ? ` Client: ${w.client}.` : ""}`).join("\n")}`).join("\n\n")}
`);

/* ---------- static files ---------- */
for (const f of ["admin.html", "data.json", "render.js", "favicon.svg", "og.jpg", "_site", "uploads"])
  if (fs.existsSync(f)) fs.cpSync(f, `${OUT}/${f}`, { recursive: true });

console.assert(new Set(slugs).size === slugs.length, "duplicate page slugs");
console.assert(!/<div class="grid[^"]*"><\/div>/.test(home.replace(/data-cat="banner"[\s\S]*?<\/section>/, "")) || work.length === 0, "a section grid was not filled");
console.log(`Built ${OUT}/: home + ${work.length} work pages, ${clients.length} clients, ${urls.length} URLs in sitemap`);
