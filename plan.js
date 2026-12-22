// The 90 day journey: pick the dates, watch the days land, celebrate each one
(() => {
  const PLAN_KEY = "madar-plan-v1";
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const parse = key => new Date(key + "T00:00");
  const span = (a, b) => Math.round((parse(b) - parse(a)) / 864e5) + 1;
  const short = key => fmt(parse(key), { month: "short", day: "numeric" });
  const long = key => fmt(parse(key), { month: "short", day: "numeric", year: "numeric" });
  const shower = n => document.dispatchEvent(new CustomEvent("madar:shower", { detail: n }));

  let plan = null;
  try { plan = JSON.parse(localStorage.getItem(PLAN_KEY)); } catch {}
  const savePlan = () => { try { localStorage.setItem(PLAN_KEY, JSON.stringify(plan)); } catch {} };

  const dates = () => Array.from({ length: span(plan.start, plan.end) }, (_, i) => keyOf(addDays(parse(plan.start), i)));
  // A day counts only once its date has arrived and every item is checked
  const complete = k => k <= today() && score(k) === 1;
  const over = () => today() > plan.end || (today() === plan.end && complete(plan.end));

  // ---------- Dates ----------
  const from = $("#planFrom"), to = $("#planTo"), hint = $("#planHint");
  const valid = input => input.value && input.validity.valid;
  function preview() {
    const n = valid(from) && valid(to) ? span(from.value, to.value) : null;
    const problem = n === null ? "" : n < 1 ? "The end date must be on or after the start date." : n > 366 ? "Choose a journey of one year or less." : "";
    hint.textContent = problem || (n ? `${n} ${n === 1 ? "day" : "days"}` : "");
    return n !== null && !problem;
  }
  // Choosing a start date fills the end date 90 days later
  from.oninput = () => { if (valid(from)) to.value = keyOf(addDays(parse(from.value), 89)); preview(); };
  to.oninput = preview;

  function setup() {
    $("#planBoard").hidden = true;
    $("#planSetup").hidden = false;
    $("#planSetup").classList.remove("out");
    from.value = plan ? plan.start : today();
    to.value = plan ? plan.end : keyOf(addDays(new Date(), 89));
    $("#planStart").disabled = false;
    preview();
  }

  $("#planForm").onsubmit = e => {
    e.preventDefault();
    if (!preview()) return;
    plan = { start: from.value, end: to.value, celebrated: false };
    savePlan();
    $("#planStart").disabled = true;
    $("#planSetup").classList.add("out");
    shower(14);
    setTimeout(() => {
      board();
      scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
      // dates that are already in the past: celebrate once the days have landed
      setTimeout(finishIfOver, calm ? 0 : 2400);
    }, calm ? 0 : 600);
  };

  // ---------- The days ----------
  let revealTimer;
  function board() {
    $("#planSetup").hidden = true;
    $("#planBoard").hidden = false;
    const all = dates(), now = today(), done = all.filter(complete).length;
    const current = all.indexOf(now) + 1;
    $("#planTitle").textContent = now < plan.start ? `Your journey starts ${short(plan.start)}.`
      : over() ? "Your journey is complete." : `Day ${current} of ${all.length}`;
    $("#planRange").textContent = `${long(plan.start)} to ${long(plan.end)}`;
    $("#planBar i").style.width = done / all.length * 100 + "%";
    $("#planFacts").innerHTML = [["Completed", done], ["Days left", all.filter(k => k >= now && !complete(k)).length], ["Total", all.length]]
      .map(([t, v]) => `<div><b>${v}</b><span>${t}</span></div>`).join("");

    const grid = $("#planGrid");
    grid.replaceChildren(...all.map((k, i) => {
      const p = k <= now && days[k] ? Math.round(score(k) * 100) : 0;
      const state = complete(k) ? "done" : k < now ? "missed" : k > now ? "future" : "";
      const b = el("button", { type: "button", className: ["day", state, k === now && "now"].filter(Boolean).join(" ") });
      b.style.setProperty("--i", i);
      b.style.setProperty("--p", p);
      b.innerHTML = `<b>${i + 1}</b><small>${short(k)}</small>`;
      const label = `Day ${i + 1}, ${long(k)}: ${p}% done`;
      b.title = label;
      b.setAttribute("aria-label", label);
      b.onclick = () => { show(parse(k)); location.hash = "#home"; };
      return b;
    }));
    grid.classList.add("reveal");
    clearTimeout(revealTimer);
    revealTimer = setTimeout(() => grid.classList.remove("reveal"), all.length * 18 + 900);
    $("#planReplay").hidden = !over();
  }

  const open = () => (plan ? board() : setup());
  $("#planEdit").onclick = setup;
  $("#planReplay").onclick = () => finale();

  // ---------- Celebrations ----------
  const party = $("#party"), sheet = $("#fireworks"), ctx = sheet.getContext("2d");
  let raf = 0, storm = 0, pending = 0;

  function stop() { cancelAnimationFrame(raf); clearInterval(storm); }

  // Bursts of stardust; the grand version never stops and rains confetti too
  function fireworks(grand) {
    if (calm) return;
    const colors = ["#5f8fff", "#e09a63", "#ecd07c", "#8fb0ff", "#ffffff", "#ff7ac6", "#6fffd2"];
    const rnd = (a, b) => a + Math.random() * (b - a), pick = () => colors[Math.random() * colors.length | 0];
    let parts = [], start, last, next = 0;
    const boom = (W, H) => {
      const x = rnd(W * .08, W * .92), y = rnd(H * .08, H * .7), color = pick(), n = grand ? 70 : 46;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2, v = rnd(60, grand ? 360 : 260);
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 150, life: rnd(.8, 1.5), r: rnd(1.5, 3.2), color });
      }
    };
    const frame = now => {
      start ??= now;
      const t = (now - start) / 1000, dt = Math.min(.05, (now - (last ?? now)) / 1000);
      last = now;
      const W = sheet.clientWidth, H = sheet.clientHeight;
      if (sheet.width !== W || sheet.height !== H) { sheet.width = W; sheet.height = H; }
      const firing = grand || t < 1.8;
      if (firing && t >= next) {
        boom(W, H);
        if (grand && t < 3) boom(W, H);
        next = t + (grand ? .28 : .3);
      }
      if (grand) for (let i = 0; i < 3; i++) parts.push({ x: rnd(0, W), y: -10, vx: rnd(-60, 60), vy: rnd(90, 220), g: 30, life: 5, r: rnd(3, 6), color: pick(), spin: rnd(4, 12) });
      // fade what is already drawn so every spark leaves a trail
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
      for (const p of parts) {
        p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (!p.spin) { p.vx *= 1 - dt; p.vy *= 1 - dt; }
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.fillStyle = p.color;
        if (p.spin) ctx.fillRect(p.x, p.y, p.r * 1.6, p.r * Math.abs(Math.sin(t * p.spin)) + 1);
        else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
      parts = parts.filter(p => p.life > 0 && p.y < H + 20);
      if (firing || parts.length) raf = requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, W, H);
    };
    raf = requestAnimationFrame(frame);
  }

  function celebrate({ number = "", title, text, grand = false, view = false }) {
    stop();
    if (party.open) party.close();
    $("#partyNum").textContent = number;
    $("#partyNum").hidden = !number;
    $("#partyTitle").textContent = title;
    $("#partyText").textContent = text;
    $("#partyView").hidden = !view;
    party.classList.toggle("grand", grand);
    party.showModal();
    ctx.clearRect(0, 0, sheet.width, sheet.height);
    fireworks(grand);
    shower(grand ? 40 : 10);
    if (grand) storm = setInterval(() => shower(12), 2200);
  }

  function finale() {
    const all = dates(), done = all.filter(complete).length;
    celebrate({
      grand: true, view: true, number: all.length,
      title: done === all.length ? `${all.length} days. Perfect orbit!` : `You reached the end of ${all.length} days!`,
      text: done === all.length ? "Every single day complete. That is legendary." : done ? `You completed ${done} of ${all.length} days. Every one of them counts.` : "No days were completed this time. A new orbit can start any day.",
    });
  }
  function finishIfOver() {
    if (!plan || plan.celebrated || !over() || document.body.classList.contains("welcoming")) return false;
    plan.celebrated = true;
    savePlan();
    finale();
    return true;
  }

  document.addEventListener("madar:daydone", e => {
    const key = e.detail;
    if (key > today()) return;
    clearTimeout(pending);
    // wait a moment so the last checkmark and the planet ring are seen first
    pending = setTimeout(() => {
      if (!complete(key) || finishIfOver()) return;
      const all = plan ? dates() : [], n = all.indexOf(key) + 1;
      const done = all.filter(complete).length;
      celebrate({
        view: n > 0,
        title: n ? `Day ${n} complete!` : key === today() ? "Today is complete!" : "Day complete!",
        text: n ? `All three orbits closed. ${done} of ${all.length} days done.` : "All three orbits closed. Beautiful work.",
      });
    }, calm ? 0 : 900);
  });

  $("#partyClose").onclick = () => party.close();
  $("#partyView").onclick = () => {
    party.close();
    if (location.hash === "#plan") board(); else location.hash = "#plan";
  };
  // the close event arrives late, so ignore it if another celebration already opened
  party.addEventListener("close", () => { if (!party.open) stop(); });

  addEventListener("hashchange", () => { if (location.hash === "#plan") { open(); finishIfOver(); } });
  document.addEventListener("madar:enter", () => {
    if (location.hash === "#plan") open();
    setTimeout(finishIfOver, calm ? 0 : 1200);
  });
  open();
})();
