(() => {
  const STAGGER = 90;
  const MAX_DELAY = 540;

  let io = null;
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(
      (entries) => {
        let n = 0;
        entries.sort((a, b) =>
          a.target.compareDocumentPosition(b.target) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
        );
        entries.forEach((e) => {
          const el = e.target;
          if (e.isIntersecting) {
            el.style.animationDelay = `${Math.min(n++ * STAGGER, MAX_DELAY)}ms`;
            el.classList.add("in", "appear");
            io.unobserve(el);
          } else if (e.boundingClientRect.bottom <= 0) {
            el.classList.add("in");
            io.unobserve(el);
          }
        });
      },
      { rootMargin: "0px 0px -40px 0px" }
    );
  }

  window.watchReveal = (el) => {
    el.classList.remove("in", "appear");
    el.style.animationDelay = "";
    if (io) io.observe(el);
    else el.classList.add("in");
  };

  document
    .querySelectorAll(".dialogue > .line, .dialogue > .picture, .actions")
    .forEach(window.watchReveal);
})();