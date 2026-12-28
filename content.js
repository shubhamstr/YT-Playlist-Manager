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
        align-self: center;
        position: relative;
        z-index: 2;
        cursor: pointer;
        flex-shrink: 0;
        color-scheme: light;
        accent-color: #1e88e5;
      }

      .yt-bulk-checkbox.yb-dark {
        color-scheme: dark;
        accent-color: #3ea6ff;
      }

      ytd-playlist-panel-video-renderer > .yt-bulk-checkbox {
        width: 18px;
        height: 18px;
        margin: 0 4px 0 10px;
      }

      ytd-playlist-panel-video-renderer > a#wc-endpoint {
        flex: 1;
        min-width: 0;
      }

      #yt-bulk-panel {
        --yb-bg: #ffffff;
        --yb-surface: #f7f7f8;
        --yb-text: #0f0f0f;
        --yb-text-muted: #606060;
        --yb-border: #e0e0e0;
        --yb-input-bg: #ffffff;
        --yb-input-border: #cccccc;
        --yb-btn-bg: #f2f2f2;
        --yb-btn-hover: #e5e5e5;
        --yb-btn-text: #0f0f0f;
        --yb-icon-hover: rgba(0, 0, 0, 0.08);
        --yb-tooltip-bg: #1f1f1f;
        --yb-tooltip-text: #ffffff;
        --yb-badge-bg: #eef4fc;
        --yb-badge-text: #1565c0;
        --yb-shadow: 0 8px 28px rgba(0, 0, 0, 0.18), 0 1px 4px rgba(0, 0, 0, 0.08);

        --yb-select-bg: #f0f4f8;
        --yb-select-border: #d0dbe8;
        --yb-select-color: #1565c0;
        --yb-select-hover: #e1ebf5;

        --yb-unselect-bg: #f5f5f5;
        --yb-unselect-border: #d9d9d9;
        --yb-unselect-color: #505050;
        --yb-unselect-hover: #e8e8e8;

        --yb-move-bg: #e8f3ff;
        --yb-move-border: #b6d8fb;
        --yb-move-color: #1565c0;
        --yb-move-hover: #d4e8ff;

        --yb-wl-bg: #e6f5f3;
        --yb-wl-border: #a7dbd4;
        --yb-wl-color: #00695c;
        --yb-wl-hover: #d2ece8;

        --yb-del-bg: #fdecec;
        --yb-del-border: #f5bcbc;
        --yb-del-color: #c62828;
        --yb-del-hover: #fbdada;

        --yb-del-all-bg: #c62828;
        --yb-del-all-border: #b71c1c;
        --yb-del-all-color: #ffffff;
        --yb-del-all-hover: #a51d1d;

        position: fixed;
        top: 80px;
        right: 20px;
        z-index: 9999999;
        background: var(--yb-bg);
        color: var(--yb-text);
        border: 1px solid var(--yb-border);
        padding: 12px 14px;
        border-radius: 12px;
        box-shadow: var(--yb-shadow);
        font-family: "Roboto", "Segoe UI", Arial, sans-serif;
        font-size: 12px;
        width: 304px;
        box-sizing: border-box;
        color-scheme: light;
        overflow: visible;
      }

      #yt-bulk-panel[data-theme="dark"] {
        --yb-bg: #1e1e1e;
        --yb-surface: #282828;
        --yb-text: #f1f1f1;
        --yb-text-muted: #aaaaaa;
        --yb-border: #383838;
        --yb-input-bg: #121212;
        --yb-input-border: #444444;
        --yb-btn-bg: #2f2f2f;
        --yb-btn-hover: #3d3d3d;
        --yb-btn-text: #f1f1f1;
        --yb-icon-hover: rgba(255, 255, 255, 0.12);
        --yb-tooltip-bg: #f1f1f1;
        --yb-tooltip-text: #121212;
        --yb-badge-bg: rgba(62, 166, 255, 0.16);
        --yb-badge-text: #65b8ff;
        --yb-shadow: 0 10px 32px rgba(0, 0, 0, 0.6), 0 1px 4px rgba(0, 0, 0, 0.4);

        --yb-select-bg: rgba(144, 202, 249, 0.12);
        --yb-select-border: rgba(144, 202, 249, 0.28);
        --yb-select-color: #90caf9;
        --yb-select-hover: rgba(144, 202, 249, 0.22);

        --yb-unselect-bg: rgba(255, 255, 255, 0.07);
        --yb-unselect-border: rgba(255, 255, 255, 0.18);
        --yb-unselect-color: #cccccc;
        --yb-unselect-hover: rgba(255, 255, 255, 0.14);

        --yb-move-bg: rgba(62, 166, 255, 0.14);
        --yb-move-border: rgba(62, 166, 255, 0.32);
        --yb-move-color: #5cb6ff;
        --yb-move-hover: rgba(62, 166, 255, 0.24);

        --yb-wl-bg: rgba(38, 166, 154, 0.16);
        --yb-wl-border: rgba(38, 166, 154, 0.35);
        --yb-wl-color: #4db6ac;
        --yb-wl-hover: rgba(38, 166, 154, 0.26);

        --yb-del-bg: rgba(239, 83, 80, 0.15);
        --yb-del-border: rgba(239, 83, 80, 0.34);
        --yb-del-color: #ff7a76;
        --yb-del-hover: rgba(239, 83, 80, 0.25);

        --yb-del-all-bg: #c62828;
        --yb-del-all-border: #d32f2f;
        --yb-del-all-color: #ffffff;
        --yb-del-all-hover: #e53935;

        color-scheme: dark;
      }

      #yt-bulk-panel.yb-dragging {
        cursor: grabbing;
        user-select: none;
      }

      #yt-bulk-panel.yb-dragging [data-tooltip]::before,
      #yt-bulk-panel.yb-dragging [data-tooltip]::after {
        opacity: 0 !important;
        visibility: hidden !important;
      }

      #yt-bulk-panel .yb-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        margin-bottom: 10px;
        cursor: grab;
        user-select: none;
        touch-action: none;
      }

      #yt-bulk-panel.yb-dragging .yb-header {
        cursor: grabbing;
      }

      #yt-bulk-panel .yb-title-group {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }

      #yt-bulk-panel .yb-grip {
        width: 12px;
        height: 12px;
        color: var(--yb-text-muted);
        opacity: 0.7;
        flex-shrink: 0;
        fill: currentColor;
      }

      #yt-bulk-panel .yb-title {
        font-weight: 600;
        font-size: 13px;
        white-space: nowrap;
      }

      #yt-bulk-panel .yb-badge {
        font-size: 11px;
        font-weight: 600;
        padding: 2px 7px;
        border-radius: 999px;
        background: var(--yb-badge-bg);
        color: var(--yb-badge-text);
        white-space: nowrap;
      }

      #yt-bulk-panel .yb-header-actions {
        display: flex;
        align-items: center;
        gap: 4px;
        flex-shrink: 0;
      }

      #yt-bulk-panel .yb-icon-btn {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        margin: 0;
        padding: 0;
        border: 1px solid transparent;
        border-radius: 8px;
        background: transparent;
        color: var(--yb-text);
        cursor: pointer;
        transition: background-color 0.15s ease, border-color 0.15s ease,
          transform 0.1s ease, opacity 0.15s ease;
        outline: none;
      }

      #yt-bulk-panel .yb-icon-btn:focus-visible {
        box-shadow: 0 0 0 2px #1e88e5;
      }

      #yt-bulk-panel .yb-icon-btn:active:not(:disabled) {
        transform: scale(0.95);
      }

      #yt-bulk-panel .yb-icon-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }

      #yt-bulk-panel .yb-icon-btn svg {
        width: 18px;
        height: 18px;
        fill: none;
        stroke: currentColor;
        stroke-width: 2;
        stroke-linecap: round;
        stroke-linejoin: round;
        pointer-events: none;
      }

      #yt-bulk-panel .yb-header-btn {
        width: 28px;
        height: 28px;
        color: var(--yb-text-muted);
      }

      #yt-bulk-panel .yb-header-btn:hover:not(:disabled),
      #yt-bulk-panel .yb-header-btn.yb-active {
        background: var(--yb-icon-hover);
        color: var(--yb-text);
      }

      #yt-bulk-panel .yb-header-btn svg {
        width: 15px;
        height: 15px;
      }

      /* Custom tooltips */
      #yt-bulk-panel [data-tooltip]::before,
      #yt-bulk-panel [data-tooltip]::after {
        position: absolute;
        opacity: 0;
        visibility: hidden;
        pointer-events: none;
        transition: opacity 0.15s ease, transform 0.15s ease, visibility 0.15s ease;
        z-index: 10000000;
      }

      #yt-bulk-panel [data-tooltip]::after {
        content: attr(data-tooltip);
        bottom: calc(100% + 8px);
        left: 50%;
        transform: translateX(-50%) translateY(3px);
        background: var(--yb-tooltip-bg);
        color: var(--yb-tooltip-text);
        font-size: 11px;
        font-weight: 500;
        line-height: 1.3;
        padding: 5px 8px;
        border-radius: 6px;
        white-space: normal;
        width: max-content;
        max-width: 180px;
        text-align: center;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
      }

      #yt-bulk-panel [data-tooltip]::before {
        content: "";
        bottom: calc(100% + 3px);
        left: 50%;
        transform: translateX(-50%) translateY(3px);
        border: 5px solid transparent;
        border-top-color: var(--yb-tooltip-bg);
        border-bottom: 0;
      }

      #yt-bulk-panel [data-tooltip].yb-tooltip-start::after {
        left: 0;
        transform: translateY(3px);
        text-align: left;
      }

      #yt-bulk-panel [data-tooltip].yb-tooltip-end::after {
        left: auto;
        right: 0;
        transform: translateY(3px);
        text-align: right;
      }

      #yt-bulk-panel [data-tooltip]:hover::before,
      #yt-bulk-panel [data-tooltip]:hover::after,
      #yt-bulk-panel [data-tooltip]:focus-visible::before,
      #yt-bulk-panel [data-tooltip]:focus-visible::after {
        opacity: 1;
        visibility: visible;
      }

      #yt-bulk-panel [data-tooltip]:hover::after,
      #yt-bulk-panel [data-tooltip]:focus-visible::after {
        transform: translateX(-50%) translateY(0);
      }

      #yt-bulk-panel [data-tooltip]:hover::before,
      #yt-bulk-panel [data-tooltip]:focus-visible::before {
        transform: translateX(-50%) translateY(0);
      }

      #yt-bulk-panel [data-tooltip].yb-tooltip-start:hover::after,
      #yt-bulk-panel [data-tooltip].yb-tooltip-start:focus-visible::after,
      #yt-bulk-panel [data-tooltip].yb-tooltip-end:hover::after,
      #yt-bulk-panel [data-tooltip].yb-tooltip-end:focus-visible::after {
        transform: translateY(0);
      }

      #yt-bulk-panel[data-tooltip-pos="bottom"] [data-tooltip]::after {
        bottom: auto;
        top: calc(100% + 8px);
        transform: translateX(-50%) translateY(-3px);
      }

      #yt-bulk-panel[data-tooltip-pos="bottom"] [data-tooltip]::before {
        bottom: auto;
        top: calc(100% + 3px);
        border-top: 0;
        border-bottom: 5px solid var(--yb-tooltip-bg);
        transform: translateX(-50%) translateY(-3px);
      }

      #yt-bulk-panel[data-tooltip-pos="bottom"] [data-tooltip].yb-tooltip-start::after,
      #yt-bulk-panel[data-tooltip-pos="bottom"] [data-tooltip].yb-tooltip-end::after {
        transform: translateY(-3px);
      }

      #yt-bulk-panel[data-tooltip-pos="bottom"] [data-tooltip]:hover::after,
      #yt-bulk-panel[data-tooltip-pos="bottom"] [data-tooltip]:focus-visible::after,
      #yt-bulk-panel[data-tooltip-pos="bottom"] [data-tooltip]:hover::before,
      #yt-bulk-panel[data-tooltip-pos="bottom"] [data-tooltip]:focus-visible::before {
        transform: translateX(-50%) translateY(0);
      }

      #yt-bulk-panel[data-tooltip-pos="bottom"] [data-tooltip].yb-tooltip-start:hover::after,
      #yt-bulk-panel[data-tooltip-pos="bottom"] [data-tooltip].yb-tooltip-start:focus-visible::after,
      #yt-bulk-panel[data-tooltip-pos="bottom"] [data-tooltip].yb-tooltip-end:hover::after,
      #yt-bulk-panel[data-tooltip-pos="bottom"] [data-tooltip].yb-tooltip-end:focus-visible::after {
        transform: translateY(0);
      }

      /* Main 6-icon action toolbar */
      #yt-bulk-panel .yb-toolbar {
        display: grid;
        grid-template-columns: repeat(6, 1fr);
        gap: 6px;
      }

      #yt-bulk-panel .yb-action-btn {
        width: 100%;
        height: 42px;
        border-radius: 10px;
      }

      #yt-bulk-panel #yb-select-page {
        background: var(--yb-select-bg);
        border-color: var(--yb-select-border);
        color: var(--yb-select-color);
      }

      #yt-bulk-panel #yb-select-page:hover:not(:disabled) {
        background: var(--yb-select-hover);
      }

      #yt-bulk-panel #yb-unselect-all {
        background: var(--yb-unselect-bg);
        border-color: var(--yb-unselect-border);
        color: var(--yb-unselect-color);
      }

      #yt-bulk-panel #yb-unselect-all:hover:not(:disabled) {
        background: var(--yb-unselect-hover);
      }

      #yt-bulk-panel #yb-move {
        background: var(--yb-move-bg);
        border-color: var(--yb-move-border);
        color: var(--yb-move-color);
      }

      #yt-bulk-panel #yb-move:hover:not(:disabled) {
        background: var(--yb-move-hover);
      }

      #yt-bulk-panel #yb-watch-later {
        background: var(--yb-wl-bg);
        border-color: var(--yb-wl-border);
        color: var(--yb-wl-color);
      }

      #yt-bulk-panel #yb-watch-later:hover:not(:disabled) {
        background: var(--yb-wl-hover);
      }

      #yt-bulk-panel #yb-remove {
        background: var(--yb-del-bg);
        border-color: var(--yb-del-border);
        color: var(--yb-del-color);
      }

      #yt-bulk-panel #yb-remove:hover:not(:disabled) {
        background: var(--yb-del-hover);
      }

      #yt-bulk-panel #yb-remove-all {
        background: var(--yb-del-all-bg);
        border-color: var(--yb-del-all-border);
        color: var(--yb-del-all-color);
      }

      #yt-bulk-panel #yb-remove-all:hover:not(:disabled) {
        background: var(--yb-del-all-hover);
      }

      /* Collapsible filters section */
      #yt-bulk-panel .yb-filters {
        margin-top: 10px;
        padding-top: 10px;
        border-top: 1px solid var(--yb-border);
      }

      #yt-bulk-panel .yb-filters[hidden] {
        display: none;
      }

      #yt-bulk-panel .yb-filter-row {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-bottom: 6px;
      }

      #yt-bulk-panel .yb-filter-row:last-child {
        margin-bottom: 0;
      }

      #yt-bulk-panel .yb-filter-quick {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 6px;
        margin-bottom: 8px;
      }

      #yt-bulk-panel .yb-filter-btn {
        width: 34px;
        height: 32px;
        flex-shrink: 0;
        border: 1px solid var(--yb-border);
        background: var(--yb-btn-bg);
        color: var(--yb-btn-text);
      }

      #yt-bulk-panel .yb-filter-btn:hover:not(:disabled) {
        background: var(--yb-btn-hover);
      }

      #yt-bulk-panel .yb-filter-btn-wide {
        width: 100%;
        height: 32px;
      }

      #yt-bulk-panel .yb-filter-btn svg {
        width: 15px;
        height: 15px;
      }

      #yt-bulk-panel input {
        width: 100%;
        height: 32px;
        box-sizing: border-box;
        margin: 0;
        padding: 5px 9px;
        border: 1px solid var(--yb-input-border);
        border-radius: 8px;
        background: var(--yb-input-bg);
        color: var(--yb-text);
        font-size: 12px;
        outline: none;
        transition: border-color 0.15s ease;
      }

      #yt-bulk-panel input::placeholder {
        color: var(--yb-text-muted);
      }

      #yt-bulk-panel input:focus {
        border-color: #1e88e5;
      }

      #yt-bulk-panel input.yb-input-error {
        border-color: #e53935;
      }

      /* Inline Yes / No confirmation card */
      #yt-bulk-panel .yb-confirm {
        margin-top: 10px;
        padding: 10px;
        border-radius: 10px;
        border: 1px solid var(--yb-border);
        background: var(--yb-surface);
      }

      #yt-bulk-panel .yb-confirm[hidden] {
        display: none;
      }

      #yt-bulk-panel .yb-confirm.yb-variant-danger {
        border-color: var(--yb-del-border);
        background: var(--yb-del-bg);
      }

      #yt-bulk-panel .yb-confirm-msg {
        margin: 0 0 8px 0;
        font-size: 12px;
        line-height: 1.4;
        color: var(--yb-text);
        font-weight: 500;
      }

      #yt-bulk-panel .yb-confirm-input-wrap {
        margin-bottom: 8px;
      }

      #yt-bulk-panel .yb-confirm-input-wrap[hidden] {
        display: none;
      }

      #yt-bulk-panel .yb-confirm-error {
        margin: 4px 0 0 0;
        font-size: 11px;
        color: #e53935;
      }

      #yt-bulk-panel .yb-confirm-error[hidden] {
        display: none;
      }

      #yt-bulk-panel .yb-confirm-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
      }

      #yt-bulk-panel .yb-confirm-btn {
        height: 30px;
        border-radius: 7px;
        border: 1px solid var(--yb-border);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: background-color 0.15s ease, border-color 0.15s ease;
      }

      #yt-bulk-panel .yb-btn-yes {
        background: #1e88e5;
        border-color: #1e88e5;
        color: #ffffff;
      }

      #yt-bulk-panel .yb-btn-yes:hover {
        background: #1976d2;
        border-color: #1976d2;
      }

      #yt-bulk-panel .yb-confirm.yb-variant-danger .yb-btn-yes {
        background: #d32f2f;
        border-color: #c62828;
        color: #ffffff;
      }

      #yt-bulk-panel .yb-confirm.yb-variant-danger .yb-btn-yes:hover {
        background: #b71c1c;
        border-color: #a51d1d;
      }

      #yt-bulk-panel .yb-btn-no {
        background: var(--yb-btn-bg);
        border-color: var(--yb-border);
        color: var(--yb-btn-text);
      }

      #yt-bulk-panel .yb-btn-no:hover {
        background: var(--yb-btn-hover);
      }

      /* Inline status message */
      #yt-bulk-panel .yb-status {
        margin-top: 10px;
        padding: 7px 10px;
        border-radius: 8px;
        font-size: 11px;
        line-height: 1.35;
        background: var(--yb-surface);
        color: var(--yb-text-muted);
        border: 1px solid var(--yb-border);
        word-break: break-word;
      }

      #yt-bulk-panel .yb-status[hidden] {
        display: none;
      }

      #yt-bulk-panel .yb-status.yb-status-success {
        color: #1b5e20;
        background: #e8f5e9;
        border-color: #c8e6c9;
      }

      #yt-bulk-panel[data-theme="dark"] .yb-status.yb-status-success {
        color: #81c784;
        background: rgba(76, 175, 80, 0.14);
        border-color: rgba(76, 175, 80, 0.3);
      }

      #yt-bulk-panel .yb-status.yb-status-warning {
        color: #8d4e00;
        background: #fff8e1;
        border-color: #ffe082;
      }

      #yt-bulk-panel[data-theme="dark"] .yb-status.yb-status-warning {
        color: #ffd54f;
        background: rgba(255, 193, 7, 0.14);
        border-color: rgba(255, 193, 7, 0.3);
      }

      #yt-bulk-panel .yb-status.yb-status-error {
        color: #b71c1c;
        background: #ffebee;
        border-color: #ffcdd2;
      }

      #yt-bulk-panel[data-theme="dark"] .yb-status.yb-status-error {
        color: #ff8a80;
        background: rgba(244, 67, 54, 0.14);
        border-color: rgba(244, 67, 54, 0.3);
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

  // UI state helpers
  let isBusy = false
  let pendingConfirmResolve = null
  let statusClearTimer = null

  const PLAYLIST_ITEM_SELECTOR =
    "ytd-playlist-video-renderer, ytd-playlist-panel-video-renderer, yt-lockup-view-model"

  function getPlaylistListId() {
    return new URLSearchParams(window.location.search).get("list")
  }

  function isPlaylistPanelItem(item, currentListId) {
    if (
      item.closest(
        "ytd-browse[hidden], ytd-watch-flexy[hidden], ytd-miniplayer, ytd-playlist-panel-renderer[hidden]"
      )
    ) {
      return false
    }

    const panel = item.closest("ytd-playlist-panel-renderer")
    if (panel && (panel.hidden || getComputedStyle(panel).display === "none")) {
      return false
    }

    const endpoint = item.querySelector("a#wc-endpoint[href*='/watch']")
    if (endpoint && currentListId) {
      try {
        const url = new URL(endpoint.href, window.location.origin)
        const itemListId = url.searchParams.get("list")
        if (itemListId && itemListId !== currentListId) {
          return false
        }
      } catch {
        // Ignore malformed hrefs and fall through
      }
    }

    return true
  }

  function getVisiblePlaylistPanels() {
    return Array.from(
      document.querySelectorAll("ytd-playlist-panel-renderer")
    ).filter((panel) => {
      if (
        panel.closest(
          "ytd-browse[hidden], ytd-watch-flexy[hidden], ytd-miniplayer"
        )
      ) {
        return false
      }
      return (
        !panel.hidden &&
        getComputedStyle(panel).display !== "none" &&
        Boolean(panel.querySelector("ytd-playlist-panel-video-renderer"))
      )
    })
  }

  function isPlaylistLockupItem(item, currentListId) {
    if (
      item.closest(
        "ytd-browse[hidden], ytd-watch-flexy[hidden], ytd-playlist-panel-video-renderer, #related, #secondary, ytd-watch-next-secondary-results-renderer, ytd-playlist-header-renderer, yt-page-header-renderer, ytd-guide-renderer, ytd-mini-guide-renderer"
      )
    ) {
      return false
    }

    if (item.closest("ytd-playlist-video-list-renderer")) {
      return true
    }

    const watchLink = item.querySelector(
      "a.ytLockupViewModelContentImage[href*='/watch'], a.ytLockupMetadataViewModelTitle[href*='/watch'], a[href*='/watch?']"
    )
    if (watchLink) {
      try {
        const url = new URL(watchLink.href, window.location.origin)
        const itemListId = url.searchParams.get("list")
        if (currentListId && itemListId === currentListId) {
          return true
        }
        if (currentListId) {
          return false
        }
      } catch {
        // Ignore malformed hrefs and fall through
      }
    }

    if (item.closest("ytd-browse[page-subtype='playlist']")) {
      return (
        item.matches("yt-lockup-view-model.ytLockupViewModelWrapper") ||
        Boolean(
          item.querySelector(
            ".ytLockupViewModelHost.ytLockupViewModelHorizontal"
          )
        )
      )
    }

    return false
  }

  function getPlaylistItems() {
    const currentListId = getPlaylistListId()
    return Array.from(
      document.querySelectorAll(PLAYLIST_ITEM_SELECTOR)
    ).filter((item) => {
      if (item.matches("ytd-playlist-video-renderer")) {
        return !item.closest("ytd-browse[hidden]")
      }
      if (item.matches("ytd-playlist-panel-video-renderer")) {
        return isPlaylistPanelItem(item, currentListId)
      }
      return isPlaylistLockupItem(item, currentListId)
    })
  }

  function getPlaylistCheckboxes(checkedOnly = false) {
    const selector = checkedOnly
      ? ".yt-bulk-checkbox:checked"
      : ".yt-bulk-checkbox"
    return getPlaylistItems()
      .map((item) => item.querySelector(selector))
      .filter(Boolean)
  }

  function getItemTitle(item) {
    const titleEl =
      item.querySelector("#video-title") ||
      item.querySelector("a.ytLockupMetadataViewModelTitle") ||
      item.querySelector(".ytLockupMetadataViewModelHeadingReset")
    if (!titleEl) return ""
    return (titleEl.innerText || titleEl.getAttribute("title") || "").trim()
  }

  function getItemChannel(item) {
    const channelEl =
      item.querySelector("ytd-channel-name a") ||
      item.querySelector(
        "yt-content-metadata-view-model a.ytAttributedStringLink"
      ) ||
      item.querySelector(
        "yt-content-metadata-view-model .ytContentMetadataViewModelMetadataRow a"
      ) ||
      item.querySelector("#byline")
    if (!channelEl) return ""
    return (
      channelEl.innerText ||
      channelEl.textContent ||
      channelEl.getAttribute("title") ||
      ""
    ).trim()
  }

  function getItemDurationText(item) {
    const candidates = item.querySelectorAll(
      "ytd-thumbnail-overlay-time-status-renderer .ytBadgeShapeText, ytd-thumbnail-overlay-time-status-renderer span, span.ytd-thumbnail-overlay-time-status-renderer, yt-thumbnail-badge-view-model .ytBadgeShapeText, yt-thumbnail-bottom-overlay-view-model badge-shape .ytBadgeShapeText, span#text"
    )
    for (const el of candidates) {
      const rawTime = (el.innerText || el.textContent || "").trim()
      if (/^\d{1,2}(:\d{2}){1,2}$/.test(rawTime)) {
        return rawTime
      }
    }
    return ""
  }

  function updateSelectionCount() {
    const badge = document.getElementById("yb-selected-count")
    if (!badge) return
    const count = getPlaylistCheckboxes(true).length
    badge.textContent = `${count} selected`
  }

  function showStatus(message, type = "info", autoClearMs = 0) {
    const statusEl = document.getElementById("yb-status")
    if (!statusEl) return

    if (statusClearTimer) {
      clearTimeout(statusClearTimer)
      statusClearTimer = null
    }

    statusEl.textContent = message
    statusEl.className = "yb-status"
    if (type !== "info") {
      statusEl.classList.add(`yb-status-${type}`)
    }
    statusEl.hidden = false

    if (autoClearMs > 0) {
      statusClearTimer = setTimeout(() => {
        statusEl.hidden = true
      }, autoClearMs)
    }
  }

  function setBusy(busy) {
    isBusy = busy
    const panel = document.getElementById("yt-bulk-panel")
    if (!panel) return
    panel
      .querySelectorAll(".yb-action-btn, .yb-filter-btn")
      .forEach((btn) => {
        btn.disabled = busy
      })
  }

  function closeConfirm(result) {
    const confirmEl = document.getElementById("yb-confirm")
    if (confirmEl) {
      confirmEl.hidden = true
      confirmEl.classList.remove("yb-variant-danger")
    }
    const input = document.getElementById("yb-confirm-input")
    if (input) {
      input.value = ""
      input.classList.remove("yb-input-error")
    }
    const errorEl = document.getElementById("yb-confirm-error")
    if (errorEl) {
      errorEl.hidden = true
      errorEl.textContent = ""
    }

    const resolve = pendingConfirmResolve
    pendingConfirmResolve = null
    if (resolve) resolve(result)
  }

  function confirmAction({
    message,
    variant = "default",
    showInput = false,
    inputPlaceholder = "",
    requiredError = "Please enter a value.",
  }) {
    const confirmEl = document.getElementById("yb-confirm")
    const msgEl = document.getElementById("yb-confirm-msg")
    const inputWrap = document.getElementById("yb-confirm-input-wrap")
    const inputEl = document.getElementById("yb-confirm-input")
    const errorEl = document.getElementById("yb-confirm-error")
    const yesBtn = document.getElementById("yb-confirm-yes")
    const noBtn = document.getElementById("yb-confirm-no")

    if (!confirmEl || !msgEl || !yesBtn || !noBtn) {
      return Promise.resolve({ confirmed: false, value: "" })
    }

    // Cancel any previous pending confirmation cleanly
    if (pendingConfirmResolve) {
      const prev = pendingConfirmResolve
      pendingConfirmResolve = null
      prev({ confirmed: false, value: "" })
    }

    msgEl.textContent = message
    confirmEl.classList.toggle("yb-variant-danger", variant === "danger")
    inputWrap.hidden = !showInput
    errorEl.hidden = true
    errorEl.textContent = ""
    inputEl.value = ""
    inputEl.placeholder = inputPlaceholder
    inputEl.classList.remove("yb-input-error")
    confirmEl.hidden = false

    return new Promise((resolve) => {
      pendingConfirmResolve = resolve

      const handleConfirm = () => {
        const value = showInput ? inputEl.value.trim() : ""
        if (showInput && !value) {
          inputEl.classList.add("yb-input-error")
          errorEl.textContent = requiredError
          errorEl.hidden = false
          inputEl.focus()
          return
        }
        closeConfirm({ confirmed: true, value })
      }

      const handleCancel = () => {
        closeConfirm({ confirmed: false, value: "" })
      }

      yesBtn.onclick = handleConfirm
      noBtn.onclick = handleCancel

      if (showInput) {
        inputEl.oninput = () => {
          inputEl.classList.remove("yb-input-error")
          errorEl.hidden = true
        }
        inputEl.onkeydown = (e) => {
          e.stopPropagation()
          if (e.key === "Enter") {
            e.preventDefault()
            handleConfirm()
          } else if (e.key === "Escape") {
            e.preventDefault()
            handleCancel()
          }
        }
        setTimeout(() => inputEl.focus(), 0)
      } else {
        setTimeout(() => {
          if (variant === "danger") noBtn.focus()
          else yesBtn.focus()
        }, 0)
      }
    })
  }

  // Inject checkboxes on each playlist video
  function injectCheckboxes() {
    ensureStyles()
    const dark = isDarkMode()
    const items = getPlaylistItems()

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
      checkbox.addEventListener("pointerdown", (e) => {
        e.stopPropagation()
      })
      checkbox.addEventListener("change", updateSelectionCount)

      // Where to insert – outside the <a> wrapper on /watch panels, near thumbnail on /playlist
      const targetContainer = item.matches("ytd-playlist-panel-video-renderer")
        ? item.querySelector("a#wc-endpoint") ||
          item.querySelector("#container")
        : item.querySelector("#thumbnail") ||
          item.querySelector("#thumbnail-container") ||
          item.querySelector(".ytLockupViewModelContentImage") ||
          item.querySelector("yt-thumbnail-view-model") ||
          item.querySelector("#meta") ||
          item.querySelector(".ytLockupViewModelMetadata")

      if (targetContainer && targetContainer.parentElement) {
        targetContainer.parentElement.insertBefore(checkbox, targetContainer)
      }
    })

    updateSelectionCount()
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

  // Dragging & viewport clamping helpers
  function updateTooltipDirection(panel) {
    if (!panel) return
    const rect = panel.getBoundingClientRect()
    panel.setAttribute("data-tooltip-pos", rect.top < 72 ? "bottom" : "top")
  }

  function clampPanelPosition(panel) {
    if (!panel || panel.style.display === "none") return
    const margin = 8
    const rect = panel.getBoundingClientRect()
    const maxLeft = Math.max(0, window.innerWidth - rect.width - margin)
    const maxTop = Math.max(0, window.innerHeight - rect.height - margin)

    if (panel.style.left && panel.style.top) {
      const left = Math.min(Math.max(margin, parseFloat(panel.style.left) || 0), maxLeft)
      const top = Math.min(Math.max(margin, parseFloat(panel.style.top) || 0), maxTop)
      panel.style.left = `${left}px`
      panel.style.top = `${top}px`
    }

    updateTooltipDirection(panel)
  }

  function makePanelDraggable(panel, handle) {
    if (!panel || !handle) return
    let activePointerId = null
    let offsetX = 0
    let offsetY = 0

    const endDrag = () => {
      if (activePointerId === null) return
      const pointerId = activePointerId
      activePointerId = null
      panel.classList.remove("yb-dragging")
      try {
        handle.releasePointerCapture(pointerId)
      } catch {
        // Ignore if capture was already released
      }
      updateTooltipDirection(panel)
    }

    handle.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return
      if (e.target.closest("button, input, a")) return

      const rect = panel.getBoundingClientRect()
      panel.style.left = `${rect.left}px`
      panel.style.top = `${rect.top}px`
      panel.style.right = "auto"
      panel.style.bottom = "auto"

      offsetX = e.clientX - rect.left
      offsetY = e.clientY - rect.top
      activePointerId = e.pointerId
      panel.classList.add("yb-dragging")
      handle.setPointerCapture(e.pointerId)
      e.preventDefault()
    })

    handle.addEventListener("pointermove", (e) => {
      if (e.pointerId !== activePointerId) return
      const margin = 8
      const rect = panel.getBoundingClientRect()
      const maxLeft = Math.max(0, window.innerWidth - rect.width - margin)
      const maxTop = Math.max(0, window.innerHeight - rect.height - margin)

      const nextLeft = Math.min(Math.max(margin, e.clientX - offsetX), maxLeft)
      const nextTop = Math.min(Math.max(margin, e.clientY - offsetY), maxTop)

      panel.style.left = `${nextLeft}px`
      panel.style.top = `${nextTop}px`
      updateTooltipDirection(panel)
    })

    handle.addEventListener("pointerup", endDrag)
    handle.addEventListener("pointercancel", endDrag)
  }

  window.addEventListener("resize", () => {
    const panel = document.getElementById("yt-bulk-panel")
    if (panel) clampPanelPosition(panel)
  })

  // Add the floating control panel (UI)
  function createControlPanel() {
    ensureStyles()
    injectCheckboxes()

    // If panel exists, just show it again
    const existing = document.getElementById("yt-bulk-panel")
    if (existing) {
      applyTheme()
      updateSelectionCount()
      existing.style.display = "block"
      clampPanelPosition(existing)
      return existing
    }

    // Main panel
    const panel = document.createElement("div")
    panel.id = "yt-bulk-panel"

    panel.innerHTML = `
      <div class="yb-header" id="yb-drag-handle">
        <div class="yb-title-group">
          <svg class="yb-grip" viewBox="0 0 12 12" aria-hidden="true">
            <circle cx="3" cy="2.5" r="1.1"></circle>
            <circle cx="8" cy="2.5" r="1.1"></circle>
            <circle cx="3" cy="6" r="1.1"></circle>
            <circle cx="8" cy="6" r="1.1"></circle>
            <circle cx="3" cy="9.5" r="1.1"></circle>
            <circle cx="8" cy="9.5" r="1.1"></circle>
          </svg>
          <div class="yb-title">YT Playlist Manager</div>
          <span class="yb-badge" id="yb-selected-count">0 selected</span>
        </div>
        <div class="yb-header-actions">
          <button
            id="yb-toggle-filters"
            class="yb-icon-btn yb-header-btn yb-tooltip-end"
            data-tooltip="Toggle selection filters"
            aria-label="Toggle selection filters"
            aria-expanded="false"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
            </svg>
          </button>
          <button
            id="yb-close"
            class="yb-icon-btn yb-header-btn yb-tooltip-end"
            data-tooltip="Close panel"
            aria-label="Close panel"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      </div>

      <div class="yb-toolbar" role="toolbar" aria-label="Playlist actions">
        <button
          id="yb-select-page"
          class="yb-icon-btn yb-action-btn yb-tooltip-start"
          data-tooltip="Select all videos on this page"
          aria-label="Select all videos on this page"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 11l3 3L22 4"></path>
            <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
          </svg>
        </button>

        <button
          id="yb-unselect-all"
          class="yb-icon-btn yb-action-btn"
          data-tooltip="Unselect all selected videos"
          aria-label="Unselect all selected videos"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="2"></rect>
            <line x1="9" y1="9" x2="15" y2="15"></line>
            <line x1="15" y1="9" x2="9" y2="15"></line>
          </svg>
        </button>

        <button
          id="yb-move"
          class="yb-icon-btn yb-action-btn"
          data-tooltip="Add/Move selected videos to playlist"
          aria-label="Add or move selected videos to playlist"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 10v6"></path>
            <path d="M9 13h6"></path>
            <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"></path>
          </svg>
        </button>

        <button
          id="yb-watch-later"
          class="yb-icon-btn yb-action-btn"
          data-tooltip="Add all videos to Watch Later"
          aria-label="Add all videos to Watch Later"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M21 12a9 9 0 1 0-9 9"></path>
            <polyline points="12 7 12 12 15 13.5"></polyline>
            <path d="M19 16v6"></path>
            <path d="M16 19h6"></path>
          </svg>
        </button>

        <button
          id="yb-remove"
          class="yb-icon-btn yb-action-btn"
          data-tooltip="Delete selected videos"
          aria-label="Delete selected videos"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 6h18"></path>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"></path>
            <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            <line x1="10" y1="11" x2="10" y2="17"></line>
            <line x1="14" y1="11" x2="14" y2="17"></line>
          </svg>
        </button>

        <button
          id="yb-remove-all"
          class="yb-icon-btn yb-action-btn yb-tooltip-end"
          data-tooltip="Delete all videos in playlist"
          aria-label="Delete all videos in playlist"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 6h18"></path>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"></path>
            <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            <line x1="9.5" y1="11.5" x2="14.5" y2="16.5"></line>
            <line x1="14.5" y1="11.5" x2="9.5" y2="16.5"></line>
          </svg>
        </button>
      </div>

      <div id="yb-confirm" class="yb-confirm" role="alertdialog" aria-modal="false" hidden>
        <p id="yb-confirm-msg" class="yb-confirm-msg"></p>
        <div id="yb-confirm-input-wrap" class="yb-confirm-input-wrap" hidden>
          <input id="yb-confirm-input" type="text" autocomplete="off" />
          <p id="yb-confirm-error" class="yb-confirm-error" hidden></p>
        </div>
        <div class="yb-confirm-actions">
          <button id="yb-confirm-yes" class="yb-confirm-btn yb-btn-yes" type="button">Yes</button>
          <button id="yb-confirm-no" class="yb-confirm-btn yb-btn-no" type="button">No</button>
        </div>
      </div>

      <div id="yb-filters" class="yb-filters" hidden>
        <div class="yb-filter-quick">
          <button
            id="yb-select-all"
            class="yb-icon-btn yb-filter-btn yb-filter-btn-wide yb-tooltip-start"
            data-tooltip="Auto-select entire playlist"
            aria-label="Auto-select entire playlist"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 6h11"></path>
              <path d="M3 12h11"></path>
              <path d="M3 18h11"></path>
              <path d="m17 10 2 2 4-4"></path>
              <path d="m17 16 2 2 4-4"></path>
            </svg>
          </button>
          <button
            id="yb-select-unavailable"
            class="yb-icon-btn yb-filter-btn yb-filter-btn-wide yb-tooltip-end"
            data-tooltip="Select unavailable (deleted/private) videos"
            aria-label="Select unavailable videos"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9"></circle>
              <line x1="5.6" y1="5.6" x2="18.4" y2="18.4"></line>
            </svg>
          </button>
        </div>

        <div class="yb-filter-row">
          <input id="yb-title-input" placeholder="Title contains..." />
          <button
            id="yb-select-title"
            class="yb-icon-btn yb-filter-btn yb-tooltip-end"
            data-tooltip="Select videos matching title"
            aria-label="Select by title"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </button>
        </div>

        <div class="yb-filter-row">
          <input id="yb-channel-input" placeholder="Channel contains..." />
          <button
            id="yb-select-channel"
            class="yb-icon-btn yb-filter-btn yb-tooltip-end"
            data-tooltip="Select videos from channel"
            aria-label="Select by channel"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="8" r="4"></circle>
              <path d="M4 20a8 8 0 0 1 16 0"></path>
            </svg>
          </button>
        </div>

        <div class="yb-filter-row">
          <input id="yb-duration-input" type="number" min="0" placeholder="Min (min)" aria-label="Minimum duration in minutes" />
          <input id="yb-max-duration-input" type="number" min="0" placeholder="Max (min)" aria-label="Maximum duration in minutes" />
          <button
            id="yb-select-duration"
            class="yb-icon-btn yb-filter-btn yb-tooltip-end"
            data-tooltip="Select videos within min/max duration"
            aria-label="Select by duration"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9"></circle>
              <polyline points="12 7 12 12 15 14"></polyline>
            </svg>
          </button>
        </div>
      </div>

      <div id="yb-status" class="yb-status" role="status" aria-live="polite" hidden></div>
    `

    document.body.appendChild(panel)
    applyTheme()
    updateSelectionCount()
    makePanelDraggable(panel, document.getElementById("yb-drag-handle"))
    updateTooltipDirection(panel)

    // Prevent YouTube global keyboard shortcuts while typing inside panel inputs
    panel.querySelectorAll("input").forEach((input) => {
      ["keydown", "keyup", "keypress"].forEach((evt) => {
        input.addEventListener(evt, (e) => e.stopPropagation())
      })
    })

    // Close on Escape when confirmation dialog is open
    panel.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && pendingConfirmResolve) {
        e.stopPropagation()
        closeConfirm({ confirmed: false, value: "" })
      }
    })

    // Toggle collapsible filters section
    const toggleFiltersBtn = document.getElementById("yb-toggle-filters")
    const filtersSection = document.getElementById("yb-filters")
    toggleFiltersBtn.onclick = () => {
      const willShow = filtersSection.hidden
      filtersSection.hidden = !willShow
      toggleFiltersBtn.classList.toggle("yb-active", willShow)
      toggleFiltersBtn.setAttribute("aria-expanded", String(willShow))
      clampPanelPosition(panel)
    }

    // Close button — hides, not removes
    document.getElementById("yb-close").onclick = () => {
      closeConfirm({ confirmed: false, value: "" })
      panel.style.display = "none"
    }

    // Event bindings
    document.getElementById("yb-select-page").onclick = selectAllOnPage
    document.getElementById("yb-unselect-all").onclick = unselectAll
    document.getElementById("yb-select-all").onclick = autoSelectEntirePlaylist
    document.getElementById("yb-select-title").onclick = selectByTitle
    document.getElementById("yb-select-channel").onclick = selectByChannel
    document.getElementById("yb-select-duration").onclick = () => {
      const minRaw = document.getElementById("yb-duration-input").value.trim()
      const maxRaw = document.getElementById("yb-max-duration-input").value.trim()
      const hasMin = minRaw !== ""
      const hasMax = maxRaw !== ""

      if (!hasMin && !hasMax) {
        showStatus("Enter a min and/or max duration.", "warning", 4000)
        return
      }

      const minMinutes = hasMin ? parseFloat(minRaw) : null
      const maxMinutes = hasMax ? parseFloat(maxRaw) : null

      if (
        (hasMin && (isNaN(minMinutes) || minMinutes < 0)) ||
        (hasMax && (isNaN(maxMinutes) || maxMinutes < 0))
      ) {
        showStatus("Enter valid non-negative duration values.", "warning", 4000)
        return
      }

      if (hasMin && hasMax && minMinutes > maxMinutes) {
        showStatus("Min duration cannot exceed max duration.", "warning", 4000)
        return
      }

      selectByDuration(minMinutes, maxMinutes)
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
      closeConfirm({ confirmed: false, value: "" })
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

  // Implement "Select All" behaviors
  async function selectAllOnPage() {
    if (isBusy) return
    const checkboxes = getPlaylistCheckboxes(false)
    if (!checkboxes.length) {
      showStatus("No videos found on this page.", "warning", 4000)
      return
    }

    const { confirmed } = await confirmAction({
      message: `Select all ${checkboxes.length} videos on this page?`,
    })
    if (!confirmed) return

    checkboxes.forEach((cb) => {
      cb.checked = true
    })
    updateSelectionCount()
    showStatus(`Selected ${checkboxes.length} videos on this page.`, "success", 4000)
  }

  async function unselectAll() {
    if (isBusy) return
    const checked = getPlaylistCheckboxes(true)
    if (!checked.length) {
      showStatus("No videos are currently selected.", "warning", 4000)
      return
    }

    const { confirmed } = await confirmAction({
      message: `Unselect all ${checked.length} selected video(s)?`,
    })
    if (!confirmed) return

    checked.forEach((cb) => {
      cb.checked = false
    })
    updateSelectionCount()
    showStatus(`Unselected ${checked.length} video(s).`, "success", 4000)
  }

  async function loadEntirePlaylist() {
    const visiblePanels = getVisiblePlaylistPanels()
    const scrollContainer = visiblePanels
      .map(
        (panel) =>
          panel.querySelector("#items.playlist-items") ||
          panel.querySelector("#items")
      )
      .find((el) => el && el.scrollHeight > el.clientHeight)

    if (visiblePanels.length > 0 && !scrollContainer) {
      injectCheckboxes()
      return getPlaylistItems()
    }

    let lastCount = getPlaylistItems().length

    // Keep scrolling until no more items load
    while (true) {
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight
      } else {
        window.scrollTo(0, document.documentElement.scrollHeight)
      }
      await wait(1000)

      const items = getPlaylistItems().length
      if (items === lastCount) break
      lastCount = items
    }

    injectCheckboxes() // ensure all items got checkboxes
    return getPlaylistItems()
  }

  async function autoSelectEntirePlaylist() {
    if (isBusy) return
    const { confirmed } = await confirmAction({
      message: "Scroll to load and select all videos in this playlist?",
    })
    if (!confirmed) return

    setBusy(true)
    showStatus("Loading entire playlist...")
    try {
      await loadEntirePlaylist()
      const checkboxes = getPlaylistCheckboxes(false)
      checkboxes.forEach((cb) => (cb.checked = true))
      updateSelectionCount()
      showStatus(
        `Auto-selected all ${checkboxes.length} videos in this playlist.`,
        "success",
        5000
      )
    } finally {
      setBusy(false)
    }
  }

  // Implement filters (title, channel, duration, unavailable)
  async function selectByTitle() {
    if (isBusy) return
    const input = document.getElementById("yb-title-input")
    const keyword = (input.value || "").toLowerCase().trim()
    if (!keyword) {
      showStatus("Enter a title keyword first.", "warning", 4000)
      return
    }

    const { confirmed } = await confirmAction({
      message: `Select videos with title containing "${keyword}"?`,
    })
    if (!confirmed) return

    const items = getPlaylistItems()
    let count = 0

    items.forEach((item) => {
      const title = getItemTitle(item).toLowerCase()
      if (!title) return

      const cb = item.querySelector(".yt-bulk-checkbox")
      if (!cb) return

      if (title.includes(keyword)) {
        cb.checked = true
        count++
      }
    })

    updateSelectionCount()
    showStatus(
      `Selected ${count} videos with title containing "${keyword}".`,
      "success",
      4000
    )
  }

  async function selectByChannel() {
    if (isBusy) return
    const input = document.getElementById("yb-channel-input")
    const keyword = (input.value || "").toLowerCase().trim()
    if (!keyword) {
      showStatus("Enter a channel keyword first.", "warning", 4000)
      return
    }

    const { confirmed } = await confirmAction({
      message: `Select videos from channels containing "${keyword}"?`,
    })
    if (!confirmed) return

    const items = getPlaylistItems()
    let count = 0

    items.forEach((item) => {
      const channelName = getItemChannel(item).toLowerCase()
      if (!channelName) return

      const cb = item.querySelector(".yt-bulk-checkbox")
      if (!cb) return

      if (channelName.includes(keyword)) {
        cb.checked = true
        count++
      }
    })

    updateSelectionCount()
    showStatus(
      `Selected ${count} videos from channels containing "${keyword}".`,
      "success",
      4000
    )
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

  async function selectByDuration(minMinutes, maxMinutes) {
    if (isBusy) return
    const hasMin = minMinutes !== null && minMinutes !== undefined
    const hasMax = maxMinutes !== null && maxMinutes !== undefined
    let desc = ""
    if (hasMin && hasMax) {
      desc = `between ${minMinutes} and ${maxMinutes} minute(s)`
    } else if (hasMin) {
      desc = `≥ ${minMinutes} minute(s)`
    } else {
      desc = `≤ ${maxMinutes} minute(s)`
    }

    const { confirmed } = await confirmAction({
      message: `Select videos with duration ${desc}?`,
    })
    if (!confirmed) return

    const minSeconds = hasMin ? minMinutes * 60 : null
    const maxSeconds = hasMax ? maxMinutes * 60 : null
    const items = getPlaylistItems()
    let count = 0

    items.forEach((item) => {
      const rawTime = getItemDurationText(item)
      if (!rawTime) return

      const seconds = parseTimeToSeconds(rawTime)
      const cb = item.querySelector(".yt-bulk-checkbox")
      if (!cb) return

      const matchesMin = !hasMin || seconds >= minSeconds
      const matchesMax = !hasMax || seconds <= maxSeconds
      if (matchesMin && matchesMax) {
        cb.checked = true
        count++
      }
    })

    updateSelectionCount()
    showStatus(`Selected ${count} videos with duration ${desc}.`, "success", 4000)
  }

  async function selectUnavailable() {
    if (isBusy) return
    const { confirmed } = await confirmAction({
      message: "Select all unavailable (deleted/private) videos on this page?",
    })
    if (!confirmed) return

    const items = getPlaylistItems()
    let count = 0

    items.forEach((item) => {
      const text = (item.innerText || "").toLowerCase()
      const cb = item.querySelector(".yt-bulk-checkbox")
      if (!cb) return

      if (text.includes("deleted video") || text.includes("private video")) {
        cb.checked = true
        count++
      }
    })

    updateSelectionCount()
    showStatus(
      `Selected ${count} unavailable (deleted/private) videos.`,
      "success",
      4000
    )
  }

  // Helpers to click YouTube menu items
  function getSelectedItems() {
    return getPlaylistCheckboxes(true)
      .map((cb) => cb.closest(PLAYLIST_ITEM_SELECTOR))
      .filter(Boolean)
  }

  function findMenuButtonForItem(item) {
    // Supports legacy ytd-menu-renderer and newer yt-lockup-view-model menus
    const menuBtn =
      item.querySelector("ytd-menu-renderer yt-icon-button#button") ||
      item.querySelector(".ytLockupMetadataViewModelMenuButton button") ||
      item.querySelector("button[aria-label*='Action menu']") ||
      item.querySelector("button[aria-label*='More actions']") ||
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

  async function removeItems(items, onProgress) {
    let removed = 0

    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      if (onProgress) onProgress(i + 1, items.length)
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
    if (isBusy) return
    const items = getSelectedItems()
    if (!items.length) {
      showStatus("No videos selected.", "warning", 4000)
      return
    }

    const { confirmed } = await confirmAction({
      message: `Delete ${items.length} selected video(s) from this playlist?`,
      variant: "danger",
    })
    if (!confirmed) return

    setBusy(true)
    try {
      const removed = await removeItems(items, (current, total) => {
        showStatus(`Deleting video ${current} of ${total}...`)
      })
      updateSelectionCount()
      showStatus(
        `Requested removal of ${removed} of ${items.length} videos. Page may update automatically.`,
        "success",
        6000
      )
    } finally {
      setBusy(false)
    }
  }

  // Remove ALL videos from the entire playlist
  async function removeAllVideos() {
    if (isBusy) return
    const { confirmed } = await confirmAction({
      message:
        "Load and delete ALL videos from this playlist? This cannot be undone.",
      variant: "danger",
    })
    if (!confirmed) return

    setBusy(true)
    showStatus("Loading entire playlist...")
    try {
      const items = await loadEntirePlaylist()
      if (!items.length) {
        showStatus("No videos found in this playlist.", "warning", 4000)
        return
      }

      const removed = await removeItems(items, (current, total) => {
        showStatus(`Deleting video ${current} of ${total}...`)
      })
      updateSelectionCount()
      showStatus(
        `Requested removal of ${removed} of ${items.length} videos. Page may update automatically.`,
        "success",
        6000
      )
    } finally {
      setBusy(false)
    }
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
    if (isBusy) return
    const listId = new URLSearchParams(window.location.search).get("list")
    if (listId === "WL") {
      showStatus("These videos are already in Watch Later.", "warning", 4000)
      return
    }

    const { confirmed } = await confirmAction({
      message: "Load and add all videos in this playlist to Watch Later?",
    })
    if (!confirmed) return

    setBusy(true)
    showStatus("Loading entire playlist...")
    try {
      const items = await loadEntirePlaylist()
      if (!items.length) {
        showStatus("No videos found in this playlist.", "warning", 4000)
        return
      }

      let added = 0
      let alreadyAdded = 0
      let failed = 0

      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        showStatus(`Adding to Watch Later (${i + 1} of ${items.length})...`)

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

      const parts = [
        `Added ${added} of ${items.length} videos to Watch Later.`,
      ]
      if (alreadyAdded > 0) parts.push(`${alreadyAdded} were already saved.`)
      if (failed > 0) parts.push(`${failed} could not be processed.`)
      showStatus(parts.join(" "), failed > 0 ? "warning" : "success", 7000)
    } finally {
      setBusy(false)
    }
  }

  // Bulk Add/Move to another playlist
  async function bulkMove() {
    if (isBusy) return
    const items = getSelectedItems()
    if (!items.length) {
      showStatus("No videos selected.", "warning", 4000)
      return
    }

    const { confirmed, value: targetName } = await confirmAction({
      message: `Add/move ${items.length} selected video(s) to playlist:`,
      showInput: true,
      inputPlaceholder: "Target playlist name (or part of it)",
      requiredError: "Enter a playlist name first.",
    })
    if (!confirmed) return

    const targetLower = targetName.toLowerCase()

    setBusy(true)
    try {
      let matched = 0

      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        showStatus(`Adding/moving video ${i + 1} of ${items.length}...`)

        const menuBtn = findMenuButtonForItem(item)
        if (!menuBtn) {
          console.warn("Menu button not found for an item")
          continue
        }

        item.scrollIntoView({ behavior: "instant", block: "center" })
        await wait(100)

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
          document.querySelectorAll(
            "yt-list-item-view-model, ytd-playlist-add-to-option-renderer"
          )
        )

        const targetOption = options.find((el) =>
          (el.innerText || "").toLowerCase().includes(targetLower)
        )

        if (targetOption) {
          targetOption.click()
          matched++
          await wait(300)
        } else {
          console.warn("Playlist not found in dialog:", targetName)
        }

        closeOpenMenu()
        await wait(500)
      }

      showStatus(
        `Processed ${matched} of ${items.length} videos for playlist "${targetName}".`,
        matched > 0 ? "success" : "warning",
        6000
      )
    } finally {
      setBusy(false)
    }
  }
}
