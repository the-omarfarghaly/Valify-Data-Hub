# Product Analytics for Identity Verification Platforms: Research for Product Pulse

Written 2026-12-21 for Valify Product Pulse. Prepared for Omar Farghaly, Product Manager.

**How to read this document**

- Every external finding names its source with a link. Figures are as each source states them.
- **(vendor)** marks vendor marketing or a vendor case study: the numbers are self reported and not independently checked.
- **(snippet)** marks a source seen only as a search result, not read in full. Everything else was read.
- **(inferred)** marks my own reading or recommendation, not something a source states.
- Statements about the portal and its data come from the repository (`HANDOVER.md`, `docs/bigquery-kb.md`, `docs/journey/`, `docs/clients-portfolio/`) and the project baseline (`01-project-baseline.md`). No client names or data values from the repository are repeated here.

---

## 1. Executive summary

**What the research says, in five lines**

1. Identity verification teams that improve conversion do it by measuring **each step and each check**, not the overall success rate. The two clearest public cases (Onfido image quality feedback, Veriff mobile fallback) came from finding one weak segment or one failing check and fixing it. ([Onfido](https://medium.com/onfido-tech/helping-people-verify-their-identity-first-time-bc27587907b), [Veriff](https://www.veriff.com/fraud/learn/how-design-can-improve-conversion))
2. **API success is not verification success.** Every mature IDV vendor separates conversion (did the user finish), pass rate (did they pass), and accuracy (was the decision right), and counts both per attempt and per end user. ([Plaid](https://plaid.com/docs/identity-verification/reporting/), [Persona](https://withpersona.com/blog/identity-verification-pass-rate-metrics), [Entrust](https://documentation.identity.entrust.com/getting-started/workflow-studio-analytics/))
3. API platforms win trust by **telling each customer about their own problems first**: per customer baselines on failures, volume and latency, with an alert that names the error codes and impact. ([Stripe health alerts](https://docs.stripe.com/workbench/health), [Twilio Intelligent Alerts](https://twilio.com/docs/messaging/features/intelligent-alerts))
4. Internal analytics gets used when there is **one definition per number, visible trust signals, and a weekly ritual** where owners explain movements in controllable input metrics. Tools alone do not drive adoption. ([Airbnb Minerva](https://medium.com/airbnb-engineering/how-airbnb-achieved-metric-consistency-at-scale-f23cc53dea70), [Amazon WBR](https://commoncog.com/the-amazon-weekly-business-review/))
5. For a usage billed company, **usage contraction per account is the earliest revenue signal**, and it must be read next to the contract. ([Datadog Q4 2022 call](https://www.fool.com/earnings/call-transcripts/2023/02/16/datadog-ddog-q4-2022-earnings-call-transcript/), [Kyle Poyar, TechCrunch](https://techcrunch.com/2021/02/18/why-do-saas-companies-with-usage-based-pricing-grow-faster/))

**Where Product Pulse stands against this**

Product Pulse already covers the hardest groundwork: service level success and volume change (Service health), failure codes and categories (Failures), session drop-off (Journey), and per client risk (Clients). Measured against what comparable teams track, the biggest gaps are:

1. Verdict level pass rates per check (liveness, face match, document decision), not only API success.
2. A confirmed answer to "whose fault is it" for most failures.
3. Latency and time to verify, with targets.
4. Alerts that reach people without opening the site.
5. Contract, package and revenue context next to client health.

The full ranked list of 14 gaps is in section 9.

---

## 2. Method and scope

- **Questions covered:** what product and tech teams at identity verification, KYC, fraud, API and B2B SaaS companies try to answer with analytics; the frameworks they use; how internal analytics gets adopted; success stories with outcomes; what fits a MENA B2B context.
- **Sources:** about 130 findings from engineering blogs, product documentation, standards bodies (NIST, ISO, CEN, Google SRE), regulator and law firm summaries, earnings calls and case studies. Vendor case studies are the main source of outcome numbers in identity verification, so they are marked and should be read as direction, not proof.
- **Portal facts:** taken from the repository and the project baseline, read on 2026-12-21.
- **Limits:** no public source gave Egypt specific pass rate or drop-off benchmarks. Jumio's current dashboard pages could not be opened. Spotify and Slack claims could not be verified and are left out.

---

## 3. Questions product teams answer with analytics

Each table gives the question, the metric used to answer it, and the decision it drives. Grouped by theme.

### 3.1 Service health and reliability

| Question | Metric | Decision it drives | Source |
|---|---|---|---|
| Is any service broken right now? | Error rate, traffic, latency, saturation (the four golden signals) per service | Page on call, roll back | [Google SRE book, ch. 6](https://sre.google/sre-book/monitoring-distributed-systems/) |
| Is the service meeting its promise? | SLI as good events over valid events, against an SLO over a 4 week window | Spend or protect the error budget | [SRE workbook, Implementing SLOs](https://sre.google/workbook/implementing-slos/) |
| How fast are we, for the slowest users? | p50, p95, p99 latency from histogram buckets; failed request latency tracked apart from successful | Fix tail latency first; "a slow error is even worse than a fast error" | [SRE book, ch. 6](https://sre.google/sre-book/monitoring-distributed-systems/) |
| Should we freeze releases? | Error budget burned in 4 weeks; share burned by one incident | Freeze non critical releases; P0 postmortem when one incident uses over 20% | [SRE workbook, error budget policy](https://sre.google/workbook/error-budget-policy/) |
| Which reliability problem costs us most? | Budget burned by cause (bad releases vs database) | Fix the biggest burner first | [SRE workbook, Implementing SLOs](https://sre.google/workbook/implementing-slos/) |

### 3.2 Verification outcome and accuracy

| Question | Metric | Decision it drives | Source |
|---|---|---|---|
| Of users who finished, how many passed? | Pass (success) rate = passed over completed, pending review counted as not passed | Tune flows or thresholds | [Plaid IDV reporting](https://plaid.com/docs/identity-verification/reporting/) |
| Is a high pass rate good or a warning? | True pass, false pass, true fail, false fail, read against population risk | Avoid optimizing pass rate alone; a population with 20% bad actors should pass about 80% | [Persona](https://withpersona.com/blog/identity-verification-pass-rate-metrics) (vendor) |
| Which check fails most? | Pass rate per check (glare, blur, cut off, document class), sorted lowest first, as a time series | Fix the worst check; see the effect of changing required checks | [Persona Verification Analytics](https://help.withpersona.com/articles/4EPdW2jxFFfKNM4jiQUBkn/) |
| How often does liveness reject real people, and admit attacks? | BPCER (genuine rejected) and APCER (attacks accepted), always as a pair | Set liveness thresholds; plan certification | [HyperVerge on ISO 30107-3](https://hyperverge.co/blog/iso-pad-level-3-meaning/) (vendor), [NIST FATE PAD](https://pages.nist.gov/frvt/html/frvt_pad.html) |
| How good is face match at our threshold? | FNMR at a fixed FMR; differences by age, sex, region | Pick the threshold; check demographic fairness | [NIST FRTE 1:1](https://pages.nist.gov/frvt/html/frvt11.html) |
| Are our decisions consistent across document types and countries? | Clear, caution, suspected, rejected rate per document type | Prioritize document support work | [Entrust Workflow Studio Analytics](https://documentation.identity.entrust.com/getting-started/workflow-studio-analytics/) |

### 3.3 Journey and conversion

| Question | Metric | Decision it drives | Source |
|---|---|---|---|
| Where do users drop off? | Step funnel: created, started, each step, finished, expired or abandoned | Redesign the weakest step | [Entrust](https://documentation.identity.entrust.com/getting-started/workflow-studio-analytics/), [Persona Inquiry Analytics](https://help.withpersona.com/articles/6wdZdwn9m4T8eY7EfqWRmB/) |
| Did users start and finish, whatever the outcome? | Conversion = completed over started (pass or fail) | Separate UX problems from decision problems | [Plaid](https://plaid.com/docs/identity-verification/reporting/) |
| Are retries hiding the real rate? | Per attempt vs per user rates; first attempt success | Report both; a user who passes on the third try is a success per user and a 33% rate per attempt | [Entrust](https://documentation.identity.entrust.com/getting-started/workflow-studio-analytics/), [Adyen gross vs net](https://www.adyen.com/en_GB/knowledge-hub/payment-acceptance-rate) (vendor) |
| Are users struggling with capture? | Recapture count, rejection reasons, capture time, attempts per document or selfie | Add capture guidance or auto capture | [Transmit Security](https://developer.transmitsecurity.com/guides/verify/analytics.md), [Microblink](https://microblink.com/?p=41664) (vendor) |
| Is a drop limited to one platform, document or release? | Funnel cut by OS, device, SDK version, document type, flow version | Roll back a release; fix one platform | [Microblink](https://microblink.com/?p=41664) (vendor), [Firebase release monitoring](https://firebase.blog/posts/2024/02/introducing-release-monitoring-dashboard) |
| Did our last flow change help? | Funnel before vs after, filtered by workflow or template version | Keep or revert the change | [Entrust](https://documentation.identity.entrust.com/getting-started/workflow-studio-analytics/), [Mintos and Veriff](https://www.casestudies.com/company/veriff/case-study/global-p2p-loan-marketplace-mintos-chooses-veriff) (vendor) |
| How long does verification take? | Median and p95 time to finish; active time only | Set expectations with clients; find slow steps | [Persona](https://help.withpersona.com/articles/6wdZdwn9m4T8eY7EfqWRmB/), [Adyen KYC Insights](https://docs.adyen.com/issuing/kyc-insights) |

### 3.4 Failure attribution

| Question | Metric | Decision it drives | Source |
|---|---|---|---|
| Is the failure ours, a provider's, or the caller's? | Error class split: caller input (4xx), external dependency (424), own server (5xx) | Route to the right team; decide whether it counts against our SLO | [Stripe errors](https://docs.stripe.com/api/errors) |
| What does one mixed code cost us? | Share of failures where the code does not tell the cause | Split the code; Twilio's code 30007 needs manual triage because two causes share it | [Twilio 30007](https://www.twilio.com/docs/api/errors/30007) |
| Is a dependency outage ours to own? | Failure rate per service during a provider outage | Reduce single provider dependence; Cloudflare took ownership of a provider caused outage | [Cloudflare, June 2025](https://blog.cloudflare.com/cloudflare-service-outage-june-12-2025/) |
| How fast do we detect and recover? | MTTD, MTTA, MTTR (agree which "R") | Improve alerting vs diagnosis vs repair | [Atlassian incident metrics](https://www.atlassian.com/incident-management/kpis/common-metrics) |

### 3.5 Client health, usage and revenue

| Question | Metric | Decision it drives | Source |
|---|---|---|---|
| Which accounts are at risk? | Account level health: usage trend, adoption breadth, support load, sentiment, weighted into bands | Proactive outreach by client success | [Gainsight](https://www.gainsight.com/guides/customer-health-scores/) (vendor), [Mixpanel account analytics](https://mixpanel.com/blog/mixpanel-account-analytics-b2b/) (vendor) |
| Is usage contracting, and is it broad or one account? | Usage growth by month, spend tier, vertical, geography, product | Distinguish market slowdown from single client churn | [Datadog Q4 2022](https://www.fool.com/earnings/call-transcripts/2023/02/16/datadog-ddog-q4-2022-earnings-call-transcript/) |
| Are we growing within accounts? | Net revenue retention, gross retention, share of customers on 2, 4, 8+ products | Cross sell; package design | [Datadog Q4 2025](https://www.fool.com/earnings/call-transcripts/2026/02/10/datadog-ddog-q4-2025-earnings-transcript/) |
| Which clients drive most of the business? | Top accounts by volume and revenue; concentration | Protect the top accounts first | [Moesif API metrics](https://moesif.com/blog/technical/api-metrics/API-Metrics-That-Every-Platform-Team-Should-be-Tracking) (vendor) |
| Is the client's integration healthy? | Per account alerts on request failures, volume and latency changes | Contact the client before they notice | [Stripe health alerts](https://docs.stripe.com/workbench/health) |

### 3.6 Integration and adoption

| Question | Metric | Decision it drives | Source |
|---|---|---|---|
| How fast does a new client get value? | Time to first call, time to first successful call, production launch within N days | Improve docs, sandbox and onboarding | [Postman TTFC](https://blog.postman.com/the-most-important-api-metric-is-time-to-first-call/) (vendor), [Twilio onboarding](https://www.twilio.com/en-us/blog/developers/redesigning-twilio-onboarding-experience-whats-new) (vendor) |
| Who is still on old versions? | Calls per client on each API and SDK version; deprecated calls with a deadline | Plan deprecations; contact clients early | [Shopify API health](https://shopify.dev/docs/api/usage/versioning/api-health), [Moesif](https://moesif.com/blog/technical/api-metrics/API-Metrics-That-Every-Platform-Team-Should-be-Tracking) (vendor) |
| Did the new SDK release hurt anyone? | Version uptake and error rate of the latest release vs the previous two | Halt or roll back a release | [Firebase release monitoring](https://firebase.blog/posts/2024/02/introducing-release-monitoring-dashboard) |
| Is the client calling efficiently? | API calls per business transaction | Spot integration mistakes and missing endpoints | [Moesif](https://moesif.com/blog/technical/api-metrics/API-Metrics-That-Every-Platform-Team-Should-be-Tracking) (vendor) |

### 3.7 Model health and fraud

| Question | Metric | Decision it drives | Source |
|---|---|---|---|
| Has the input or score distribution shifted? | Weekly PSI on scores and CSI on features; bands under 0.1, 0.1 to 0.2, over 0.2 | Investigate, reset baseline, or retrain | [SentiLink](https://www.sentilink.com/resources/blog/something-went-bump-in-the-data) (vendor) |
| Is a shift an attack or a new client? | Score drift read together with feature drift; segment heatmaps | A bot attack showed as PSI about 0.15 plus odd feature spikes | [SentiLink](https://www.sentilink.com/resources/blog/something-went-bump-in-the-data) (vendor), [Arize](https://arize.com/blog/best-practices-in-ml-observability-for-monitoring-mitigating-and-preventing-fraud) (vendor) |
| Which attack types are rising? | Attack trends: deepfake, injection, document forgery; fraud rate by country | Prioritize model work and certifications (CEN/TS 18099 for injection) | [Incode Fraud Analytics](https://incode.com/platform/fraud-analytics/) (vendor), [Persona on CEN/TS 18099](https://withpersona.com/blog/what-is-cen-ts-18099-a-guide-to-the-injection-attack-detection-standard) (vendor) |
| Are the same people verifying many times? | Linked records, duplicate identities, fraud rings | Block repeat fraud | [Incode](https://incode.com/platform/fraud-analytics/) (vendor), [Persona Data Explorer](https://withpersona.com/blog/introducing-data-explorer) (vendor) |

### 3.8 Review operations

| Question | Metric | Decision it drives | Source |
|---|---|---|---|
| How much work goes to people? | Auto decision rate vs manual review rate; time in review | Automate more cases safely | [Persona](https://help.withpersona.com/articles/6wdZdwn9m4T8eY7EfqWRmB/), [Grasshopper and Alloy](https://uk.alloy.com/case-studies/grasshopper-bank) (vendor) |
| How productive and accurate is review? | Decisions per reviewer, approval rate after review, overturn rate | Staffing; a high overturn rate signals false rejects upstream (inferred) | [Persona Data Explorer](https://withpersona.com/blog/introducing-data-explorer) (vendor) |

### 3.9 Data trust

| Question | Metric | Decision it drives | Source |
|---|---|---|---|
| Is this number fresh and complete? | Last update time, volume vs expected, null and unknown counts | Show or hide a period; warn the reader | [Lyft Amundsen](https://eng.lyft.com/amundsen-lyfts-data-discovery-metadata-engine-62d27254fbb9), [LinkedIn Data Health Monitor](https://engineering.linkedin.com/blog/2022/towards-data-quality-management-at-linkedin) |
| Is a surprising number real? | Twyman's law: check numerator and denominator separately, check segments | Verify before acting | [Microsoft ExP pitfalls (summary)](https://blog.acolyer.org/2017/09/25/a-dirty-dozen-twelve-common-metric-interpretation-pitfalls-in-online-controlled-experiments/) |

---

## 4. Frameworks and how they fit Valify

| Framework | What it is | Fit for Valify (inferred) |
|---|---|---|
| **North Star and input metrics** | One metric that reflects customer value, driven by a few input metrics teams can move. ([Amplitude](https://amplitude.com/books/north-star/about-north-star-framework)) | Candidate North Star: **verified end users per week** (sessions that end in a pass, production). Inputs: session pass rate, start to finish conversion, p95 time to verify, active clients, services per client. Proposal for discussion, not a source claim. |
| **Metric trees** | Inputs roll up to the North Star with exact formulas, each with a named owner, so a top level move points to its branch. ([Mixpanel](https://mixpanel.com/blog/metric-tree/)) | Verified users = sessions started x conversion x pass rate. Each factor maps to an existing page (Journey, Service health, Clients). |
| **Amazon input metrics** | Debate controllable inputs, not outputs; refine the input until moving it moves the output. ([Holistics on Working Backwards](https://blog.holistics.io/blog/how-amazon-uses-input-metrics/)) | "Success rate" is an output; inputs are per check pass rate, capture retries, latency, error code coverage. |
| **HEART with Goals, Signals, Metrics** | Happiness, Engagement, Adoption, Retention, Task success; use ratios, not totals. ([Google, CHI 2010](https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/36299.pdf)) | Task success is the core for end users (pass, time, retries). Adoption and Retention apply at client level. Also a good frame to measure Product Pulse's own use. |
| **AARRR (pirate metrics)** | Acquisition, Activation, Retention, Referral, Revenue. ([Dave McClure talk, archived](https://webarchive.library.unt.edu/dentonfracking/20141206040342/http://igniteshow.com/videos/startup-metrics-pirates-aarrr)) (snippet) | Read at account level for B2B: client signed, first production call (activation), still calling after 90 days (retention), more services (expansion), revenue. |
| **Golden signals, RED, USE** | RED (rate, errors, duration) per service for the user view; USE for machines. ([Grafana, RED method](https://grafana.com/blog/the-red-method-how-to-instrument-your-services/)) | Service health shows rate and errors today; duration is missing. |
| **SLOs and error budgets** | Targets per service, budgets in failed requests, burn rate alerts. ([SRE workbook](https://sre.google/workbook/alerting-on-slos/)) | Fits enterprise clients who ask for SLA reporting. Home Depot used tiers by service criticality and counted only server errors against the SLO. ([SRE workbook case studies](https://sre.google/workbook/slo-engineering-case-studies/)) |
| **Funnel and cohort analysis** | Step conversion; groups compared over time. | Journey is the funnel. Cohorts by client go live month and by release are missing. |
| **Gross vs net, attempt vs session** | Count every attempt, or only the final outcome; define the denominator. ([Adyen](https://www.adyen.com/en_GB/knowledge-hub/payment-acceptance-rate) (vendor), [Checkout.com](https://www.checkout.com/docs/business-operations/monitor-payment-performance/authorization-analytics)) | Product Pulse counts per call on Service health and per session on Journey. The Definitions page can state both explicitly. |
| **Account health (DEAR)** | Deployment, Engagement, Adoption, ROI, plus support and sentiment; weights reviewed against churn. ([Gainsight](https://www.gainsight.com/blog/how-gainsight-redesigned-the-customer-health-score-for-one-of-its-product/)) (vendor) | Clients page uses volume and quality signals. Contract usage and package end would add the ROI and renewal side. |

---

## 5. How analytics gets adopted and drives decisions

### 5.1 One definition per number

- Airbnb built Minerva after teams reported different numbers for simple questions and "there was no easy way to know which number was correct". Its COVID dashboard, built on existing metrics, shipped in a few days and reached 1,500 distinct viewers. ([Airbnb](https://medium.com/airbnb-engineering/how-airbnb-achieved-metric-consistency-at-scale-f23cc53dea70))
- Uber found one metric showing 6.53M in one tool and 6.20M in another for the same city and period, and popular metrics copied 10 to 100 times. ([Uber uMetric](https://www.uber.com/blog/umetric/))
- LinkedIn's unified metrics platform became the single source of truth for business metrics, feeding experiments and reporting. ([LinkedIn UMP](https://engineering.linkedin.com/teams/data/analytics-platform-apps/analytics-platforms/ump))
- Netflix links every dashboard metric back to its definition. ([Netflix DataJunction](https://netflixtechblog.medium.com/datajunction-as-netflixs-answer-to-the-missing-piece-of-the-modern-data-stack-92af926b40a5))
- Shopify stores "vetted data points" (question, answer, code) so a figure gives the same answer years later. ([Shopify](https://shopify.engineering/shopifys-data-science-engineering-foundations))

**For Product Pulse (inferred):** the Definitions page is the right place, and it covers only Clients today. Each number on each page could link to its definition.

### 5.2 Show trust signals on the page

- 74% of data teams say business users find data issues first "all or most of the time". ([Monte Carlo survey, 2023](https://www.businesswire.com/news/home/20230502005377/en/Data-Downtime-Nearly-Doubled-Year-Over-Year-Monte-Carlo-Survey-Says)) (vendor)
- Lyft's Amundsen shows owner, last update, record count trend and null counts; discovery time fell to 5% of the earlier baseline. ([Lyft](https://eng.lyft.com/amundsen-lyfts-data-discovery-metadata-engine-62d27254fbb9))
- LinkedIn checks arrival, freshness, volume and schema from metadata only; over 98% of its alerts are real. ([LinkedIn](https://engineering.linkedin.com/blog/2022/towards-data-quality-management-at-linkedin))
- Observable recommends hiding incomplete periods, such as a partial month. ([Observable](https://old.observablehq.com/blog/five-strategies-fight-dashboard-rot))

### 5.3 A weekly ritual with owners

- Amazon's Weekly Business Review covers 400 to 500 metrics in 60 minutes. It runs on exceptions: owners say "nothing to see here" or "I don't know", and problem solving goes offline. ([Commoncog](https://commoncog.com/the-amazon-weekly-business-review/))
- Standard charts build intuition: the "6-12" chart shows 6 weeks next to 12 months, with prior year faded. ([Commoncog](https://commoncog.com/the-amazon-weekly-business-review/))
- Home Depot sent weekly SLO reports to leadership and put SLOs in manager goals; coverage went from about 50 to 800 services in under a year. ([SRE workbook](https://sre.google/workbook/slo-engineering-case-studies/))
- Stripe has a randomly picked executive present incidents in reviews. ([Stripe Sessions 2024](https://stripe.com/en-hk/sessions/2024/building-a-culture-of-system-reliability)) (vendor)

**For Product Pulse (inferred):** a 20 minute weekly review per team, driven from Pulse, with one owner per service and per page.

### 5.4 Alerts that are worth acting on

- "Every page should be actionable"; people can react urgently only a few times a day. ([SRE book](https://sre.google/sre-book/monitoring-distributed-systems/))
- Multi window burn rate alerts: page when 2% of a monthly budget burns in 1 hour, ticket when 10% burns in 3 days. ([SRE workbook](https://sre.google/workbook/alerting-on-slos/))
- Uber holds a failure at warning for a "sustain period" before it becomes a failure, and suppresses alerts that follow from one cause. ([Uber UDQ](https://www.uber.com/ie/en/blog/operational-excellence-data-quality/))
- Twilio sets thresholds per sub account from its own history, checks every 5 minutes, scores impact from 0 to 1, and waits 1 hour before repeating. ([Twilio](https://twilio.com/docs/messaging/features/intelligent-alerts))
- LinkedIn ThirdEye pairs each anomaly with a heatmap of which segment moved; one earlier diagnosis took several weeks without it. ([LinkedIn ThirdEye](https://engineering.linkedin.com/blog/2019/01/introducing-thirdeye--linkedins-business-wide-monitoring-platfor))

### 5.5 Fight dashboard rot

- Track page usage and remove views nobody opens; one practitioner flags visuals with no access in 60 to 90 days and warns owners a week before removal. ([Sarah's newsletter](https://sarahsnewsletter.substack.com/p/the-thrill-of-deprecating-dashboards))
- 63% of teams change dashboards or run new analysis every month. ([Databox](https://databox.com/dashboard-graveyard)) (vendor)
- Decide the user and task before building. ([Observable](https://old.observablehq.com/blog/five-strategies-fight-dashboard-rot))

**For Product Pulse:** the baseline found no usage analytics in the app, so there is no evidence yet of who uses which page.

---

## 6. Success stories

### 6.1 Summary table

| Company | What they tracked | How they used it | Outcome | Source |
|---|---|---|---|---|
| Onfido (IDV vendor) | Checks failing on image quality (blur, glare, cut off) | Detected issues before submission; made "retake photo" the main button; A/B tested | Image quality failures down 16%; successful verifications up 2% | [Onfido Tech](https://medium.com/onfido-tech/helping-people-verify-their-identity-first-time-bc27587907b) (vendor) |
| Veriff (IDV vendor) | Conversion by device: desktop up to 30% lower than mobile | Let desktop users move the session to their phone by SMS or QR | Overall conversion up almost 5% | [Veriff](https://www.veriff.com/fraud/learn/how-design-can-improve-conversion) (vendor) |
| Mintos with Veriff | Conversion after a new flow launch | Spotted a drop to 57% right after launch; fixed jointly | Recovered to over 90% | [Case study](https://www.casestudies.com/company/veriff/case-study/global-p2p-loan-marketplace-mintos-chooses-veriff) (vendor) |
| Grasshopper Bank with Alloy | Manual review share of applications | About 150 decisioning changes in a year | Manual review from up to 20% to 8.5%; 800+ accounts a month with no new hires | [Alloy](https://uk.alloy.com/case-studies/grasshopper-bank) (vendor) |
| Davivienda with Incode | False rejections and fraud rate | Replaced and tuned verification | False rejections 12% to 5%; fraud 0.5% to 0.1% | [Incode](https://incode.com/?p=73554) (vendor) |
| Trulioo | Match (verification) rate per market | Tuned data source matching per market | Up to 12% more verified across 6 markets for one client | [Trulioo](https://www.trulioo.com/company/newsroom/press-releases/trulioo-achieves-best-in-class-match-rate-on-anniversary-of-identity-platform-launch) (vendor) |
| Stripe | Per account request failures, volume and latency | Real time health alerts with error codes and impact | Product feature; outcomes not published | [Stripe docs](https://docs.stripe.com/workbench/health) |
| Stripe | Authorization rate, fraud, cost, conversion per intervention | Experiments on retries, 3DS, routing | Acceptance up 3.8% on average with Authorization Boost; Radar fraud down 32% with under 0.05% of good payments blocked | [Stripe guide](https://stripe.com/en-jp/guides/optimizing-payments-at-scale) (vendor) |
| Plaid | Link conversion with an exact denominator; errors by type and institution | Segment by institution, device, product; benchmark across customers | Returning users convert 11% higher; pre loading cut load time up to 5x | [Plaid docs](https://plaid.com/docs/link/measuring-conversion), [Plaid blog](https://plaid.com/blog/ten-years-plaid-link/) (vendor) |
| Twilio | First message activation; production launch within 7 days | Redesigned onboarding around those two metrics | +62% activation; +33% production launches in 7 days | [Twilio](https://www.twilio.com/en-us/blog/developers/redesigning-twilio-onboarding-experience-whats-new) (vendor) |
| Twilio | Error code spikes per sub account and network | Dynamic per account thresholds and impact scores | Product feature; outcomes not published | [Twilio docs](https://twilio.com/docs/messaging/features/intelligent-alerts) |
| Airbnb | Conflicting metric definitions | One metric layer (Minerva) | 12,000+ metrics defined once; COVID dashboard shipped in days, 1,500 viewers, led to product changes | [Airbnb](https://medium.com/airbnb-engineering/how-airbnb-achieved-metric-consistency-at-scale-f23cc53dea70) |
| LinkedIn | Dataset freshness, volume, schema | Metadata only health checks with subscriptions | Over 98% of alerts real; about 30 minute alert latency | [LinkedIn](https://engineering.linkedin.com/blog/2022/towards-data-quality-management-at-linkedin) |
| Uber | Data quality on critical datasets | Tiered tests with sustain periods and incident annotations | Detects about 90% of data quality incidents | [Uber](https://www.uber.com/ie/en/blog/operational-excellence-data-quality/) |
| Amazon | Selection input metric, refined four times | Changed the input until moving it moved sales | "In stock and ready for two day shipping" replaced "number of pages", which had been gamed | [Holistics](https://blog.holistics.io/blog/how-amazon-uses-input-metrics/) |
| Datadog | Usage by spend tier, vertical, geography, product | Read contraction early and explained it on the earnings call | Separated cost optimization by large customers from churn; NRR stayed above 130% | [Datadog Q4 2022](https://www.fool.com/earnings/call-transcripts/2023/02/16/datadog-ddog-q4-2022-earnings-call-transcript/) |
| Aqua Security with Gainsight | License use, tickets, engagement, sentiment | Weighted risk model | 95% accuracy on at risk accounts; forecast error 40% to under 5% | [Gainsight](https://www.gainsight.com/customer/aqua-security-predicts-churn-with-95-accuracy-thanks-to-staircase-ai/) (vendor) |

### 6.2 Short stories worth retelling

**Onfido: one failing check, fixed before it fails.** The team saw that many checks failed on image quality. They built detection for blur, glare and cut off MRZ, made "retake photo" the main action when an issue was found, ran two rounds of user testing with 10 people each, then an A/B test. Image quality failures fell 16% and successful verifications rose 2%. The lesson is to measure failure reasons per check, then act inside the capture step. ([Onfido Tech](https://medium.com/onfido-tech/helping-people-verify-their-identity-first-time-bc27587907b))

**Veriff: one weak segment.** Desktop sessions converted up to 30% worse than mobile, because desktop cameras are worse. A "continue on your phone" fallback lifted overall conversion by almost 5%. The lesson is to cut the funnel by device and channel. ([Veriff](https://www.veriff.com/fraud/learn/how-design-can-improve-conversion))

**Mintos: watch the week after a change.** Conversion fell to 57% after a new flow went live, was caught quickly and recovered to over 90%. The lesson is before and after comparisons by flow version, with alerts. ([case study](https://www.casestudies.com/company/veriff/case-study/global-p2p-loan-marketplace-mintos-chooses-veriff))

**Stripe and Twilio: tell the customer first.** Both platforms watch each customer's own baseline and alert on failures, volume and latency, with the error codes and impact. For a B2B API company this turns monitoring into account management. ([Stripe](https://docs.stripe.com/workbench/health), [Twilio](https://twilio.com/docs/messaging/features/intelligent-alerts))

**Amazon: refine the input metric until it works.** The first selection metric (number of product pages) was gamed. Four versions later, "share of page views where the item is in stock and ships in two days" moved sales. The lesson for Product Pulse: "success rate" is an output; choose inputs teams can move, and check that moving them moves the output. ([Holistics](https://blog.holistics.io/blog/how-amazon-uses-input-metrics/))

### 6.3 How they get the most out of analytics

Patterns across the stories (inferred synthesis):

1. **They measure at the level where a fix happens:** per check, per step, per segment, per release. Totals are for reporting; segments are for decisions.
2. **They define denominators explicitly:** per attempt vs per user, gross vs net, completed vs started.
3. **They compare against a baseline, not a target alone:** the same client's history, the previous release, the previous period.
4. **They attach a next step to every signal:** an alert names the codes and impact; a health score comes with a suggested action ([Pendo](https://www.pendo.io/pendo-blog/pendo-on-pendo-how-we-use-pendo-predict-to-scale-success-and-revenue)).
5. **They review on a fixed rhythm with named owners.**
6. **They check data before acting:** surprising numbers are verified first.

---

## 7. MENA and Egypt context

| Factor | What the source says | What it means for Product Pulse (inferred) |
|---|---|---|
| CBE eKYC framework (circular 23 Aug 2026) | Digital financial identity platform linked to the Civil Status Authority; must support liveness and national ID reading, one unique identity per customer, negative list screening, records kept in Egypt, 24/7 monitoring; agents handle cases the system cannot process automatically. ([Baker McKenzie](https://www.bakermckenzie.com/en/insight/publications/2026/09/egypt-new-digital-financial-identity-system-rules-for-ekyc), [Biometric Update](https://www.biometricupdate.com/202608/egypt-approves-banking-sector-ekyc-legal-framework-in-financial-inclusion-push)) | Bank clients will ask for uptime, monitoring and manual fallback evidence. SLO reporting, duplicate identity signals and the share of cases needing manual handling become client facing questions. |
| FRA decrees 139 to 141 (July 2023) | Digital identification for non bank fintech must combine knowledge, possession and biometric factors. ([Digital Watch](https://dig.watch/updates/egypt-institutes-new-digital-id-checks-on-certain-fintech-transactions)) | Liveness and face match pass rates matter to non bank clients' compliance, not only their conversion. |
| KSA and UAE | SAMA requires Nafath biometric authentication for remote account opening ([SAMA](https://rulebook.sama.gov.sa/en/node/2883)); in the UAE, Emirates ID must be verified through e-KYC channels, not by visual check alone ([NameScan](https://namescan.io/insights/uae-pass-and-the-icp-validation-gateway-how-digital-identity-verification-works-for-cbuae-regulated-entities)) (vendor) | Gulf expansion adds country and document dimensions to every view. |
| Fraud trend | Identity fraud rose 643% in the Middle East and 393% in Africa (2024); deepfakes were 7% of attempts globally. ([OCCRP, citing Sumsub](https://occrp.org/en/news/identity-fraud-in-africa-rises-sharply-deepfakes-lead)) (vendor data) | Attack trend visibility (injection, deepfake, manipulated documents) is likely to be asked for by clients. |
| Market growth | Egypt mobile wallet users from 30.4M (2022) to 60M (2025) ([Business Today Egypt](https://www.businesstodayegypt.com/amp/4/7346/Egypt-mobile-wallet-transactions-hit-EGP-4T-as-user-base)); 24M+ InstaPay users by Sep 2026 ([Ahram Online](https://english.ahram.org.eg/News/581997.aspx)) | Volume is growing fast; capacity and latency views gain value as load grows. |
| Egyptian documents | Egyptian NID has no Latin script and mixes numeral direction; the personal number encodes birth date and gender, allowing cross checks; documents are "not among the most protected". ([Regula](https://regulaforensics.com/blog/egyptian-id-processing/)) (vendor) | Field level consistency failures and old vs new document versions are natural breakdowns. |
| B2B shape | Few large clients concentrate volume; contracts in USD and EGP (repository: contract dataset). | Per client views must weight by importance, which Clients already does. Revenue views need FX handling, which the contract views already provide. |

---

## 8. What applies to Valify

How current pages compare with the practices above (inferred unless a file is named):

| Practice | Product Pulse today | Gap |
|---|---|---|
| Service level error rate and volume change | Service health, with 2 point rule (`config/thresholds.ts`) | Latency missing; "success" is API success, not verdict |
| Failure reasons and ownership | Failures page with proposed categories (`config/error-categories.ts`) | Majority of failures carry no error code; category model not signed off; Cause column "Coming soon" |
| Step funnel and drop-off | Journey, per bundle session, SDK screens for SDK clients | No attempt number or end reason in the data; no web SDK telemetry; no release comparison |
| Per check pass rates | Not shown | Verdicts sit in `meta_data` and `ml_errors` JSON, above the 5 GiB scan cap |
| Per client health | Clients Portfolio and Profile with volume and quality signals | No contract, package, renewal or revenue context; no alerts |
| One definition per number | Definitions covers Clients only | Service health and Failures definitions live in footnotes |
| Trust signals | Journey shows snapshot age | No freshness or unknown share shown site wide |
| Weekly ritual and owners | Not defined; Pulse page not started | No front door, no owners per metric |
| Alerts | None | Weekly cron pattern exists (`vercel.json`) |
| Usage of the portal itself | Not measured | No page analytics |

---

## 9. What the portal still can't show us

Ranked by Impact against effort. **Effort:** S (days, no new data), M (one to three weeks, existing data or one new summary table), L (needs Engineering or ML logging changes). **Data:** "checked" means confirmed in `docs/bigquery-kb.md`; "inferred" means likely but not confirmed.

### 9.1 Ranked list

| Rank | Gap | Question it answers | Who uses it | Data it needs, and is it in BigQuery | Effort | Impact |
|---|---|---|---|---|---|---|
| 1 | **Verdict pass rates per check** | Of verifications that ran, how many passed liveness, face match and document decision, and which check is failing? | ML team, Product, client success | Liveness verdict, face match fields and document decision in `public_transaction.meta_data` and `ml_errors` (checked). A scan exceeds the 5 GiB cap, so a weekly summary table is needed, which needs write access (checked) | M to L | A real pass rate drop on a large client is invisible today. Every IDV vendor reviewed treats per check pass rate as a core metric (Persona, Entrust) |
| 2 | **Confirmed failure ownership** | Is this failure ours, a provider's, the client's integration or the end user's capture? | On call engineers, Product, client success | `error_codes` and `ml_errors` exist (checked); most failures have no error code, so coverage needs a logging change by Engineering (checked) | S for the Cause column after sign off; L for code coverage | Unlocks the core question of Service health and lets each team own its share, as Stripe's error classes do |
| 3 | **Latency and time to verify** | How fast is each service and each journey for the slowest users, and are we within target? | Engineering, Product, client success for SLA talks | `last_updated` minus `time` is a candidate, not validated (checked); liveness `time_taken_ms` partly logged (checked); a reliable server side duration may need logging (inferred) | M, or L if new logging | Latency is one of the four golden signals and absent today. Bank clients under the 2026 CBE rules will ask for monitoring evidence |
| 4 | **Alerts per service and per client** | What broke since yesterday, for whom, and how bad is it, without opening the site? | On call, account managers, Product | Existing page queries and signal rules (checked); a scheduler and Slack or email channel (inferred) | M | Moves the portal from looked at to acted on. Stripe and Twilio both alert each customer on its own baseline |
| 5 | **Contract and revenue next to client health** | Is a falling client near the end of its package or contract, over its allowance, or missing a contract? What revenue is at risk? | Sales, client success, leadership, Product | `contract_management_reporting_views` (contract usage, MRR, alerts) exists and is unused (checked); needs finance agreement on access (inferred) | M | Turns quality and volume signals into revenue priorities; usage contraction is the earliest revenue signal for usage billed companies (Datadog) |
| 6 | **Session level and first attempt success** | How many end users pass on the first try, how many retry, and how many give up after failing? | Product, ML team, client success | `bundle_session_id` links calls to sessions (checked); no attempt number or session link between retries (checked) | M | Per call rates hide retries; vendors report both levels (Entrust, Plaid, Adyen) |
| 7 | **Release and version impact** | Did a new SDK, service or API version change pass rate, failures or drop-off, and for whom? | Engineering, ML team, Product | `service_version` and `api_version` on transactions, `sdk_version`, OS and device on SDK logs (checked) | M | Release monitoring catches regressions in days, as in the Mintos case; the KB already records an unexplained pass rate drop after a date |
| 8 | **Segment breakdowns: device, OS, document type and version** | Is a problem limited to one platform, phone model, document type or old vs new document? | Product, ML team, mobile team | Device, OS and SDK fields in `public_sdkeventlog` (checked, SDK clients only); document type labels never populated (checked); document version needs logging (inferred) | M, L for document type | Weak segments drove the clearest public wins (Veriff desktop, Onfido capture) |
| 9 | **Model health and drift** | Are confidence and similarity scores shifting, and how close are decisions to the threshold? | ML team | Confidence and similarity fields in `meta_data` (checked); liveness ML confidence rarely logged (checked) | L | Drift caught early separates attacks from population change (SentiLink); supports PAD and face match tuning |
| 10 | **Fraud and attack signals** | Are manipulation, injection or duplicate identity attempts rising, and where? | ML team, Product, leadership | Digital manipulation flags exist in some OCR metadata but are not documented (checked); duplicate identity needs 1 to many matching output (inferred) | L | Middle East identity fraud grew sharply (Sumsub data); the CBE framework requires one unique identity per customer |
| 11 | **New client integration health** | How long from first stage call to first production call, and which clients struggle with integration errors or old API versions? | Client success, solutions, Product | Stage and production environments, `api_version`, client caused error categories (checked); first seen dates derivable (inferred) | S to M | Time to first value predicts retention (Twilio, Postman); a slow go live is lost revenue |
| 12 | **Manual review and audit outcomes** | How many transactions are audited, and how often does a reviewer overturn the machine? | ML team, operations, Product | `auditor_email` and `auditor_note` inside `meta_data` (checked) | M | Overturn rate is the cheapest field proxy for false rejects (inferred) |
| 13 | **Data freshness and unknown share on every page** | Can I trust this number: when was it last updated, and how much is unknown or unmapped? | Everyone | `datastream_metadata` and `refresh_runs` (checked); unknown shares already computed on Failures (checked) | S | Trust signals are the cheapest adoption lever (Amundsen, LinkedIn) |
| 14 | **Portal usage** | Who uses which page, how often, and which pages nobody opens? | Product Manager | No telemetry in the app (checked by the baseline) | S | Without it, prioritizing the next module rests on opinion; also measures the portal's own success targets |

**Not ranked, worth noting:** web journeys and API only clients have no on screen telemetry (checked: no web SDK), so their drop-off can be inferred only from API calls. This needs a web SDK event log and is an Engineering decision (L).

### 9.2 Suggested order of work (inferred)

1. **This month, small effort:** sign off categories and ship the Cause column (2); freshness and unknown share on every page (13); page usage tracking (14); new client integration view from existing data (11).
2. **Next, one summary table unlocks several:** with write access for a weekly summary table, build verdict pass rates (1), session level success (6) and release impact (7) from the same table.
3. **Then the operating layer:** alerts on the reviewed thresholds (4) and contract context on Client Profile (5), with Pulse as the front door that links every signal to its page.
4. **With Engineering and ML:** error code coverage (2), latency logging (3), document type and version (8), model and fraud signals (9, 10), review outcomes (12).

### 9.3 Proposed Pulse layout, using this research (inferred)

- **Top line:** verified end users this week vs last (proposed North Star), with session pass rate, conversion and p95 time to verify as inputs.
- **What changed:** services that got worse, clients at risk, Journey rows that got worse, new failure spikes, each linking to its page.
- **Trust strip:** data freshness and unknown share.
- **Owner per row**, to support a weekly review.

---

## 10. Sources

Grouped by theme. All read unless marked (snippet).

**Identity verification metrics and dashboards:** [Persona pass rate](https://withpersona.com/blog/identity-verification-pass-rate-metrics) · [Persona Inquiry Analytics](https://help.withpersona.com/articles/6wdZdwn9m4T8eY7EfqWRmB/) · [Persona Verification Analytics](https://help.withpersona.com/articles/4EPdW2jxFFfKNM4jiQUBkn/) · [Persona Data Explorer](https://withpersona.com/blog/introducing-data-explorer) · [Entrust Workflow Studio Analytics](https://documentation.identity.entrust.com/getting-started/workflow-studio-analytics/) · [Plaid IDV reporting](https://plaid.com/docs/identity-verification/reporting/) · [Transmit Security analytics](https://developer.transmitsecurity.com/guides/verify/analytics.md) · [Microblink](https://microblink.com/?p=41664) · [Sumsub dashboard analytics](https://docs.sumsub.com/docs/dashboard-analytics) · [Incode Fraud Analytics](https://incode.com/platform/fraud-analytics/) · [Adyen KYC Insights](https://docs.adyen.com/issuing/kyc-insights) · [Shufti dashboard](https://shuftipro.com/help-center/back-office/dashboard/) · [Didit benchmarks](https://didit.me/blog/benchmarking-identity-verification-conversion-rates-drop-offs/)

**Standards and model metrics:** [NIST FATE PAD](https://pages.nist.gov/frvt/html/frvt_pad.html) · [NIST FRTE 1:1](https://pages.nist.gov/frvt/html/frvt11.html) · [HyperVerge on ISO 30107-3](https://hyperverge.co/blog/iso-pad-level-3-meaning/) · [Persona on CEN/TS 18099](https://withpersona.com/blog/what-is-cen-ts-18099-a-guide-to-the-injection-attack-detection-standard) · [SentiLink drift](https://www.sentilink.com/resources/blog/something-went-bump-in-the-data) · [Arize fraud monitoring](https://arize.com/blog/best-practices-in-ml-observability-for-monitoring-mitigating-and-preventing-fraud)

**Industry benchmarks:** [Signicat Battle to Onboard 2022](https://www.signicat.com/the-battle-to-onboard-2022/abandonment-to-financial-service-onboarding-over-the-years) · [The Paypers on Signicat](https://thepaypers.com/fraud-and-fincrime/news/signicat-research-shows-record-number-of-europeans-abandoning-financial-applications-during-onboarding) · [Fenergo 2024](https://www.fenergo.com/newsroom/share-of-banks-losing-clients-to-poor-kyc-practices-surges-to-record-high) · [Fenergo 2025](https://fintech.global/2025/10/08/70-of-banks-lose-clients-due-to-slow-onboarding/) · [Socure conversion](https://www.socure.com/blog/onboarding-conversion-rate-identity-verification) · [Alloy fraud statistics](https://alloy.com/blog/2025-financial-fraud-statistics) · [Forrester TEI of Onfido](https://www.entrust.com/sites/default/files/documentation/2025-04/the-total-economic-impact-of-onfido.pdf)

**IDV case studies (all vendor):** [Onfido image quality](https://medium.com/onfido-tech/helping-people-verify-their-identity-first-time-bc27587907b) · [Veriff mobile fallback](https://www.veriff.com/fraud/learn/how-design-can-improve-conversion) · [Mitek auto capture](https://www.miteksystems.com/blog/misnap-fraud-hides-behind-poor-images) · [Trulioo](https://www.trulioo.com/company/newsroom/press-releases/trulioo-achieves-best-in-class-match-rate-on-anniversary-of-identity-platform-launch) · [Rebellion and Veriff](https://www.casestudies.com/company/veriff/case-study/rebellion-redefine-banking-from-spain) · [Mintos and Veriff](https://www.casestudies.com/company/veriff/case-study/global-p2p-loan-marketplace-mintos-chooses-veriff) · [Grasshopper and Alloy](https://uk.alloy.com/case-studies/grasshopper-bank) · [Earnest and Alloy](https://www.casestudies.com/company/alloy/case-study/earnest-increases-automated-approval-rate-by-56-with-alloy) · [KOHO and Entrust](https://www.entrust.com/resources/case-studies/koho) · [SwissBorg and Onfido](https://www.casestudies.com/company/onfido/case-study/swissborg-customer-case-study) · [Paybis and Sumsub](https://sumsub.com/customers/paybis) · [Davivienda and Incode](https://incode.com/?p=73554)

**API platforms and SRE:** [SRE book, monitoring](https://sre.google/sre-book/monitoring-distributed-systems/) · [SRE book, postmortems](https://sre.google/sre-book/postmortem-culture/) · [SRE workbook, Implementing SLOs](https://sre.google/workbook/implementing-slos/) · [SRE workbook, alerting on SLOs](https://sre.google/workbook/alerting-on-slos/) · [SRE workbook, error budget policy](https://sre.google/workbook/error-budget-policy/) · [SRE workbook, case studies](https://sre.google/workbook/slo-engineering-case-studies/) · [Grafana RED method](https://grafana.com/blog/the-red-method-how-to-instrument-your-services/) · [Prometheus alerting](https://prometheus.io/docs/practices/alerting/) · [Stripe errors](https://docs.stripe.com/api/errors) · [Stripe health alerts](https://docs.stripe.com/workbench/health) · [Stripe optimizing payments](https://stripe.com/en-jp/guides/optimizing-payments-at-scale) · [Stripe Sigma](https://docs.stripe.com/stripe-data/how-sigma-works) · [Stripe Sessions reliability talk](https://stripe.com/en-hk/sessions/2024/building-a-culture-of-system-reliability) · [Stripe 99.999% uptime](https://stripe.dev/blog/how-stripes-document-databases-supported-99.999-uptime-with-zero-downtime-data-migrations) · [Plaid Link conversion](https://plaid.com/docs/link/measuring-conversion) · [Plaid ten years of Link](https://plaid.com/blog/ten-years-plaid-link/) · [Twilio Intelligent Alerts](https://twilio.com/docs/messaging/features/intelligent-alerts) · [Twilio Messaging Insights](https://www.twilio.com/docs/messaging/features/messaging-insights/dashboards) · [Twilio onboarding redesign](https://www.twilio.com/en-us/blog/developers/redesigning-twilio-onboarding-experience-whats-new) · [Twilio 30007](https://www.twilio.com/docs/api/errors/30007) · [Cloudflare June 2025 outage](https://blog.cloudflare.com/cloudflare-service-outage-june-12-2025/) · [Adyen acceptance rate](https://www.adyen.com/en_GB/knowledge-hub/payment-acceptance-rate) · [Checkout.com authorization analytics](https://www.checkout.com/docs/business-operations/monitor-payment-performance/authorization-analytics) · [Postman TTFC](https://blog.postman.com/the-most-important-api-metric-is-time-to-first-call/) · [Moesif API metrics](https://moesif.com/blog/technical/api-metrics/API-Metrics-That-Every-Platform-Team-Should-be-Tracking) · [Shopify API health](https://shopify.dev/docs/api/usage/versioning/api-health) · [Firebase release monitoring](https://firebase.blog/posts/2024/02/introducing-release-monitoring-dashboard) · [Atlassian incident metrics](https://www.atlassian.com/incident-management/kpis/common-metrics)

**Frameworks and B2B analytics:** [Amplitude North Star](https://amplitude.com/books/north-star/about-north-star-framework) · [Amplitude North Star SaaS case](https://www.amplitude.com/blog/north-star-saas-provider) · [Amplitude B2B benchmarks](https://amplitude.com/blog/b2b-technology-product-benchmarks) · [Google HEART paper](https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/36299.pdf) · [AARRR talk (snippet)](https://webarchive.library.unt.edu/dentonfracking/20141206040342/http://igniteshow.com/videos/startup-metrics-pirates-aarrr) · [Mixpanel metric trees](https://mixpanel.com/blog/metric-tree/) · [Mixpanel account analytics](https://mixpanel.com/blog/mixpanel-account-analytics-b2b/) · [Lenny's Newsletter, activation](https://www.lennysnewsletter.com/p/how-to-determine-your-activation-metric) · [Atlassian growth experiments](https://www.atlassian.com/engineering/life-of-a-growth-experiment) · [Datadog Q4 2025](https://www.fool.com/earnings/call-transcripts/2026/02/10/datadog-ddog-q4-2025-earnings-transcript/) · [Datadog Q4 2022](https://www.fool.com/earnings/call-transcripts/2023/02/16/datadog-ddog-q4-2022-earnings-call-transcript/) · [Gainsight health scores](https://www.gainsight.com/guides/customer-health-scores/) · [Gainsight redesign](https://www.gainsight.com/blog/how-gainsight-redesigned-the-customer-health-score-for-one-of-its-product/) · [Aqua Security and Gainsight](https://www.gainsight.com/customer/aqua-security-predicts-churn-with-95-accuracy-thanks-to-staircase-ai/) · [Pendo Predict](https://www.pendo.io/pendo-blog/pendo-on-pendo-how-we-use-pendo-predict-to-scale-success-and-revenue) · [OpenView UBP 2021](https://prnewswire.com/news-releases/usage-based-pricing-adoption-up-32-according-to-new-openview-report-301416075.html) · [Kyle Poyar, TechCrunch](https://techcrunch.com/2021/02/18/why-do-saas-companies-with-usage-based-pricing-grow-faster/) · [Growth Unhinged, state of UBP](https://www.growthunhinged.com/p/the-state-of-usage-based-pricing)

**Internal analytics and data trust:** [Airbnb Minerva](https://medium.com/airbnb-engineering/how-airbnb-achieved-metric-consistency-at-scale-f23cc53dea70) · [Airbnb Dataportal](https://medium.com/airbnb-engineering/852d76c51770) · [Uber uMetric](https://www.uber.com/blog/umetric/) · [Uber data quality](https://www.uber.com/ie/en/blog/operational-excellence-data-quality/) · [Uber data quality monitor](https://www.uber.com/en-NL/blog/monitoring-data-quality-at-scale/) · [LinkedIn UMP](https://engineering.linkedin.com/teams/data/analytics-platform-apps/analytics-platforms/ump) · [LinkedIn data health](https://engineering.linkedin.com/blog/2022/towards-data-quality-management-at-linkedin) · [LinkedIn ThirdEye](https://engineering.linkedin.com/blog/2019/01/introducing-thirdeye--linkedins-business-wide-monitoring-platfor) · [Netflix DataJunction](https://netflixtechblog.medium.com/datajunction-as-netflixs-answer-to-the-missing-piece-of-the-modern-data-stack-92af926b40a5) · [Shopify data foundations](https://shopify.engineering/shopifys-data-science-engineering-foundations) · [dbt Semantic Layer](https://www.getdbt.com/blog/build-centralize-and-deliver-consistent-metrics-with-the-dbt-semantic-layer) · [Lyft Amundsen](https://eng.lyft.com/amundsen-lyfts-data-discovery-metadata-engine-62d27254fbb9) · [Tableau certification](https://help.tableau.com/current/server/en-us/datasource_certified.htm) · [Monte Carlo survey](https://www.businesswire.com/news/home/20230502005377/en/Data-Downtime-Nearly-Doubled-Year-Over-Year-Monte-Carlo-Survey-Says) · [Gartner data quality](https://www.gartner.com/en/data-analytics/topics/data-quality) · [Microsoft ExP pitfalls](https://blog.acolyer.org/2017/09/25/a-dirty-dozen-twelve-common-metric-interpretation-pitfalls-in-online-controlled-experiments/) · [Amazon WBR](https://commoncog.com/the-amazon-weekly-business-review/) · [Amazon input metrics](https://blog.holistics.io/blog/how-amazon-uses-input-metrics/) · [Observable dashboard rot](https://old.observablehq.com/blog/five-strategies-fight-dashboard-rot) · [Deprecating dashboards](https://sarahsnewsletter.substack.com/p/the-thrill-of-deprecating-dashboards) · [Databox dashboard graveyard](https://databox.com/dashboard-graveyard)

**MENA and Egypt:** [Baker McKenzie on CBE eKYC rules](https://www.bakermckenzie.com/en/insight/publications/2026/09/egypt-new-digital-financial-identity-system-rules-for-ekyc) · [Biometric Update on CBE framework](https://www.biometricupdate.com/202608/egypt-approves-banking-sector-ekyc-legal-framework-in-financial-inclusion-push) · [Digital Watch on FRA decrees](https://dig.watch/updates/egypt-institutes-new-digital-id-checks-on-certain-fintech-transactions) · [SAMA rulebook](https://rulebook.sama.gov.sa/en/node/2883) · [NameScan on UAE e-KYC](https://namescan.io/insights/uae-pass-and-the-icp-validation-gateway-how-digital-identity-verification-works-for-cbuae-regulated-entities) · [Arab Monetary Fund report](https://www.amf.org.ae/sites/default/files/publications/2022-01/digital-identity-and-electronic-know-your-customer-rules.pdf) · [OCCRP on identity fraud](https://occrp.org/en/news/identity-fraud-in-africa-rises-sharply-deepfakes-lead) · [Business Today Egypt, wallets](https://www.businesstodayegypt.com/amp/4/7346/Egypt-mobile-wallet-transactions-hit-EGP-4T-as-user-base) · [Ahram Online, instant payments](https://english.ahram.org.eg/News/581997.aspx) · [Regula on Egyptian ID](https://regulaforensics.com/blog/egyptian-id-processing/)

---

Document created by Omar Farghaly
