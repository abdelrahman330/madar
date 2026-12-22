const SECTIONS = {
  tasks: { title: "Today’s tasks", color: "#5f8fff", planet: "neptune", name: "Neptune", add: "New task",
    items: ["Set today’s priorities", "Reply to important messages"] },
  deen: { title: "Worship", color: "#e09a63", planet: "jupiter", name: "Jupiter", add: "New act of worship",
    items: ["Fajr prayer", "Dhuhr prayer", "Asr prayer", "Maghrib prayer", "Isha prayer", "Morning adhkar", "Evening adhkar", "Daily Quran reading"] },
  sport: { title: "Workouts", color: "#ecd07c", planet: "venus", name: "Venus", add: "New exercise",
    items: ["5-minute stretch", "20-minute walk", "15 squats"] },
};

const KEY = "madar-en-v2";
// Bring back tasks saved under an account while sign in existed
try {
  const id = Object.keys(JSON.parse(localStorage.getItem("madar-users")) || {})[0];
  const data = id && localStorage.getItem(KEY + ":" + id);
  if (data) localStorage.setItem(KEY, data);
  localStorage.removeItem("madar-users");
} catch {}
const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
const keyOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const fmt = (d, o) => d.toLocaleDateString("en-US", o);
const today = () => keyOf(new Date());

let days = {};
try {
  days = JSON.parse(localStorage.getItem(KEY)) || {};
} catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(days)); } catch {} };

// A new day copies the last saved one: habits reset, unfinished tasks carry over
function getDay(key) {
  if (days[key]) return days[key];
  const last = Object.keys(days).filter(k => k < key).sort().pop();
  return Object.fromEntries(Object.entries(SECTIONS).map(([id, s]) => {
    let items = last ? days[last][id] : s.items.map(text => ({ text }));
    if (last && id === "tasks") items = items.filter(t => !t.done);
    return [id, items.map(t => ({ text: t.text, done: false }))];
  }));
}

let selected = new Date(), lists = getDay(today());
days[today()] = lists;
const percent = list => list.length ? list.filter(t => t.done).length / list.length : 0;
const score = key => days[key] ? percent(Object.values(days[key]).flat()) : 0;

for (const id of ["deen", "tasks", "sport"]) {
  const s = SECTIONS[id];
  const lane = el("section", { className: "lane", id });
  lane.style.setProperty("--c", s.color);
  lane.innerHTML = `<div class="orb"><canvas data-planet="${s.planet}" width="300" height="300" role="img" aria-label="${s.name}"></canvas></div>
    <p class="pname">${s.name}</p>
    <h2>${s.title}</h2><p class="count"></p><ul></ul>
    <form><input type="text" placeholder="${s.add}" aria-label="${s.add}" required><button>Add</button></form>`;
  $("form", lane).onsubmit = e => {
    e.preventDefault();
    const input = $("input", e.target), text = input.value.trim();
    if (!text) return;
    lists[id].push({ text, done: false });
    input.value = "";
    update(id);
  };
  $("#grid").append(lane);
}

function render(id) {
  const list = lists[id], done = list.filter(t => t.done).length;
  $(`#${id} ul`).replaceChildren(...list.map((task, i) => {
    const li = el("li"), label = el("label");
    const box = el("input", { type: "checkbox", checked: task.done });
    box.onchange = () => { task.done = box.checked; update(id); };
    const del = el("button", { className: "del", type: "button", textContent: "✕" });
    del.setAttribute("aria-label", "Delete " + task.text);
    del.onclick = () => { list.splice(i, 1); update(id); };
    label.append(box, el("span", { textContent: task.text }));
    li.append(label, del);
    return li;
  }));
  if (!list.length) $(`#${id} ul`).append(el("li", { textContent: "Nothing here yet. Add your first item." }));
  $(`#${id} .orb`).style.setProperty("--p", percent(list) * 100);
  $(`#${id} .count`).textContent = `${done} of ${list.length} done`;
}

const CHEERS = ["Small steps still move whole planets.", "Start with one thing. Momentum will follow.", "You are doing better than you think.", "Steady orbits beat sudden bursts.", "Today is a fresh sky. Make it yours."];
function cheer() {
  const p = percent(Object.values(lists).flat());
  $("#cheer").textContent = p === 1 ? "Every orbit complete. Beautiful work." : p >= .5 ? "More than halfway there. Keep shining." : CHEERS[selected.getDate() % CHEERS.length];
}

function calendar() {
  const first = addDays(selected, -((selected.getDay() + 1) % 7));
  $("#month").textContent = fmt(selected, { month: "long", year: "numeric" });
  $("#jump").value = keyOf(selected);
  $("#days").replaceChildren(...Array.from({ length: 7 }, (_, i) => {
    const d = addDays(first, i), k = keyOf(d);
    const b = el("button", { className: [k === today() && "now", k === keyOf(selected) && "sel"].filter(Boolean).join(" "), onclick: () => show(d) });
    b.innerHTML = `<small>${fmt(d, { weekday: "short" })}</small><b>${d.getDate()}</b>`;
    return b;
  }));
}

function stats() {
  const first = addDays(selected, -((selected.getDay() + 1) % 7));
  const week = Array.from({ length: 7 }, (_, i) => addDays(first, i));
  const past = week.map(keyOf).filter(k => k <= today());
  const part = (k, id) => days[k] ? percent(days[k][id]) : 0;
  const avg = fn => past.length ? Math.round(past.reduce((n, k) => n + fn(k), 0) / past.length * 100) : 0;
  const total = avg(score), ids = ["deen", "tasks", "sport"];
  $("#range").textContent = `${fmt(week[0], { month: "short", day: "numeric" })} to ${fmt(week[6], { month: "short", day: "numeric" })}`;
  $("#verdict").textContent = !past.length ? "This week is still ahead of you." : total >= 70 ? "A bright week. Keep this orbit." : total >= 35 ? "You are building momentum." : "Every week starts with one checkmark.";

  $("#rings").innerHTML = ids.map((id, i) => {
    const r = 100 - i * 20, c = `cx="110" cy="110" r="${r}" fill="none" stroke-width="11"`;
    const p = avg(k => part(k, id));
    return `<circle ${c} stroke="#ffffff12"/>` + (p ? `<circle ${c} stroke="${SECTIONS[id].color}" stroke-linecap="round" pathLength="100" stroke-dasharray="${p} 100" transform="rotate(-90 110 110)"/>` : "");
  }).join("") + `<text x="110" y="120" style="font-size:30px">${total}%</text>`;
  $("#legend").innerHTML = ids.map(id => `<div><span style="color:${SECTIONS[id].color}">${SECTIONS[id].title}</span><b>${avg(k => part(k, id))}%</b></div>`).join("");

  $("#matrix").innerHTML = "<span></span>" + week.map(d => `<span>${fmt(d, { weekday: "short" })}</span>`).join("") +
    ids.map(id => `<span>${SECTIONS[id].title}</span>` + week.map(d => {
      const p = Math.round(part(keyOf(d), id) * 100);
      return `<i class="phase" style="--c:${SECTIONS[id].color};--p:${p}" role="img" aria-label="${p}%" title="${p}%"></i>`;
    }).join("")).join("");

  const pts = past.map((k, i) => [50 + i * 100, 170 - score(k) * 140, Math.round(score(k) * 100)]);
  const path = pts.map(([x, y], i) => i ? `C${x - 50},${pts[i - 1][1]} ${x - 50},${y} ${x},${y}` : `M${x},${y}`).join("");
  $("#trend").innerHTML = `<defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="#5f8fff" stop-opacity=".45"/><stop offset="1" stop-color="#5f8fff" stop-opacity="0"/></linearGradient></defs>` +
    (pts.length ? `<path d="${path}V170H50Z" fill="url(#fade)"/><path d="${path}" pathLength="100" fill="none" stroke="#8fb0ff" stroke-width="3"/>` : "") +
    pts.map(([x, y, p]) => `<circle cx="${x}" cy="${y}" r="5" fill="#e9edf6"/><text x="${x}" y="${y - 12}">${p}%</text>`).join("") +
    week.map((d, i) => `<text x="${50 + i * 100}" y="205">${fmt(d, { weekday: "short" })}</text>`).join("");

  const count = past.reduce((n, k) => n + (days[k] ? Object.values(days[k]).flat().filter(t => t.done).length : 0), 0);
  const best = past.filter(score).sort((a, b) => score(b) - score(a))[0];
  $("#facts").innerHTML = [["Items completed", count], ["Full days", past.filter(k => score(k) === 1).length],
    ["Best day", best ? fmt(new Date(best + "T00:00"), { weekday: "long" }) : "Not yet"]]
    .map(([t, v]) => `<div><span>${t}</span><b>${v}</b></div>`).join("");
}

let full = false; // is the shown day already complete?
const isFull = () => percent(Object.values(lists).flat()) === 1;

function show(d) {
  selected = d;
  lists = getDay(keyOf(d));
  full = isFull();
  Object.keys(SECTIONS).forEach(render);
  cheer(); calendar(); stats();
}

// A day is stored only once you change it
function update(id) {
  days[keyOf(selected)] = lists; save(); render(id); cheer(); stats();
  const now = isFull();
  if (now && !full) document.dispatchEvent(new CustomEvent("madar:daydone", { detail: keyOf(selected) }));
  full = now;
}

const move = n => show(addDays(selected, n));
$("#prev").onclick = $("#prevWeek").onclick = () => move(-7);
$("#next").onclick = $("#nextWeek").onclick = () => move(7);
$("#todayBtn").onclick = () => show(new Date());
$("#jump").onchange = e => e.target.value && show(new Date(e.target.value + "T00:00"));

const enter = () => {
  document.body.classList.add("enter");
  setTimeout(() => document.body.classList.remove("enter"), 1800);
};
const route = () => {
  const page = ["#stats", "#plan"].includes(location.hash) ? location.hash : "#home";
  ["#home", "#stats", "#plan"].forEach(id => ($(id).hidden = id !== page));
  document.querySelectorAll("nav a").forEach(a => a.classList.toggle("on", a.hash === page));
};
addEventListener("hashchange", () => { route(); enter(); });
$("#start").onclick = () => {
  document.body.classList.add("leaving");
  setTimeout(() => {
    document.body.classList.remove("welcoming", "leaving");
    enter();
    document.dispatchEvent(new Event("madar:enter"));
  }, still ? 0 : 800);
};
route(); show(new Date()); save();

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
