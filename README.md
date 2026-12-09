# Apply Kit

[![Lint](https://github.com/Larry8668/apply-kit/actions/workflows/lint.yml/badge.svg)](https://github.com/Larry8668/apply-kit/actions/workflows/lint.yml)
[![Latest release](https://img.shields.io/github/v/release/Larry8668/apply-kit)](https://github.com/Larry8668/apply-kit/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

A Firefox extension that fills job applications from a profile you keep. You see every field and value before anything is filled. It works on Firefox for desktop and Android, and has no server, account or tracking of its own.

It's a personal project, built for one person's job search and shared in case it's useful. It isn't on the Firefox add-ons store. Signed builds are on the [releases page](https://github.com/Larry8668/apply-kit/releases/latest).

<p align="center">
  <img src="docs/screenshots/hero.png" alt="Left: a careers page in desktop Firefox with Apply Kit's review panel open. Visible fields are ticked; two fields hidden on the page are listed separately, unticked, with a warning. Right: a phone in dark mode showing the 'Filled 10 fields' summary with Undo and Done buttons." width="100%">
</p>
<p align="center"><sub>Shown with a made-up profile on a test page.</sub></p>

## What it does

<img src="docs/screenshots/toolbar-menu.png" alt="The toolbar menu reviewing a whole page: the page itself and an embedded Greenhouse form start ticked, a hidden field is unticked, and an email field from an ad on another site is flagged 'Other site' and unticked." width="300" align="right">

- **Review, then fill.** On pages that look like job applications (Greenhouse, Lever, Workday, Ashby, company career pages, and similar), a "Review N fields" button appears in the bottom-right corner. It opens a panel listing every field it would fill and the value it would use. Untick anything you don't want, tap the target icon to find a field on the page, then tap "Fill". Afterwards the panel shows what was filled, with Undo. Filled fields are highlighted in yellow. It never overwrites anything you've already typed, and it never submits the form.
- **Hidden fields stay empty unless you tick them.** Fields you can't see (tiny, transparent, off-screen, clipped away, or covered by something else) are listed separately under "Hidden on the page" and start unticked, so a page can't quietly collect more than it shows.
- **Job watch.** Say which job titles and places you're after and which companies you'd like to work at, and Apply Kit checks their public job boards (Greenhouse, Lever, Ashby, Workable, SmartRecruiters, Recruitee) and a few public job feeds every few hours. Matching roles collect on the Jobs page, new ones marked. "Apply" opens the application with the review panel already up. It finds and prepares; it never submits. See [Job watch](#job-watch).
- **Corner button.** On job and application pages a small round button stays in the corner. It opens a menu to review and fill the page, copy a detail, see new jobs, open your applications or settings, and "Watch" the company whose job board you're on. It can be hidden per site, shown on every page, or turned off, in settings under About.
- **Resume.** Upload fields labelled resume or CV get your PDF, listed in the review panel like any other field. Add the PDF in settings, either by uploading it or from a link (Google Drive, Google Docs, Dropbox, or a direct PDF link). Settings shows a preview of the exact file that will be attached. See [Resume](#resume).
- **Work history and education.** Add jobs (company, title, location, dates, "I currently work here", description) and schools (school, degree, field of study, grade, city, state, country, dates) in settings, in priority order. Fields in a form's experience or education section get the matching entry: job slot 1 gets your first job, slot 2 your second, and a form with room for one gets the first. A "Country" in the education section is the school's, not your home country. Dates are filled in whatever shape the form wants (month and year menus, `MM/YYYY`, a year, a date picker), and degree menus match by level ("B.Tech" → "Bachelor's").
- **Pay details.** Current total pay, fixed, variable and stock parts, a free-text breakdown, and expected salary are separate fields, so "Current CTC" and "Expected CTC" each get the right number.
- **Suggestions as you go.** When you tap into a field, a small box offers the matching profile value, plus up to three saved answers if the field is a longer question. Tap one to fill it, or ⧉ to copy it.
- **Pick any detail by hand.** For fields Apply Kit doesn't recognise, the same box has "All my details": a searchable list of everything in your profile, extra fields and saved answers, where a tap fills the field. The toolbar menu's "Copy a detail" does the same for things that aren't text boxes (like Workday's dropdowns): tap to copy, then paste.
- **Copy for chatbot.** On long questions, one tap copies the question, the job description from the page and your most similar saved answers as one block to paste into your chatbot along with your resume. Nothing is sent anywhere by the extension.
- **Saved answers.** After writing an answer to a question like "Why do you want to work here?", tap "Save as answer". Questions with similar wording on later forms get it as a suggestion.
- **Transfer code.** Firefox for Android can't sync extension data, so settings can turn your profile and saved answers into a one-line code to paste on your other device, optionally locked with a passphrase (settings can generate a strong one). See [Syncing between devices](#syncing-between-devices).
- **Searchable dropdowns.** Country, city and yes/no questions on Greenhouse's newer forms (and other sites using the same react-select widget) are picked from the site's own list. When several options match, such as cities called San Francisco, your state and country decide. Anything that can't be matched is listed under "Fill these by hand".
- **Applications.** Every form you fill is logged on that device with the company and role picked up from the page, the link, the date and which fields were filled. The Applications page (also one tap from the toolbar menu) has status tracking (Filled, Applied, Interviewing, Offer, Rejected, Withdrawn), filters, search and notes, and exports to Excel (.xlsx) or CSV. It can be turned off.
- **Extra fields.** For anything the profile doesn't cover, such as EEO questions or referral codes, add a name, some label keywords, and a value in settings.
- **Toolbar menu.** "Copy a detail", "Jobs" (with a count of new ones, also shown on the toolbar button), "My applications" and "Settings" are here too. "Fill this page" works on any page, including ones not recognised as an application. It reviews every part of the page in one list, grouped by site. Forms embedded from known application platforms start ticked. Anything from an unrelated site, like an ad, is flagged "Other site" and starts unticked. "Edit profile" opens settings.

<p align="center">
  <img src="docs/screenshots/corner-menu.png" alt="The corner button's menu open on an application page: Review 6 fields, Copy a detail, 4 new jobs, My applications and Settings, with 'Hide on this site' and Close below." width="100%">
</p>

## Install

1. Download the `.xpi` file from the [latest release](https://github.com/Larry8668/apply-kit/releases/latest).
2. **Desktop Firefox:** open `about:addons`, click the gear icon, choose "Install Add-on From File…", and pick the `.xpi`.
3. **Firefox for Android:** go to Settings → About Firefox and tap the Firefox logo five times to unlock the debug menu. Go back to Settings, choose "Install extension from file", and pick the `.xpi`. These menu names have moved between Firefox versions, so search Mozilla's support pages if yours differs.
4. Click (or tap) the toolbar icon, choose "Edit profile", and fill in your details.

It updates itself from then on. See [Updates](#updates). Requires Firefox 115 or later on desktop, 120 or later on Android.

## Privacy and permissions

Everything you enter stays in your browser. Apply Kit has no server, no analytics and no tracking, and the manifest declares that it collects no data.

| Access | Why |
| --- | --- |
| `storage` | Keeps your profile, saved answers, resume, applications log and jobs list in Firefox's extension storage. |
| `alarms` | A timer for the job watch's background check. Firefox doesn't ask about this one. |
| The job boards and feeds it reads (Greenhouse, Lever, Ashby, Workable, SmartRecruiters, Recruitee, Remote OK, Remotive, Jobicy, Arbeitnow) | Lets the job watch download their public listings without Firefox attaching the extension's address, which is unique to your install, to each request. Firefox doesn't ask again for these: they fall under "runs on every site". |
| Runs on every site | Needed to spot application forms wherever they're hosted, including company careers pages. To decide whether a page looks like an application, it checks the address and title, and on pages with an upload field, the start of the visible text. It reads form labels to match fields, and only writes into a form when you tap Fill or pick a suggestion. None of this is stored or sent anywhere. |
| Reach one site, on request (optional) | Only if you add a resume link. Firefox asks you first, and the permission covers just that link's site. Removing the resume gives it back. |

Your details only leave the browser in two ways: into the form fields you choose to fill, and, on desktop, through Firefox Sync, which encrypts them on your device first. The other network requests download public information and send none of yours:

- **Updates.** Firefox reads this repo's `updates.json` on GitHub about once a day, and the "Check for updates" button in settings reads the same file when you tap it.
- **Job watch, only once you turn it on.** It downloads the public job listings of the companies you chose, and searches the job feeds you left ticked. Those sites see the request any visitor makes: your IP address, the company board being read, and for two feeds (Remotive, Jobicy) the job titles you're searching for. No cookies or profile details are sent, and nothing that identifies your install. It's off until you add something to look for. The code is plain JavaScript with no build step and no third-party code inside the extension, so it's quick to check yourself, starting in [`extension/`](extension).

## Try it without installing (temporary)

1. Open `about:debugging#/runtime/this-firefox`.
2. Click "Load Temporary Add-on…" and pick `extension/manifest.json`.

   Or, from the repo root: `npm install`, then `npm start`. That launches a fresh Firefox profile with the extension loaded and reloads it when files change.
3. Click the toolbar icon, choose "Edit profile", and fill in your details.

A temporary add-on is removed when Firefox restarts. To keep it, and to get it onto your phone, it needs to be signed.

## Syncing between devices

**Desktop to desktop:** sign in to the same Firefox account on each computer and make sure Add-ons is checked under Settings → Sync. Changes arrive within about 10 minutes, or right away with "Sync Now".

**To or from a phone:** Firefox for Android doesn't sync extension data with your Firefox account yet ([Mozilla bug 1625257](https://bugzilla.mozilla.org/show_bug.cgi?id=1625257)). Data saved on the phone stays on the phone, and desktop changes don't reach it. To copy your profile across, use a transfer code: in settings on one device, tap "Create transfer code" and "Copy code", send it to yourself (a notes app, email, or a chat with yourself), then paste it under "Paste a code from your other device" on the other and tap "Import code". The code holds your profile, extra fields and saved answers (not the resume), compressed into one line of text. Set a passphrase to lock it (AES-256-GCM, with the key derived from your passphrase); you'll need the same passphrase on the other device. Without one, the code isn't encrypted, so don't send it anywhere other people can read. "Export backup" and "Import backup" do the same with a file. Importing either one replaces everything on that device.

Sync storage is about 100 KB total, with 8 KB per saved answer (roughly 7,000 characters). That's plenty for a profile and dozens of answers. Settings shows how much you're using.

How it works: the profile, extra fields and saved answers live in the extension's `storage.sync` area. Each device keeps a copy inside its Firefox profile folder, so everything works offline. On desktop, when Firefox Sync runs, it uploads changes to Mozilla's sync servers and pulls down changes from your other devices. The data is encrypted on your device with a key derived from your Firefox account password before it's uploaded, so Mozilla stores it but can't read it. Apply Kit has no server of its own and sends nothing anywhere itself. If you're not signed in to Firefox Sync, the data just stays on that device. One catch: if you reset a forgotten Firefox account password, synced data can be wiped. Keep an exported backup.

## Job watch

<p align="center">
  <img src="docs/screenshots/jobs.png" alt="The Jobs page in settings: four new matching roles from watched companies and a job feed, each with Save, Hide and Apply, and filters for New, Saved, Opened and All." width="100%">
</p>
<p align="center"><sub>Shown with made-up companies and roles.</sub></p>

Open settings → Jobs.

1. **What to look for.** Job titles ("software engineer, backend"), places ("Bengaluru, India, remote") and titles to skip ("intern, manager"), separated by commas. A job is listed when its title has one of your titles and its location has one of your places. "remote" means open to anyone anywhere; for remote roles limited to a country, add the country.
2. **Companies to watch.** Type a name or paste a link to one of the company's job listings. Apply Kit finds its board on Greenhouse, Lever, Ashby, Workable, SmartRecruiters or Recruitee. On one of those boards, the corner button's "Watch" does the same, and "Add companies from my applications" picks up ones you've already applied to.
3. **Job feeds.** Remote OK, Remotive and Jobicy (remote roles) and Arbeitnow (Germany and Europe) are searched with your job titles.

Checks run every 6 hours by default while Firefox is open, and when you tap "Check now". Each job can be saved, hidden, or opened with "Apply", which opens the application in a new tab and brings up the review panel by itself once the form is there. A job you opened is marked Opened, then Filled once you fill its form. A saved job whose listing closes stays in the list, marked "Listing closed".

What you're looking for and the companies you watch sync with your profile and travel in a backup or transfer code. The jobs found stay on each device.

It can't read LinkedIn, Indeed, Naukri or similar sites: they have no public listing data, and their terms don't allow collecting it. Workday-hosted boards aren't covered yet either.

## Resume

The PDF itself never goes into sync storage, because it's too big. Each device keeps its own copy in the extension's local storage. Only the file name, size, date and link (if any) go into sync storage. Between desktop computers, that lets settings on one say "Your other device has a newer resume."

- **Upload:** fully offline. Pick the PDF in settings on each device.
- **Link:** paste a share link and tap Download. Firefox asks for permission to reach that one site (for Google Drive, that's Google's download domains), and nothing is downloaded before you agree. Between desktop computers the link syncs, so on the other one it's a single tap on "Download it here", plus that computer's own permission prompt. On a phone, paste the link there too. The link must be viewable by anyone who has it. Removing the resume in settings also gives the site permission back.

Attaching works on forms with a real upload field, which covers Greenhouse, Lever, Ashby, Workday and most others. A few drag-and-drop-only upload areas don't have one; use their own upload button for those.

## Updates

The manifest's `update_url` points at [`updates.json`](updates.json) on `main`. Firefox checks it about once a day and installs any newer signed version listed there. The download is only accepted if its SHA-256 hash matches the one in `updates.json`. The "Sign and release" workflow adds each new release to that file automatically.

- **Desktop:** to check right away, open `about:addons`, click the gear icon, and choose "Check for Updates".
- **Which version am I on?** The toolbar menu shows it at the bottom, and settings has an Updates section with a "Check for updates" button that says whether a newer version is out. Firefox doesn't let an extension install updates itself, so that button only tells you.
- **Android:** Firefox for Android checks for add-on updates in the background on its own schedule.

Auto-updates start from version 0.3.0. Older versions don't have `update_url`, so 0.3.0 has to be installed by hand once.

## Building your own copy

Release versions of Firefox only install signed add-ons. Mozilla signs "unlisted" add-ons for free; they're signed but not listed on the add-on store.

If you fork this repo to sign your own build, change two things in `extension/manifest.json` first: the add-on `id` (Mozilla ties an id to one account) and `update_url` (point it at your fork's `updates.json`). Then:

1. Make an account at addons.mozilla.org and create API keys under Tools → Manage API Keys.
2. Sign it, either on GitHub or locally:
   - **GitHub:** add the keys as repo secrets `AMO_API_KEY` and `AMO_API_SECRET` (Settings → Secrets and variables → Actions). Then run the "Sign and release" workflow from the Actions tab, or push a version tag such as `v0.1.0`. The signed `.xpi` is attached to a GitHub release. The repo has to be public for auto-updates to work, since Firefox downloads `updates.json` and the `.xpi` without logging in.
   - **Locally:** see [Signing locally](#signing-locally).
3. Install the `.xpi` as described in [Install](#install).

Mozilla signs each version number only once. See [Releasing a new version](#releasing-a-new-version).

## Files

The extension lives in `extension/`. The repo root holds tooling only.

| File | Purpose |
| --- | --- |
| `extension/manifest.json` | Extension config. Uses Manifest V2, which Firefox fully supports and which grants site access at install, so there's no extra permission step on Android. |
| `extension/rules.js` | Profile fields and the patterns used to recognise them on forms. Edit this to add fields or tune matching. |
| `extension/storage.js` | Reads and writes extension storage: `storage.sync` for the profile and answers, `storage.local` for the resume PDF. |
| `extension/content.js` | Finds fields, fills them, and shows the suggestion box, the review panel, the fill button and the corner button's menu. |
| `extension/jobs.js` | The job watch: reads company job boards and feeds, matches them against what you're looking for, and keeps the list. |
| `extension/background.js` | Runs the job check on a timer, shows the new-jobs count on the toolbar button, and opens settings pages for the corner button. |
| `extension/options.*` | Settings, split into pages: Profile, Saved answers, Resume, Jobs, Applications, Backup & sync, About. `options.html#applications` opens a page directly. |
| `extension/xlsx.js` | Writes the Excel export. A few XML files in an uncompressed zip, no library. |
| `extension/popup.*` | Toolbar menu. |
| `updates.json` | Update manifest Firefox checks for new versions. Written by the release workflow. |
| `docs/screenshots/` | Images used in this README. |
| `package.json` | Dev scripts (see below). |
| `tests/` | End-to-end tests in Firefox (`npm run test:e2e`) and job-watch tests that need no browser (`npm run test:unit`). |
| `.github/workflows/` | Lint, unit and end-to-end tests on every push and PR; sign and release on demand. |
| `.github/dependabot.yml` | Weekly update checks for `web-ext` and the GitHub Actions used in CI. |

## Development

Run `npm install` once, then from the repo root:

| Command | What it does |
| --- | --- |
| `npm run lint` | Checks the extension with Mozilla's linter, as a self-hosted add-on (so `update_url` is allowed). |
| `npm start` | Opens desktop Firefox with the extension loaded. |
| `npm run start:android -- --android-device=DEVICE_ID` | Runs it in Firefox on a USB-connected Android phone. Needs `adb` installed, USB debugging on in the phone's developer options, and "Remote debugging via USB" on in Firefox's settings. `adb devices` lists the device ID. If more than one Firefox build is installed, add `--firefox-apk=org.mozilla.firefox`. |
| `npm run test:unit` | Checks the job watch with canned job-board answers: matching titles and places, keeping what you saved or hid between checks, and reading careers links. No browser or network needed. |
| `npm run test:e2e` | Loads the extension into a headless Firefox and checks a test form: visible fields are ticked and filled, fields the page hides (tiny, see-through, off the page, covered, or clipped) start unticked and stay empty, Undo works, and the page's own scripts can't reach the panel or the extension. Needs Firefox installed; set `HEADED=1` to watch. To test with a Firefox other than the installed one, set `SE_BROWSER_PATH` to its `firefox` binary. |
| `npm run sign` | Signs an unlisted `.xpi` into `web-ext-artifacts/`. Reads `WEB_EXT_API_KEY` and `WEB_EXT_API_SECRET` from the environment. |

## Signing locally

The keys can live in a `.env` file at the repo root. It's gitignored, so it never gets committed:

```
AMO_API_USER=user:12345:67
AMO_API_SECRET=your-64-character-secret
```

`npm run sign` doesn't read `.env` by itself. web-ext expects `WEB_EXT_API_KEY` and `WEB_EXT_API_SECRET`, so export them from the file first:

```
export WEB_EXT_API_KEY=$(grep ^AMO_API_USER= .env | cut -d= -f2-) WEB_EXT_API_SECRET=$(grep ^AMO_API_SECRET= .env | cut -d= -f2-)
npm run sign
```

The signed `.xpi` file appears in `web-ext-artifacts/`. The same two values are stored on GitHub as the repo secrets `AMO_API_KEY` and `AMO_API_SECRET`; if you rotate the keys, update both places.

## Releasing a new version

Mozilla signs each version number exactly once. Trying to sign a version that's already signed fails, so every release needs a new number.

1. Bump `version` in `extension/manifest.json` (for example `0.1.0` → `0.1.1`). Keep `version` in `package.json` matching, for tidiness.
2. Commit and push.
3. Tag and push the tag: `git tag v0.1.1 && git push origin v0.1.1`. The tag has to match the manifest version or the workflow stops. You can also run "Sign and release" from the Actions tab, which uses the manifest version as the tag.
4. The signed `.xpi` is attached to the new GitHub release, and the workflow commits the new entry to `updates.json`. Installed copies pick it up within a day. You can also install it by hand the same way as the first time; Firefox treats it as an update and keeps your data.

## Known limits and next steps

- **Drag-and-drop-only resume areas** with no real upload field behind them can't be filled; use the site's own upload button.
- **Extra job or school slots** that a form only creates when you press "Add another" aren't added for you. Press it, then tap Review again to fill the new slot.
- **Workday dropdowns** use Workday's own widgets rather than react-select, so they still need a manual tap. How to handle them is worked out (open the prompt, match the option, confirm the selected value appears); it needs a live Workday application to test against.
- **Undo** clears most searchable dropdowns, but a few (like Greenhouse's city search) ignore being cleared by a script. Clear those by hand.
- **Job watch sources.** Only companies on the six platforms above and the four feeds are covered, and only while Firefox is running. "Apply" opens the review by itself when the link leads to the form; some companies' links lead to a description page with their own Apply button first.
- **English labels only.** Matching is pattern-based and English-only. Adding patterns in other languages to `extension/rules.js` works.
- **Good next feature:** draft answers to new questions with an AI model, using your saved answers and the job description as context. This needs an API key and a small settings field for it.

## License

[MIT](LICENSE). Bug reports and ideas are welcome as [issues](https://github.com/Larry8668/apply-kit/issues). For security problems, see [SECURITY.md](SECURITY.md).
