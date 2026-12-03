# Demo video script (about 4 minutes)

Record with the app running (`docker compose up --build`, then
http://localhost:3000, or the deployed URL). Speak to the HR manager's goals,
not the code.

| Time | Screen | Say |
|---|---|---|
| 0:00 | Overview | "EmployeeDesk is a salary tool for an HR manager at a 10,000-person company in 10 countries. The overview answers 'what do we pay, where?' at a glance." |
| 0:20 | Overview: pay bands by country | "Each row is a pay band: the line is lowest to highest, the box is the middle half, the tick is the median. Converted to USD so countries can be compared; the table below stays in local currency." |
| 0:45 | Click **India** | "Minimum, average, median and maximum in rupees — formatted in lakhs the way Indian payroll writes them — plus the distribution." |
| 1:05 | Country: job title picker → **Data Scientist** | "Average salary for a job title in this country. And every role's band, highest median first." |
| 1:30 | Click a role → Employees, filtered | "Drill into the people. Search, filter, sort — and the filters live in the URL, so this view can be shared." |
| 1:50 | **Add employee** → submit empty | "Validation explains what's missing." Fill it in (India, salary in INR) and save. |
| 2:15 | New employee page | "Where this person sits in their pay band: the violet dot, compa-ratio and percentile among peers with the same title in the same country." |
| 2:35 | **Edit** → change salary → save | "Edits update every statistic immediately." |
| 2:50 | **Pay review** | "The proactive part: people paid 20% or more below peers — a retention and fairness risk — or above. Only peer groups of five or more, so it isn't noise." |
| 3:10 | **Compare roles** → Software Engineer | "One role across countries in USD: useful for hiring location and relocation decisions." |
| 3:25 | Delete the employee you added | "Delete asks for confirmation and explains it can't be undone." |
| 3:40 | Terminal: `bin/rails db:seed` | "Seeding 10,000 employees takes about half a second using Postgres COPY, and it's deterministic and safe to re-run." |
| 3:55 | GitHub repo / docs folder | "Plan, architecture, trade-offs, performance numbers and AI usage notes are in `docs/`." |
