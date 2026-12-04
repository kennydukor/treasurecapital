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
| Insights | Articles. Tick **Hide from site** to keep a draft offline. |
| Transactions | Deal tombstones. Untick **Sample entry** on real ones. |
| Services | The service pages and their order and group. |
| Leadership | Directors' portraits and biographies. |
| Pages | Home, About, Careers, Privacy notice and Disclaimer text. |
| Settings | Phone, email, address, licences and numbers, footer regulatory statement, engagement steps. |

While a page's **Draft note** is filled in, the page shows a yellow banner and is hidden from Google. Clear the note once legal review is done.

## Before launch: replace the placeholders

While **Settings → Show draft content** is on, sample transactions and unconfirmed mandate lists appear with yellow labels, so the client can review them. Turn it off for launch: anything still marked as a sample is then hidden. If no confirmed transactions remain, the Transactions page link and home section disappear too.

- [ ] Track record figures on the home page (Pages → Home page → Track record figures): value of offers and transactions advised, and number of mandates. Untick **Still to be confirmed** on each.
- [ ] Licence and registration numbers (Settings → Licences)
- [ ] The six sample transactions. The build prints a warning while any remain.
- [ ] Portraits (`src/assets/placeholders/portrait-*.svg`) and the hero and office images. Upload real photos in the CMS.
- [ ] Shared enquiries email address (currently `enquiries@treasurecapitalng.com`, which must exist)
- [ ] LinkedIn links for the company and the directors
- [ ] Legal review of the Privacy notice and Disclaimer, then clear their draft notes
- [ ] Review the three starter Insights articles, then publish or replace them
- [ ] Analytics: add Plausible or Google Analytics 4 to the `<head>` in `build.mjs`, then update the privacy notice to match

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
