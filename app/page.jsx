import Enhancements from './Enhancements';
import { DEFAULT_FILTER, RECORDS, percentage, summarize } from '../lib/quality';

const summary = summarize(RECORDS, DEFAULT_FILTER);
const links = {
  email: 'mailto:chaitanyarocks.kulkarni@gmail.com',
  linkedin: 'https://www.linkedin.com/in/chaitanyachidambarkulkarni/',
  github: 'https://github.com/chaitanyalogin',
};
const metrics = [
  ['total', 'Tested checks', 'Device and stage combinations'],
  ['yield', 'First pass yield', 'Passed on first attempt'],
  ['recovered', 'Recovered', 'Passed on a later attempt'],
  ['unresolved', 'Unresolved', 'Latest attempt failed'],
];
const values = { ...summary, yield: percentage(summary.firstPass, summary.total) };

function Link({ href, children, className }) {
  return <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}
function HeroReport() {
  return <a className="hero-report" href="#dashboard" aria-label="Explore the Production Quality Monitor dashboard">
    <div className="hero-report-top"><div><span>Production quality</span><p>24 to 30 November 2026</p></div><span className="dataset-tag">Synthetic data</span></div>
    <div className="hero-report-main"><div><span>First pass yield</span><strong>{values.yield}</strong></div><div><span>Tested checks</span><strong>{values.total}</strong></div></div>
    <div className="hero-chart" aria-hidden="true">
      <span className="hero-guide hero-guide-top">100%</span><span className="hero-guide hero-guide-bottom">75%</span>
      <div className="hero-plot">
        {summary.trend.map(day => {
          const height = Math.ceil((day.firstPass / day.total * 100 - 74) / 2) * 2;
          return <div className="hero-column" key={day.date}><span className={'hero-bar h' + height} /><small>{Number(day.date.slice(-2))}</small></div>;
        })}
      </div>
    </div>
    <div className="hero-report-foot"><span><b>{summary.defects[0].reason}</b> leads unresolved failures</span><span>Open dashboard</span></div>
  </a>;
}

export default function PortfolioPage() {
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className="site-header">
      <div className="wrap header-inner">
        <a className="brand" href="#home"><span className="brand-icon" aria-hidden="true">CK</span> <span>Chaitanya Kulkarni</span></a>
        <nav aria-label="Main navigation"><a href="#project">Work</a><a href="#experience">Experience</a><a href="#contact">Contact</a></nav>
        <Link href={links.linkedin} className="button secondary nav-resume">LinkedIn</Link>
      </div>
    </header>
    <main id="main">
      <section className="hero" id="home">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">MCA student · IoT integration interest</p>
            <h1>Backend software<br className="desktop-break" /> &amp; <em>device data</em></h1>
            <p className="intro">I’m Chaitanya. I’ve validated REST APIs during a software internship and built dashboards for production device testing. I work with <strong>JavaScript, Python, SQL and Power BI</strong>.</p>
            <div className="actions"><a className="button primary" href="#project">See my work</a><a className="button secondary" href="#contact">Get in touch</a></div>
            <p className="location"><span aria-hidden="true" /> Interested in IoT backend integration and device monitoring</p>
          </div>
          <HeroReport />
        </div>
      </section>

      <section className="project section" id="project" aria-labelledby="project-heading">
        <div className="wrap">
          <div className="section-heading project-heading">
            <div><p className="eyebrow">Device test data case study</p><h2 id="project-heading">Production<br className="desktop-break" /> Quality Monitor</h2></div>
            <p>This demo uses simulated production test records to track first pass yield, retest recoveries and unresolved failures. Filter by line and test stage, then drill down to the affected device records.</p>
          </div>
          <section className="dashboard" id="dashboard" aria-labelledby="dashboard-title">
            <header className="dashboard-header">
              <div><h3 id="dashboard-title">Quality overview</h3><p id="filter-range">24 to 30 November 2026</p></div>
              <div className="filters" aria-label="Report filters">
                <label>Period<select id="quality-days"><option value="7">Last 7 days</option><option value="14">Last 14 days</option><option value="28">All 28 days</option></select></label>
                <label>Line<select id="quality-line"><option value="">All lines</option><option>Line A</option><option>Line B</option><option>Line C</option></select></label>
                <label>Stage<select id="quality-stage"><option value="">Both stages</option><option>Stage 1</option><option>Stage 2</option></select></label>
              </div>
            </header>
            <div className="metrics" aria-label="Quality metrics">
              {metrics.map(([id, title, detail]) => <div className={'metric metric-' + id} key={id}><span>{title}</span><strong id={'metric-' + id}>{values[id]}</strong><small>{detail}</small></div>)}
            </div>
            <div className="charts">
              <section className="chart-panel" aria-labelledby="trend-title">
                <div className="panel-head"><div><h4 id="trend-title">First pass yield by day</h4><p id="trend-summary">Share of checks passing on the first attempt</p></div><span className="panel-unit">Percent</span></div>
                <div className="trend-wrap"><canvas id="quality-trend" height="190" role="img" aria-label="Initial seven day trend. A data table is available below." /></div>
                <details className="data-details"><summary>View trend data</summary><table><thead><tr><th scope="col">Date</th><th scope="col">Checks</th><th scope="col">First pass yield</th></tr></thead><tbody id="trend-data">{summary.trend.map(d => <tr key={d.date}><td>{d.date}</td><td>{d.total}</td><td>{percentage(d.firstPass, d.total)}</td></tr>)}</tbody></table></details>
              </section>
              <section className="chart-panel defect-panel" aria-labelledby="defects-title">
                <div className="panel-head"><div><h4 id="defects-title">Unresolved by reason</h4><p>Select a reason to filter the failure log.</p></div></div>
                <div className="defects" id="defect-list" />
              </section>
            </div>
            <section className="failure-panel" aria-labelledby="failure-title">
              <div className="panel-head failure-head"><div><h4 id="failure-title">Failure log</h4><p id="failure-caption">Latest failed checks in the selected period.</p></div><div className="actions compact"><button id="clear-defect" className="text-button" type="button" hidden>Clear reason</button><button id="export-failures" className="button secondary small" type="button" disabled>Export CSV</button></div></div>
              <div className="table-scroll" tabIndex={0} aria-label="Failure log table scroll area">
                <table><thead><tr><th scope="col">Date</th><th scope="col">Device</th><th scope="col">Line</th><th scope="col">Stage</th><th scope="col">Attempts</th><th scope="col">Latest failure</th></tr></thead>
                  <tbody id="failure-rows">{summary.failures.slice(0, 6).map(row => <tr key={row.device + row.stage}><td>{row.date}</td><td>{row.device}</td><td>{row.line}</td><td>{row.stage}</td><td>{row.attempts}</td><td>{row.reason}</td></tr>)}</tbody></table>
              </div>
              <div className="table-footer"><span id="table-status" aria-live="polite">Showing the latest checks</span><div className="pager"><button id="previous-failure" type="button" disabled>Previous</button><button id="next-failure" type="button" disabled>Next</button></div></div>
            </section>
            <noscript><p className="noscript">The default metrics and records are shown above. Enable JavaScript to filter, paginate or export.</p></noscript>
          </section>
          <div className="case-notes">
            <div><p className="eyebrow">How it works</p><h3>One check. One outcome.</h3><p>The first attempt measures first pass yield. The latest attempt decides whether a failed check recovered or remains unresolved. Stage 2 starts only after Stage 1 passes.</p></div>
            <div><p className="eyebrow">What to investigate</p><h3>Start with Line B.</h3><p>Choose Line B and Stage 1 in the last seven days. Power rail failures rise in this scenario. Compare the other lines and review the failure log before deciding where to investigate.</p></div>
            <div><p className="eyebrow">Reproduce the analysis</p><h3>Data and logic</h3><div className="downloads"><a href="/quality/test-attempts.csv" download>Raw attempts CSV</a><a href="/quality/device-stage-outcomes.sql" download>SQL model</a><a href="/quality/power-bi-measures.dax" download>Power BI measures</a></div><p className="disclosure">Public example built with AI assistance and synthetic data.</p></div>
          </div>
        </div>
      </section>

      <section className="section experience" id="experience" aria-labelledby="experience-heading">
        <div className="wrap experience-grid">
          <div><p className="eyebrow">Experience</p><h2 id="experience-heading">Software and<br /> production data</h2><p>I’m pursuing an MCA in Full Stack Development at JAIN (Deemed-to-be University) after completing a B.Com.</p></div>
          <div className="roles">
            <article><div className="role-meta">iTriangle Infotech <span>2025</span></div><h3>Production device test reporting</h3><p>Built a Power BI dashboard for two stages of end of line device testing. Used MySQL and DAX to track pass and fail counts and retest recoveries, with drilldowns to device records and failure reasons.</p></article>
            <article><div className="role-meta">HAEGL Technologies <span>2025 to 2026</span></div><h3>Software Engineer Intern</h3><p>Worked on web portal features, validated REST API responses in Postman, and investigated data issues during integration.</p></article>
            <article><div className="role-meta">AI Variant <span>Nov 2023 to May 2024</span></div><h3>Data Analyst Intern</h3><p>Cleaned data in Excel, queried MySQL, and built Power BI and Tableau visualisations to communicate findings.</p></article>
          </div>
        </div>
      </section>

      <section className="section more-work" aria-labelledby="software-title">
        <div className="wrap">
          <div className="section-heading"><div><p className="eyebrow">Selected projects</p><h2 id="software-title">Software work</h2></div></div>
          <div className="other-projects">
            <article id="entitlementci"><div className="project-symbol symbol-indigo" aria-hidden="true">EC</div><h3>EntitlementCI</h3><p>A full stack project with REST APIs, an event processing worker, and a dashboard that records mismatches between expected and observed access.</p><small>Node.js, Fastify, TypeScript, PostgreSQL, Redis, React</small><div className="actions compact"><Link href="https://entitlementci-review.vercel.app/">Live demo</Link><Link href="https://github.com/chaitanyalogin/entitlementci">Source</Link></div></article>
            <article id="tracecase"><div className="project-symbol symbol-teal" aria-hidden="true">TC</div><h3>TraceCase</h3><p>An investigation workbench for comparing fictional financial cases and documenting the evidence behind a decision.</p><small>Python, Streamlit, synthetic data</small><div className="actions compact"><a href="/tracecase-case-review.html">Case walkthrough</a><Link href="https://github.com/chaitanyalogin/tracecase-aml-workbench">Source</Link></div></article>
          </div>
        </div>
      </section>

      <section className="contact" id="contact" aria-labelledby="contact-title">
        <div className="wrap contact-inner"><div><p className="eyebrow">Contact</p><h2 id="contact-title">Let’s talk about your project.</h2><p>Open to backend development, IoT integration and operations analytics roles.</p></div><div className="actions"><a className="button contact-primary" href={links.email}>Email me</a><Link className="button contact-secondary" href={links.linkedin}>LinkedIn</Link></div></div>
      </section>
    </main>
    <footer className="site-footer"><div className="wrap footer-inner"><span>Chaitanya Kulkarni · Bengaluru, India</span><div><Link href={links.github}>GitHub</Link><Link href={links.linkedin}>LinkedIn</Link><a href="#home">Back to top</a></div></div></footer>
    <Enhancements />
  </>;
}
