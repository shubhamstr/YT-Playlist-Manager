const tabIdParam = new URLSearchParams(window.location.search).get("tabId")
const tabId = tabIdParam ? Number(tabIdParam) : NaN

if (Number.isInteger(tabId)) {
  // Reset popup for this tab so future icon clicks fire chrome.action.onClicked again
  chrome.action.setPopup({ tabId, popup: "" }).catch(() => {})
}

if (globalThis.YTI18N) {
  const i18n = globalThis.YTI18N
  const langSelect = document.getElementById("lang-select")

  const applyPopupLanguage = () => {
    const meta = i18n.getLanguageMeta(i18n.getLanguage())
    document.documentElement.lang = meta.code
    document.documentElement.dir = meta.dir
    document.title = i18n.t("ext.titleEnabled")
    i18n.applyToDOM(document)
    if (langSelect) {
      i18n.populateSelect(langSelect)
    }
  }

  i18n.onChange(applyPopupLanguage)

  if (langSelect) {
    langSelect.addEventListener("change", () => {
      i18n.setLanguage(langSelect.value)
    })
  }

  i18n.init().then(applyPopupLanguage).catch(applyPopupLanguage)
}
