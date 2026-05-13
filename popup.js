// popup.js - FB Stay Still

const toggle = document.getElementById('toggle');
const statusCard = document.getElementById('statusCard');
const statusText = document.getElementById('statusText');
const domainEl = document.getElementById('domain');

// Hiện domain tab hiện tại
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  if (tabs[0]?.url) {
    try {
      const url = new URL(tabs[0].url);
      domainEl.textContent = url.hostname;
    } catch {
      domainEl.textContent = '—';
    }
  }
});

// Load trạng thái đã lưu
chrome.storage.local.get(['enabled'], (result) => {
  const enabled = result.enabled !== false; // default: true
  setUI(enabled);
  toggle.checked = enabled;
});

toggle.addEventListener('change', () => {
  const enabled = toggle.checked;
  chrome.storage.local.set({ enabled });
  setUI(enabled);
});

function setUI(enabled) {
  if (enabled) {
    statusCard.classList.remove('off');
    statusText.textContent = 'ĐANG BẢO VỆ';
  } else {
    statusCard.classList.add('off');
    statusText.textContent = 'TẮT';
  }
}
