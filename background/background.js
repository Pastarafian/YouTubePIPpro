// YouTube PiP Pro v3.1.0 — Background Script (Scoped Strictly to YouTube Origins)

function isYouTubeUrl(url) {
  return Boolean(url && (url.includes('youtube.com') || url.includes('youtu.be')));
}

browser.browserAction.onClicked.addListener((tab) => {
  if (tab && isYouTubeUrl(tab.url)) {
    browser.tabs.sendMessage(tab.id, { action: 'toggle-assistant' }).catch(() => {});
  }
});

browser.commands.onCommand.addListener((command) => {
  browser.tabs.query({ active: true, currentWindow: true }).then((tabs) => {
    if (!tabs[0] || !isYouTubeUrl(tabs[0].url)) return;
    if (command === 'toggle-pip') {
      browser.tabs.sendMessage(tabs[0].id, { action: 'toggle-pip' }).catch(() => {});
    } else if (command === 'toggle-assistant') {
      browser.tabs.sendMessage(tabs[0].id, { action: 'toggle-assistant' }).catch(() => {});
    }
  });
});
