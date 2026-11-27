let timeoutId;

function showStatus(elementId, text) {
  const statusEl = document.getElementById(elementId);
  if (!statusEl) return;
  statusEl.textContent = text;
  clearTimeout(timeoutId);
  timeoutId = setTimeout(() => {
    statusEl.textContent = "";
  }, 3000);
}

async function getMainIdFromTab(tabId) {
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => localStorage.getItem("dashllion_v4_player_id"),
  });
  return result;
}

async function changeMainIdFromTab(key) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const keyToId = localStorage.getItem(key);

  if (!keyToId || !tab?.url?.startsWith("https://dashllion.com")) return;

  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: (newId) => {
      localStorage.setItem("dashllion_v4_player_id", newId);
    },
    args: [keyToId],
  });

  showStatus("statusMsg1", "Changed accounts!");
  chrome.tabs.reload(tab.id);
}

function createAltButton(index) {
  const btn = document.createElement("button");
  btn.id = `alt${index}`;
  btn.textContent = `Account ${index}`;
  document.body.appendChild(btn);
}

document.addEventListener("DOMContentLoaded", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  // Restrict UI strictly to Dashllion
  if (!tab?.url || !tab.url.startsWith("https://dashllion.com")) {
    document.body.innerHTML = "<p style='padding:10px;'>This extension only works on <b>dashllion.com</b>.</p>";
    return;
  }

  // Save main account ID if not saved yet
  if (!localStorage.getItem("MAINACC")) {
    const result = await getMainIdFromTab(tab.id);
    if (result) {
      localStorage.setItem("MAINACC", result);
    }
  }

  // Render existing alt buttons
  for (let i = 1; i <= 3; i++) {
    if (localStorage.getItem(`Alt${i}`)) {
      createAltButton(i);
    }
  }

  const addButton = document.getElementById("addbutton");
  const mainBtn = document.getElementById("clickBtn");

  if (addButton) {
    addButton.addEventListener("click", () => {
      if (document.getElementById("alt1") && document.getElementById("alt2") && document.getElementById("alt3")) {
        showStatus("statusMsg", "3 Alt Accounts is the max. You can't have more.");
        return;
      }

      for (let i = 1; i <= 3; i++) {
        const key = `Alt${i}`;
        if (!localStorage.getItem(key)) {
          const accountId = crypto.randomUUID
            ? crypto.randomUUID()
            : Array.from(crypto.getRandomValues(new Uint8Array(24)), (n) => n.toString(16).padStart(2, "0")).join("");

          localStorage.setItem(key, accountId);
          createAltButton(i);
          break;
        }
      }
    });
  }

  if (mainBtn) {
    mainBtn.addEventListener("click", () => {
      changeMainIdFromTab("MAINACC");
    });
  }
});

document.body.addEventListener("click", (event) => {
  if (["alt1", "alt2", "alt3"].includes(event.target.id)) {
    const key = event.target.id.replace("alt", "Alt");
    changeMainIdFromTab(key);
  }
});

