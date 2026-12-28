importScripts("i18n.js")

const ALLOWED_URL_PREFIXES = [
  "https://www.youtube.com/playlist",
  "https://www.youtube.com/watch",
]

const ENABLED_ICONS = {
  16: "icons/icon16.png",
  32: "icons/icon32.png",
  48: "icons/icon48.png",
  128: "icons/icon128.png",
}

const DISABLED_ICONS = {
  16: "icons/icon16-disabled.png",
  32: "icons/icon32-disabled.png",
  48: "icons/icon48-disabled.png",
  128: "icons/icon128-disabled.png",
}

function getEnabledTitle() {
  return globalThis.YTI18N
    ? globalThis.YTI18N.t("ext.titleEnabled")
    : "YouTube Playlist Manager"
}

function getDisabledTitle() {
  return globalThis.YTI18N
    ? globalThis.YTI18N.t("ext.titleDisabled")
    : "YouTube Playlist Manager — works on playlist and watch screens only"
}

let badgeResetTimer = null

function isAllowedUrl(url) {
  return (
    typeof url === "string" &&
    ALLOWED_URL_PREFIXES.some((prefix) => url.startsWith(prefix))
  )
}

function updateActionIcon(tabId, url) {
  if (typeof tabId !== "number") return
  const allowed = isAllowedUrl(url)

  chrome.action
    .setIcon({
      tabId,
      path: allowed ? ENABLED_ICONS : DISABLED_ICONS,
    })
    .catch(() => {})

  chrome.action
    .setTitle({
      tabId,
      title: allowed ? getEnabledTitle() : getDisabledTitle(),
    })
    .catch(() => {})
}

async function refreshAllTabsIcons() {
  try {
    const tabs = await chrome.tabs.query({})
    for (const tab of tabs) {
      if (typeof tab.id === "number") {
        updateActionIcon(tab.id, tab.url)
      }
    }
  } catch (err) {
    console.warn("[YT Playlist Manager] Failed to refresh tab icons:", err)
  }
}

chrome.runtime.onInstalled.addListener(refreshAllTabsIcons)
chrome.runtime.onStartup.addListener(refreshAllTabsIcons)

if (globalThis.YTI18N) {
  globalThis.YTI18N.onChange(() => {
    refreshAllTabsIcons()
  })
  globalThis.YTI18N.init().catch(() => {})
}

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  try {
    const tab = await chrome.tabs.get(tabId)
    updateActionIcon(tabId, tab.url)
  } catch {
    // Tab may have closed before get() resolved
  }
})

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (
    changeInfo.url ||
    changeInfo.status === "loading" ||
    changeInfo.status === "complete"
  ) {
    updateActionIcon(tabId, changeInfo.url || tab.url)
  }
})

function showNotAllowedBadge(tabId) {
  chrome.action.setBadgeBackgroundColor({ tabId, color: "#e53935" })
  chrome.action.setBadgeText({ tabId, text: "!" })
  chrome.action.setTitle({
    tabId,
    title: getDisabledTitle(),
  })

  if (badgeResetTimer) clearTimeout(badgeResetTimer)
  badgeResetTimer = setTimeout(() => {
    chrome.action.setBadgeText({ tabId, text: "" }).catch(() => {})
    chrome.action.setTitle({ tabId, title: getDisabledTitle() }).catch(() => {})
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

  updateActionIcon(tab.id, tab.url)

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
        files: ["i18n.js", "content.js"],
      })
      await chrome.tabs.sendMessage(tab.id, { type: "OPEN_PANEL" })
    } catch (err) {
      console.error("[YT Playlist Manager] Failed to open panel:", err)
    }
  }
})
