// Sync button in the nav, and auto-sync on page load (see "Refresh
// behavior" in SPEC.md); loaded from base.html.

const syncForm = document.querySelector(".sync-form");
const syncButton = syncForm.querySelector("button");
const FAILED_KEY = "autoSyncFailed";

function markSyncFailed() {
  syncButton.classList.add("failed");
  syncButton.title = "Auto-sync failed";
  syncButton.setAttribute("aria-label", "Auto-sync failed");
}

// Disabled while the sync runs, so a second click can't start another
function startManualSync() {
  localStorage.removeItem(FAILED_KEY);
  syncButton.disabled = true;
}

async function runAutoSync() {
  syncButton.disabled = true;
  let ok = false;
  try {
    const response = await fetch(syncForm.action, { method: "POST", body: new FormData(syncForm) });
    ok = response.ok;
  } catch (error) {
    // Network error (offline): same as a failed sync
  }
  if (ok) {
    location.reload();
    return;
  }
  localStorage.setItem(FAILED_KEY, "1");
  syncButton.disabled = false;
  markSyncFailed();
}

syncForm.addEventListener("submit", startManualSync);
if (localStorage.getItem(FAILED_KEY)) {
  markSyncFailed();
} else if ("syncDue" in syncForm.dataset) {
  runAutoSync();
}
