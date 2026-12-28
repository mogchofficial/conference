(() => {
  const nav = document.querySelector(".dots");
  const find = (name) =>
    [...document.querySelectorAll(".chapter")].find((h) => h.textContent === name);
  const lock = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 7V5a4 4 0 0 1 8 0v2h1v8H3V7zm2 0h4V5a2 2 0 0 0-4 0z"/></svg>';
  let current = null;
  let pinned = null;
  let release = 0;
  const unpinSoon = () => {
    clearTimeout(release);
    release = setTimeout(() => { pinned = null; }, 250);
  };
  const dots = ["Підсумки року", "Номінації", "Плани на рік"].map((name) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "locked";
    b.setAttribute("aria-disabled", "true");
    b.setAttribute("aria-label", name + " (ще закрито)");
    b.innerHTML = `<span class="tip">${lock}${name}</span>`;
    b.addEventListener("click", () => {
      if (b.classList.contains("locked")) return;
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      find(name)?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
      b.blur();
      pinned = dots.find((d) => d.b === b);
      unpinSoon();
      update();
    });
    nav.appendChild(b);
    return { name, b };
  });
  function update() {
    let now = null;
    dots.forEach((dot) => {
      const h = find(dot.name);
      if (!h) return;
      const reached = h.closest(".line").classList.contains("in");
      const data = window.save?.data;
      const saved = data?.chapters ?? [];
      if (reached && data && !saved.includes(dot.name)) {
        data.chapters = [...saved, dot.name];
        window.save.write();
      }
      if (!reached && !saved.includes(dot.name)) return;
      if (dot.b.classList.contains("locked")) {
        dot.b.classList.remove("locked");
        dot.b.removeAttribute("aria-disabled");
        dot.b.setAttribute("aria-label", dot.name);
      }
      if (h.getBoundingClientRect().top < window.innerHeight / 2) now = dot;
    });
    if (pinned) now = pinned;
    if (now === current) return;
    current?.b.classList.remove("current", "flash");
    current?.b.removeAttribute("aria-current");
    current = now;
    if (!current) return;
    const b = current.b;
    b.classList.add("current", "flash");
    b.setAttribute("aria-current", "location");
    setTimeout(() => b.classList.remove("flash"), 2000);
  }

  window.addEventListener("scroll", () => {
    if (pinned) unpinSoon();
    update();
  }, { passive: true });
  setInterval(update, 200);
})();
