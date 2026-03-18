const browserAPI = window.browser || window.chrome;

const statusEl = document.getElementById("status");
const clientIdEl = document.getElementById("clientId");
const connectBtn = document.getElementById("connect");
const disconnectBtn = document.getElementById("disconnect");

function updateUI(connected, clientId = null) {

  if (connected) {
    statusEl.textContent = "🟢 Connected";
    statusEl.className = "status connected";
    connectBtn.disabled = true;
    disconnectBtn.disabled = false;
    clientIdEl.textContent = "Client ID: " + clientId;
  } else {
    statusEl.textContent = "🔴 Disconnected";
    statusEl.className = "status disconnected";
    connectBtn.disabled = false;
    disconnectBtn.disabled = true;
    clientIdEl.textContent = "Client ID: -";
  }
}

function sendCommand(command) {
  browserAPI.tabs.query({ active: true, currentWindow: true })
    .then((tabs) => {
      browserAPI.tabs.sendMessage(tabs[0].id, { command });
    });
}

connectBtn.addEventListener("click", () => {
  sendCommand("connect");
});

disconnectBtn.addEventListener("click", () => {
  sendCommand("disconnect");
});

// Listen for status updates from content script
browserAPI.runtime.onMessage.addListener((message) => {
  if (message.type === "status") {
    updateUI(message.connected, message.clientId);
  }
});