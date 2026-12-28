<h1 align="center">
  <a href="https://kair38324.github.io/jdlens-v2/?lang=en">
    <picture>
      <source media="(max-width: 600px)" srcset="docs/assets/readme/cover-en-small.png">
      <img src="docs/assets/readme/cover-en.png" width="100%" alt="JDLens · Make your work count. Play the two-minute product film with Chinese captions.">
    </picture>
  </a>
</h1>

<p align="center">
  <a href="README.md">简体中文</a>　·　<a href="#get-started">Get started</a>　·　<a href="#walkthrough">Walkthrough</a>　·　<a href="#run-from-source">Run from source</a>　·　<a href="#privacy">Privacy</a>　·　<a href="LICENSE">MIT</a>
</p>

**An interviewer just called. Which résumé did you send them?**

JDLens keeps each job description, the résumé you sent, and your interview notes together. Build a master résumé from your experience, tailor a copy for each opening, and follow the application through to interview practice.

No account is required. You can write a résumé, export a PDF, track applications and back up your work without an AI key. If you choose to use AI, you bring your own provider and credentials. [See what leaves your device](#privacy).

## Get started

- **Explore JDLens** with the [two-minute product film](https://kair38324.github.io/jdlens-v2/?lang=en) or the [screenshot walkthrough](docs/product-tour.md). Both use sample data and Chinese captions.
- **Install on Windows 11 x64** with the [unsigned preview installer][setup]. The browser extension and offline guide come in a [separate ZIP][bundle].
- **Try the current code** with [Docker Compose](#docker-compose) or [run the development servers](#run-from-source).
- **Move existing data** by exporting a business backup from your original profile and importing it in the destination workspace. Re-enter your provider key separately. [Migration guide](docs/desktop/MIGRATION.md)

> The screenshots show the working tree with fictional data. The public Windows preview is **2.0.0-alpha.2** from October 22, 2026. Its interface and features may differ. The local 2.0.0 release candidate is still pending distribution checks.

### Windows preview

Compare the downloaded file's SHA-256 hash with the matching [checksum list][hashes] before installing. The installer bundles the runtime and local API. It has no Windows publisher signature. Keep system protections enabled.

```powershell
Get-FileHash -Algorithm SHA256 .\JDLens-2.0.0-alpha.2-x64-Setup.exe
```

Back up your records and confirm you can retrieve your API key before upgrading. Alpha and stable use separate update channels. The first upgrade to stable will require a verified manual install under the same Windows account once a stable build is available.

[Release details](docs/desktop/RELEASE-ALPHA2.md) · [Desktop guide](docs/desktop/README.md) · [Extension pairing](docs/desktop/EXTENSION-HANDOFF.md) · [Recovery](docs/desktop/UPGRADE-RECOVERY.md)

## Walkthrough

**1. Keep a record of what happened.** Enter your experience or import a text-based PDF, a DOCX file, or a Markdown résumé. Check the extracted content. Create a custom copy by selecting complete projects, roles and skills. You can keep the original wording, change the template, and export an A4 or Letter PDF.

[![The résumé editor shows the selected work experience and the corresponding section in the print preview](docs/assets/readme/editor.png)](docs/product-tour.md#记录经历)

To continue editing on another device, export an editable résumé ZIP from the library. It can include hidden content and contact details. Send the reviewed PDF to employers and keep the ZIP private. A full workspace backup is a separate export.

**2. Check every suggested change.** A candidate reduced a batch job from 30 minutes to 12. The target role calls for performance tuning. With AI enabled, match the role to the master résumé and compare the original claim with each suggestion. Accept, edit or reject individual changes. Save the result as a separate version. The match score describes coverage and cannot predict a hiring decision.

[![A side-by-side review preserves the original 30-minute and 12-minute measurements](docs/assets/readme/review.png)](docs/product-tour.md#核对改写)

**3. Link the actual version to the application.** Paste a job description, fetch it by URL, or capture it with the Chrome or Edge extension. Connect the posting and the submitted version to a record. Use the table, board, calendar and statistics to plan follow-ups.

[![The application board groups sample opportunities by stage](docs/assets/readme/board.png)](docs/product-tour.md#跟进投递)

**4. Practice the follow-up.** The candidate explained how much faster the batch job ran. The next question is how they verified that the order results still matched. Review the answer, save a practice question, and try again using evidence from the project.

[Review the sample interview](docs/product-tour.md#模拟面试) · [See the report](docs/assets/readme/report.png)

## Privacy

| Action | What happens |
| --- | --- |
| Editing, search, tracking and PDF export | Business records live in IndexedDB on the current browser origin or in the desktop profile. The business database is not encrypted as a whole. |
| File import | Markdown is read locally. For PDF and DOCX, the desktop app parses files with its bundled local API. The web app sends files to its configured API for transient parsing. |
| Job capture | Pasted text can stay local. URL fetching contacts the target website. The extension hands off a preview for confirmation. |
| AI requests | The stateless API forwards the required context and your key to the selected provider. It does not persist either. Provider retention and pricing policies apply. |
| Key storage | Web stores keys in plaintext in a separate IndexedDB database. On Windows, newly saved keys use Electron `safeStorage` and Windows DPAPI. |
| Backups | ZIP exports contain personal records and exclude API keys. Store them privately. |

Changing the browser, profile, hostname, port or protocol may open a different local store. Export a backup before clearing site data. Previously cached screens support local work offline. AI actions and URL fetching require a connection and do not automatically replay when it returns.

[Security policy](SECURITY.md) · [Offline matrix](docs/offline-matrix.md) · [Browser support](docs/browser-matrix.md)

## Docker Compose

```bash
docker compose up --build
```

Visit [the workspace](http://localhost:8080/app). nginx serves the web app and routes `/api/` and `/health/` to Fastify. The stack needs no database server. Review the [deployment guide](docs/deployment.md) before exposing a deployment to others.

## Run from source

Clone the repository or open an existing checkout.

```bash
git clone https://github.com/KAIR38324/jdlens-v2.git
cd jdlens-v2
```

Use Node.js 24 and pnpm 10.5.2 from the repository root. Desktop tooling requires at least Node.js 22.12.

```bash
pnpm install --frozen-lockfile
pnpm --filter @jdlens/domain run build
```

Start the API and web app in two terminals. These examples use a POSIX shell. [PowerShell equivalents](README.md#运行-web-与-api)

```bash
API_CORS_ORIGINS=http://localhost:3000 pnpm --filter @jdlens/api run dev
```

```bash
NEXT_PUBLIC_JDLENS_API_BASE=http://127.0.0.1:3001 pnpm --filter @jdlens/web run dev
```

Open [the workspace](http://localhost:3000/app) and check [API readiness](http://127.0.0.1:3001/health/ready). If requests reach a different host, check the API address saved in Settings. It takes priority over the build setting. By default the web app expects a same-origin API.

### Useful commands

- `pnpm run mock` serves HTTP and SSE fixtures on `127.0.0.1:4010` for development.
- `pnpm run check` runs lint, type checks, tests, contract tests and builds.
- `pnpm --filter @jdlens/web run ui:catalog` generates a component and interaction gallery at `temp/jdlens-ui/index.html`.
- `pnpm --filter @jdlens/extension run build` builds the Chrome and Edge Manifest V3 extensions.
- `pnpm run desktop:package` builds an unsigned Windows installer locally with publishing disabled.

<details>
<summary><strong>Chromium end-to-end tests</strong></summary>

```bash
pnpm --filter @jdlens/web exec playwright install chromium
pnpm --filter @jdlens/web run build:e2e
pnpm --filter @jdlens/web run test:e2e
```

Leave ports 3100 and 4010 available. Avoid running other builds or `pnpm run check` in the same worktree during this suite. Rebuild the web app with `pnpm --filter @jdlens/web run build` in a clean environment before distribution. The test build targets mock services.

</details>

## Architecture and contributions

The [Next.js workspace](apps/web) runs in browsers and in the [Electron desktop app](apps/desktop). A [WXT extension](apps/extension) collects job descriptions. The [Fastify API](apps/api) handles model requests, URL retrieval and file parsing. [Domain logic](packages/domain), [local storage](packages/local-data) and [shared UI](packages/ui) have separate packages.

The [contract manifest](packages/contracts/manifest.json) preserves the frozen 2.0.0 API and the approved 2.1.0 additions. Use the [generated client](packages/contract-client) and propose contract changes through the documented review process.

Read the [contribution guide](CONTRIBUTING.md), [code of conduct](CODE_OF_CONDUCT.md), [UI specification](docs/design/JDLENS-UI-SPEC.md) and [motion guidelines](docs/design/MOTION.md). Report vulnerabilities privately through the [security policy](SECURITY.md). Use fictional data in reports, screenshots and tests.

[MIT license](LICENSE) · [Third-party notices](docs/desktop/THIRD-PARTY-NOTICES.md) · [Changelog](CHANGELOG.md) · [简体中文](README.md)

[setup]: https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0-alpha.2/JDLens-2.0.0-alpha.2-x64-Setup.exe
[bundle]: https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0-alpha.2/JDLens-2.0.0-alpha.2-extension-guide.zip
[hashes]: https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0-alpha.2/SHA256SUMS
