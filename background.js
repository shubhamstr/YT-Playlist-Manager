const PLAYLIST_URL_PREFIX = "https://www.youtube.com/playlist"

let badgeResetTimer = null

function showNotPlaylistBadge(tabId) {
  chrome.action.setBadgeBackgroundColor({ tabId, color: "#e53935" })
  chrome.action.setBadgeText({ tabId, text: "!" })
  chrome.action.setTitle({
    tabId,
    title: "YouTube Playlist Manager — open a YouTube playlist page first",
  })

  if (badgeResetTimer) clearTimeout(badgeResetTimer)
  badgeResetTimer = setTimeout(() => {
    chrome.action.setBadgeText({ tabId, text: "" }).catch(() => {})
    chrome.action
      .setTitle({ tabId, title: "YouTube Playlist Manager" })
      .catch(() => {})
  }, 2500)
}

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab || !tab.id) return

  if (!tab.url || !tab.url.startsWith(PLAYLIST_URL_PREFIX)) {
    showNotPlaylistBadge(tab.id)
    return
  }

  try {
    await chrome.tabs.sendMessage(tab.id, { type: "TOGGLE_PANEL" })
  } catch {
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content.js"],
      })
      await chrome.tabs.sendMessage(tab.id, { type: "OPEN_PANEL" })
    } catch (err) {
      console.error("[YT Playlist Manager] Failed to open panel:", err)
    }
  }
})
