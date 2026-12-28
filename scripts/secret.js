const secretBtn = document.getElementById("secret-btn");
const secretModal = document.getElementById("secret-modal");

if (secretBtn && secretModal) {
  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function closeSecret() {
    if (!secretModal.open || secretModal.classList.contains("closing")) return;
    if (reduceMotion()) {
      secretModal.close();
      return;
    }
    secretModal.classList.add("closing");
    const onEnd = (e) => {
      if (e.animationName !== "secret-out") return;
      secretModal.removeEventListener("animationend", onEnd);
      secretModal.classList.remove("closing");
      secretModal.close();
    };
    secretModal.addEventListener("animationend", onEnd);
  }

  function openSecret() {
    secretModal.showModal();
    document.body.classList.add("modal-open");
  }

  const GLITCH_MS = 1400;
  let glitching = false;

  secretBtn.addEventListener("click", () => {
    if (glitching || secretModal.open) return;
    if (reduceMotion()) {
      openSecret();
      return;
    }
    glitching = true;
    document.body.classList.add("glitch");
    setTimeout(openSecret, GLITCH_MS - 250);
    setTimeout(() => {
      document.body.classList.remove("glitch");
      glitching = false;
    }, GLITCH_MS);
  });

  secretModal.querySelector("[data-close]").addEventListener("click", closeSecret);

  secretModal.addEventListener("click", (e) => {
    if (e.target === secretModal) closeSecret();
  });

  secretModal.addEventListener("cancel", (e) => {
    e.preventDefault();
    closeSecret();
  });

  secretModal.addEventListener("close", () => {
    document.body.classList.remove("modal-open");
  });
}