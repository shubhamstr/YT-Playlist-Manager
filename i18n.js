(function (root) {
  if (root.YTI18N) return

  const STORAGE_KEY = "ybLanguage"
  const DEFAULT_LANG = "en"

  // Top 20 world languages + all 22 Eighth Schedule Indian languages + additional state official languages.
  // Languages appearing in both (e.g., Hindi, Bengali, Urdu, Marathi, Telugu, Tamil) are listed once in the
  // Indian Languages group when deduplicating the dropdown, or shown via their group tag.
  const LANGUAGES = [
    // World Languages (excluding those also listed under Indian Languages to avoid duplicates)
    { code: "en", name: "English", nativeName: "English", dir: "ltr", group: "world" },
    { code: "zh-CN", name: "Chinese (Simplified)", nativeName: "简体中文", dir: "ltr", group: "world" },
    { code: "zh-TW", name: "Chinese (Traditional)", nativeName: "繁體中文", dir: "ltr", group: "world" },
    { code: "es", name: "Spanish", nativeName: "Español", dir: "ltr", group: "world" },
    { code: "fr", name: "French", nativeName: "Français", dir: "ltr", group: "world" },
    { code: "ar", name: "Arabic", nativeName: "العربية", dir: "rtl", group: "world" },
    { code: "pt", name: "Portuguese", nativeName: "Português", dir: "ltr", group: "world" },
    { code: "ru", name: "Russian", nativeName: "Русский", dir: "ltr", group: "world" },
    { code: "id", name: "Indonesian", nativeName: "Bahasa Indonesia", dir: "ltr", group: "world" },
    { code: "de", name: "German", nativeName: "Deutsch", dir: "ltr", group: "world" },
    { code: "ja", name: "Japanese", nativeName: "日本語", dir: "ltr", group: "world" },
    { code: "sw", name: "Swahili", nativeName: "Kiswahili", dir: "ltr", group: "world" },
    { code: "tr", name: "Turkish", nativeName: "Türkçe", dir: "ltr", group: "world" },
    { code: "vi", name: "Vietnamese", nativeName: "Tiếng Việt", dir: "ltr", group: "world" },
    { code: "ko", name: "Korean", nativeName: "한국어", dir: "ltr", group: "world" },
    { code: "it", name: "Italian", nativeName: "Italiano", dir: "ltr", group: "world" },
    { code: "fa", name: "Persian", nativeName: "فارسی", dir: "rtl", group: "world" },
    { code: "th", name: "Thai", nativeName: "ไทย", dir: "ltr", group: "world" },
    { code: "pl", name: "Polish", nativeName: "Polski", dir: "ltr", group: "world" },

    // Indian Languages (all 22 Eighth Schedule + key additional state official languages)
    { code: "hi", name: "Hindi", nativeName: "हिन्दी", dir: "ltr", group: "india" },
    { code: "bn", name: "Bengali", nativeName: "বাংলা", dir: "ltr", group: "india" },
    { code: "te", name: "Telugu", nativeName: "తెలుగు", dir: "ltr", group: "india" },
    { code: "mr", name: "Marathi", nativeName: "मराठी", dir: "ltr", group: "india" },
    { code: "ta", name: "Tamil", nativeName: "தமிழ்", dir: "ltr", group: "india" },
    { code: "ur", name: "Urdu", nativeName: "اردو", dir: "rtl", group: "india" },
    { code: "gu", name: "Gujarati", nativeName: "ગુજરાતી", dir: "ltr", group: "india" },
    { code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ", dir: "ltr", group: "india" },
    { code: "ml", name: "Malayalam", nativeName: "മലയാളം", dir: "ltr", group: "india" },
    { code: "or", name: "Odia", nativeName: "ଓଡ଼ିଆ", dir: "ltr", group: "india" },
    { code: "pa", name: "Punjabi", nativeName: "ਪੰਜਾਬੀ", dir: "ltr", group: "india" },
    { code: "as", name: "Assamese", nativeName: "অসমীয়া", dir: "ltr", group: "india" },
    { code: "mai", name: "Maithili", nativeName: "मैथिली", dir: "ltr", group: "india" },
    { code: "sat", name: "Santali", nativeName: "ᱥᱟᱱᱛᱟᱲᱤ", dir: "ltr", group: "india" },
    { code: "ks", name: "Kashmiri", nativeName: "کٲشُر", dir: "rtl", group: "india" },
    { code: "ne", name: "Nepali", nativeName: "नेपाली", dir: "ltr", group: "india" },
    { code: "kok", name: "Konkani", nativeName: "कोंकणी", dir: "ltr", group: "india" },
    { code: "sd", name: "Sindhi", nativeName: "سنڌي", dir: "rtl", group: "india" },
    { code: "doi", name: "Dogri", nativeName: "डोगरी", dir: "ltr", group: "india" },
    { code: "mni", name: "Manipuri (Meitei)", nativeName: "ꯃꯩꯇꯩꯂꯣꯟ", dir: "ltr", group: "india" },
    { code: "brx", name: "Bodo", nativeName: "बड़ो", dir: "ltr", group: "india" },
    { code: "sa", name: "Sanskrit", nativeName: "संस्कृतम्", dir: "ltr", group: "india" },
    // Additional state official languages
    { code: "lus", name: "Mizo", nativeName: "Mizo", dir: "ltr", group: "india" },
    { code: "kha", name: "Khasi", nativeName: "Khasi", dir: "ltr", group: "india" },
    { code: "grt", name: "Garo", nativeName: "A·chik", dir: "ltr", group: "india" },
    { code: "trp", name: "Kokborok", nativeName: "Kokborok", dir: "ltr", group: "india" },
  ]

  const LANGUAGE_MAP = new Map(LANGUAGES.map((lang) => [lang.code, lang]))

  // Embedded English fallback so UI text always renders immediately even before async load finishes.
  const FALLBACK_EN = {
    "ext.titleEnabled": "YouTube Playlist Manager",
    "ext.titleDisabled": "YouTube Playlist Manager — works on playlist and watch screens only",
    "popup.notice": "This extension will work on playlist and watch screens only.",
    "popup.hint": "Open a YouTube playlist or watch page and click the extension icon again.",
    "footer.howToPrefix": "Don't know how to use? See",
    "footer.howToLink": "How-to video",
    "footer.coffeePrefix": "Is this extension helpful?",
    "footer.coffeeLink": "Please buy me a coffee!",
    "panel.title": "YT Playlist Manager",
    "panel.selectedCount": "{count} selected",
    "lang.label": "Language",
    "lang.searchPlaceholder": "Search language...",
    "lang.noResults": "No languages found",
    "lang.groupWorld": "World Languages",
    "lang.groupIndia": "Indian Languages",
    "lang.loadError": "Could not load selected language. Falling back to English.",
    "header.toggleFilters": "Toggle selection filters",
    "header.close": "Close panel",
    "toolbar.ariaLabel": "Playlist actions",
    "action.selectPage": "Select all videos on this page",
    "action.unselectAll": "Unselect all selected videos",
    "action.move": "Add/Move selected videos to playlist",
    "action.watchLater": "Add all videos to Watch Later",
    "action.remove": "Delete selected videos",
    "action.removeAll": "Delete all videos in playlist",
    "confirm.yes": "Yes",
    "confirm.no": "No",
    "confirm.defaultRequiredError": "Please enter a value.",
    "filter.autoSelectAll": "Auto-select entire playlist",
    "filter.selectUnavailable": "Select unavailable (deleted/private) videos",
    "filter.titlePlaceholder": "Title contains...",
    "filter.selectTitle": "Select videos matching title",
    "filter.channelPlaceholder": "Channel contains...",
    "filter.selectChannel": "Select videos from channel",
    "filter.minPlaceholder": "Min (min)",
    "filter.minAria": "Minimum duration in minutes",
    "filter.maxPlaceholder": "Max (min)",
    "filter.maxAria": "Maximum duration in minutes",
    "filter.selectDuration": "Select videos within min/max duration",
    "status.durationMissing": "Enter a min and/or max duration.",
    "status.durationInvalid": "Enter valid non-negative duration values.",
    "status.durationRangeError": "Min duration cannot exceed max duration.",
    "status.noVideosPage": "No videos found on this page.",
    "confirm.selectPage": "Select all {count} videos on this page?",
    "status.selectedPage": "Selected {count} videos on this page.",
    "status.noneSelected": "No videos are currently selected.",
    "confirm.unselectAll": "Unselect all {count} selected video(s)?",
    "status.unselectedAll": "Unselected {count} video(s).",
    "confirm.autoSelectAll": "Scroll to load and select all videos in this playlist?",
    "status.loadingPlaylist": "Loading entire playlist...",
    "status.autoSelectedAll": "Auto-selected all {count} videos in this playlist.",
    "status.titleKeywordRequired": "Enter a title keyword first.",
    "confirm.selectByTitle": "Select videos with title containing \"{keyword}\"?",
    "status.selectedByTitle": "Selected {count} videos with title containing \"{keyword}\".",
    "status.channelKeywordRequired": "Enter a channel keyword first.",
    "confirm.selectByChannel": "Select videos from channels containing \"{keyword}\"?",
    "status.selectedByChannel": "Selected {count} videos from channels containing \"{keyword}\".",
    "duration.between": "between {min} and {max} minute(s)",
    "duration.minOnly": "≥ {min} minute(s)",
    "duration.maxOnly": "≤ {max} minute(s)",
    "confirm.selectByDuration": "Select videos with duration {desc}?",
    "status.selectedByDuration": "Selected {count} videos with duration {desc}.",
    "confirm.selectUnavailable": "Select all unavailable (deleted/private) videos on this page?",
    "status.selectedUnavailable": "Selected {count} unavailable (deleted/private) videos.",
    "status.noVideosSelected": "No videos selected.",
    "confirm.bulkRemove": "Delete {count} selected video(s) from this playlist?",
    "status.deletingProgress": "Deleting video {current} of {total}...",
    "status.removedSummary": "Requested removal of {removed} of {total} videos. Page may update automatically.",
    "confirm.removeAll": "Load and delete ALL videos from this playlist? This cannot be undone.",
    "status.noVideosPlaylist": "No videos found in this playlist.",
    "status.alreadyWatchLater": "These videos are already in Watch Later.",
    "confirm.watchLater": "Load and add all videos in this playlist to Watch Later?",
    "status.watchLaterProgress": "Adding to Watch Later ({current} of {total})...",
    "status.watchLaterAdded": "Added {added} of {total} videos to Watch Later.",
    "status.watchLaterAlready": "{count} were already saved.",
    "status.watchLaterFailed": "{count} could not be processed.",
    "confirm.bulkMove": "Add/move {count} selected video(s) to playlist:",
    "confirm.bulkMovePlaceholder": "Target playlist name (or part of it)",
    "confirm.bulkMoveRequired": "Enter a playlist name first.",
    "status.bulkMoveProgress": "Adding/moving video {current} of {total}...",
    "status.bulkMoveSummary": "Processed {matched} of {total} videos for playlist \"{name}\".",
  }

  const localeCache = new Map([[DEFAULT_LANG, FALLBACK_EN]])
  let currentLang = DEFAULT_LANG
  let currentMessages = FALLBACK_EN
  const listeners = new Set()

  function getLanguageMeta(code) {
    return LANGUAGE_MAP.get(code) || LANGUAGE_MAP.get(DEFAULT_LANG)
  }

  function normalizeLang(code) {
    return LANGUAGE_MAP.has(code) ? code : DEFAULT_LANG
  }

  function getStorageArea() {
    if (typeof chrome !== "undefined" && chrome.storage) {
      return chrome.storage.sync || chrome.storage.local
    }
    return null
  }

  async function loadLocale(code) {
    const valid = normalizeLang(code)
    if (localeCache.has(valid)) {
      return { code: valid, messages: localeCache.get(valid), fallback: false }
    }

    if (typeof chrome === "undefined" || !chrome.runtime || !chrome.runtime.getURL) {
      return { code: DEFAULT_LANG, messages: FALLBACK_EN, fallback: true }
    }

    try {
      const url = chrome.runtime.getURL(`locales/${valid}.json`)
      const res = await fetch(url)
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`)
      }
      const data = await res.json()
      const merged = { ...FALLBACK_EN, ...data }
      localeCache.set(valid, merged)
      return { code: valid, messages: merged, fallback: false }
    } catch (err) {
      console.warn(`[YT Playlist Manager] Failed to load locale "${valid}":`, err)
      return { code: DEFAULT_LANG, messages: FALLBACK_EN, fallback: true }
    }
  }

  function format(template, vars) {
    if (!vars) return template
    return template.replace(/\{(\w+)\}/g, (match, name) =>
      Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match
    )
  }

  function t(key, vars) {
    const template =
      (currentMessages && Object.prototype.hasOwnProperty.call(currentMessages, key)
        ? currentMessages[key]
        : null) ||
      (Object.prototype.hasOwnProperty.call(FALLBACK_EN, key)
        ? FALLBACK_EN[key]
        : key)
    return format(template, vars)
  }

  function notifyListeners() {
    const meta = getLanguageMeta(currentLang)
    listeners.forEach((fn) => {
      try {
        fn(currentLang, meta)
      } catch (err) {
        console.warn("[YT Playlist Manager] Language listener error:", err)
      }
    })
  }

  async function applyLanguage(code, options = {}) {
    const { persist = false } = options
    const loaded = await loadLocale(code)
    currentLang = loaded.code
    currentMessages = loaded.messages

    if (persist) {
      const area = getStorageArea()
      if (area) {
        try {
          await area.set({ [STORAGE_KEY]: currentLang })
        } catch {
          // Ignore storage quota/availability errors
        }
      }
    }

    notifyListeners()
    return {
      code: currentLang,
      meta: getLanguageMeta(currentLang),
      fallback: loaded.fallback,
    }
  }

  async function init() {
    const area = getStorageArea()
    let savedLang = DEFAULT_LANG
    if (area) {
      try {
        const result = await area.get({ [STORAGE_KEY]: DEFAULT_LANG })
        if (result && typeof result[STORAGE_KEY] === "string") {
          savedLang = result[STORAGE_KEY]
        }
      } catch {
        // Fallback to default language
      }
    }
    return applyLanguage(savedLang, { persist: false })
  }

  function onChange(listener) {
    if (typeof listener === "function") {
      listeners.add(listener)
    }
    return () => listeners.delete(listener)
  }

  function formatOptionLabel(lang) {
    return lang.nativeName === lang.name
      ? lang.name
      : `${lang.nativeName} (${lang.name})`
  }

  function populateSelect(selectEl) {
    if (!selectEl) return
    selectEl.textContent = ""

    const worldGroup = document.createElement("optgroup")
    worldGroup.label = t("lang.groupWorld")

    const indiaGroup = document.createElement("optgroup")
    indiaGroup.label = t("lang.groupIndia")

    for (const lang of LANGUAGES) {
      const opt = document.createElement("option")
      opt.value = lang.code
      opt.textContent = formatOptionLabel(lang)
      opt.dir = lang.dir
      if (lang.group === "india") {
        indiaGroup.appendChild(opt)
      } else {
        worldGroup.appendChild(opt)
      }
    }

    selectEl.appendChild(worldGroup)
    selectEl.appendChild(indiaGroup)
    selectEl.value = currentLang
  }

  function applyToDOM(container) {
    if (!container || typeof container.querySelectorAll !== "function") return

    container.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.getAttribute("data-i18n"))
    })
    container.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      el.setAttribute("placeholder", t(el.getAttribute("data-i18n-placeholder")))
    })
    container.querySelectorAll("[data-i18n-tooltip]").forEach((el) => {
      el.setAttribute("data-tooltip", t(el.getAttribute("data-i18n-tooltip")))
    })
    container.querySelectorAll("[data-i18n-aria-label]").forEach((el) => {
      el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria-label")))
    })
  }

  // Listen for language changes triggered in another tab, popup, or panel.
  if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "sync" && areaName !== "local") return
      if (!changes[STORAGE_KEY]) return
      const next = changes[STORAGE_KEY].newValue
      if (typeof next === "string" && normalizeLang(next) !== currentLang) {
        applyLanguage(next, { persist: false })
      }
    })
  }

  root.YTI18N = {
    LANGUAGES,
    DEFAULT_LANG,
    STORAGE_KEY,
    getLanguage: () => currentLang,
    getLanguageMeta,
    t,
    init,
    setLanguage: (code) => applyLanguage(code, { persist: true }),
    onChange,
    populateSelect,
    applyToDOM,
  }
})(typeof globalThis !== "undefined" ? globalThis : window)
