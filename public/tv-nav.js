(() => {
  'use strict';

  const isTvMode = new URLSearchParams(window.location.search).get('tv') === '1';
  if (isTvMode) {
    document.documentElement.classList.add('tv-mode');
  }

  // Thai layout (all consonants + vowels + tone marks in an 11-column grid)
  const THAI_KEYS = [
    // Consonants (44)
    'ก', 'ข', 'ค', 'ฆ', 'ง', 'จ', 'ฉ', 'ช', 'ซ', 'ฌ', 'ญ',
    'ฎ', 'ฏ', 'ฐ', 'ฑ', 'ฒ', 'ณ', 'ด', 'ต', 'ถ', 'ท', 'ธ',
    'น', 'บ', 'ป', 'ผ', 'ฝ', 'พ', 'ฟ', 'ภ', 'ม', 'ย', 'ร',
    'ล', 'ว', 'ศ', 'ษ', 'ส', 'ห', 'ฬ', 'อ', 'ฮ', 'ะ', 'า',
    // Vowels & Tone marks
    'เ', 'แ', 'โ', 'ไ', 'ใ', 'ั', 'ิ', 'ี', 'ึ', 'ื', 'ุ',
    'ู', 'ำ', '็', '่', '้', '๊', '๋', '์', 'ๆ', 'ฯ', '-',
  ];

  const TONE_SET = new Set(['ะ', 'า', 'เ', 'แ', 'โ', 'ไ', 'ใ', 'ั', 'ิ', 'ี', 'ึ', 'ื', 'ุ', 'ู', 'ำ', '็', '่', '้', '๊', '๋', '์']);

  const EN_KEYS = [
    '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-',
    'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '&',
    'a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', '.', ',',
    'z', 'x', 'c', 'v', 'b', 'n', 'm', '(', ')', '/', "'",
  ];

  const FOCUS_SELECTOR = [
    'button:not([disabled])',
    'input[type="text"]:not([readonly]):not([disabled])',
    'input[type="checkbox"]:not([disabled])',
    '.row',
  ].join(',');

  let currentEl = null;
  let lastFocusBeforeModal = null;
  let kbLang = 'th'; // 'th' | 'en'
  let kbText = '';

  const $ = (id) => document.getElementById(id);
  const kbModal = $('tvKbModal');
  const kbPreview = $('tvKbPreview');
  const kbGrid = $('tvKbGrid');
  const kbLangBtn = $('tvKbLang');
  const kbSpaceBtn = $('tvKbSpace');
  const kbBackBtn = $('tvKbBack');
  const kbClearBtn = $('tvKbClear');
  const kbSearchBtn = $('tvKbSearch');
  const kbGoTopBtn = $('tvKbGoTop');
  const kbCloseBtn = $('tvKbClose');
  const searchInput = $('searchInput');
  const searchForm = $('searchForm');

  // --- Built-in TV On-Screen Keyboard ---
  function renderKbPreview() {
    if (!kbText) {
      kbPreview.innerHTML = '<span class="tv-kb-placeholder">พิมพ์ชื่อเพลงหรือศิลปิน...</span><span class="tv-kb-cursor"></span>';
    } else {
      const safe = kbText.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      kbPreview.innerHTML = `${safe}<span class="tv-kb-cursor"></span>`;
    }
  }

  function renderKbGrid() {
    const keys = kbLang === 'th' ? THAI_KEYS : EN_KEYS;
    kbLangBtn.textContent = kbLang === 'th' ? '🌐 อังกฤษ / 123' : '🌐 ภาษาไทย ก-ฮ';
    kbGrid.innerHTML = keys
      .map((k) => {
        const cls = kbLang === 'th' && TONE_SET.has(k) ? 'tv-kb-key tone' : 'tv-kb-key';
        return `<button type="button" class="${cls}" data-key="${k.replace(/"/g, '&quot;')}">${k}</button>`;
      })
      .join('');

    kbGrid.querySelectorAll('.tv-kb-key').forEach((btn) => {
      btn.addEventListener('click', () => {
        kbText += btn.dataset.key;
        renderKbPreview();
      });
    });
  }

  function openTvKeyboard() {
    kbText = searchInput ? searchInput.value : '';
    renderKbPreview();
    renderKbGrid();
    kbModal.classList.add('open');
    setTimeout(() => {
      const firstKey = kbGrid.querySelector('.tv-kb-key');
      if (firstKey) setFocus(firstKey);
    }, 30);
  }

  function closeTvKeyboard() {
    kbModal.classList.remove('open');
  }

  function submitTvKeyboard() {
    if (searchInput) {
      searchInput.value = kbText.trim();
    }
    closeTvKeyboard();
    if (searchForm) {
      searchForm.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    }
    setTimeout(() => {
      const firstRow = document.querySelector('#songList .row');
      if (firstRow) setFocus(firstRow);
      else if (searchInput) setFocus(searchInput);
    }, 700);
  }

  if (kbModal) {
    kbLangBtn.addEventListener('click', () => {
      kbLang = kbLang === 'th' ? 'en' : 'th';
      renderKbGrid();
      const firstKey = kbGrid.querySelector('.tv-kb-key');
      if (firstKey) setFocus(firstKey);
    });
    kbSpaceBtn.addEventListener('click', () => {
      kbText += ' ';
      renderKbPreview();
    });
    kbBackBtn.addEventListener('click', () => {
      kbText = kbText.slice(0, -1);
      renderKbPreview();
    });
    kbClearBtn.addEventListener('click', () => {
      kbText = '';
      renderKbPreview();
    });
    kbSearchBtn.addEventListener('click', submitTvKeyboard);
    kbGoTopBtn.addEventListener('click', submitTvKeyboard);
    kbCloseBtn.addEventListener('click', closeTvKeyboard);
    kbModal.querySelectorAll('.tv-kb-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        kbText += chip.dataset.insert;
        renderKbPreview();
      });
    });
    kbModal.addEventListener('click', (e) => {
      if (e.target === kbModal) closeTvKeyboard();
    });
  }

  // On TV, clicking/tapping searchInput opens our built-in TV keyboard instead of flaky WebView IME
  if (isTvMode && searchInput) {
    searchInput.setAttribute('inputmode', 'none');
    searchInput.addEventListener('click', (e) => {
      e.preventDefault();
      searchInput.blur();
      openTvKeyboard();
    });
  }

  // --- Spatial Focus Engine ---
  function isVisible(node) {
    if (!node || !node.isConnected) return false;
    const style = window.getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
    const r = node.getBoundingClientRect();
    return r.width > 4 && r.height > 4;
  }

  function getActiveScope() {
    const openModals = Array.from(document.querySelectorAll('.modal-bg.open'));
    if (openModals.length > 0) {
      return openModals[openModals.length - 1];
    }
    return document.querySelector('.app') || document.body;
  }

  function getCandidates() {
    const scope = getActiveScope();
    const list = Array.from(scope.querySelectorAll(FOCUS_SELECTOR)).filter(isVisible);
    // Avoid nesting mini-buttons inside .row when in search results (only queue has mini-buttons)
    return list;
  }

  function setFocus(node) {
    if (!node || !isVisible(node)) return;
    if (currentEl && currentEl !== node) {
      currentEl.classList.remove('tv-focus');
    }
    currentEl = node;
    currentEl.classList.add('tv-focus');
    if (typeof currentEl.scrollIntoView === 'function') {
      currentEl.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    }
  }

  function ensureFocus() {
    const scope = getActiveScope();
    if (currentEl && isVisible(currentEl) && scope.contains(currentEl)) {
      return currentEl;
    }
    const candidates = getCandidates();
    if (candidates.length === 0) return null;
    // Prefer primary action button in modals, or searchInput / first song row on main screen
    const preferred =
      scope.querySelector('.act-row.pri') ||
      scope.querySelector('.tv-kb-key') ||
      scope.querySelector('#songList .row') ||
      candidates[0];
    setFocus(isVisible(preferred) ? preferred : candidates[0]);
    return currentEl;
  }

  function moveFocus(dir) {
    const cur = ensureFocus();
    if (!cur) return;
    const candidates = getCandidates();
    if (candidates.length <= 1) return;

    const r1 = cur.getBoundingClientRect();
    const cx1 = r1.left + r1.width / 2;
    const cy1 = r1.top + r1.height / 2;

    let best = null;
    let bestScore = Infinity;

    for (const cand of candidates) {
      if (cand === cur) continue;
      // Skip parent/child overlap (e.g. .row and its own .mini-btn)
      if (cur.contains(cand) && (dir === 'up' || dir === 'down')) continue;
      if (cand.contains(cur) && (dir === 'up' || dir === 'down')) continue;

      const r2 = cand.getBoundingClientRect();
      const cx2 = r2.left + r2.width / 2;
      const cy2 = r2.top + r2.height / 2;
      const dx = cx2 - cx1;
      const dy = cy2 - cy1;

      let primary = 0;
      let secondary = 0;
      if (dir === 'right') {
        if (dx <= 6) continue;
        primary = dx;
        secondary = Math.abs(dy);
      } else if (dir === 'left') {
        if (dx >= -6) continue;
        primary = -dx;
        secondary = Math.abs(dy);
      } else if (dir === 'down') {
        if (dy <= 6) continue;
        primary = dy;
        secondary = Math.abs(dx);
      } else if (dir === 'up') {
        if (dy >= -6) continue;
        primary = -dy;
        secondary = Math.abs(dx);
      }

      // Strongly prefer elements aligned on the same row/column
      const score = primary + secondary * 2.6;
      if (score < bestScore) {
        bestScore = score;
        best = cand;
      }
    }

    if (best) {
      setFocus(best);
    }
  }

  function activateFocused() {
    const cur = ensureFocus();
    if (!cur) return;
    if (cur === searchInput) {
      openTvKeyboard();
      return;
    }
    if (cur.tagName === 'INPUT' && cur.type === 'checkbox') {
      cur.checked = !cur.checked;
      cur.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    cur.click();
  }

  // Public hook called directly from MainActivity.java dispatchKeyEvent
  window.tvNav = (action) => {
    // In CSS fullscreen mode on TV: OK = play/pause, Right = next song, Left = restart
    if (document.body.classList.contains('is-fs-mode')) {
      if (action === 'ok' || action === 'play_pause') {
        $('btnPlayPause')?.click();
        return true;
      }
      if (action === 'right' || action === 'next') {
        $('btnNext')?.click();
        return true;
      }
      if (action === 'left') {
        $('btnRestart')?.click();
        return true;
      }
      if (action === 'stop') {
        $('btnStop')?.click();
        return true;
      }
      return true;
    }
    if (action === 'up' || action === 'down' || action === 'left' || action === 'right') {
      moveFocus(action);
      return true;
    }
    if (action === 'ok') {
      activateFocused();
      return true;
    }
    if (action === 'play_pause') {
      $('btnPlayPause')?.click();
      return true;
    }
    if (action === 'next') {
      $('btnNext')?.click();
      return true;
    }
    if (action === 'stop') {
      $('btnStop')?.click();
      return true;
    }
    return false;
  };

  // Wrap handleTvBack so Back closes TV Keyboard first
  const prevBack = window.handleTvBack;
  window.handleTvBack = () => {
    if (kbModal && kbModal.classList.contains('open')) {
      closeTvKeyboard();
      return true;
    }
    return prevBack ? prevBack() : false;
  };

  // Watch modals opening/closing to move focus automatically
  const modalObserver = new MutationObserver(() => {
    const openModals = document.querySelectorAll('.modal-bg.open');
    if (openModals.length > 0) {
      if (!lastFocusBeforeModal && currentEl && !currentEl.closest('.modal-bg')) {
        lastFocusBeforeModal = currentEl;
      }
      setTimeout(ensureFocus, 40);
    } else if (lastFocusBeforeModal) {
      const target = lastFocusBeforeModal;
      lastFocusBeforeModal = null;
      setTimeout(() => {
        if (isVisible(target)) setFocus(target);
        else ensureFocus();
      }, 40);
    }
  });

  document.querySelectorAll('.modal-bg').forEach((m) => {
    modalObserver.observe(m, { attributes: true, attributeFilter: ['class'] });
  });

  // Auto-focus first recommended song on TV once loaded
  if (isTvMode) {
    const songList = $('songList');
    if (songList) {
      const listObs = new MutationObserver(() => {
        if (!currentEl || !isVisible(currentEl)) {
          const firstRow = songList.querySelector('.row');
          if (firstRow) setFocus(firstRow);
        }
      });
      listObs.observe(songList, { childList: true });
    }
    setTimeout(ensureFocus, 450);
  }
})();
