const readyBtn = document.getElementById("ready-btn");
const readyCounter = document.getElementById("ready-counter");

if (readyBtn && readyCounter) {
  const TOTAL = 22;

  function delayFor(n) {
    if (n <= 14) return 50 + Math.random() * 70;
    if (n <= 20) return 350 + Math.random() * 450;
    if (n === 21) return 6000 + Math.random() * 3000;
    return 14000 + Math.random() * 6000;
  }

  function countTo(n) {
    if (n > 21) return;
    setTimeout(() => {
      readyCounter.textContent = `${n}/${TOTAL}`;
      countTo(n + 1);
    }, delayFor(n));
  }

  readyBtn.addEventListener("click", () => {
    readyBtn.disabled = true;
    countTo(1);
  });
}