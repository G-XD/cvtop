# cvtop

**English** · [简体中文](README.zh-CN.md)

**Your career, in process.**

Turn a YAML file into an htop-style personal website with Astro and an A4 résumé with Typst. Publish your projects and writing on the web. Add a private email address or extra work experience when you export the PDF locally.

[**Live demo**](https://g-xd.github.io/cvtop/en/) · [Quick start](#quick-start) · [Configuration](#configuration) · [Local PDF export](#local-pdf-export) · [Deployment](#deployment)

<picture>
  <source media="(max-width: 519px)" srcset="docs/mobile-en.png">
  <source media="(prefers-color-scheme: dark)" srcset="docs/web-mocha-en.png">
  <img src="docs/web-latte-en.png" alt="English cvtop homepage with a personal timeline above a process list and tracefold selected">
</picture>

<details>
<summary>Preview the mobile site and A4 résumé</summary>

<p align="center">
  <a href="docs/mobile-en.png"><img src="docs/mobile-en.png" width="38%" alt="Mobile project list in the dark theme with the menu at the top right"></a>
  <a href="docs/preview-en.png"><img src="docs/preview-en.png" width="58%" alt="One-page English résumé with work history, projects and education"></a>
</p>

[Light desktop](docs/web-latte-en.png) · [Dark desktop](docs/web-mocha-en.png) · [Mobile](docs/mobile-en.png) · [English résumé](docs/preview-en.png) · [Chinese résumé](docs/preview.png)

</details>

## Features

- **Explore the work.** Search across projects, open their details and follow related entries. Use a keyboard, mouse or touchscreen.
- **Choose what to share.** Lead with projects on the site and work history in the PDF. Keep application details in a local file.
- **Write in English, Chinese or both.** Each language has its own content, section order and visibility settings.
- **Host static files anywhere.** The site includes its fonts and works offline. Readers can still open details and switch languages with JavaScript disabled.

## Quick start

### 1. Run the example

Use Node.js 24 and npm. From the project root, run the following commands.

```sh
npm ci
npm run dev
```

Open the URL printed in the terminal. The sample starts in Chinese. Choose **EN** in the command bar or mobile menu, or open `/en/` on the local site. Click `tracefold`, press `/` to search for `gateway`, then press `Esc` and `F7` to switch themes. The sample profile and work history are fictional.

### 2. Choose your languages

Edit the full examples in the project root or copy the [starter files](examples/starter/) over them. Back up any existing work first. The site reads only the files in the root.

| Site | Copy to the root | Remove from the root |
| --- | --- | --- |
| English | [resume.en.yaml](examples/starter/resume.en.yaml) | `resume.zh.yaml` |
| Chinese | [resume.zh.yaml](examples/starter/resume.zh.yaml) | `resume.en.yaml` |
| Both | Both files | Keep both |

With a single language, cvtop uses it for the homepage and hides the language switch. With both files, set `default_language: en` or `default_language: zh` in [config.yaml](config.yaml). **Both languages remain public when both files are present.**

### 3. Edit your profile

Edit `profile.name` in each root file you kept (`resume.en.yaml` or `resume.zh.yaml`) and save. Check the name in your browser. Only the name is required. Remove any sections you do not need.

**Keep private details out of these files.** Anyone with access to the repository can read the YAML, including entries marked `web: false`. Use a [local file](#local-pdf-export) for details you share only with an employer.

## Configuration

The starter files share `profile.role` and `summary` across both outputs. The full examples use `web_intro.role` and `web_intro.summary` to tell a different story on the site. Remove `web_intro` to share the same introduction. By default, the site inherits `profile.availability`. Set `availability: null` under `web_intro` to hide it on the site.

### Visibility

| Setting | Website and search | PDF |
| --- | --- | --- |
| Omit both flags | Shown | Shown |
| `pdf: false` | Shown | Hidden |
| `web: false` | Hidden | Shown |
| Both `false` | Hidden | Hidden |

Set flags on a profile, contact, entry or nested project. For the summary, skills and highlights, replace a string with an object such as `{text: Public talk, pdf: false}`.

To hide a whole section, set `sections: {writing: {pdf: false}}` in `config.yaml` or a language file. A hidden parent or global section stays hidden even if a child sets the flag to `true`. The supplied configuration excludes writing, research and awards from the PDF. Remove those rules to include them.

Visibility settings control what gets rendered. Visitors can print anything they see. Keep the development server local and private files outside `public/` and `dist/`.

<details>
<summary>Fields, dates and formatting</summary>

| Field | What to include |
| --- | --- |
| `profile` | `name`, `user`, `role`, `city`, `availability`, `contacts`. The about panel and PDF header use `user`. Contacts take a `type` of `email`, `github` or `website` and a `value` |
| `summary` | A short introduction |
| `skills` | Lists grouped by category. Category names cannot start or end with whitespace |
| `experience` | A `company` for each job, with optional nested `projects` |
| `projects`, `opensource` | Personal projects and open source contributions |
| `education` | School, degree, subject and dates |
| `writing`, `research`, `awards` | Articles, research, awards and certifications |

Jobs use `company`. All other entries, including projects within a job, use `name`. Top-level entries can have a `role`, `start`, `end` and `status`. Outside work history, a single `date` can replace the date range.

- Write months as `"2024-09"`. Use `running`, `paused` or `done` for `status`. Omit `end` for ongoing work.
- Entries and nested projects support `stack`, `url`, `description`, `highlights` and `details`. The website shows the description before highlights. The PDF leads with highlights. Only the website shows `details`.
- Summaries, descriptions, highlights and details support `**bold**`, inline code in backticks and `[links](https://example.com)`. Raw HTML appears as text.

</details>

<details>
<summary>Section order, list summaries and related projects</summary>

- `section_order` sets the shared order. The site prefers `web_order` within the same file. Language files take precedence over `config.yaml`. The full English example sets both orders. The PDF reads only `section_order`.
- Unless explicitly placed elsewhere, the profile, summary and skills stay at the top. Other nonempty sections follow the named sections. Each output numbers visible entries consecutively. On the web, nested projects have their own PID and inherit the employer's dates and status. In the PDF they appear under the employer.
- Use `context` for a short website caption. Otherwise cvtop tries the role, description, first visible highlight and technology stack in that order.
- Shared `topics`, such as `[streaming]`, connect entries in **Explore further**. Use lowercase letters, digits and hyphens. Jobs with nested projects show those projects first.

</details>

<details>
<summary>Keyboard shortcuts, timeline and appearance</summary>

Click a row to open its details in the desktop side panel or full screen on a phone. On mobile, move between entries or swipe down from the top of the panel to close it. If your browser handles a function key, use the command bar or menu. Keyboard shortcuts require a visible list. With only a name, use the language and theme controls directly.

| Action | Keys |
| --- | --- |
| Previous or next entry | `↑` / `↓` or `k` / `j` |
| Open or close details | `Enter` or `F10` |
| Focus details, return to the list, close | `→`, `←`, `Esc` |
| Search the current language's list and details | `/` or `F9`. Separate terms with spaces and press `Enter` to open a result |
| About and keyboard help | `?` or `F1`, or click the name |
| GitHub or website, email | `F2` opens GitHub if present, otherwise the website. `F4` opens email |
| Projects, posts | `F3`, `F6`. Without projects, `F3` opens the first section other than posts |
| Switch language, switch theme | `F5`, `F7` |

**Timeline.** The tracks show work (`work`), projects and open source contributions (`code`), and writing (`write`) by month. The chart runs from the first year of activity to the current year. A single date occupies one month. Selecting a nested project highlights its employer's dates. Undated entries and empty tracks stay off the chart.

**UPTIME** counts months of visible work experience separately for each output. Overlaps count once. The total disappears if no work interval can be calculated. With JavaScript enabled, the site updates the total and chart by UTC month. Future entries appear on the timeline when they start, but their text is public immediately.

**Appearance.** Set `default_theme` to `latte` or `mocha` in [config.yaml](config.yaml). The site remembers your choice and respects reduced motion preferences. Under `decorations`, `cursor` controls the name cursor, `mascot` the timeline, `footer` the command bar and `highlight` the initial selection and current jobs in the PDF.

</details>

## Local PDF export

After `npm ci`, install [Typst CLI 0.15.1](https://github.com/typst/typst/releases/tag/v0.15.1). Run this command from the project root, in a second terminal if the preview is still running.

```sh
npm run pdf
```

Each language produces its own file in `exports/`, such as `exports/resume.en.pdf` or `exports/resume.zh.pdf`. The website has no PDF download. The export uses the light Latte theme on A4 paper. Contacts and titles marked ↗ are clickable. Longer résumés flow onto extra pages at the same type size, with page numbers only on multipage documents.

### Add private details

To include an application email only in your English PDF, create `resume.en.local.yaml` in the project root and run `npm run pdf` again. Use `resume.zh.local.yaml` for Chinese.

```yaml
profile:
  contacts:
    - type: email
      value: apply@example.com
```

**The local contact list replaces the entire public list in this PDF.** Include any website or GitHub links you want to keep.

The website and Pages workflow use only public résumé files. Git ignores `*.local.yaml`, `*.local.yml`, `exports/` and all PDFs. The exporter reads only the exact `.local.yaml` filenames above. Back up local files separately. Never force-add them. Ignore rules cannot remove files from an existing commit or its history.

Check for leftover local files when switching templates. cvtop checks the destination files and compiles all languages before replacing the PDFs one at a time. A write failure or a removed language can leave an older file behind. Confirm that the terminal lists the file you intend to send.

<details>
<summary>Add an entire job or project to a local file</summary>

Append this example to the email snippet. New entries need no `id`.

```yaml
experience:
  - company: Cloudbridge
    role: Backend Engineering Intern
    start: "2019-07"
    end: "2019-12"
    projects:
      - name: Reconciliation tool
        description: Matched online orders to payment records.

projects:
  - name: Log redaction tool
    description: Removed email addresses and internal URLs before exporting logs.
```

**How the files merge**

- Omitted fields keep their public values. Local profile fields override individual values. The local summary replaces the public summary, while skills replace matching categories.
- `contacts` and `stack` replace whole lists. Use `[]` to clear them. New highlights follow existing highlights.
- When a local file adds or updates work experience, jobs sort by descending start month. Ties keep their original order. Undated starts go last. All other lists keep their order and append new entries.

</details>

<details>
<summary>Add a result to an existing project by ID</summary>

The full English example assigns `id: qilan` to the employer and `id: gateway` to its project. Add the following to `resume.en.local.yaml`. If it already contains `experience`, append the job to that list.

```yaml
experience:
  - id: qilan
    projects:
      - id: gateway
        highlights:
          - Handled **8 million** inference requests per day.
```

For a starter file, first assign stable string IDs to the public job and project alongside `company` and `name`. IDs match only within the same language and list. Nested project IDs match within their employer. They are independent of the displayed PID and never appear as labels. A duplicate or unmatched ID stops the export and leaves previous PDFs intact.

</details>

<details>
<summary>Compile public data with Typst alone</summary>

These commands work without Node.js. They read only the selected language's public YAML. From the project root, run only the commands for languages you kept. Both use the bundled fonts. The second example uses Mocha.

```sh
typst compile --ignore-system-fonts --font-path fonts --input lang=en resume.typ resume.en.pdf
typst compile --ignore-system-fonts --font-path fonts --input lang=zh --input theme=mocha resume.typ resume.zh.dark.pdf
```

If Typst is outside your `PATH`, replace `typst` with the executable path. The npm exporter looks for `TYPST`, then `.tools/typst` (`.tools/typst.exe` on Windows), then `typst` on `PATH`. The template includes the fonts. Install the compiler separately.

</details>

## Deployment

You can use cvtop entirely on your computer. Before making a repository public, check its history and the email addresses in commit metadata. Changing your Git email affects future commits only.

### GitHub Pages

1. If available, choose **Use this template → Create a new repository**. You can also copy the source into a new repository. Keep `.github/` and `.gitignore`. [Create a repository from a template](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template)
2. Replace the examples and remove unused language files. Run [`npm run verify`](#build-and-test) and `npm run preview`. Check `git status --short` for private files before committing.
3. Under **Settings → Pages → Build and deployment → Source**, select **GitHub Actions**. The [workflow](.github/workflows/pages.yml) is included. [Configure the publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
4. Push to the default branch, or select that branch in **Actions → Build and deploy cvtop → Run workflow**. The deployment shows the site URL. Future pushes to the default branch update the website.

<details>
<summary>What the workflow checks</summary>

The workflow installs Node.js 24, Poppler and a SHA-256-verified Typst binary. It runs `npm ci` and `npm run verify`, plus `npm run test:browser` when Chrome is available. It uploads only the verified `dist/` directory. The deploy job uses temporary GitHub permissions.

Normal pushes skip deployment while Pages is disabled. A manual run attempts deployment, so configure Pages first. [GitHub Pages custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

</details>

### Other static hosts

Upload only the contents of the verified `dist/` directory. Preserve the folder structure, including `licenses/`. The default language uses the site root. With Chinese as the default, the homepage is `/cvtop/` and English lives at `/cvtop/en/`. Existing links to `/cvtop/zh/` and explicit `index.html` pages still work. Relative links support both a domain root and a repository subpath.

For offline sharing, zip the contents of a local `dist/` build or open `dist/index.html` directly. Local files keep explicit filenames so language switching works without JavaScript. The GitHub Pages workflow generates directory links. If you upgrade a site that previously hosted `resume.en.pdf` or `resume.zh.pdf`, remove those files from the host and caches and verify that the old URLs no longer serve them.

## Build and test

| Command | What it does |
| --- | --- |
| `npm run dev` | Start Astro and preview public YAML edits |
| `npm run pdf` | Validate and merge local data, then write PDFs to `exports/` without changing the website |
| `npm run build` | Check `public/`, generate `dist/` and verify its files, links and fonts. Works without Typst |
| `npm run preview` | Serve the last static build |
| `npm run check` | Check Astro components and TypeScript |
| `npm test` | Test both outputs, visibility, single-language builds, pagination, errors and publishing checks |
| `npm run verify` | Run type checks, tests and the website build, including domain root and subpath checks |
| `npm run test:browser` | Exercise keyboard navigation, search, timeline updates, clean URLs and offline language switching in Chrome |

Only `npm test` and `npm run verify` need both Typst and Poppler (`pdftotext`, `pdffonts`, `pdfinfo`). Install Poppler with `brew install poppler` on macOS or `sudo apt-get install poppler-utils` on Ubuntu.

The separate browser test uses your installed copy of Chrome. Set `CHROME_PATH` to point to a different Chrome or Chromium executable. Installing dependencies does not download a browser.

<details>
<summary>Maintaining dependencies</summary>

The `overrides` in [package.json](package.json) pin `css-select` and `css-what` for SVGO to the versions tested in the lockfile. Both are outside the major version ranges declared by SVGO 4.1.0. When updating Astro or SVGO, inspect `npm ls svgo css-select css-what`. Once upstream supports the target versions, remove the overrides and recheck the build, icons and browser interactions.

</details>

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| No visible content | Check the section and entry flags for that language. An empty output is allowed. The PDF check runs after merging local data |
| An error mentions `profile.name` or `experience.0.start` | Check the named file, field and date format. Array indexes start at zero |
| Unsupported YAML tag or unknown field | Follow the line, column or field path. Diagnostics hide unknown keys, IDs and skill category names. `skills.*.0` means the first skill in a category |
| Unmatched ID after switching to a starter | Assign matching public IDs or move the old local file aside |
| Standalone Typst still looks for Chinese YAML | Pass `--input lang=en` or change the default language. npm automatically selects the only available file |
| Missing compiler or glyphs | Check `typst --version`, `fonts/` and `--font-path fonts`. Rare characters and emoji may need additional fonts |
| Stale preview | `npm run pdf` updates PDFs only. Rebuild the website after edits or language changes and before deployment |
| Missing styles, scripts or fonts on a subpath | Preserve the directory structure, use a trailing slash for directory URLs and run `npm run verify` again |
| Unexpected file in the build | Remove misplaced files from `public/` or `dist/`. Only upload a successful build. Update the allowlist in `scripts/verify.mjs` for intentional new assets |
| Pages deployment fails | Check the publishing source, default branch, Actions permissions, `github-pages` environment rules and the failed step's logs |

## License and credits

The template code, original artwork and examples use the [MIT License](LICENSE). Authors retain control over the licensing of their own résumé content and work.

- [Catppuccin Latte and Mocha](https://catppuccin.com/palette/) provide the base palettes. Some text and status colors are adjusted for contrast. [License](public/licenses/catppuccin.txt)
- [JetBrains Mono 2.304](https://github.com/JetBrains/JetBrainsMono/releases/tag/v2.304) provides Latin characters. [Font license](public/licenses/jetbrains-mono.txt)
- [Source Han Sans 2.005R](https://github.com/adobe-fonts/source-han-sans/releases/tag/2.005R) provides regular and bold Chinese glyphs. The bundled faces are renamed Cvtop Han and retain the original glyphs and copyright notices. The website generates WOFF2 subsets. [Font license](public/licenses/han-sans.txt) · [OFL subsetting FAQ](https://openfontlicense.org/ofl-faq/#26-is-subsetting-a-webfont-considered-modification)
- The [social preview](docs/social-preview.png) uses JetBrains Mono for the wordmark and Instrument Sans for the tagline.
