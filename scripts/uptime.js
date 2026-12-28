const uptimeEl = document.getElementById("uptime");
if (uptimeEl) {
  const since = new Date(uptimeEl.dataset.since);

  const addMonths = (d, n) => {
    const r = new Date(d);
    r.setMonth(r.getMonth() + n);
    return r;
  };
  const addDays = (d, n) => {
    const r = new Date(d);
    r.setDate(r.getDate() + n);
    return r;
  };
  const dayNum = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());

  function updateUptime() {
    const now = new Date();

    let months =
      (now.getFullYear() - since.getFullYear()) * 12 +
      (now.getMonth() - since.getMonth());
    if (addMonths(since, months) > now) months--;
    months = Math.max(0, months);
    const monthAnchor = addMonths(since, months);

    let days = Math.round((dayNum(now) - dayNum(monthAnchor)) / 86400000);
    if (addDays(monthAnchor, days) > now) days--;
    days = Math.max(0, days);
    const dayAnchor = addDays(monthAnchor, days);

    const rest = Math.max(0, now - dayAnchor);
    const hours = Math.floor(rest / 3600000);
    const minutes = Math.floor((rest % 3600000) / 60000);

    const parts = [];
    if (months > 0) parts.push(`${months} міс`);
    if (days > 0) parts.push(`${days} дн`);
    if (hours > 0) parts.push(`${hours} год`);
    if (minutes > 0) parts.push(`${minutes} хв`);

    const text = parts.length ? parts.join(" ") : "0 хв";
    if (uptimeEl.textContent !== text) uptimeEl.textContent = text;
  }

  updateUptime();
  setInterval(updateUptime, 1000);
}



let restoreProgress = null;
const readyBtn = document.getElementById("ready-btn");
const readyCounter = document.getElementById("ready-counter");

if (readyBtn && readyCounter) {
  const TOTAL = 22;
  const OTHERS = 21;
  let count = 0;
  let youReady = false;
  let inView = false;
  let timer = null;
  let startTime = null;
  let plan = [];
  let finished = false;
  let stage = 0;
  const stages = document.querySelectorAll("template[data-stage]");
  const actions = readyBtn.closest(".actions");
  const dialogue = document.querySelector(".dialogue");

  const watch = (el) => (window.watchReveal ? window.watchReveal(el) : el.classList.add("in"));

  function playLines(tpl, after) {
    [...tpl.content.cloneNode(true).children].forEach((line) => {
      line.classList.remove("appear");
      dialogue.appendChild(line);
      watch(line);
    });
    if (after) after();
  }

  function showActions() {
    if (!actions) return;
    actions.hidden = false;
    watch(actions);
  }

  function showSecret() {
    const box = document.getElementById("secret-actions");
    if (!box) return;
    box.hidden = false;
    watch(box);
  }

  function reopenCounter() {
    count = 0;
    youReady = false;
    finished = false;
    startTime = null;
    readyBtn.disabled = false;
    render();
    showActions();
    schedule();
  }

  const votes = [...document.querySelectorAll(".vote")];
  let voteIdx = 0;

  function complete() {
    clearTimeout(timer);
    timer = null;
    const tpl = stages[stage++];
    if (tpl) {
      if (actions) actions.hidden = true;
      playLines(tpl, reopenCounter);
    } else if (voteIdx < votes.length) {
      startVoting(votes[voteIdx++]);
    }
    save.data.done = Math.min(stage, stages.length) + voteIdx;
    save.data.pressed = false;
    save.write();
  }

  function restore() {
    const { done, pressed, closed } = save.data;
    let voting = false;
    let ended = false;
    for (let i = 0; i < done; i++) {
      const tpl = stages[stage];
      if (tpl) {
        stage++;
        if (actions) actions.hidden = true;
        playLines(tpl);
        continue;
      }
      const vote = votes[voteIdx++];
      if (!vote) break;
      if (voteIdx > closed) {
        voting = true;
        startVoting(vote);
        break;
      }
      showFinished(vote);
      ended = vote.hasAttribute("data-final");
    }
    if (done && !voting) {
      if (ended) {
        if (actions) actions.hidden = true;
        showSecret();
      } else {
        reopenCounter();
      }
    }
    if (pressed && !voting && !ended) {
      youReady = true;
      readyBtn.disabled = true;
    }
  }

  function showFinished(vote) {
    if (actions) actions.hidden = true;
    vote.hidden = false;
    vote.querySelectorAll(".card-vote").forEach((b) => (b.disabled = true));
    showResults(vote);
    vote.querySelectorAll(".cherry-badge").forEach((b) => (b.hidden = false));
    const myVote = vote.querySelector(".card.voted .card-name")?.textContent.trim();
    const winner = pickWinner(vote);
    if (vote.hasAttribute("data-annul")) swapToCherry(vote, winner);
    addNominationIcon(vote, winner);
    keepOnlyWinner(vote, winner);
    dialogue.appendChild(vote);
    watch(vote);
    const tpl = vote.dataset.results && document.getElementById(vote.dataset.results);
    if (tpl) {
      applyVote(tpl, myVote);
      playLines(tpl);
    }
  }

  const VOTE_SECONDS = 30;
  const RESULTS_DELAY = 5000;
  const GLITCH_MS = 1400;
  const READ_BEFORE_PULSE = 2000;
  const READ_AFTER_PULSE = 1800;
  const PULSE_MS = 900;
  const PULSE_PEAK = 0.5;

  function openModal(vote) {
    vote.hidden = false;
    document.body.appendChild(vote);
    vote.classList.add("vote-modal");
    vote.setAttribute("role", "dialog");
    vote.setAttribute("aria-modal", "true");
    vote.setAttribute("tabindex", "-1");
    document.body.classList.add("modal-open");
    vote.scrollTop = 0;
    vote.focus({ preventScroll: true });
    showMoreHint(vote);
  }

  function showMoreHint(vote) {
    const hint = document.createElement("button");
    hint.type = "button";
    hint.className = "vote-more";
    hint.hidden = true;
    vote.appendChild(hint);
    const below = () =>
      [...vote.querySelectorAll(".cards > .card")].filter(
        (c) => c.getBoundingClientRect().bottom > window.innerHeight + 4
      );
    hint.addEventListener("click", () => {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      below()[0]?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
    });
    const tick = setInterval(() => {
      if (!vote.classList.contains("vote-modal")) {
        clearInterval(tick);
        hint.remove();
        return;
      }
      const n = below().length;
      const text = `Ще кандидати нижче: ${n} ↓`;
      if (hint.textContent !== text) hint.textContent = text;
      hint.hidden = !n || vote.style.overflow === "hidden";
    }, 200);
  }

  function preloadIcon(vote) {
    if (vote.dataset.icon) new Image().src = vote.dataset.icon;
  }

  function addNominationIcon(vote, winner) {
    const src = vote.dataset.icon;
    const top = winner.querySelector(".card-top");
    if (!src || !top || top.querySelector(".card-icon")) return null;
    const img = document.createElement("img");
    img.className = "card-icon";
    img.src = src;
    const nom = vote.dataset.nomination;
    img.alt = nom ? `Номінація «${nom}»` : "Номінація";
    winner.classList.add("has-icon");
    winner.appendChild(img);
    return img;
  }

  function closeModal(vote) {
    vote.classList.remove("vote-modal");
    vote.removeAttribute("role");
    vote.removeAttribute("aria-modal");
    vote.removeAttribute("tabindex");
    document.body.classList.remove("modal-open");
    dialogue.appendChild(vote);
    vote.classList.remove("appear");
    void vote.offsetWidth;
    vote.classList.add("in", "appear");
    vote.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function startVoting(vote) {
    if (actions) actions.hidden = true;
    const timerEl = vote.querySelector(".vote-timer");
    if (!timerEl) return;

    openModal(vote);
    preloadIcon(vote);

    const end = save.data.ends[vote.id] || Date.now() + VOTE_SECONDS * 1000;
    save.data.ends[vote.id] = end;
    save.write();
    const tick = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      timerEl.textContent = `Голосування закінчиться через ${left} с`;
      if (left <= 0) {
        clearInterval(iv);
        closeVoting(vote, timerEl);
      }
    };
    const iv = setInterval(tick, 250);
    tick();
  }

  function showResults(vote) {
    const cards = [...vote.querySelectorAll(".card[data-votes]")];
    const votesOf = (c) => Number(c.dataset.votes) + (c.classList.contains("voted") ? 1 : 0);
    const total = cards.reduce((s, c) => s + votesOf(c), 0);
    cards.forEach((card) => {
      const n = votesOf(card);
      const pct = total ? Math.round((n / total) * 100) : 0;
      const box = card.querySelector(".card-result");
      box.querySelector(".card-result-count").textContent = `Проголосувало: ${n}`;
      box.querySelector(".card-result-pct").textContent = `${pct}%`;
      const nameEl = card.querySelector(".card-name[data-final-name]");
      if (nameEl) nameEl.textContent = nameEl.dataset.finalName;
      card.classList.add("closed");
      box.hidden = false;
    });
  }

  function closeVoting(vote, timerEl) {
    save.data.closed = votes.indexOf(vote) + 1;
    save.write();
    timerEl.textContent = "Голосування закінчено";
    vote.querySelectorAll(".card-vote").forEach((b) => {
      if (!b.disabled) b.textContent = "Закрито";
      b.disabled = true;
    });
    showResults(vote);
    celebrate(vote);
    vote.querySelectorAll(".cherry-badge").forEach((b) => {
      b.hidden = false;
      b.classList.add("pop");
    });
    setTimeout(() => {
      const finish = async () => {
        const myVote = vote.querySelector(".card.voted .card-name")?.textContent.trim();
        const winner = await finale(vote);
        keepOnlyWinner(vote, winner);
        closeModal(vote);
        const tpl = vote.dataset.results && document.getElementById(vote.dataset.results);
        if (tpl) applyVote(tpl, myVote);
        if (tpl) playLines(tpl, vote.hasAttribute("data-final") ? showSecret : reopenCounter);
      };
      finish();
    }, RESULTS_DELAY);
  }

  function applyVote(tpl, myVote) {
    tpl.content.querySelectorAll("[data-if-voted]").forEach((el) => {
      if (el.dataset.ifVoted !== myVote) el.textContent = el.dataset.else;
    });
  }

  function pickWinner(vote) {
    const votesOf = (c) => Number(c.dataset.votes) + (c.classList.contains("voted") ? 1 : 0);
    return [...vote.querySelectorAll(".card[data-votes]")].reduce((a, b) =>
      votesOf(b) > votesOf(a) ? b : a
    );
  }

  function swapToCherry(vote, winner) {
    const tpl = vote.querySelector("template#annul-card");
    if (!tpl) return;
    const src = tpl.content.firstElementChild;
    winner.innerHTML = src.innerHTML;
    winner.setAttribute("style", src.getAttribute("style") || "");
  }

  async function finale(vote) {
    const winner = pickWinner(vote);
    const annul = vote.hasAttribute("data-annul");
    if (!winner) return winner;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (annul) swapToCherry(vote, winner);
      addNominationIcon(vote, winner);
      return winner;
    }

    const row = vote.querySelector(".cards");
    const timerEl = vote.querySelector(".vote-timer");
    const others = [...vote.querySelectorAll(".card[data-votes]")].filter((c) => c !== winner);
    const anims = [];
    const run = (el, frames, opts) => {
      const a = el.animate(frames, { fill: "forwards", ...opts });
      anims.push(a);
      return a.finished;
    };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));

    vote.style.overflow = "hidden";
    if (row) row.style.overflow = "visible";
    winner.style.position = "relative";
    winner.style.zIndex = "1";

    try {
      const w = winner.getBoundingClientRect();
      const stacked = row && getComputedStyle(row).flexDirection === "column";
      if (stacked) vote.scrollTop = 0;
      const t = (stacked ? vote : row || winner).getBoundingClientRect();
      const dx = t.left + t.width / 2 - (w.left + w.width / 2);
      const dy = t.top + t.height / 2 - (w.top + w.height / 2);
      const pos = `translate(${dx}px, ${dy}px)`;

      const fadeOut = [{ opacity: 1 }, { opacity: 0 }];
      const tasks = [
        run(winner, [{ transform: "translate(0px, 0px)" }, { transform: pos }], {
          duration: 900,
          easing: "cubic-bezier(0.65, 0, 0.35, 1)",
        }),
        ...others.map((c) => run(c, fadeOut, { duration: 600, easing: "ease" })),
      ];
      if (timerEl) tasks.push(run(timerEl, fadeOut, { duration: 400, easing: "ease" }));
      await Promise.all(tasks);

      if (timerEl) {
        const nom = vote.dataset.nomination;
        timerEl.textContent = nom ? `Виявилося, що "${nom}" це` : "І виграв:";
        await run(timerEl, [{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: "ease" });
      }
      await wait(READ_BEFORE_PULSE);

      if (annul) {
        await new Promise((r) =>
          glitch(() => {
            swapToCherry(vote, winner);
            winner.style.position = "relative";
            winner.style.zIndex = "1";
            r();
          })
        );
        await wait(300);
      }

      const icon = addNominationIcon(vote, winner);
      if (icon) {
        run(
          icon,
          [
            { opacity: 0, transform: "scale(0.5) rotate(-15deg)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: PULSE_MS * PULSE_PEAK, easing: "ease-out", fill: "both" }
        );
      }
      await run(
        winner,
        [
          { transform: `${pos} scale(1)` },
          { transform: `${pos} scale(1.04)`, offset: PULSE_PEAK },
          { transform: `${pos} scale(1)` },
        ],
        { duration: PULSE_MS, easing: "ease-in-out" }
      );

      await wait(READ_AFTER_PULSE);
      await run(vote, [{ opacity: 1 }, { opacity: 0 }], { duration: 350, easing: "ease" });
    } finally {
      anims.forEach((a) => a.cancel());
      vote.style.overflow = "";
      if (row) row.style.overflow = "";
      winner.style.position = "";
      winner.style.zIndex = "";
    }
    return winner;
  }

  function keepOnlyWinner(vote, winner) {
    if (!winner) return;
    const timerEl = vote.querySelector(".vote-timer");
    if (timerEl) timerEl.remove();
    vote.appendChild(winner);
    vote.querySelectorAll(".cards").forEach((r) => r.remove());
    winner.style.marginTop = "0";
  }

  function glitch(done) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      done();
      return;
    }
    document.body.classList.add("glitch");
    setTimeout(done, GLITCH_MS - 250);
    setTimeout(() => document.body.classList.remove("glitch"), GLITCH_MS);
  }

  function celebrate(vote) {
    if (typeof window.confetti !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = vote.getBoundingClientRect();
    const clamp = (v, max) => Math.min(Math.max(v, 0), max);
    window.confetti(
      clamp(r.left + r.width / 2, window.innerWidth),
      clamp(r.top + r.height / 2, window.innerHeight)
    );
  }

  function render() {
    const total = count + (youReady ? 1 : 0);
    readyCounter.textContent = `(готові ${total}/${TOTAL})`;
    if (total >= TOTAL && !finished) {
      finished = true;
      setTimeout(complete, 600);
    }
  }

  function delayFor(n) {
    if (n <= 13) return 50 + Math.random() * 70;
    if (n <= 19) return 250 + Math.random() * 300;
    if (n === 20) return 2000 + Math.random() * 1000;
    return 3500 + Math.random() * 1500;
  }

  const RUN_MS = 8000;

  function buildPlan() {
    const delays = Array.from({ length: OTHERS }, (_, i) => delayFor(i + 1));
    const k = RUN_MS / delays.reduce((a, b) => a + b, 0);
    let t = 0;
    return delays.map((d) => (t += d * k));
  }

  const canStart = () => inView && !document.hidden;

  function tick() {
    clearTimeout(timer);
    timer = null;
    if (startTime === null || count >= OTHERS) return;
    const elapsed = Date.now() - startTime;
    let n = count;
    while (n < OTHERS && plan[n] <= elapsed) n++;
    if (n !== count) {
      count = n;
      render();
    }
    if (count < OTHERS) {
      timer = setTimeout(tick, Math.max(0, plan[count] - elapsed));
    }
  }

  function schedule() {
    if (count >= OTHERS) return;
    if (startTime === null) {
      if (!canStart()) return;
      startTime = Date.now();
      plan = buildPlan();
    }
    tick();
  }

  readyBtn.addEventListener("click", () => {
    youReady = true;
    readyBtn.disabled = true;
    save.data.pressed = true;
    save.write();
    render();
  });

  document.addEventListener("visibilitychange", schedule);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        inView = entries[entries.length - 1].isIntersecting;
        schedule();
      },
      { threshold: 1 }
    ).observe(readyCounter);
  } else {
    inView = true;
    schedule();
  }

  restoreProgress = () => {
    restore();
    render();
  };
  render();
}
document.querySelectorAll(".vote").forEach((section) => {
  const buttons = section.querySelectorAll(".card-vote");

  function select(btn) {
    buttons.forEach((b) => {
      b.disabled = false;
      b.textContent = "Переголосувати";
    });
    section.querySelectorAll(".card.voted").forEach((c) => c.classList.remove("voted"));
    btn.closest(".card").classList.add("voted");
    btn.disabled = true;
    btn.textContent = "✓ Ваш голос";
  }

  buttons.forEach((btn, i) => btn.addEventListener("click", () => {
    select(btn);
    save.data.votes[section.id] = i;
    save.write();
  }));

  const def = section.querySelector(".card-vote[data-default]");
  if (def) select(def);
  const saved = buttons[save.data.votes[section.id]];
  if (saved) select(saved);
});

if (restoreProgress) restoreProgress();