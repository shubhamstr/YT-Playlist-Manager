const tabIdParam = new URLSearchParams(window.location.search).get("tabId")
const tabId = tabIdParam ? Number(tabIdParam) : NaN

if (Number.isInteger(tabId)) {
  // Reset popup for this tab so future icon clicks fire chrome.action.onClicked again
  chrome.action.setPopup({ tabId, popup: "" }).catch(() => {})
}
