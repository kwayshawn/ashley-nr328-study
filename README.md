# Ashley’s NR328 Exam 2 Study App

A phone-friendly study site for Ashley’s Chamberlain NR328 Pediatrics Exam 2: 100 questions in 5 sets of 20, shuffled questions and answer choices, wrong-answer explanations with where to look, study notes, memory hooks, and tips.

Live site (send this to Ashley): **https://kwayshawn.github.io/ashley-nr328-study/**

Shared progress is saved to a private Google Sheet, not just in the browser. Anyone who loads the live site can keep studying, and scores follow them on a new phone or laptop once the one-time tracker deploy below is done.

## What’s in the app

1. Hormones & Endocrine (Week 5)
2. Diabetes Mellitus (Week 5)
3. Childhood Cancer (Week 5)
4. Neuro: ICP, Seizures, Meningitis (Week 6)
5. Head Injury, Drowning & Mobility (Weeks 6–7)

Each set has a quiz and study notes. Missed questions stay in **Review missed** until they are answered correctly. **Progress** shows last activity, scores by set, still-missed questions, and a recent activity log.

The name box on the home screen (default: Ashley) is stored with every attempt so you can tell who studied.

## How Kway sees progress

Two places, same data:

1. Open the live site and tap **Progress**.
2. Open the private Google Sheet (do not share this link with Ashley or anyone else):

   https://docs.google.com/spreadsheets/d/1T2ZDGyqfLnrSMdaSpYrD46CdeUZUOeRbSOFvziTbEao/edit

   - **Dashboard** — snapshot, scores by set, recent wrong answers, recent activity
   - **Activity** — every attempt (name, set, question, chosen answer, result, score, time in Eastern)

Until the tracker is deployed, the site still works, but scores stay on that device only and the Sheet stays empty.

## One-time setup Kway has to do (so memory works everywhere)

This environment cannot click Google’s authorization screen for you. It takes a few minutes, once.

1. Open the private Sheet linked above, signed in as **kwayshawn@gmail.com**.
2. **Extensions → Apps Script**. If a default `Code.gs` tab is there with a sample function, delete its contents.
3. Paste the entire contents of [`Code.gs`](Code.gs) from this repo. Save (the floppy icon). You can name the project “Ashley NR328 tracker”.
4. **Deploy → New deployment**. Click the gear next to “Select type” and choose **Web app**.
   - Description: `Ashley NR328 tracker`
   - Execute as: **Me (kwayshawn@gmail.com)**
   - Who has access: **Anyone**
   - Click **Deploy**.
5. Google will ask you to authorize the script. Click through, choose your Google account, and allow it to edit the Sheet. (If you see “Google hasn’t verified this app,” click **Advanced → Go to Ashley NR328 tracker (unsafe)** — it is your own script.)
6. Copy the **Web app URL**. It ends in `/exec`.
7. In this GitHub repo, edit [`config.js`](config.js). Put that URL between the quotes:

   ```js
   window.API_URL = "https://script.google.com/macros/s/PASTE_THE_ID_HERE/exec";
   ```

   Commit the change on the `main` branch. GitHub Pages usually updates within a minute or two. Reload the live site. The banner should say **Shared memory is on.**

If you would rather not edit the file yourself, send that `/exec` URL back in this chat and it can be pasted and pushed for you.

Do **not** send Ashley the Sheet link, the Apps Script editor, or the `/exec` URL. Send only the live site.

## After you change the script

If you later edit `Code.gs`, in Apps Script go to **Deploy → Manage deployments → the existing web app → Edit (pencil) → Version: New version → Deploy**. You usually do not need a new URL.

## Files

- `index.html`, `data.js`, `config.js` — the live site
- `Code.gs` — paste this into Apps Script; it is the only backend
- `.nojekyll` — tells GitHub Pages to serve the files as-is

Course PDFs and original attachments are not in this repo.

## Notes

- The repo is **public** so GitHub Pages can host the site for free. The quiz content is therefore public. The progress Sheet stays private; only the Apps Script web app (called by the site) can write to it.
- Anyone who has the live site can also see the Progress tab. Don’t put anything sensitive in the tracker besides study scores.
- Week 4 GI/renal material was in Drive links that could not be opened, so it is not in the app. Week 7 is based on the Week 7 VCAS only.
