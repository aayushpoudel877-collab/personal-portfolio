/* Shared by the page (in the browser) and build.js (in Node),
   so search engines get exactly the HTML visitors see. */
const SITE = "https://aayushpoudel877-collab.github.io/personal-portfolio/";
const CATS = { motion: "Motion graphics", poster: "Poster design", logo: "Logo design", video: "Video editing", standee: "Standees", banner: "Banners" };
const isVid = w => w.cat === "motion" || w.cat === "video";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const slugify = s => String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
// one stable, unique slug per piece: work/<slug>/
function withSlugs(work) {
  const seen = {};
  return work.map(w => { const s = slugify(w.title) || "work"; seen[s] = (seen[s] || 0) + 1; return seen[s] > 1 ? `${s}-${seen[s]}` : s; });
}
const ICON_OFF = `<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6" stroke="currentColor" stroke-width="2"/></svg>`;
const ICON_ON = `<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;

function tile(w, i, slug) {
  const t = esc(w.title), poster = w.poster ? ` poster="${esc(w.poster)}"` : "";
  const media = isVid(w)
    ? `<video class="auto" muted loop playsinline preload="none"${poster} src="${esc(w.src)}" aria-label="${t}"></video>
       <button class="snd" type="button" aria-pressed="false" aria-label="Sound for ${t}"><span class="ic"><span class="off">${ICON_OFF}</span><span class="on">${ICON_ON}</span><span class="off">Tap for sound</span><span class="on">Sound on</span></span></button>
       <button class="exp" type="button" data-i="${i}" aria-label="Open ${t} larger"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>`
    : `<button class="open" type="button" data-i="${i}" aria-label="Open ${t}"><img src="${esc(w.src)}" alt="${t}${w.client ? ", " + esc(w.client) : ""} ${esc(CATS[w.cat].toLowerCase())} by Aayush Poudel" loading="lazy"></button>`;
  const ratio = isVid(w) ? "9/16" : w.cat === "poster" ? "1" : "";
  return `<figure class="tile" data-i="${i}"><div class="media"${ratio ? ` style="aspect-ratio:${ratio}"` : ""}>${media}</div><figcaption><strong><a href="work/${slug}/">${t}</a></strong><span>${esc(w.desc)}</span></figcaption></figure>`;
}

const clientItem = c => `<li><div class="media"><img src="${esc(c.logo)}" alt="${esc(c.name)} logo" loading="lazy"></div><figcaption><strong>${esc(c.name)}</strong><span>${esc(c.note)}</span></figcaption></li>`;

// hero wall: posters and reels interleaved, doubled for a seamless loop
function wallHTML(work) {
  const reels = work.filter(w => w.cat === "motion"), posters = work.filter(w => w.cat === "poster");
  const wall = posters.flatMap((p, k) => k % 2 || !reels.length ? [p] : [p, reels[(k / 2) % reels.length]]).slice(0, 16);
  const html = (copy) => wall.map((w, k) => isVid(w)
    ? `<video class="rl auto" muted loop playsinline preload="none"${w.poster ? ` poster="${esc(w.poster)}"` : ""} src="${esc(w.src)}"></video>`
    : `<img class="sq" src="${esc(w.src)}" alt="" ${!copy && k < 3 ? `fetchpriority="${k ? "auto" : "high"}"` : `loading="lazy"`}>`).join("");
  return wall.length ? html(false) + html(true) : "";
}

if (typeof module !== "undefined") module.exports = { SITE, CATS, isVid, esc, slugify, withSlugs, tile, clientItem, wallHTML };
