(() => {
  const counter = document.getElementById("ready-counter");
  const box = counter.parentElement;
  const button = document.getElementById("ready-btn");
  const title = document.getElementById("ready-title");
  const update = () => {
    const m = counter.textContent.match(/(\d+)\s*\/\s*(\d+)/);
    if (!m) return;
    const n = +m[1], all = +m[2];
    box.style.setProperty("--p", n / all);
    title.textContent = n >= all ? "Усі готові, починаємо!"
      : button.disabled ? "Чекаємо на інших..."
      : n === all - 1 ? "Чекаємо тільки на Вас!" : "Усі збираються...";
  };
  new MutationObserver(update).observe(counter, { childList: true, characterData: true, subtree: true });
  update();
})();
