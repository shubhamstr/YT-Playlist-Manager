const ALLOWED_URL_PREFIXES = [
  "https://www.youtube.com/playlist",
  "https://www.youtube.com/watch",
]

let badgeResetTimer = null

function isAllowedUrl(url) {
  return (
    typeof url === "string" &&
    ALLOWED_URL_PREFIXES.some((prefix) => url.startsWith(prefix))
  )
}

function showNotAllowedBadge(tabId) {
  chrome.action.setBadgeBackgroundColor({ tabId, color: "#e53935" })
  chrome.action.setBadgeText({ tabId, text: "!" })
  chrome.action.setTitle({
    tabId,
    title:
      "YouTube Playlist Manager — works on playlist and watch screens only",
  })

  if (badgeResetTimer) clearTimeout(badgeResetTimer)
  badgeResetTimer = setTimeout(() => {
    chrome.action.setBadgeText({ tabId, text: "" }).catch(() => {})
    chrome.action
      .setTitle({ tabId, title: "YouTube Playlist Manager" })
      .catch(() => {})
  }, 2500)
}

async function showNotAllowedPopup(tab) {
  const popupUrl = `popup.html?tabId=${encodeURIComponent(tab.id)}`
  try {
    await chrome.action.setPopup({ tabId: tab.id, popup: popupUrl })
    const options =
      typeof tab.windowId === "number" ? { windowId: tab.windowId } : undefined
    await chrome.action.openPopup(options)
  } catch (err) {
    console.warn(
      "[YT Playlist Manager] Could not open popup, falling back to badge:",
      err
    )
    await chrome.action.setPopup({ tabId: tab.id, popup: "" }).catch(() => {})
    showNotAllowedBadge(tab.id)
  }
}

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab || !tab.id) return

  if (!isAllowedUrl(tab.url)) {
    await showNotAllowedPopup(tab)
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
