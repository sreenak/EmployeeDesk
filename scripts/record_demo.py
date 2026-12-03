"""Records a captioned walkthrough of EmployeeDesk with Playwright."""
import shutil, os
from playwright.sync_api import sync_playwright

BASE = "http://localhost:3000"
OUT_DIR = "/tmp/demo_video"
shutil.rmtree(OUT_DIR, ignore_errors=True)

# Caption bar + visible cursor, re-created on every document load.
INIT = r"""
(() => {
  const install = () => {
    if (document.getElementById('__demo_caption')) return;
    const cap = document.createElement('div');
    cap.id = '__demo_caption';
    Object.assign(cap.style, {
      position: 'fixed', left: '50%', bottom: '28px', transform: 'translateX(-50%)',
      maxWidth: '980px', padding: '14px 22px', borderRadius: '12px',
      background: 'rgba(11,43,46,0.94)', color: '#fff', zIndex: 2147483647,
      font: '600 19px/1.4 "Public Sans Variable", Arial, sans-serif', textAlign: 'center',
      boxShadow: '0 10px 30px rgba(0,0,0,0.25)', pointerEvents: 'none', transition: 'opacity 200ms',
    });
    cap.textContent = sessionStorage.getItem('__caption') || '';
    cap.style.opacity = cap.textContent ? '1' : '0';
    document.body.appendChild(cap);

    const cur = document.createElement('div');
    cur.id = '__demo_cursor';
    Object.assign(cur.style, {
      position: 'fixed', width: '22px', height: '22px', borderRadius: '50%', zIndex: 2147483646,
      background: 'rgba(122,90,248,0.35)', border: '2px solid #7a5af8', pointerEvents: 'none',
      transform: 'translate(-50%,-50%)', left: '-40px', top: '-40px', transition: 'left 60ms linear, top 60ms linear',
    });
    document.body.appendChild(cur);
    document.addEventListener('mousemove', (e) => { cur.style.left = e.clientX + 'px'; cur.style.top = e.clientY + 'px'; }, true);
    document.addEventListener('mousedown', () => { cur.style.background = 'rgba(122,90,248,0.75)'; }, true);
    document.addEventListener('mouseup', () => { cur.style.background = 'rgba(122,90,248,0.35)'; }, true);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install); else install();
})();
"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, record_video_dir=OUT_DIR,
                              record_video_size={"width": 1440, "height": 900})
    page = ctx.new_page()
    page.add_init_script(INIT)

    def caption(text, hold=0):
        page.evaluate("""(t) => { sessionStorage.setItem('__caption', t);
          const c = document.getElementById('__demo_caption'); if (c) { c.textContent = t; c.style.opacity = t ? '1' : '0'; } }""", text)
        if hold:
            page.wait_for_timeout(hold)

    def pause(ms=1200):
        page.wait_for_timeout(ms)

    def click(locator, wait=900):
        locator.scroll_into_view_if_needed()
        box = locator.bounding_box()
        if box:
            page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2, steps=18)
            pause(250)
        locator.click()
        pause(wait)

    def scroll(pixels, steps=10, wait=60):
        for _ in range(steps):
            page.mouse.wheel(0, pixels / steps)
            page.wait_for_timeout(wait)

    def choose(label, option, scope=None):
        root = scope or page
        click(root.get_by_role("button", name=label).first, 500)
        click(page.get_by_role("option", name=option, exact=True), 900)

    # 1. Overview
    page.goto(BASE + "/"); page.wait_for_load_state("networkidle"); pause(800)
    caption("EmployeeDesk: the HR portal for salary management. Ananya, the HR manager, is signed in (bottom left).", 4200)
    caption("10,000 employees in 10 countries.", 2400)
    page.mouse.move(700, 180, steps=12)
    caption("Summary tiles: headcount, payroll, median salary, and how many people need a pay review.", 3600)
    scroll(420)
    caption("Pay bands by country, in USD: the line is lowest to highest, the box the middle half, the tick the median.", 4600)
    scroll(560)
    caption("Headcount by country and department, then every country's salaries in its own currency.", 3600)
    scroll(600); pause(1500)

    # 2. Countries -> India
    click(page.get_by_role("link", name="Countries").first, 1300)
    caption("Countries: each card shows the local median and the pay band on a shared USD scale.", 3400)
    click(page.get_by_role("link", name="India"), 1500)
    caption("India: minimum, average and maximum salary, in rupees (written in lakhs).", 3600)

    # 3. Average salary for a job title
    caption("Average salary for a job title in this country. Let's pick Data Scientist.", 1800)
    choose("Job title", "Data Scientist")
    pause(1800)
    caption("49 Data Scientists in India: average, minimum, median and maximum.", 3000)
    scroll(620)
    caption("Every role's pay band, highest median first. Click a role to see the people in it.", 3600)
    click(page.get_by_role("link", name="Data Scientist").first, 1600)

    # 4. Employees list
    caption("The employee list, already filtered to Data Scientists in India. Filters live in the URL.", 3400)
    click(page.get_by_role("button", name="Annual salary"), 1300)
    caption("Sort by salary.", 1600)
    click(page.get_by_role("button", name="Country").first, 600)
    click(page.get_by_role("option", name="All countries"), 900)
    click(page.get_by_role("button", name="Job title").first, 600)
    click(page.get_by_role("option", name="All job titles"), 1000)
    caption("Search by name, email or employee code.", 600)
    search = page.get_by_placeholder("Search by name, email or employee code")
    click(search, 300)
    search.press_sequentially("priya", delay=110)
    pause(2200)
    search.fill(""); pause(1200)

    # 5. Add employee (validation, then save)
    caption("Add an employee. Submitting an empty form explains what's missing.", 600)
    click(page.get_by_role("button", name="Add employee"), 900)
    dialog = page.get_by_role("dialog")
    click(dialog.get_by_role("button", name="Add employee"), 1800)
    caption("Fill in the details. Salary is in the currency of the chosen country.", 600)
    for label, value in [("Full name", "Sreena Kodoth"), ("Work email", "sreena.kodoth@employeedesk.example")]:
        field = dialog.get_by_label(label)
        click(field, 200); field.press_sequentially(value, delay=45)
    jt = dialog.get_by_label("Job title"); click(jt, 200); jt.press_sequentially("Data Scientist", delay=45); page.keyboard.press("Escape")
    dp = dialog.get_by_label("Department"); click(dp, 200); dp.press_sequentially("Data", delay=60); page.keyboard.press("Escape")
    choose("Country", "India (INR)", dialog)
    sal = dialog.get_by_label("Annual salary"); click(sal, 200); sal.press_sequentially("2400000", delay=70); sal.blur()
    hd = dialog.get_by_label("Hire date"); click(hd, 200); hd.press_sequentially("03012024", delay=70)
    pause(1200)
    click(dialog.get_by_role("button", name="Add employee"), 2200)

    # 6. Profile and pay position
    caption("The new employee's profile: where their salary sits among Data Scientists in India.", 4200)
    page.mouse.move(700, 560, steps=15)
    caption("The violet dot is this person; compa-ratio compares them with their peers' median.", 4000)

    # 7. Edit
    caption("Edit: give a raise. Every statistic updates straight away.", 600)
    click(page.get_by_role("button", name="Edit"), 900)
    dialog = page.get_by_role("dialog")
    sal = dialog.get_by_label("Annual salary"); click(sal, 200); sal.fill(""); sal.press_sequentially("3600000", delay=70); sal.blur()
    pause(600)
    click(dialog.get_by_role("button", name="Save changes"), 2400)
    caption("Saved: the compa-ratio and the marker moved.", 3200)

    # 8. Pay review
    click(page.get_by_role("link", name="Pay review").first, 1500)
    caption("Pay review: people paid 20% or more below peers with the same job in the same country.", 4000)
    scroll(380); pause(1200)
    caption("And people paid well above their peers. Only peer groups of five or more count.", 0)
    click(page.get_by_role("button", name="Paid above peers"), 3600)
    scroll(-380, steps=6)

    # 9. Compare roles
    click(page.get_by_role("link", name="Compare roles").first, 1500)
    caption("Compare one role across every country in USD: useful for hiring and relocation decisions.", 3200)
    choose("Job title", "Data Scientist")
    pause(2600)
    scroll(500); pause(1500)

    # 10. Delete the employee we added
    caption("Finally, find the employee we added and delete them.", 0)
    click(page.get_by_role("link", name="Employees").first, 1300)
    search = page.get_by_placeholder("Search by name, email or employee code")
    click(search, 300); search.press_sequentially("sreena", delay=110); pause(1800)
    click(page.get_by_role("link", name="Sreena Kodoth"), 1600)
    caption("Delete asks for confirmation and explains that it can't be undone.", 600)
    click(page.get_by_role("button", name="Delete"), 1200)
    click(page.get_by_role("button", name="Delete employee"), 2000)
    caption("Rails API, PostgreSQL and Next.js. Seeding 10,000 employees takes about half a second.", 4200)
    caption("", 600)

    video_path = page.video.path()
    ctx.close(); browser.close()
    print(video_path)
