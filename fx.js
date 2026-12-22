// Motion for every action
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const spring = "cubic-bezier(.2,.9,.3,1.3)";
  const on = (type, fn) => document.addEventListener(type, fn, true);

  // Ripple on every button
  on("pointerdown", e => {
    const b = e.target.closest("button, nav a");
    if (!b) return;
    const r = b.getBoundingClientRect(), dot = document.createElement("span");
    dot.className = "ripple";
    dot.style.left = e.clientX + "px";
    dot.style.top = e.clientY + "px";
    dot.style.setProperty("--s", Math.max(r.width, r.height) / 6);
    document.body.append(dot);
    dot.onanimationend = () => dot.remove();
  });

  // Stardust burst when something is completed
  const burst = (x, y, color) => {
    for (let i = 0; i < 16; i++) {
      const s = document.createElement("span"), a = i / 16 * Math.PI * 2, d = 25 + Math.random() * 40;
      s.className = "spark";
      s.style.cssText = `left:${x}px;top:${y}px;background:${color}`;
      document.body.append(s);
      s.animate([{ transform: "translate(0,0) scale(1)", opacity: 1 },
        { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 18}px) scale(0)`, opacity: 0 }],
        { duration: 600 + Math.random() * 300, easing: "cubic-bezier(.1,.7,.3,1)" }).onfinish = () => s.remove();
    }
  };
  on("change", e => {
    const box = e.target;
    if (box.type !== "checkbox") return;
    const lane = box.closest(".lane"), index = [...box.closest("ul").children].indexOf(box.closest("li"));
    if (box.checked) {
      const r = box.getBoundingClientRect();
      burst(r.x + r.width / 2, r.y + r.height / 2, lane.style.getPropertyValue("--c"));
      lane.querySelector(".orb").animate([{ scale: 1 }, { scale: 1.1 }, { scale: 1 }], { duration: 700, easing: spring });
    }
    setTimeout(() => lane.querySelectorAll("li")[index]?.animate(
      [{ transform: "scale(.95)" }, { transform: "scale(1.03)" }, { transform: "none" }], { duration: 450, easing: "ease-out" }));
  });

  // Delete slides out first, new items slide in
  on("click", e => {
    const del = e.target.closest(".del");
    if (!del) return;
    e.stopPropagation();
    del.closest("li").animate([{ opacity: 1 }, { opacity: 0, transform: "translateX(60px) scale(.9)" }],
      { duration: 320, easing: "ease-in", fill: "forwards" }).onfinish = () => del.onclick();
  });
  on("submit", e => setTimeout(() => e.target.closest(".lane")?.querySelector("li:last-child")?.animate(
    [{ opacity: 0, transform: "translateY(-18px) scale(.9)" }, { opacity: 1, transform: "none" }], { duration: 500, easing: spring })));

  // Changing day or week slides the content in from that side
  on("click", e => {
    const b = e.target.closest("#prev, #next, #prevWeek, #nextWeek, #todayBtn, #days button");
    if (!b) return;
    const from = b.id.startsWith("prev") ? -45 : b.id.startsWith("next") ? 45 : 0;
    setTimeout(() => document.querySelectorAll("#days button, #grid ul, #cheer, #range, #verdict, .report section").forEach((el, i) =>
      el.animate([{ opacity: 0, transform: `translate(${from}px, ${from ? 0 : 14}px)` }, { opacity: 1, transform: "none" }],
        { duration: 450, delay: Math.min(i * 35, 350), easing: "ease-out", fill: "backwards" })));
  });
})();
