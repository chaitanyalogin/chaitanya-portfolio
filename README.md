# Chaitanya Kulkarni | Reporting & Data Analytics

[Live portfolio](https://chaitanya-portfolio-a2f.pages.dev/)

The site presents production, inventory and finance reporting experience alongside software projects. Its featured project, Production Quality Monitor, uses a reproducible synthetic dataset instead of employer data. The example was built with AI assistance.

## Production Quality Monitor

The generator produces 3,103 attempt records from 28 fictional production days. A device can reach Stage 2 after completing Stage 1. A single dashboard check is a device, stage and production date. Production dates are already assigned in the source data.

| Metric | Definition |
| --- | --- |
| Tested checks | Count of device, stage and date combinations. With both stages selected, a device can contribute one check to each stage. |
| First pass yield | Checks passing on attempt one divided by tested checks. |
| Recovered | Checks failing on attempt one whose latest attempt passes. |
| Unresolved | Checks whose latest attempt fails. Failure reasons come from the latest attempt. |

Try the last seven days, Line B, Stage 1 to find the simulated power rail issue. Select the reason to inspect the affected checks. CSV export includes every matching failure across pages.

The dashboard uses the JavaScript rollup in `lib/quality.js`. The independently executable SQLite query produces the same rows and the test suite compares them. The downloadable DAX file defines measures for importing the SQL output into Power BI. It can be used to recreate the visual report in Power BI Desktop. The portfolio demo runs in the browser.

To reproduce the SQLite result:

```sh
sqlite3 quality.db
```

```text
.mode csv
.import public/quality/test-attempts.csv test_attempts
.headers on
.once quality-checks.csv
.read public/quality/device-stage-outcomes.sql
```

## Development and hosting

Use Node.js 22 or newer.

```sh
npm ci
npm run dev
npm run build
npm run check
npm run preview
```

The GitHub integration deploys the main branch to the existing Cloudflare Pages URL. The Next export is written to `out/`. The tracked root static entry is generated from the same content for hosts that serve the repository directly. Run the build before committing changes so both forms stay aligned.

`npm run preview:file` generates a portable HTML copy with the sample data and interactive dashboard. Project links to other sites require an internet connection.
