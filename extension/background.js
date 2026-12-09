// Runs in the background: checks for new jobs on a timer, shows how many are new on the
// toolbar button, and does the few things pages can't do themselves (opening settings).
const ALARM = "jobs";
const HOUR = 3600000;

async function schedule() {
  const cfg = await JOBS.loadCfg();
  await browser.alarms.clear(ALARM);
  if (cfg.on) browser.alarms.create(ALARM, { delayInMinutes: 1, periodInMinutes: Math.max(1, Number(cfg.hours) || 6) * 60 });
}

// Firefox for Android has no badge on its toolbar button.
async function badge() {
  const ba = browser.browserAction;
  if (!ba || !ba.setBadgeText) return;
  try {
    const { jobsNew = 0 } = await browser.storage.local.get("jobsNew");
    await ba.setBadgeText({ text: jobsNew ? (jobsNew > 99 ? "99+" : String(jobsNew)) : "" });
    await ba.setBadgeBackgroundColor({ color: "#F2B705" });
    if (ba.setBadgeTextColor) await ba.setBadgeTextColor({ color: "#17212B" });
  } catch (e) {
    console.warn("[Apply Kit]", e);
  }
}

browser.runtime.onInstalled.addListener(() => { schedule(); badge(); });
browser.runtime.onStartup.addListener(() => { schedule(); badge(); });
// The timer also fires a minute after Firefox starts; skip that one if a check ran recently.
browser.alarms.onAlarm.addListener(a => {
  if (a.name === ALARM) JOBS.check({ minAge: HOUR }).catch(e => console.warn("[Apply Kit]", e));
});
browser.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && changes.watch) schedule();
  if (area === "local" && changes.jobsNew) badge();
});

// Tabs opened from the Jobs list, so the form in them can open its review by itself.
const QUEUE_MS = 15 * 60000;
async function queued(tabId) {
  const { queued = {} } = await browser.storage.local.get("queued");
  const q = queued[tabId];
  return q && Date.now() - q.t < QUEUE_MS ? q : null;
}

const PAGES = new Set(["profile", "answers", "resume", "jobs", "applications", "backup", "about"]);
browser.runtime.onMessage.addListener((msg, sender) => {
  if (!msg || sender.id !== browser.runtime.id) return;
  if (msg.cmd === "open" && PAGES.has(msg.page)) {
    return browser.tabs.create({ url: browser.runtime.getURL("options.html#" + msg.page) }).then(() => true);
  }
  if (msg.cmd === "queued?") return sender.tab ? queued(sender.tab.id).then(q => !!q) : Promise.resolve(false);
  // A form opened from the Jobs list was filled: note it on that job.
  if (msg.cmd === "filled" && sender.tab) {
    return queued(sender.tab.id).then(async q => {
      if (!q) return false;
      const jobs = await JOBS.loadJobs();
      const job = jobs.find(j => j.id === q.job);
      if (!job || job.state === "filled") return false;
      job.state = "filled";
      await JOBS.saveJobs(jobs);
      return true;
    });
  }
  if (msg.cmd === "jobsCheck") return JOBS.check().then(r => !!r.jobs, () => false);
});
