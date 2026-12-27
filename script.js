// 1. SETTINGS: edit these first.
// Hours use the 24-hour clock. 9.5 means 9:30. An empty list means closed.
const HOURS = {
  Monday:    [[9, 13], [17, 21]],
  Tuesday:   [[9, 13], [17, 21]],
  Wednesday: [[9, 13], [17, 21]],
  Thursday:  [[9, 13], [17, 21]],
  Friday:    [[9, 13], [17, 21]],
  Saturday:  [[9, 14]],
  Sunday:    []
};
const WHATSAPP_NUMBER = ""; // Your own number with country code, digits only.
const DAYS_OPEN_FOR_BOOKING = 60;

// Short way to find an element by its id.
const el = id => document.getElementById(id);

// 2. TIME HELPERS
// Get today's date, weekday and time in India, wherever the visitor is.
function indiaNow() {
  const parts = {};
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", weekday: "long", year: "numeric", month: "2-digit",
    day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  }).formatToParts(new Date()).forEach(part => parts[part.type] = part.value);
  return {
    day: parts.weekday,
    date: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number(parts.hour) + Number(parts.minute) / 60
  };
}

// Turn 17.5 into "5:30 pm".
function formatTime(value) {
  const hour = Math.floor(value);
  const minutes = String(Math.round((value - hour) * 60)).padStart(2, "0");
  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? "am" : "pm"}`;
}

// Dates are read as UTC here so the weekday never shifts between time zones.
function weekdayOf(date) {
  return new Date(date + "T00:00Z").toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });
}

function addDays(date, days) {
  const result = new Date(date + "T00:00Z");
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

// 3. WEEK CHART AND OPEN / CLOSED STATUS
const DAY_START = 8, DAY_END = 22; // The chart runs from 8 am to 10 pm.
const percent = hour => (hour - DAY_START) / (DAY_END - DAY_START) * 100;
const short = value => formatTime(value).replace(":00", "");

function showHours() {
  const now = indiaNow();
  el("week").innerHTML = Object.entries(HOURS).map(([day, sessions]) => {
    const today = day === now.day;
    const bars = sessions.map(([start, end]) =>
      `<span class="bar" style="left:${percent(start)}%;width:${percent(end) - percent(start)}%">${short(start)} to ${short(end)}</span>`).join("");
    const marker = today && now.hour > DAY_START && now.hour < DAY_END ? `<span class="now" style="left:${percent(now.hour)}%"></span>` : "";
    const name = matchMedia("(max-width: 480px)").matches ? day.slice(0, 3) : day;
    return `<li class="${today ? "today" : ""}"><span class="day">${name}</span><span class="track">${bars || '<span class="closed">Closed</span>'}${marker}</span></li>`;
  }).join("");

  const current = HOURS[now.day].find(([start, end]) => now.hour >= start && now.hour < end);
  const next = HOURS[now.day].find(([start]) => now.hour < start);
  let message = "Closed for today";
  if (current) message = `Open until ${short(current[1])}`;
  else if (next) message = `Opens at ${short(next[0])}`;
  for (const id of ["open-status", "door-status"]) if (el(id).textContent !== message) el(id).textContent = message;
}

// 4. MOBILE MENU
function setMenu(open) {
  el("menu").classList.toggle("open", open);
  el("menu-button").setAttribute("aria-expanded", open);
}
el("menu-button").addEventListener("click", () => setMenu(!el("menu").classList.contains("open")));
el("menu").addEventListener("click", event => { if (event.target.closest("a")) setMenu(false); });

// 5. TIME SLOTS: every 30 minutes while the clinic is open.
function slotsFor(date) {
  const now = indiaNow();
  const slots = [];
  for (const [start, end] of HOURS[weekdayOf(date)]) {
    for (let time = start; time < end; time += 0.5) {
      if (date > now.date || time > now.hour) slots.push(formatTime(time));
    }
  }
  return slots;
}

function dateProblem(date) {
  const today = indiaNow().date;
  if (!date) return "Choose a date.";
  if (date < today) return "Choose today or a later date.";
  if (date > addDays(today, DAYS_OPEN_FOR_BOOKING)) return `Choose a date in the next ${DAYS_OPEN_FOR_BOOKING} days.`;
  if (!HOURS[weekdayOf(date)].length) return "The clinic is closed on Sundays.";
  if (!slotsFor(date).length) return "No times left today. Choose another date.";
  return "";
}

function updateSlots() {
  const problem = dateProblem(el("date").value);
  const slots = problem ? [] : slotsFor(el("date").value);
  el("time").innerHTML = `<option value="">${slots.length ? "Choose a time" : "Choose a date first"}</option>`
    + slots.map(slot => `<option>${slot}</option>`).join("");
  showError("date", el("date").value ? problem : "");
}
el("date").addEventListener("change", updateSlots);

// 6. FORM CHECKS
function showError(id, message) {
  el(id + "-error").textContent = message;
  el(id).setAttribute("aria-invalid", Boolean(message));
}

function findProblems() {
  const phone = el("phone").value.replace(/[\s-]/g, "");
  const date = el("date").value;
  let timeProblem = el("time").value ? "" : "Choose a time.";
  if (!timeProblem && !dateProblem(date) && !slotsFor(date).includes(el("time").value)) timeProblem = "That time has passed. Choose another.";
  return {
    name: el("name").value.trim().length < 2 ? "Enter your full name." : "",
    phone: /^[6-9]\d{9}$/.test(phone) ? "" : "Enter a 10-digit Indian mobile number.",
    service: el("service").value ? "" : "Choose a service.",
    date: dateProblem(date),
    time: timeProblem
  };
}

el("booking-form").addEventListener("submit", event => {
  event.preventDefault(); // Stop the browser from reloading the page.
  const problems = findProblems();
  Object.entries(problems).forEach(([id, message]) => showError(id, message));
  const firstProblem = Object.keys(problems).find(id => problems[id]);
  if (firstProblem) return el(firstProblem).focus();

  const date = new Date(el("date").value + "T00:00Z").toLocaleDateString("en-GB",
    { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  // textContent is safe: anything typed is shown as plain text, never run as code.
  el("summary").textContent = `${el("name").value.trim()}, ${el("service").value} on ${date} at ${el("time").value}.`;
  el("booking-form").hidden = true;
  el("confirmation").hidden = false;
  el("confirmation").focus();
});

el("book-again").addEventListener("click", () => {
  el("booking-form").reset();
  updateSlots();
  el("confirmation").hidden = true;
  el("booking-form").hidden = false;
  el("name").focus();
});

// 7. "BOOK" BUTTONS IN THE SERVICE LIST fill in the service for you.
document.querySelectorAll("[data-service]").forEach(link =>
  link.addEventListener("click", () => { el("service").value = link.dataset.service; showError("service", ""); }));

// 8. WHATSAPP
el("whatsapp").addEventListener("click", () => {
  if (WHATSAPP_NUMBER) location.href = `https://wa.me/${WHATSAPP_NUMBER}`;
  else el("whatsapp-note").textContent = "On a real clinic site, this opens a WhatsApp chat. No number is connected in this demo.";
});

// 9. START
el("date").min = indiaNow().date;
el("date").max = addDays(indiaNow().date, DAYS_OPEN_FOR_BOOKING);
showHours();
setInterval(showHours, 60000);
addEventListener("resize", showHours);
