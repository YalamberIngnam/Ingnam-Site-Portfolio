/* Builds the whole site into the folder above this one: node build.mjs ..
   With no folder named, it builds into ./site. No packages needed. */
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { site, projects, earlier, timeline, research, mri, cv } from './content.mjs';
import { figures, edge, favicon } from './figures.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] ? resolve(process.argv[2]) : join(root, 'site');
/* only the built files are cleared, never the folder they sit in */
rmSync(process.argv[2] ? join(out, 'assets') : out, { recursive: true, force: true });
if (process.argv[2]) rmSync(join(out, 'work'), { recursive: true, force: true });
mkdirSync(join(out, 'work'), { recursive: true });
cpSync(join(root, 'src/assets'), join(out, 'assets'), { recursive: true });

const save = (path, text) => writeFileSync(join(out, path), text);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const paras = (list) => list.map((t) => `<p>${esc(t)}</p>`).join('\n');
const year = new Date().getFullYear();

/* ---------- the frame every page shares ---------- */
const page = ({ path, title, description, body, scripts = [], current, up = path.includes('/') ? '../' : '', extra = '', contact = true, share = 'assets/share.png', shareAlt = 'The name Yalamber Ingnam beside a drawing of a liver cut into slices' }) => {
  const url = site.url + '/' + (path === 'index.html' ? '' : path);
  const nav = [['index.html#work', 'Work'], ['research.html', 'Research'], ['index.html#experience', 'Experience'], ['cv.html', 'CV']];
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${path === '404.html' ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${site.url}/${share}">
<meta property="og:image:alt" content="${esc(shareAlt)}">
<meta name="twitter:card" content="summary_large_image">`}
<meta name="theme-color" content="#f3f2f2">
<link rel="icon" href="${up}assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${up}assets/touch-icon.png">
<link rel="preload" href="${up}assets/fonts/source-serif-4.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${up}assets/site.css">
${scripts.includes('liver.js') ? '<noscript><style>.liver, .sheet { display: none; }</style></noscript>\n' : ''}${extra}</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="wrap top">
<a class="me" href="${up}index.html">${esc(site.name)}</a>
<nav aria-label="Main"><ul>
${nav.map(([href, label]) => `<li><a href="${up}${href}"${current === label ? ' aria-current="page"' : ''}>${label}</a></li>`).join('\n')}
</ul></nav>
</header>
<main id="main">
${body}
</main>
<footer class="field c" id="contact">
<div class="wrap contact">
${contact ? `<div class="ask"><h2>Bring me a problem worth measuring</h2>
<div><p>I’d like to hear from hospitals, radiologists and researchers who work on liver imaging, and from anyone with data they can’t make sense of.</p>
<p><a class="mail" href="mailto:${site.email}">${site.email}</a></p>
<div class="acts"><button class="btn" type="button" data-copy="${site.email}" hidden>Copy email address</button><a href="${site.linkedin}">Find me on LinkedIn</a></div></div></div>
` : ''}<div class="foot"><span>© ${year} ${esc(site.name)}, Kathmandu</span>
<ul><li><a href="${up}index.html">Home</a></li><li><a href="${up}research.html">Research</a></li><li><a href="${up}cv.html">CV</a></li><li><a href="${site.linkedin}">LinkedIn</a></li></ul></div>
</div>
</footer>
${['site.js', ...scripts].map((s) => `<script src="${up}assets/${s}" defer></script>`).join('\n')}
</body>
</html>
`;
  save(path, html);
  return url;
};

const urls = [];

/* ---------- home ---------- */
const plate = (t) => `<h1 class="plates"><span>${t}</span><i aria-hidden="true">${t}</i><i aria-hidden="true">${t}</i></h1>`;
const now = new Date(), today = now.getFullYear() + (now.getMonth() + now.getDate() / 31) / 12;
const first = Math.floor(Math.min(...timeline.map((t) => t.from)));
const years = Array.from({ length: Math.ceil(today) - first }, (_, i) => first + i);
const pos = (t) => `--a:${((t.from - first) / years.length).toFixed(4)};--b:${(((t.to ?? today) - t.from) / years.length).toFixed(4)}`;

urls.push(page({
  path: 'index.html',
  title: `${site.name}, data science researcher`,
  description: site.description,
  scripts: ['liver.js'],
  extra: `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Person', name: site.name, url: site.url, email: 'mailto:' + site.email, sameAs: [site.linkedin],
    jobTitle: 'Data science researcher', address: { '@type': 'PostalAddress', addressLocality: 'Kathmandu', addressCountry: 'NP' },
    affiliation: { '@type': 'CollegeOrUniversity', name: 'Madan Bhandari University of Science and Technology' },
    alumniOf: { '@type': 'CollegeOrUniversity', name: 'University of Northampton' },
    knowsAbout: ['Data science', 'Machine learning', 'Medical image analysis', 'Liver cancer', 'Oracle Database', 'Mobile development'],
  })}</script>\n`,
  body: `<section class="wrap hero">
<div>
${plate('Yalamber<br>Ingnam')}
<p class="lede">I’m a data science researcher in Kathmandu. My master’s thesis, now at the proposal stage, is about AI that classifies and helps diagnose liver cancer from MRI.</p>
<div class="acts"><a class="btn" href="#work">See my work</a><a href="cv.html">Read my CV</a></div>
</div>
<figure class="liver" data-liver>
<canvas role="img" aria-label="A drawing of a liver cut into 28 level slices, opened at one slice to show the inside"></canvas>
<div class="ctrl"><label for="slice"><span>Move through the slices</span><output for="slice">Slice 14 of 28</output></label>
<input id="slice" type="range" min="1" max="28" value="14"></div>
<figcaption>MRI pictures the body in slices. In this drawing the red patch is a lesion, and only <span data-count>7</span> of the 28 slices show it.</figcaption>
</figure>
</section>

<section class="wrap about" id="about">
<h2>I came to AI by way of networks, apps and databases</h2>
<div class="prose">
<p>My first degree was in network engineering. After that I built Android apps for finance and healthcare, then looked after Oracle databases for organisations such as Nepal Telecom. Since 2024 I’ve built Flutter apps at Ehani Technologies.</p>
<p>In 2026 I started a research master’s in data science. That background shapes how I work: I want to know where the data came from, how it was cleaned, and whether a result holds for patients the model has never seen.</p>
</div>
</section>
<dl class="wrap index" style="margin-top:clamp(40px,5vw,64px)">
<div><dt>Studying</dt><dd>MAS by Research, MBUST</dd></div>
<div><dt>Working</dt><dd>Ehani Technologies, part-time</dd></div>
<div><dt>Everyday tools</dt><dd>Python, SQL, Flutter</dd></div>
<div><dt>Based in</dt><dd>Kathmandu, GMT+5:45</dd></div>
</dl>

<section class="wrap work" id="work">
<h2>Selected work</h2>
<div class="grid">
${projects.map((p) => `<article class="item">
<figure><div class="art">${figures[p.figure].art}</div><figcaption>${esc(figures[p.figure].caption)}</figcaption></figure>
<h3><a href="work/${p.slug}.html">${esc(p.title)}</a></h3>
<p>${esc(p.summary)}</p>
</article>`).join('\n')}
</div>
<div class="earlier"><h2>Earlier projects</h2>
<ul>${earlier.map(([t, d]) => `<li><b>${esc(t)}</b>${esc(d)}</li>`).join('\n')}</ul></div>
</section>

<section class="field y" id="research"><div class="wrap study">
<h2>${esc(research.title)}</h2>
<div class="prose">
<p>This is my master’s thesis at MBUST, supervised by Dr. Punit Bhattachan. It focuses on hepatocellular carcinoma and proposes a dataset of Nepali MRI scans.</p>
<p>I’m writing the proposal now.</p>
<p><a class="btn" href="research.html">Read about the research</a></p>
</div></div></section>

<section class="wrap review" id="mri-data">
<a class="shot" href="mri-presentation.html" aria-hidden="true" tabindex="-1"><img src="assets/mri/cover.webp" width="1280" height="720" alt="" loading="lazy"></a>
<div><h2>${esc(mri.title)}</h2>
<p>${esc(mri.teaser)}</p>
<p class="acts"><a class="btn" href="mri-presentation.html">Open the 3D presentation</a><a href="mri-data-nepal.html">Read the review and slides</a></p></div>
</section>

<section class="wrap years" id="experience" style="--n:${years.length}">
<h2>Study and work since ${years[0]}</h2>
<div class="scale" aria-hidden="true"><ol>${years.map((y) => `<li>${y}</li>`).join('')}</ol></div>
${timeline.map((t) => `<div class="job"><div><h3>${esc(t.role)}</h3><p>${esc(t.place)}<br><span class="quiet">${esc(t.dates)}</span></p></div>
<div><div class="track${t.kind === 'study' ? ' study-bar' : ''}" aria-hidden="true"><i style="${pos(t)}"></i></div><p>${esc(t.note)}</p></div></div>`).join('\n')}
<p class="key"><span>Bars in <b class="s">cyan</b> are study and bars in <b>magenta</b> are work.</span><a href="cv.html">See the full CV</a></p>
</section>`,
}));

/* ---------- a page for each project ---------- */
projects.forEach((p, i) => {
  const next = projects[(i + 1) % projects.length];
  urls.push(page({
    path: `work/${p.slug}.html`, title: `${p.title} | ${site.name}`, description: p.summary, current: 'Work',
    body: `<article class="wrap">
<header class="head"><h1>${esc(p.title)}</h1><p class="lede">${esc(p.summary)}</p></header>
<figure class="plate">${figures[p.figure].art}<figcaption>${esc(figures[p.figure].caption)}</figcaption></figure>
${p.numbers ? `<dl class="nums">${p.numbers.map(([n, l]) => `<div><dt>${esc(l)}</dt><dd>${esc(n)}</dd></div>`).join('')}</dl>` : ''}
<div class="case">
<div>${p.sections.map(([h, t]) => `<section><h2>${esc(h)}</h2><div class="prose">${paras(t)}</div></section>`).join('\n')}</div>
<aside aria-label="Project facts"><dl class="facts">${p.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></aside>
</div>
<nav class="next" aria-label="More projects"><a href="${next.slug}.html">Next: ${esc(next.title)}</a><a class="all" href="../index.html#work">All projects</a></nav>
</article>`,
  }));
});

/* ---------- research ---------- */
urls.push(page({
  path: 'research.html', title: `Research | ${site.name}`, current: 'Research', scripts: ['liver.js'],
  description: 'A master’s thesis on AI that classifies and helps diagnose liver cancer from MRI, with a proposed Nepali dataset.',
  body: `<div class="wrap">
<header class="head"><h1>Finding liver cancer in a stack of slices</h1>
<p class="lede">My thesis asks how well AI can classify and help diagnose liver cancer from MRI, and proposes doing it with scans from Nepal.</p></header>
<figure class="sheet"><canvas data-sheet role="img" aria-label="All 28 slices of the drawn liver laid out in rows. A red lesion appears in seven neighbouring slices."></canvas>
<figcaption>The 28 slices from the home page, laid flat. The lesion shows in <span data-lesions>7</span> of them. This is a drawing, not a patient’s scan.</figcaption></figure>
<section class="two"><h2>The thesis</h2><div class="prose">
<p><b>${esc(research.formal)}</b></p>
<p>It is a 30-credit research thesis for the MAS by Research in Data Science at Madan Bhandari University of Science and Technology, supervised by Dr. Punit Bhattachan, Assistant Professor of Digital Technology. The proposal is in preparation.</p>
<p>The focus is hepatocellular carcinoma, the most common cancer that starts in the liver. I propose building and testing the models on a Nepali MRI dataset, so that they’re judged on the patients they are meant to help.</p>
<p>The university gives me access to NVIDIA RTX 5090 graphics cards for training.</p>
</div></section>
<section class="two"><h2>What I want to work on</h2><ul class="ticks">${research.interests.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>
<section class="two"><h2>Can AI researchers collect MRI data in Nepal?</h2><div class="prose">
<p>A thesis like this depends on the answer, so I made it the subject of a policy review for my Development Policy course in 2026.</p>
<p>The review reads Nepal’s Individual Privacy Act 2075 beside the Nepal Health Research Council’s ethical guidelines of 2022, and compares both with the OECD’s recommendation on health data governance.</p>
<p>My answer is yes, with each patient’s consent. The rules leave gaps, and I suggest five changes to close them.</p>
<a class="shot" href="mri-presentation.html"><img src="assets/mri/cover.webp" width="1280" height="720" alt="A liver scan framed in amber between the shelves of a hospital film archive" loading="lazy"></a>
<p class="acts"><a class="btn" href="mri-presentation.html">Open the 3D presentation</a><a href="mri-data-nepal.html">Read the review and slides</a></p>
</div></section>
<section class="two"><h2>Before the master’s</h2><div class="prose">
<p><b>Safer blind curves on hill roads.</b> My undergraduate dissertation used connected sensors to warn drivers at blind curves on hilly roads, and to monitor damage to the road surface and report it over the mobile network.</p>
<p><b>5G handover.</b> I also studied how fifth-generation networks hand a phone from one cell to the next.</p>
</div></section>
<div style="height:var(--gap)"></div>
</div>`,
}));

/* ---------- the MRI policy review ---------- */
const mriShare = { share: 'assets/mri/share.jpg', shareAlt: 'A liver scan framed in amber between the shelves of a hospital film archive' };
urls.push(page({
  path: 'mri-data-nepal.html', title: `${mri.title} | ${site.name}`, description: mri.lede, current: 'Research', ...mriShare,
  scripts: ['slides.js'],
  body: `<div class="wrap">
<header class="head wide"><h1>${esc(mri.title)}</h1><p class="lede">${esc(mri.lede)}</p></header>
<figure class="cover"><a href="mri-presentation.html"><img src="assets/mri/cover.webp" width="1280" height="720" alt="A liver scan framed in amber between the shelves of a hospital film archive"></a>
<figcaption><a class="btn" href="mri-presentation.html">Open the 3D presentation</a><span class="quiet">Seven scenes. It needs a recent browser and works best on a computer.</span></figcaption></figure>
<section class="two"><h2>The answer</h2><div><h3>Yes, with each patient’s consent</h3>
<dl class="terms">${mri.answer.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div></section>
<section class="two"><h2>What should change</h2><ol class="ticks">${mri.changes.map((t) => `<li>${esc(t)}</li>`).join('')}</ol></section>
<section class="slides" aria-labelledby="slides"><div class="bar"><h2 id="slides">Slides</h2>
<p class="acts"><button class="btn" type="button" data-go="-1" hidden>Previous</button><button class="btn" type="button" data-go="1" hidden>Next</button><output data-at></output>${existsSync(join(root, 'src/assets/mri', mri.slidesFile)) && !process.env.PREVIEW ? `<a href="assets/mri/${mri.slidesFile}" download>Download as PDF</a>` : ''}</p></div>
<div class="deck" tabindex="0" role="region" aria-label="Slides, scroll sideways">${mri.slides.map((t, i) => { const f = `assets/mri/slides/${String(i + 1).padStart(2, '0')}.webp`; return `<a href="${f}"><img src="${f}" width="1600" height="900" alt="Slide ${i + 1}: ${esc(t)}"${i > 1 ? ' loading="lazy"' : ''}></a>`; }).join('')}</div>
<p class="quiet">${esc(mri.note)}</p></section>
<div style="height:var(--gap)"></div>
</div>`,
}));

/* the presentation fills the window, so it has a page of its own */
save('mri-presentation.html', `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(mri.title)} 3D presentation</title>
<meta name="description" content="${esc(mri.lede)}">
<link rel="canonical" href="${site.url}/mri-presentation.html">
<meta property="og:title" content="${esc(mri.title)}">
<meta property="og:description" content="${esc(mri.lede)}">
<meta property="og:image" content="${site.url}/${mriShare.share}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#050607">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="assets/mri/presentation.css">
</head>
<body>
${readFileSync(join(root, 'src/mri-presentation.body.html'), 'utf8')}<script src="assets/mri/presentation.js" defer></script>
</body>
</html>
`);
urls.push(`${site.url}/mri-presentation.html`);

/* ---------- CV ---------- */
const hasPdf = existsSync(join(root, 'src/assets', site.cvFile));
urls.push(page({
  path: 'cv.html', title: `CV | ${site.name}`, current: 'CV',
  description: 'Education, projects, professional experience and technical skills of Yalamber Ingnam.',
  body: `<div class="wrap cv">
<header class="head"><h1>${esc(site.name)}</h1>
<p class="lede">MAS by Research student in Data Science, Madan Bhandari University of Science and Technology (MBUST), Nepal</p>
<p class="contact-line"><a href="mailto:${site.email}">${site.email}</a><a href="${site.linkedin}">linkedin.com/in/yalamber-ingnam-a43131185</a><span>Kathmandu, Nepal</span></p>
${hasPdf ? `<div class="acts"><a class="btn" href="assets/${site.cvFile}" download>Download as PDF</a></div>` : ''}</header>
<section style="padding-top:0"><h2>Research profile</h2><div class="prose"><p>${esc(cv.profile)}</p><p><b>Research interests:</b> ${esc(research.interests.map((t) => t[0].toLowerCase() + t.slice(1)).join('; '))}.</p></div></section>
<section><h2>Current research</h2><div class="entry"><h3>${esc(research.formal)}</h3><p class="quiet">MAS thesis (30 credit hours), MBUST. Status: proposal in preparation.</p>
<ul><li>Proposes AI models for classifying and diagnosing liver cancer from MRI, based on a Nepali dataset.</li><li>Computing: access to university NVIDIA RTX 5090 GPUs.</li><li>Supervisor: Dr. Punit Bhattachan, Assistant Professor, Digital Technology, MBUST.</li></ul></div></section>
<section><h2>Education</h2><div>${cv.education.map((e) => `<div class="entry"><h3>${esc(e.what)}</h3><p>${esc(e.where)}<br><span class="quiet">${esc(e.when)}</span></p>${e.points ? `<ul>${e.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`).join('\n')}</div></section>
<section id="projects"><h2>Selected projects</h2><div>${cv.projects.map(([g, items]) => `<div class="entry"><h3>${esc(g)}</h3><ul>${items.map(([t, d, k]) => `<li><b>${esc(t)}:</b> ${esc(d)}${k ? ` <span class="quiet">Skills: ${esc(k)}.</span>` : ''}</li>`).join('\n')}</ul></div>`).join('\n')}</div></section>
<section id="experience"><h2>Professional experience</h2><div>${cv.jobs.map((j) => `<div class="entry"><h3>${esc(j.role)}, ${esc(j.place)}</h3><p class="quiet">${esc(j.when)}</p><ul>${j.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('\n')}</div></section>
<section><h2>Technical skills</h2><div class="entry"><ul style="margin-top:0">${cv.skills.map(([t, d]) => `<li><b>${esc(t)}:</b> ${esc(d)}</li>`).join('\n')}</ul></div></section>
</div>`,
}));

/* ---------- not found: hosts show it at any address, so its links start from the root ---------- */
page({
  path: '404.html', up: '/', title: `Page not found | ${site.name}`, description: 'This page does not exist.', contact: false,
  body: `<div class="wrap lost"><header class="head"><h1>This page isn’t here</h1><p class="lede">The address may have changed, or the link may have a typo.</p><div class="acts"><a class="btn" href="/">Go to the home page</a><a href="/#work">See my work</a></div></header></div>`,
});

/* ---------- files for browsers, search engines and hosts ---------- */
save('assets/favicon.svg', favicon);
save('assets/edge-yellow.svg', edge('#edbb00'));
save('assets/edge-cyan.svg', edge('#006786'));
save('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
save('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
/* read by Netlify and Cloudflare Pages; other hosts ignore it */
save('_headers', `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'none'
/assets/fonts/*
  Cache-Control: public, max-age=31536000, immutable
`);
console.log(`Built ${urls.length + 1} pages into ${out}`);
