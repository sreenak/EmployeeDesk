# Demo video script (about 4 minutes)

Record with the app running (`docker compose up --build`, then
http://localhost:3000, or the deployed URL). Speak to the HR manager's goals,
not the code. `scripts/record_demo.py` records a captioned version of the
same flow.

| Time | Screen | Say |
|---|---|---|
| 0:00 | Overview | "EmployeeDesk is the salary portal for an HR manager at a 10,000-person company in 10 countries. Ananya, the HR manager, is signed in. The overview answers 'what do we pay, and is anything wrong?' at a glance." |
| 0:20 | Tiles, then hover a country bar | "Headcount, payroll, total target pay, median salary, last month's attendance, people needing a pay review. Median salary by country in USD; hover for local pay." |
| 0:40 | Hover a month on the attendance trend | "Attendance over 12 months, and the pay deducted for unpaid leave." |
| 0:55 | Scroll | "Departments, how people work, the people furthest below their peers, and min / average / max salary per country in local currency." |
| 1:10 | **Countries** → **India** | "Minimum, average, median and maximum in rupees, written in lakhs, plus the distribution." |
| 1:25 | Job title picker → **Data Scientist** | "Average salary for a job title in this country, and every role's pay band." |
| 1:45 | Click a role → Employees, filtered | "Drill into the people. Search, filter by country, title, department or work mode; filters live in the URL." |
| 2:05 | **Add employee** → submit empty, then fill | "Validation explains what's missing. Reports-to searches the 10,000 employees as you type. Pay is base, allowances and a bonus target, in rupees." |
| 2:35 | New employee profile | "Where this person sits among their peers, and their pay breakdown." |
| 2:50 | **Edit** → raise → save | "Edits update every statistic immediately." |
| 3:00 | Click their manager | "A full year: last month's pay with the unpaid-leave deduction, paid leave left, days off each month, and their team." |
| 3:20 | **Pay review** | "People paid 20% or more below or above peers with the same job in the same country; groups of five or more only." |
| 3:35 | **Compare roles** | "One role across countries in USD, for hiring and relocation decisions." |
| 3:45 | Delete the employee you added | "Delete asks for confirmation and warns if people report to them." |
| 3:55 | Terminal: `bin/rails db:seed` | "Seeding 10,000 employees and a year of attendance takes about two seconds with Postgres COPY, deterministic and safe to re-run." |
