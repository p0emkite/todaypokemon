(() => {
  const notice = document.getElementById("updateNotice");
  if (!notice || new URLSearchParams(location.search).has("preview")) return;
  const key = "todayPokemon:releaseSeen:" + notice.dataset.release;
  try {
    if (localStorage.getItem(key) === "1") return;
  } catch { /* private browsing: still show the notice */ }
  const acknowledge = () => {
    try { localStorage.setItem(key, "1"); } catch { /* storage may be disabled */ }
    notice.close();
  };
  document.getElementById("updateNoticeDone").addEventListener("click", acknowledge);
  notice.addEventListener("cancel", event => {
    event.preventDefault(); // Acknowledge explicitly before recording the version.
  });
  // Let the game finish initializing before opening the modal.
  document.addEventListener("DOMContentLoaded", () => {
    if (!notice.open) notice.showModal();
  }, { once: true });
})();
