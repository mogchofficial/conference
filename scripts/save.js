window.save = (() => {
  const KEY = "mogch-record";
  const data = { done: 0, pressed: false, closed: 0, votes: {}, ends: {}, scroll: 0 };

  try {
    if (new URLSearchParams(location.search).has("reset")) {
      localStorage.removeItem(KEY);
      history.replaceState(null, "", location.pathname);
    } else {
      Object.assign(data, JSON.parse(localStorage.getItem(KEY)));
    }
  } catch (e) {  }

  const write = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {}
  };

  history.scrollRestoration = "manual";
  const target = data.scroll;
  let ready = false;

  const rememberScroll = () => {
    if (!ready) return;
    data.scroll = window.scrollY;
    write();
  };
  const jump = () => window.scrollTo({ top: target, behavior: "instant" });

  document.addEventListener("DOMContentLoaded", () => {
    jump();
    document.documentElement.classList.remove("restoring");
  });
  window.addEventListener("load", () => {
    jump();
    ready = true;
  });
  window.addEventListener("scroll", rememberScroll, { passive: true });
  window.addEventListener("pagehide", rememberScroll);

  return { data, write };
})();
