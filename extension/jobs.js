// Job watch: reads public job boards for roles that match what you're looking for, and
// keeps the matches ready to open. It only ever downloads public listings; nothing about
// you is sent. Runs from the background script on a timer and from settings on demand.
var JOBS = (() => {
  const local = browser.storage.local, sync = browser.storage.sync;
  const DAY = 86400000;
  const MAX_JOBS = 800, MAX_COMPANIES = 80;
  const enc = encodeURIComponent;
  const https = u => (typeof u === "string" && /^https:\/\//i.test(u) ? u : "");
  // Feeds send titles with HTML entities in them.
  const char = n => (n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "");
  const plain = s => String(s == null ? "" : s)
    .replace(/&#(\d+);/g, (_, n) => char(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => char(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")
    .replace(/\s+/g, " ").trim().slice(0, 200);
  // Seconds, milliseconds, ISO dates and "2026-12-08 16:30:20 UTC" all become milliseconds.
  function time(v) {
    if (typeof v === "number") return v < 1e11 ? v * 1000 : v;
    const t = Date.parse(String(v || "").replace(/^(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d) UTC$/, "$1T$2Z"));
    return Number.isFinite(t) ? t : 0;
  }

  async function getJson(url) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 25000);
    try {
      const res = await fetch(url, { credentials: "omit", cache: "no-store", signal: ctl.signal });
      if (!res.ok) {
        const e = new Error(res.status === 404 ? "No board by that name." : `The site answered with error ${res.status}.`);
        e.status = res.status;
        throw e;
      }
      return await res.json();
    } catch (e) {
      if (e.name === "AbortError") throw new Error("It took too long to answer.");
      if (e.status) throw e;
      throw new Error(/NetworkError|fetch failed|Failed to fetch/i.test(e.message) ? "Couldn’t reach it. Check your connection." : e.message);
    } finally {
      clearTimeout(timer);
    }
  }
  const arr = x => (Array.isArray(x) ? x : []);
  const join = (parts, sep) => [...new Set(parts.map(p => plain(p)).filter(Boolean))].join(sep);

  // ---------- Company boards ----------
  // Hosted application platforms publish each company's open roles as public JSON.
  // Each reader gives { name, jobs: [{ key, title, place, remote, url, apply, t }] }.
  const BOARDS = {
    greenhouse: {
      name: "Greenhouse",
      async list(slug) {
        const d = await getJson(`https://boards-api.greenhouse.io/v1/boards/${enc(slug)}/jobs`);
        const jobs = arr(d.jobs);
        return { name: jobs[0] && jobs[0].company_name, jobs: jobs.map(j => ({
          key: j.id, title: j.title, place: j.location && j.location.name, url: j.absolute_url, t: time(j.first_published || j.updated_at) })) };
      }
    },
    lever: {
      name: "Lever",
      async list(slug) {
        const d = await getJson(`https://api.lever.co/v0/postings/${enc(slug)}?mode=json`);
        return { jobs: arr(d).map(j => {
          const c = j.categories || {};
          return { key: j.id, title: j.text, place: join(arr(c.allLocations).length ? c.allLocations : [c.location], " / "),
            remote: j.workplaceType === "remote", url: j.hostedUrl, apply: j.applyUrl, t: time(j.createdAt) };
        }) };
      }
    },
    ashby: {
      name: "Ashby",
      async list(slug) {
        const d = await getJson(`https://api.ashbyhq.com/posting-api/job-board/${enc(slug)}`);
        return { jobs: arr(d.jobs).filter(j => j.isListed !== false).map(j => ({
          key: j.id, title: j.title, place: join([j.location, ...arr(j.secondaryLocations).map(l => l && l.location)], " / "),
          remote: !!j.isRemote, url: j.jobUrl, apply: j.applyUrl, t: time(j.publishedAt) })) };
      }
    },
    workable: {
      name: "Workable",
      async list(slug) {
        const d = await getJson(`https://apply.workable.com/api/v1/widget/accounts/${enc(slug)}`);
        return { name: d.name, jobs: arr(d.jobs).map(j => ({
          key: j.shortcode, title: j.title, place: join([j.city, j.state, j.country], ", "), remote: !!j.telecommuting,
          url: j.url, apply: j.application_url, t: time(j.published_on || j.created_at) })) };
      }
    },
    smartrecruiters: {
      name: "SmartRecruiters",
      async list(slug) {
        const jobs = [];
        let name = "";
        for (let offset = 0; offset < 500; offset += 100) {
          const d = await getJson(`https://api.smartrecruiters.com/v1/companies/${enc(slug)}/postings?limit=100&offset=${offset}`);
          for (const j of arr(d.content)) {
            const l = j.location || {};
            name = name || (j.company && j.company.name);
            jobs.push({ key: j.id, title: j.name, place: join([l.city, l.region, l.country && String(l.country).toUpperCase()], ", "),
              remote: !!l.remote, url: `https://jobs.smartrecruiters.com/${enc(slug)}/${enc(j.id)}`, t: time(j.releasedDate) });
          }
          if (offset + 100 >= (d.totalFound || 0)) break;
        }
        return { name, jobs };
      }
    },
    recruitee: {
      name: "Recruitee",
      async list(slug) {
        if (!/^[a-z0-9-]+$/.test(slug)) throw new Error("No board by that name.");
        const d = await getJson(`https://${slug}.recruitee.com/api/offers/`);
        const offers = arr(d.offers);
        return { name: offers[0] && offers[0].company_name, jobs: offers.map(j => ({
          key: j.id, title: j.title, place: j.location || join([j.city, j.country], ", "), remote: !!j.remote,
          url: j.careers_url, apply: j.careers_apply_url, t: time(j.published_at || j.created_at) })) };
      }
    }
  };

  // ---------- Job feeds ----------
  // Open listings from across many companies, searched with your job titles.
  // `anywhere: true` feeds list remote jobs only, and say which countries may apply.
  const perTerm = async (titles, fetchOne) => {
    const seen = new Map();
    for (const term of titles.slice(0, 4)) for (const j of await fetchOne(term)) seen.set(j.key, j);
    return [...seen.values()];
  };
  const FEEDS = {
    remoteok: {
      name: "Remote OK", about: "Remote roles, mostly tech", anywhere: true,
      async list() {
        return arr(await getJson("https://remoteok.com/api")).filter(j => j && j.position).map(j => ({
          key: j.id, company: j.company, title: j.position, place: j.location, url: j.url, t: time(j.epoch || j.date) }));
      }
    },
    remotive: {
      name: "Remotive", about: "Remote roles across fields", anywhere: true,
      list: titles => perTerm(titles, async term => arr((await getJson(`https://remotive.com/api/remote-jobs?search=${enc(term)}`)).jobs).map(j => ({
        key: j.id, company: j.company_name, title: j.title, place: j.candidate_required_location, url: j.url, t: time(j.publication_date) })))
    },
    jobicy: {
      name: "Jobicy", about: "Remote roles across fields", anywhere: true,
      list: titles => perTerm(titles, async term => arr((await getJson(`https://jobicy.com/api/v2/remote-jobs?count=50&tag=${enc(term)}`)).jobs).map(j => ({
        key: j.id, company: j.companyName, title: j.jobTitle, place: j.jobGeo, url: j.url, t: time(j.pubDate) })))
    },
    arbeitnow: {
      name: "Arbeitnow", about: "Roles in Germany and Europe, some remote",
      async list() {
        return arr((await getJson("https://www.arbeitnow.com/api/job-board-api")).data).map(j => ({
          key: j.slug, company: j.company_name, title: j.title, place: j.location, remote: !!j.remote, url: j.url, t: time(j.created_at) }));
      }
    }
  };

  // ---------- What you're looking for ----------
  const DEFAULTS = { on: false, titles: "", skip: "", places: "", hours: 6, companies: [],
    feeds: { remoteok: true, remotive: true, jobicy: true, arbeitnow: false } };
  async function loadCfg() {
    const { watch } = await sync.get("watch");
    const w = watch && typeof watch === "object" ? watch : {};
    return { ...DEFAULTS, ...w, feeds: { ...DEFAULTS.feeds, ...(w.feeds || {}) },
      companies: arr(w.companies).filter(c => c && BOARDS[c.ats] && c.slug) };
  }
  const saveCfg = cfg => sync.set({ watch: { ...cfg, companies: arr(cfg.companies).slice(0, MAX_COMPANIES) } });

  // Lower-case words, keeping "+" and "#" so "C++" and "C#" stay themselves. (Not the form
  // matcher's normalize, which splits "JavaScript" into two words.)
  const words = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu, " ").trim();
  const terms = s => [...new Set(String(s || "").split(/[,;\n]/).map(words).filter(Boolean))];
  const filters = cfg => ({ titles: terms(cfg.titles), skip: terms(cfg.skip), places: terms(cfg.places) });
  const ANYWHERE = /\b(worldwide|anywhere|global|international|world|earth)\b/u;

  // A term matches as a whole word or its plural. Longer title terms also match from the
  // start of a word, so "engineer" finds "Engineering Lead" while "java" leaves "JavaScript"
  // alone, and skipping "intern" doesn't skip "Internal Tools".
  const has = (text, t, loose) => text.includes(` ${t} `) || text.includes(` ${t}s `) || (!!loose && t.length > 4 && text.includes(` ${t}`));
  const REMOTE_WORDS = new Set("remote remotely fully 100 work working from home wfh based only or and".split(" "));

  // Places: a place you named anywhere in the job's location is a match. "remote" on its own
  // means open to anyone: "Remote" or "Remote, Worldwide", but not "Remote, United Kingdom"
  // unless you also listed that country.
  function matches(job, f) {
    const title = ` ${words(job.title)} `;
    if (f.titles.length && !f.titles.some(t => has(title, t, true))) return false;
    if (f.skip.some(t => has(title, t))) return false;
    if (!f.places.length) return true;
    const where = words(job.place);
    const place = ` ${where} `;
    if (f.places.some(p => p !== "remote" && has(place, p, true))) return true;
    // Nothing said about where: a remote feed means anywhere, a company board means unknown.
    if (!where) return job.anywhere ? f.places.includes("remote") : true;
    if (!f.places.includes("remote")) return false;
    if (ANYWHERE.test(where)) return true;
    return (job.remote || job.anywhere || has(place, "remote")) && !where.split(" ").some(w => !REMOTE_WORDS.has(w));
  }

  // ---------- Finding a company's board ----------
  // From a careers link, or by trying the name on each platform.
  async function find(text) {
    text = String(text || "").trim();
    if (!text) throw new Error("Type a company name or paste a link to its careers page.");
    const tidy = s => (s === s.toLowerCase() ? s.replace(/[-_.]+/g, " ").replace(/\b\w/g, c => c.toUpperCase()) : s);
    const probe = async (ats, slug, fallback) => {
      const got = await BOARDS[ats].list(slug);
      return { ats, slug, name: plain(got.name) || tidy(fallback), count: got.jobs.length };
    };
    if (/^https?:\/\//i.test(text) || /^[\w-]+(\.[\w-]+)+\//.test(text)) {
      const b = boardOf(/^https?:/i.test(text) ? text : "https://" + text);
      if (!b) throw new Error("That link isn’t a Greenhouse, Lever, Ashby, Workable, SmartRecruiters or Recruitee board. Try the company’s name instead.");
      return probe(b.ats, b.slug, tidy(b.slug));
    }
    const words = normalize(text).split(" ");
    const slugs = [...new Set([words.join(""), words.join("-")])];
    const tries = [];
    let unreachable = 0;
    for (const slug of slugs) for (const ats of Object.keys(BOARDS)) tries.push(probe(ats, slug, text).catch(e => { if (e.status !== 404) unreachable++; return null; }));
    // The same name can exist on several platforms; the board with the most roles is the live one.
    const hits = (await Promise.all(tries)).filter(h => h && h.count).sort((a, b) => b.count - a.count);
    if (!hits.length && unreachable > 2) throw new Error("Couldn’t reach the job platforms just now. Check your connection and try again.");
    if (!hits.length) throw new Error(`Couldn’t find “${text}” on the platforms Apply Kit can read. Paste a link to one of its job listings instead.`);
    return hits[0];
  }

  // ---------- Checking ----------
  const loadJobs = async () => arr((await local.get("jobs")).jobs);
  const loadMeta = async () => (await local.get("jobsMeta")).jobsMeta || {};
  const KEPT = new Set(["saved", "opened", "filled"]);
  const saveJobs = jobs => local.set({ jobs, jobsNew: jobs.filter(j => j.state === "new").length });

  async function pool(tasks, size, run) {
    const out = new Array(tasks.length);
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(size, tasks.length) }, async () => {
      while (next < tasks.length) { const i = next++; out[i] = await run(tasks[i]); }
    }));
    return out;
  }

  // Reads every board and feed, keeps what matches, and merges it with what's already
  // listed: a job you've saved, opened or hidden stays that way.
  async function check({ minAge = 0 } = {}) {
    const [cfg, got] = await Promise.all([loadCfg(), local.get(["jobs", "jobsMeta", "jobsBusy"])]);
    const now = Date.now(), meta = got.jobsMeta || {};
    if (!cfg.on) return { skipped: "off" };
    if (got.jobsBusy && now - got.jobsBusy < 120000) return { skipped: "busy" };
    if (minAge && meta.checked && now - meta.checked < minAge) return { skipped: "fresh" };
    await local.set({ jobsBusy: now });
    try {
      const f = filters(cfg);
      const tasks = cfg.companies.map(c => ({ src: `${c.ats}:${c.slug}`, label: c.name || c.slug, via: BOARDS[c.ats].name,
        run: async () => (await BOARDS[c.ats].list(c.slug)).jobs.map(j => ({ ...j, company: c.name || c.slug })) }));
      // Feeds hold thousands of listings, so they're only searched once you've said what for.
      if (f.titles.length) {
        for (const [key, feed] of Object.entries(FEEDS)) {
          if (cfg.feeds[key]) tasks.push({ src: key, label: feed.name, via: feed.name, feed: true, anywhere: !!feed.anywhere, run: () => feed.list(f.titles) });
        }
      }
      const results = await pool(tasks, 4, async task => {
        try { return { task, jobs: await task.run() }; } catch (e) { return { task, error: e.message || String(e) }; }
      });

      const before = new Map(arr(got.jobs).map(j => [j.id, j]));
      const live = new Set(tasks.map(t => t.src));
      const out = new Map();
      let fresh = 0;
      for (const { task, jobs, error } of results) {
        if (error) {
          // Couldn't reach it this time: keep what was listed from it.
          for (const j of before.values()) if (j.src === task.src) out.set(j.id, j);
          continue;
        }
        for (const raw of jobs) {
          const job = { title: plain(raw.title), place: plain(raw.place), remote: !!raw.remote, anywhere: !!task.anywhere };
          const url = https(raw.url) || https(raw.apply);
          if (!job.title || !url || raw.key == null || !matches(job, f)) continue;
          const id = `${task.src}:${raw.key}`;
          const old = before.get(id);
          if (!old) fresh++;
          out.set(id, { id, src: task.src, via: task.via, feed: !!task.feed, company: plain(raw.company) || task.label, title: job.title, place: job.place,
            remote: job.remote, url, apply: https(raw.apply) || url, t: raw.t || (old && old.t) || 0,
            seen: old ? old.seen : now, state: old ? old.state : "new" });
        }
      }
      for (const j of before.values()) {
        if (out.has(j.id)) continue;
        // No longer listed. Keep it if you'd done something with it, and keep feed jobs for
        // a month, since feeds only show their latest listings.
        const feedJob = j.feed && live.has(j.src) && now - j.seen < 30 * DAY && matches({ ...j, anywhere: !!(FEEDS[j.src] && FEEDS[j.src].anywhere) }, f);
        if (KEPT.has(j.state)) out.set(j.id, { ...j, gone: !feedJob && live.has(j.src) ? true : j.gone });
        else if (feedJob) out.set(j.id, j);
      }
      const jobs = [...out.values()].sort((a, b) => (b.t || b.seen) - (a.t || a.seen)).slice(0, MAX_JOBS);
      const errors = results.filter(r => r.error).map(r => ({ label: r.task.label, msg: r.error }));
      const next = { checked: now, errors, sources: tasks.length, fresh };
      await saveJobs(jobs);
      await local.set({ jobsMeta: next });
      return { jobs, meta: next, fresh };
    } finally {
      await local.remove("jobsBusy");
    }
  }

  async function setState(ids, state) {
    const want = new Set(ids);
    const jobs = await loadJobs();
    for (const j of jobs) if (want.has(j.id)) j.state = state;
    await saveJobs(jobs);
    return jobs;
  }

  return { BOARDS, FEEDS, DEFAULTS, MAX_COMPANIES, loadCfg, saveCfg, filters, matches, find, check, loadJobs, loadMeta, saveJobs, setState };
})();
