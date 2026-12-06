# Treasure Capital & Trusts website

Static website for treasurecapitalng.com, hosted on Netlify. Staff edit content in Decap CMS at `/admin/`.

- **Content** lives in `content/` as JSON files (one file per service, person, transaction and article).
- **Design** is in `src/assets/styles.css`. The logo mark is redrawn as SVG in `src/assets/mark.svg`.
- **Build**: `build.mjs` turns the content into plain HTML in `dist/`. Its only dependency is `marked`.
- No server code and no database, so there is nothing on the server for an attacker to exploit.

## Deploy on Netlify (about 30 minutes)

1. Create a private GitHub repository and push this folder to its `main` branch.
2. In Netlify, choose **Add new site → Import an existing project**, then pick the repository. Netlify reads `netlify.toml`, so no build settings are needed.
3. **Turn on the CMS log-in.** Go to **Site configuration → Identity** and enable it. Set registration to **Invite only**. Under **Services**, enable **Git Gateway**. Then invite the staff who will edit content.
4. **Set up form notifications.** Go to **Forms → Form notifications** and add an email notification for the `enquiry` form (and `insights-signup` if wanted) to the shared inbox.
5. **Add the domain.** Go to **Domain management** and add `treasurecapitalng.com` and `www.treasurecapitalng.com`. Follow Netlify's DNS instructions. HTTPS is issued automatically.
6. After DNS has switched over, submit `https://treasurecapitalng.com/sitemap.xml` in Google Search Console.

Editors receive an invite email. Its link opens the site, where they set a password, and then they land in `/admin/`.

## Editing content

Go to `https://treasurecapitalng.com/admin/` and log in. Publishing uses an editorial workflow: changes move through **Draft → In review → Ready**. Publishing a change triggers a rebuild, and the site updates in about a minute.

| Collection | What it controls |
| --- | --- |
| Insights | Articles, with topic, cover image and the service pages they appear on. Tick **Hide from site** to keep a draft offline. |
| Newsroom | Appointments, mandates, announcements and notices. **Show first on the home page** puts an item in "Latest news". |
| Transactions | Deals, with client logo, our role, year, related service and **Feature on the home page**. No transaction values. Untick **Sample entry** on real ones. |
| Services | The service pages: text, who it is for, typical mandates, client questions and banner photo. |
| Board and management | Portraits, roles and biographies; choose Board, Management or both. |
| Careers | Open roles. A role disappears after its closing date or when **Open for applications** is unticked. |
| Documents | Company profile, regulatory disclosures and forms (PDF). The page appears once the first document is published. |
| Pages | Home (hero photo and optional video, track record, statement, photo panel, closing photo), About, Careers text, Privacy notice, Disclaimer. |
| Settings | Contact details, licences, Company Secretary, Adire pattern, social links, announcement bar, banner photos for each page, sharing image, and the **Show draft content** switch. |

While a page's **Draft note** is filled in, the page shows a yellow banner and is hidden from Google. Clear the note once legal review is done.

## Before launch: replace the placeholders

While **Settings → Show draft content** is on, sample transactions and unconfirmed mandate lists appear with yellow labels, so the client can review them. Turn it off for launch: anything still marked as a sample is then hidden. If no confirmed transactions remain, the Transactions page link and home section disappear too.

- [ ] Track record figures on the home page (Pages → Home page → Track record figures): value of offers and transactions advised, and number of mandates. Untick **Still to be confirmed** on each.
- [ ] Licence and registration numbers (Settings → Licences)
- [ ] The six sample transactions. The build prints a warning while any remain.
- [ ] Portrait of Simon Ogbe-Ogboyi (Board and management)
- [ ] Confirm the enquiries email (currently `info@treasurecapitalng.com`, from the company letterhead)
- [ ] LinkedIn links for the company and the directors
- [ ] Legal review of the Privacy notice and Disclaimer, then clear their draft notes
- [ ] Review the three starter Insights articles, then publish or replace them
- [ ] Analytics: add Plausible or Google Analytics 4 to the `<head>` in `build.mjs`, then update the privacy notice to match

## Keeping "Market at a glance" current

Settings → Market at a glance holds five figures with their dates and sources. Update them after each CBN rate decision (next: 22–23 February 2027), each monthly inflation release and each FGN bond auction. Out-of-date figures undermine trust, so delete a figure rather than leave it stale.

## Swapping the hero video and the Adire pattern

- **Hero video:** Pages → Home page → Hero video. MP4, 10 to 15 seconds, no sound, under 8 MB. The hero photo shows while it loads, and in place of it for visitors who turn on reduced motion or data saving.
- **Adire pattern:** Settings → Adire pattern tile. A seamless square tile, white lines on a transparent background (SVG or PNG). The site shows it faintly on navy sections. The current tile is a placeholder.

## Run locally

```bash
npm install
npm run build
npx serve dist        # then open http://localhost:3000
```

To edit content locally without logging in, uncomment `local_backend: true` in `admin/config.yml`. Then run `npx decap-server` next to `npx serve dist`.

## Notes

- The plan proposed Astro. This build uses a small Node script instead: it gives the same static output with fewer moving parts and one dependency. It can move to Astro later without changing the content files.
- Fonts (Newsreader and Public Sans) load from Google Fonts. To self-host them, download the files into `src/assets/fonts/` and replace the stylesheet link in `build.mjs`.
- `_redirects` sends the old `.html` URLs to their new pages. It also returns "not found" for `lockindex.php` and the spam sitemap addresses from the old, compromised server.
