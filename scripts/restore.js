document.documentElement.classList.add("js");
try {
  if (!new URLSearchParams(location.search).has("reset") &&
      JSON.parse(localStorage.getItem("mogch-record")).scroll > 0) {
    document.documentElement.classList.add("restoring");
    setTimeout(() => document.documentElement.classList.remove("restoring"), 2000);
  }
} catch (e) {}
