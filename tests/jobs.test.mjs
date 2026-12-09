// Checks the job watch without a browser or the network: the extension's own files are
// loaded into a sandbox with a stand-in for extension storage and canned job-board answers.
// Run with `npm run test:unit`.
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const EXT = join(dirname(fileURLToPath(import.meta.url)), "..", "extension");

// What each job board answers with. Anything not listed is a 404.
const BOARDS = {
  "https://boards-api.greenhouse.io/v1/boards/acme/jobs": { jobs: [
    { id: 1, title: "Backend Engineer", company_name: "Acme", location: { name: "Bengaluru, India" }, absolute_url: "https://boards.greenhouse.io/acme/jobs/1", first_published: "2026-12-01T10:00:00Z" },
    { id: 2, title: "Engineering Manager", location: { name: "Bengaluru, India" }, absolute_url: "https://boards.greenhouse.io/acme/jobs/2" },
    { id: 3, title: "Backend Engineer", location: { name: "Remote, United Kingdom" }, absolute_url: "https://boards.greenhouse.io/acme/jobs/3" },
    { id: 4, title: "Backend Engineer", location: { name: "Remote" }, absolute_url: "https://boards.greenhouse.io/acme/jobs/4" },
    { id: 5, title: "Backend Engineer", location: { name: "Bengaluru" }, absolute_url: "javascript:alert(1)" }
  ] },
  "https://api.lever.co/v0/postings/globex?mode=json": [
    { id: "a", text: "Senior Backend Engineer", categories: { location: "Pune, India", allLocations: ["Pune, India"] }, hostedUrl: "https://jobs.lever.co/globex/a", applyUrl: "https://jobs.lever.co/globex/a/apply", createdAt: 1796000000000 }
  ],
  "https://remoteok.com/api": [
    { legal: "terms" },
    { id: "r1", position: "Backend Engineer", company: "Anywhere &amp; Co", location: "Worldwide", url: "https://remoteok.com/remote-jobs/r1", epoch: 1796000000 },
    { id: "r2", position: "Backend Engineer", company: "Stateside &#99999999; &#x41;", location: "US Only", url: "https://remoteok.com/remote-jobs/r2", epoch: 1796000000 }
  ]
};

function sandbox(answers = BOARDS) {
  const mem = { sync: {}, local: {} };
  const area = name => ({
    get: async q => {
      const out = {};
      for (const k of q == null ? Object.keys(mem[name]) : [].concat(q)) if (k in mem[name]) out[k] = structuredClone(mem[name][k]);
      return out;
    },
    set: async o => { Object.assign(mem[name], structuredClone(o)); },
    remove: async q => { for (const k of [].concat(q)) delete mem[name][k]; }
  });
  const asked = [];
  const fetch = async url => {
    asked.push(url);
    const body = typeof answers === "function" ? answers(url) : answers[url];
    if (body instanceof Error) throw body;
    return { ok: body !== undefined, status: body === undefined ? 404 : 200, json: async () => structuredClone(body) };
  };
  const ctx = vm.createContext({ browser: { storage: { sync: area("sync"), local: area("local") } }, fetch, URL, URLSearchParams, AbortController, setTimeout, clearTimeout, console });
  for (const f of ["rules.js", "jobs.js"]) vm.runInContext(readFileSync(join(EXT, f), "utf8"), ctx, { filename: f });
  return { JOBS: vm.runInContext("JOBS", ctx), boardOf: vm.runInContext("boardOf", ctx), mem, asked };
}

const WATCH = { on: true, titles: "backend, sde", skip: "manager", places: "india, bengaluru, remote",
  companies: [{ ats: "greenhouse", slug: "acme", name: "Acme" }, { ats: "lever", slug: "globex", name: "Globex" }], feeds: { remoteok: true, remotive: false, jobicy: false, arbeitnow: false } };

test("a careers link is read as the right company on the right platform", () => {
  const { boardOf } = sandbox();
  const plain = b => b && { ...b };
  assert.deepEqual(plain(boardOf("https://boards.greenhouse.io/acme/jobs/123")), { ats: "greenhouse", slug: "acme" });
  assert.deepEqual(plain(boardOf("https://job-boards.greenhouse.io/embed/job_app?for=Acme&token=1")), { ats: "greenhouse", slug: "acme" });
  assert.deepEqual(plain(boardOf("https://jobs.lever.co/globex/abc/apply")), { ats: "lever", slug: "globex" });
  assert.deepEqual(plain(boardOf("https://jobs.ashbyhq.com/initech")), { ats: "ashby", slug: "initech" });
  assert.deepEqual(plain(boardOf("https://apply.workable.com/hooli/j/ABC/")), { ats: "workable", slug: "hooli" });
  assert.deepEqual(plain(boardOf("https://jobs.smartrecruiters.com/BigCo/744000")), { ats: "smartrecruiters", slug: "BigCo" });
  assert.deepEqual(plain(boardOf("https://umbrella.recruitee.com/o/role")), { ats: "recruitee", slug: "umbrella" });
  for (const no of ["https://apply.workable.com/j/ABC", "https://acme.com/careers", "https://boards.greenhouse.io/", "not a link"]) assert.equal(boardOf(no), null, no);
});

test("titles match from the start of a word, and short ones only as a whole word", () => {
  const { JOBS } = sandbox();
  const f = JOBS.filters({ titles: "engineer, java, sde, c++", skip: "intern", places: "" });
  const ok = title => JOBS.matches({ title, place: "" }, f);
  assert.equal(ok("Senior Software Engineer"), true);
  assert.equal(ok("Engineering Lead"), true);
  assert.equal(ok("Java Developer"), true);
  assert.equal(ok("JavaScript Developer"), false);
  assert.equal(ok("SDE II"), true);
  assert.equal(ok("Software Engineer Intern"), false);
  assert.equal(ok("Internal Tools Engineer"), true, "a short skip word doesn't block longer words");
  assert.equal(ok("Summer Interns, Engineering"), false);
  assert.equal(ok("C++ Developer"), true);
  assert.equal(ok("C Developer"), false);
  assert.equal(ok("Product Designer"), false);
});

test("“remote” means open to anyone, not remote within a country you didn't list", () => {
  const { JOBS } = sandbox();
  const f = JOBS.filters({ titles: "", skip: "", places: "India, Bengaluru, remote" });
  const ok = (place, extra = {}) => JOBS.matches({ title: "Engineer", place, ...extra }, f);
  assert.equal(ok("Bengaluru, Karnataka"), true);
  assert.equal(ok("Remote, India"), true);
  assert.equal(ok("Remote"), true);
  assert.equal(ok("Remote - Worldwide"), true);
  assert.equal(ok("Remote, United Kingdom"), false);
  assert.equal(ok("New York, NY (HQ)", { remote: true }), false);
  assert.equal(ok("", {}), true, "a company board that doesn't say where is listed");
  assert.equal(ok("US Only", { anywhere: true }), false);
  assert.equal(ok("", { anywhere: true }), true);
  const onsite = JOBS.filters({ titles: "", skip: "", places: "Pune" });
  assert.equal(JOBS.matches({ title: "Engineer", place: "Remote" }, onsite), false);
  assert.equal(JOBS.matches({ title: "Engineer", place: "" , anywhere: true }, onsite), false);
});

test("a check lists matching jobs, and a second check keeps what you did with them", async () => {
  const { JOBS, mem } = sandbox();
  await JOBS.saveCfg(WATCH);
  const first = await JOBS.check();
  const got = Array.from(first.jobs, j => `${j.company} | ${j.title} | ${j.place}`).sort();
  assert.deepEqual(got, [
    "Acme | Backend Engineer | Bengaluru, India",
    "Acme | Backend Engineer | Remote",
    "Anywhere & Co | Backend Engineer | Worldwide",
    "Globex | Senior Backend Engineer | Pune, India"
  ]);
  assert.equal(first.fresh, 4);
  assert.equal(mem.local.jobsNew, 4);
  assert.ok(first.jobs.every(j => j.state === "new" && /^https:\/\//.test(j.url) && /^https:\/\//.test(j.apply)));
  assert.equal(first.jobs.find(j => j.company === "Globex").apply, "https://jobs.lever.co/globex/a/apply");
  assert.equal(mem.local.jobsBusy, undefined, "the busy marker is cleared");

  await JOBS.setState(["greenhouse:acme:1"], "saved");
  await JOBS.setState(["greenhouse:acme:4"], "hidden");
  const second = await JOBS.check();
  assert.equal(second.fresh, 0);
  assert.equal(second.jobs.find(j => j.id === "greenhouse:acme:1").state, "saved");
  assert.equal(second.jobs.find(j => j.id === "greenhouse:acme:4").state, "hidden");
  assert.equal(mem.local.jobsNew, 2);
});

test("a closed listing is dropped unless you saved it, and an unreachable board keeps its jobs", async () => {
  const answers = structuredClone(BOARDS);
  const { JOBS } = sandbox(url => answers[url]);
  await JOBS.saveCfg(WATCH);
  await JOBS.check();
  await JOBS.setState(["greenhouse:acme:1"], "saved");

  // Acme closes both roles; Globex's site is down.
  answers["https://boards-api.greenhouse.io/v1/boards/acme/jobs"] = { jobs: [] };
  answers["https://api.lever.co/v0/postings/globex?mode=json"] = new TypeError("NetworkError when attempting to fetch resource.");
  const next = await JOBS.check();
  const ids = Array.from(next.jobs, j => j.id).sort();
  assert.deepEqual(ids, ["greenhouse:acme:1", "lever:globex:a", "remoteok:r1"]);
  assert.equal(next.jobs.find(j => j.id === "greenhouse:acme:1").gone, true);
  assert.deepEqual(Array.from(next.meta.errors, e => e.label), ["Globex"]);
  assert.match(next.meta.errors[0].msg, /connection/);
});

test("nothing is fetched while the watch is off, and feeds wait for job titles", async () => {
  const off = sandbox();
  await off.JOBS.saveCfg({ ...WATCH, on: false });
  assert.deepEqual({ ...(await off.JOBS.check()) }, { skipped: "off" });
  assert.deepEqual(off.asked, []);

  const noTitles = sandbox();
  await noTitles.JOBS.saveCfg({ ...WATCH, titles: "" });
  await noTitles.JOBS.check();
  assert.ok(!noTitles.asked.some(u => u.includes("remoteok")), "feeds aren't searched without titles");
  assert.equal(noTitles.asked.length, 2);
});

test("a company is found by name or link, and a miss says so", async () => {
  const { JOBS } = sandbox();
  assert.deepEqual({ ...(await JOBS.find("Acme")) }, { ats: "greenhouse", slug: "acme", name: "Acme", count: 5 });
  assert.deepEqual({ ...(await JOBS.find("https://jobs.lever.co/globex/a/apply")) }, { ats: "lever", slug: "globex", name: "Globex", count: 1 });
  await assert.rejects(JOBS.find("Nobody Inc"), /Couldn’t find “Nobody Inc”/);
  await assert.rejects(JOBS.find("https://acme.com/careers"), /isn’t a Greenhouse/);
});

test("every site the job watch reads is listed in the manifest, so requests don't carry the install's address", () => {
  const allowed = JSON.parse(readFileSync(join(EXT, "manifest.json"), "utf8")).permissions.filter(p => p.startsWith("https://"));
  const hosts = [...readFileSync(join(EXT, "jobs.js"), "utf8").matchAll(/getJson\(["`]https:\/\/([^/"`]+)/g)].map(m => m[1]);
  assert.equal(hosts.length, 10);
  for (const host of hosts) {
    const pattern = host.startsWith("${") ? "https://*." + host.replace(/^\$\{[^}]+\}\./, "") + "/*" : `https://${host}/*`;
    assert.ok(allowed.includes(pattern), pattern);
  }
});
