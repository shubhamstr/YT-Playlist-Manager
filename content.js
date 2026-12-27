if (!window.__ytBulkManagerLoaded) {
  window.__ytBulkManagerLoaded = true
  console.log("[YT Playlist Manager] content script loaded")

  const darkModeMedia = window.matchMedia("(prefers-color-scheme: dark)")

  // Small helper
  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  // Detect whether the page is currently in dark mode (YouTube theme first, OS fallback)
  function isDarkMode() {
    if (document.documentElement.hasAttribute("dark")) {
      return true
    }

    for (const el of [document.documentElement, document.body]) {
      if (!el) continue
      const bg = getComputedStyle(el).backgroundColor
      const match =
        bg &&
        bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/)
      if (!match) continue
      const [, r, g, b, a] = match
      const alpha = a === undefined ? 1 : parseFloat(a)
      if (alpha > 0.1) {
        const luminance = (0.299 * +r + 0.587 * +g + 0.114 * +b) / 255
        return luminance < 0.5
      }
    }

    return darkModeMedia.matches
  }

  // Inject shared light/dark styles once
  function ensureStyles() {
    if (document.getElementById("yt-bulk-styles")) return

    const style = document.createElement("style")
    style.id = "yt-bulk-styles"
    style.textContent = `
      .yt-bulk-checkbox {
        width: 20px;
        height: 20px;
        margin-right: 12px;
        cursor: pointer;
        flex-shrink: 0;
        color-scheme: light;
        accent-color: #1e88e5;
      }

      .yt-bulk-checkbox.yb-dark {
        color-scheme: dark;
        accent-color: #3ea6ff;
      }

      #yt-bulk-panel {
        --yb-bg: #ffffff;
        --yb-text: #0f0f0f;
        --yb-text-muted: #606060;
        --yb-border: #d9d9d9;
        --yb-input-bg: #ffffff;
        --yb-input-border: #cccccc;
        --yb-btn-bg: #f2f2f2;
        --yb-btn-hover: #e5e5e5;
        --yb-btn-text: #0f0f0f;
        --yb-close-hover: rgba(0, 0, 0, 0.08);
        --yb-shadow: 0 2px 12px rgba(0, 0, 0, 0.2);

        position: fixed;
        top: 80px;
        right: 20px;
        z-index: 9999999;
        background: var(--yb-bg);
        color: var(--yb-text);
        border: 1px solid var(--yb-border);
        padding: 12px;
        border-radius: 10px;
        box-shadow: var(--yb-shadow);
        font-family: Arial, sans-serif;
        font-size: 12px;
        width: 240px;
        max-width: 260px;
        box-sizing: border-box;
        color-scheme: light;
      }

      #yt-bulk-panel[data-theme="dark"] {
        --yb-bg: #212121;
        --yb-text: #f1f1f1;
        --yb-text-muted: #aaaaaa;
        --yb-border: #3d3d3d;
        --yb-input-bg: #121212;
        --yb-input-border: #444444;
        --yb-btn-bg: #2f2f2f;
        --yb-btn-hover: #3f3f3f;
        --yb-btn-text: #f1f1f1;
        --yb-close-hover: rgba(255, 255, 255, 0.12);
        --yb-shadow: 0 4px 16px rgba(0, 0, 0, 0.55);

        color-scheme: dark;
      }

      #yt-bulk-panel .yb-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 8px;
      }

      #yt-bulk-panel .yb-title {
        font-weight: bold;
        font-size: 13px;
      }

      #yt-bulk-panel #yb-close {
        background: none;
        border: none;
        color: var(--yb-text);
        font-size: 14px;
        cursor: pointer;
        padding: 2px 5px;
        margin: 0;
        line-height: 1;
        border-radius: 4px;
        width: auto;
      }

      #yt-bulk-panel #yb-close:hover {
        background: var(--yb-close-hover);
      }

      #yt-bulk-panel hr {
        border: none;
        border-top: 1px solid var(--yb-border);
        margin: 8px 0;
      }

      #yt-bulk-panel .yb-label {
        margin-bottom: 4px;
        color: var(--yb-text-muted);
      }

      #yt-bulk-panel .yb-label-spaced {
        margin-top: 6px;
      }

      #yt-bulk-panel input {
        width: 100%;
        box-sizing: border-box;
        margin-bottom: 4px;
        padding: 5px 8px;
        border: 1px solid var(--yb-input-border);
        border-radius: 6px;
        background: var(--yb-input-bg);
        color: var(--yb-text);
        font-size: 12px;
        outline: none;
      }

      #yt-bulk-panel input::placeholder {
        color: var(--yb-text-muted);
      }

      #yt-bulk-panel input:focus {
        border-color: #1e88e5;
      }

      #yt-bulk-panel button {
        width: 100%;
        box-sizing: border-box;
        margin: 2px 0;
        padding: 6px 8px;
        border: 1px solid var(--yb-border);
        border-radius: 6px;
        background: var(--yb-btn-bg);
        color: var(--yb-btn-text);
        font-size: 12px;
        cursor: pointer;
        transition: background-color 0.15s ease;
      }

      #yt-bulk-panel button:hover {
        background: var(--yb-btn-hover);
      }

      #yt-bulk-panel #yb-select-unavailable {
        margin-top: 6px;
      }

      #yt-bulk-panel #yb-remove {
        background: #e53935;
        border-color: #e53935;
        color: #ffffff;
        margin-bottom: 4px;
      }

      #yt-bulk-panel #yb-remove:hover {
        background: #d32f2f;
        border-color: #d32f2f;
      }

      #yt-bulk-panel #yb-remove-all {
        background: #b71c1c;
        border-color: #b71c1c;
        color: #ffffff;
        margin-bottom: 4px;
      }

      #yt-bulk-panel #yb-remove-all:hover {
        background: #8e0000;
        border-color: #8e0000;
      }

      #yt-bulk-panel #yb-move {
        background: #1e88e5;
        border-color: #1e88e5;
        color: #ffffff;
        margin-bottom: 4px;
      }

      #yt-bulk-panel #yb-move:hover {
        background: #1976d2;
        border-color: #1976d2;
      }

      #yt-bulk-panel #yb-watch-later {
        background: #00897b;
        border-color: #00897b;
        color: #ffffff;
      }

      #yt-bulk-panel #yb-watch-later:hover {
        background: #00796b;
        border-color: #00796b;
      }
    `
    document.head.appendChild(style)
  }

  // Sync panel and checkboxes with the current theme
  function applyTheme() {
    const dark = isDarkMode()
    const panel = document.getElementById("yt-bulk-panel")
    if (panel) {
      panel.setAttribute("data-theme", dark ? "dark" : "light")
    }
    document.querySelectorAll(".yt-bulk-checkbox").forEach((cb) => {
      cb.classList.toggle("yb-dark", dark)
    })
  }

  // Inject checkboxes on each playlist video
  function injectCheckboxes() {
    ensureStyles()
    const dark = isDarkMode()
    const items = document.querySelectorAll("ytd-playlist-video-renderer")

    items.forEach((item) => {
      // Avoid duplicates
      if (item.querySelector(".yt-bulk-checkbox")) return

      const checkbox = document.createElement("input")
      checkbox.type = "checkbox"
      checkbox.className = dark
        ? "yt-bulk-checkbox yb-dark"
        : "yt-bulk-checkbox"

      // Stop event propagation to prevent YouTube from playing the video when selecting
      checkbox.addEventListener("click", (e) => {
        e.stopPropagation()
      })
      checkbox.addEventListener("mousedown", (e) => {
        e.stopPropagation()
      })

      // Where to insert – near the thumbnail or title
      const targetContainer =
        item.querySelector("#thumbnail") ||
        item.querySelector("#thumbnail-container") ||
        item.querySelector("#meta")

      if (targetContainer && targetContainer.parentElement) {
        targetContainer.parentElement.insertBefore(checkbox, targetContainer)
      }
    })
  }

  // YouTube dynamically loads items, so run periodically
  setInterval(injectCheckboxes, 1500)

  // Observe YouTube theme changes and OS color-scheme changes
  const themeObserver = new MutationObserver(applyTheme)
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["dark", "class", "style"],
  })
  darkModeMedia.addEventListener("change", applyTheme)

  // Add the floating control panel (UI)
  function createControlPanel() {
    ensureStyles()
    injectCheckboxes()

    // If panel exists, just show it again
    const existing = document.getElementById("yt-bulk-panel")
    if (existing) {
      applyTheme()
      existing.style.display = "block"
      return existing
    }

    // Main panel
    const panel = document.createElement("div")
    panel.id = "yt-bulk-panel"

    panel.innerHTML = `
      <div class="yb-header">
        <div class="yb-title">YT Bulk Playlist</div>
        <button id="yb-close" title="Close">✖</button>
      </div>

      <button id="yb-select-page">Select All (page)</button>
      <button id="yb-select-all">Auto Select Entire Playlist</button>

      <hr>

      <div class="yb-label">Title contains:</div>
      <input id="yb-title-input" placeholder="e.g. tutorial" />
      <button id="yb-select-title">Select by Title</button>

      <div class="yb-label yb-label-spaced">Channel contains:</div>
      <input id="yb-channel-input" placeholder="e.g. fireship" />
      <button id="yb-select-channel">Select by Channel</button>

      <div class="yb-label yb-label-spaced">Min duration (minutes):</div>
      <input id="yb-duration-input" type="number" min="0" placeholder="e.g. 10" />
      <button id="yb-select-duration">Select by Duration</button>

      <button id="yb-select-unavailable">Select Unavailable</button>

      <hr>

      <button id="yb-remove">Remove Selected</button>
      <button id="yb-remove-all">Remove All Videos</button>
      <button id="yb-move">Add/Move to Playlist</button>
      <button id="yb-watch-later">Add All to Watch Later</button>
    `

    document.body.appendChild(panel)
    applyTheme()

    // Close button — hides, not removes
    document.getElementById("yb-close").onclick = () => {
      panel.style.display = "none"
    }

    // Event bindings
    document.getElementById("yb-select-page").onclick = selectAllOnPage
    document.getElementById("yb-select-all").onclick = autoSelectEntirePlaylist
    document.getElementById("yb-select-title").onclick = selectByTitle
    document.getElementById("yb-select-channel").onclick = selectByChannel

    document.getElementById("yb-select-duration").onclick = () => {
      const val = document.getElementById("yb-duration-input").value
      const min = parseInt(val, 10)
      if (!isNaN(min)) selectByDuration(min)
      else alert("Enter a valid number")
    }

    document.getElementById("yb-select-unavailable").onclick = selectUnavailable
    document.getElementById("yb-remove").onclick = bulkRemove
    document.getElementById("yb-remove-all").onclick = removeAllVideos
    document.getElementById("yb-move").onclick = bulkMove
    document.getElementById("yb-watch-later").onclick = addAllToWatchLater

    return panel
  }

  function toggleControlPanel() {
    const panel = document.getElementById("yt-bulk-panel")
    if (panel && panel.style.display !== "none") {
      panel.style.display = "none"
    } else {
      createControlPanel()
    }
  }

  // Open or toggle panel when the extension icon is clicked
  chrome.runtime.onMessage.addListener((message) => {
    if (!message || !message.type) return
    if (message.type === "TOGGLE_PANEL") {
      toggleControlPanel()
    } else if (message.type === "OPEN_PANEL") {
      createControlPanel()
    }
  })

  // Implement “Select All” behaviors
  function selectAllOnPage() {
    const checkboxes = document.querySelectorAll(".yt-bulk-checkbox")
    let count = 0
    checkboxes.forEach((cb) => {
      cb.checked = true
      count++
    })
    alert(`Selected ${count} videos on this page.`)
  }
  async function loadEntirePlaylist() {
    let lastCount = 0

    // Keep scrolling until no more items load
    while (true) {
      window.scrollTo(0, document.documentElement.scrollHeight)
      await wait(1000)

      const items = document.querySelectorAll(
        "ytd-playlist-video-renderer"
      ).length
      if (items === lastCount) break
      lastCount = items
    }

    injectCheckboxes() // ensure all items got checkboxes
    return Array.from(document.querySelectorAll("ytd-playlist-video-renderer"))
  }

  async function autoSelectEntirePlaylist() {
    await loadEntirePlaylist()

    const checkboxes = document.querySelectorAll(".yt-bulk-checkbox")
    checkboxes.forEach((cb) => (cb.checked = true))

    alert(`Auto-selected all ${checkboxes.length} videos in this playlist.`)
  }

  // Implement filters (title, channel, duration, unavailable)
  function selectByTitle() {
    const input = document.getElementById("yb-title-input")
    const keyword = (input.value || "").toLowerCase().trim()
    if (!keyword) {
      alert("Enter a title keyword first.")
      return
    }

    const items = document.querySelectorAll("ytd-playlist-video-renderer")
    let count = 0

    items.forEach((item) => {
      const titleEl = item.querySelector("#video-title")
      if (!titleEl) return

      const title = titleEl.innerText.toLowerCase()
      const cb = item.querySelector(".yt-bulk-checkbox")
      if (!cb) return

      if (title.includes(keyword)) {
        cb.checked = true
        count++
      }
    })

    alert(`Selected ${count} videos with title containing "${keyword}".`)
  }
  function selectByChannel() {
    const input = document.getElementById("yb-channel-input")
    const keyword = (input.value || "").toLowerCase().trim()
    if (!keyword) {
      alert("Enter a channel keyword first.")
      return
    }

    const items = document.querySelectorAll("ytd-playlist-video-renderer")
    let count = 0

    items.forEach((item) => {
      const channelEl = item.querySelector("ytd-channel-name a")
      if (!channelEl) return

      const channelName = channelEl.innerText.toLowerCase()
      const cb = item.querySelector(".yt-bulk-checkbox")
      if (!cb) return

      if (channelName.includes(keyword)) {
        cb.checked = true
        count++
      }
    })

    alert(`Selected ${count} videos from channels containing "${keyword}".`)
  }
  function parseTimeToSeconds(timeStr) {
    // e.g. "12:34" or "1:02:03"
    if (!timeStr) return 0
    const parts = timeStr.trim().split(":").map(Number)
    if (parts.some(isNaN)) return 0

    if (parts.length === 3) {
      const [h, m, s] = parts
      return h * 3600 + m * 60 + s
    }
    if (parts.length === 2) {
      const [m, s] = parts
      return m * 60 + s
    }
    return parts[0] || 0
  }

  function selectByDuration(minMinutes) {
    const minSeconds = minMinutes * 60
    const items = document.querySelectorAll("ytd-playlist-video-renderer")
    let count = 0

    items.forEach((item) => {
      // Duration text on thumbnail overlay
      const timeEl =
        item.querySelector("ytd-thumbnail-overlay-time-status-renderer span") ||
        item.querySelector("span.ytd-thumbnail-overlay-time-status-renderer") ||
        item.querySelector("span#text")
      if (!timeEl) return

      const seconds = parseTimeToSeconds(timeEl.innerText)
      const cb = item.querySelector(".yt-bulk-checkbox")
      if (!cb) return

      if (seconds >= minSeconds) {
        cb.checked = true
        count++
      }
    })

    alert(`Selected ${count} videos longer than ${minMinutes} minutes.`)
  }
  function selectUnavailable() {
    const items = document.querySelectorAll("ytd-playlist-video-renderer")
    let count = 0

    items.forEach((item) => {
      const text = item.innerText.toLowerCase()
      const cb = item.querySelector(".yt-bulk-checkbox")
      if (!cb) return

      if (text.includes("deleted video") || text.includes("private video")) {
        cb.checked = true
        count++
      }
    })

    alert(`Selected ${count} unavailable (deleted/private) videos.`)
  }

  // Helpers to click YouTube menu items
  function getSelectedItems() {
    return Array.from(document.querySelectorAll(".yt-bulk-checkbox:checked"))
      .map((cb) => cb.closest("ytd-playlist-video-renderer"))
      .filter(Boolean)
  }

  function findMenuButtonForItem(item) {
    // The menu button is inside ytd-menu-renderer
    const menuBtn =
      item.querySelector("ytd-menu-renderer yt-icon-button#button") ||
      item.querySelector("#button[aria-label*='Action menu']") ||
      item.querySelector("#button[aria-label*='More actions']")
    return menuBtn
  }

  function getOpenPopupContainer() {
    const openDropdown = Array.from(
      document.querySelectorAll(
        "ytd-popup-container tp-yt-iron-dropdown, tp-yt-iron-dropdown"
      )
    ).find((el) => {
      const style = getComputedStyle(el)
      return (
        el.getAttribute("aria-hidden") !== "true" &&
        style.display !== "none" &&
        style.visibility !== "hidden"
      )
    })

    return openDropdown || document.querySelector("ytd-popup-container")
  }

  function closeOpenMenu() {
    document.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        keyCode: 27,
        which: 27,
        bubbles: true,
      })
    )
  }

  function clickMenuItemByText(partialText, excludeText) {
    partialText = partialText.toLowerCase()
    const excludeLower = excludeText ? excludeText.toLowerCase() : null
    const container = getOpenPopupContainer()
    if (!container) return false

    const candidates = Array.from(
      container.querySelectorAll(
        "tp-yt-paper-item, ytd-menu-service-item-renderer, ytd-compact-link-renderer, yt-list-item-view-model"
      )
    )

    const target = candidates.find((el) => {
      const rect = el.getBoundingClientRect()
      const text = (el.innerText || "").toLowerCase()
      return (
        rect.width > 0 &&
        rect.height > 0 &&
        text.includes(partialText) &&
        (!excludeLower || !text.includes(excludeLower))
      )
    })

    if (target) {
      target.click()
      return true
    }
    return false
  }

  async function removeItems(items) {
    let removed = 0

    for (const item of items) {
      if (!item.isConnected) continue

      const menuBtn = findMenuButtonForItem(item)
      if (!menuBtn) {
        console.warn("Menu button not found for an item")
        continue
      }

      item.scrollIntoView({ behavior: "instant", block: "center" })
      await wait(100)

      menuBtn.click()
      await wait(400)

      // Try to click "Remove from playlist"
      let clicked = clickMenuItemByText("remove from playlist")
      if (!clicked) {
        // fallback for playlists named differently (e.g. "Remove from Watch later") or localization
        clicked = clickMenuItemByText("remove")
      }

      if (clicked) {
        removed++
      } else {
        closeOpenMenu()
      }

      await wait(600) // wait for removal to process
    }

    return removed
  }

  // Bulk Remove selected videos
  async function bulkRemove() {
    const items = getSelectedItems()
    if (!items.length) {
      alert("No videos selected.")
      return
    }

    if (!confirm(`Remove ${items.length} videos from this playlist?`)) {
      return
    }

    const removed = await removeItems(items)

    alert(
      `Requested removal of ${removed} of ${items.length} videos. Page may refresh or update automatically.`
    )
  }

  // Remove ALL videos from the entire playlist
  async function removeAllVideos() {
    const items = await loadEntirePlaylist()
    if (!items.length) {
      alert("No videos found in this playlist.")
      return
    }

    if (
      !confirm(
        `Remove ALL ${items.length} videos from this playlist? This cannot be undone.`
      )
    ) {
      return
    }

    const removed = await removeItems(items)

    alert(
      `Requested removal of ${removed} of ${items.length} videos. Page may refresh or update automatically.`
    )
  }

  function isPlaylistOptionSelected(el) {
    if (
      el.getAttribute("aria-selected") === "true" ||
      el.getAttribute("aria-checked") === "true" ||
      el.getAttribute("aria-pressed") === "true" ||
      el.hasAttribute("checked")
    ) {
      return true
    }

    return Boolean(
      el.querySelector(
        "[aria-checked='true'], [aria-selected='true'], [aria-pressed='true'], tp-yt-paper-checkbox[checked], input[type='checkbox']:checked"
      )
    )
  }

  // Add ALL videos in the current playlist to Watch Later
  async function addAllToWatchLater() {
    const listId = new URLSearchParams(window.location.search).get("list")
    if (listId === "WL") {
      alert("These videos are already in Watch Later.")
      return
    }

    const items = await loadEntirePlaylist()
    if (!items.length) {
      alert("No videos found in this playlist.")
      return
    }

    if (!confirm(`Add all ${items.length} videos to Watch Later?`)) {
      return
    }

    let added = 0
    let alreadyAdded = 0
    let failed = 0

    for (const item of items) {
      if (!item.isConnected) {
        failed++
        continue
      }

      const menuBtn = findMenuButtonForItem(item)
      if (!menuBtn) {
        console.warn("Menu button not found for an item")
        failed++
        continue
      }

      item.scrollIntoView({ behavior: "instant", block: "center" })
      await wait(100)

      menuBtn.click()
      await wait(400)

      // Prefer the direct "Save to Watch later" menu option
      let clicked = clickMenuItemByText("save to watch later")
      if (!clicked) {
        clicked = clickMenuItemByText("watch later", "remove")
      }

      if (clicked) {
        added++
        await wait(500)
        continue
      }

      // Fallback: open "Save to playlist" dialog and select "Watch later"
      let openedSave = clickMenuItemByText("save to playlist")
      if (!openedSave) {
        openedSave = clickMenuItemByText("save")
      }

      if (!openedSave) {
        closeOpenMenu()
        failed++
        await wait(400)
        continue
      }

      await wait(700)

      const dialogContainer = document.querySelector("ytd-popup-container")
      const options = dialogContainer
        ? Array.from(
            dialogContainer.querySelectorAll(
              "yt-list-item-view-model, ytd-playlist-add-to-option-renderer"
            )
          )
        : []

      const watchLaterOption = options.find((el) => {
        const rect = el.getBoundingClientRect()
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          (el.innerText || "").toLowerCase().includes("watch later")
        )
      })

      if (watchLaterOption) {
        if (isPlaylistOptionSelected(watchLaterOption)) {
          alreadyAdded++
        } else {
          watchLaterOption.click()
          added++
          await wait(300)
        }
      } else {
        console.warn("Watch later option not found in dialog")
        failed++
      }

      closeOpenMenu()
      await wait(500)
    }

    const parts = [`Added ${added} of ${items.length} videos to Watch Later.`]
    if (alreadyAdded > 0) parts.push(`${alreadyAdded} were already saved.`)
    if (failed > 0) parts.push(`${failed} could not be processed.`)
    alert(parts.join(" "))
  }

  // Bulk Add/Move to another playlist
  async function bulkMove() {
    console.log("bulkMove")
    const items = getSelectedItems()
    if (!items.length) {
      alert("No videos selected.")
      return
    }

    const targetName = prompt("Enter target playlist name (or part of it):")
    if (!targetName) return

    const targetLower = targetName.toLowerCase()

    for (const item of items) {
      const menuBtn = findMenuButtonForItem(item)
      if (!menuBtn) {
        console.warn("Menu button not found for an item")
        continue
      }

      menuBtn.click()
      await wait(400)

      // Open "Save to playlist"
      let clicked = clickMenuItemByText("save to playlist")
      if (!clicked) {
        clicked = clickMenuItemByText("save")
      }

      await wait(700) // wait for dialog

      // Inside dialog: find a playlist option
      const options = Array.from(
        document.querySelectorAll("yt-list-item-view-model")
      )
      console.log("targetLower", targetLower)
      console.log("options", options)

      const targetOption = options.find((el) =>
        el.innerText.toLowerCase().includes(targetLower)
      )

      console.log("targetOption", targetOption)

      if (targetOption) {
        targetOption.click()
        await wait(300)
      } else {
        console.warn("Playlist not found in dialog:", targetName)
      }

      // Close dialog if needed by pressing Escape (optional)
      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          keyCode: 27,
          which: 27,
          bubbles: true,
        })
      )

      await wait(500)
    }

    alert(
      `Tried to add/move ${items.length} videos to playlist containing: "${targetName}".`
    )
  }
}
