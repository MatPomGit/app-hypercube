import("./main.mjs").catch(() => {
  const status = document.getElementById("status");
  status.textContent = "The explorer could not start. Reload or use a current browser.";
  status.dataset.error = "true";
});
