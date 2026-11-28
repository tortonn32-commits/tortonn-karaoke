(() => {
  'use strict';

  const QUICK_CHIPS = [
    'GMM Karaoke เพลงฮิต',
    'คาราโอเกะ เพลงไทย 90',
    'ลูกทุ่ง คาราโอเกะ',
    'Bodyslam คาราโอเกะ',
    'Sing King Karaoke',
    'คาราโอเกะ เพลงสากล',
  ];

  const clientId = (() => {
    try {
      let id = localStorage.getItem('ytk_remote_cid');
      if (!id) {
        id = 'm-' + Math.random().toString(36).slice(2, 10);
        localStorage.setItem('ytk_remote_cid', id);
      }
      return id;
    } catch {
      return 'm-' + Math.random().toString(36).slice(2, 10);
    }
  })();

  const state = {
    roomCode: '',
    connected: false,
    activeTab: 'search',
    searchResults: [],
    lastQuery: '',
    isSearching: false,
    recCat: 'hot',
    recLabel: '🔥 ฮิตแนะนำ',
    isRecommendedView: true,
    searchMode: 'karaoke',
    queue: [],
    favorites: [],
    currentTrack: null,
    isPlaying: false,
    volume: 100,
    isMuted: false,
    selectedTrack: null,
  };

  let pollTimer = null;
  let pollInFlight = false;
  let toastTimer = null;

  function fetchWithTimeout(url, opts = {}, ms = 9000) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), ms) : null;
    return fetch(url, ctrl ? { ...opts, signal: ctrl.signal } : opts).finally(() => {
      if (timer) clearTimeout(timer);
    });
  }

  const $ = (id) => document.getElementById(id);
  const el = {
    connBadge: $('connBadge'),
    btnTogglePad: $('btnTogglePad'),
    roomForm: $('roomForm'),
    roomInput: $('roomInput'),
    rStatus: $('rStatus'),
    rNowPlaying: $('rNowPlaying'),
    remotePad: $('remotePad'),
    remoteSfx: $('remoteSfx'),
    remoteLyricsBar: $('remoteLyricsBar'),
    rBtnToggleLyrics: $('rBtnToggleLyrics'),
    rTabSearch: $('rTabSearch'),
    rTabQueue: $('rTabQueue'),
    rTabFav: $('rTabFav'),
    rSearchArea: $('rSearchArea'),
    rSearchForm: $('rSearchForm'),
    rSearchInput: $('rSearchInput'),
    rBtnVoice: $('rBtnVoice'),
    rSearchModes: $('rSearchModes'),
    rRecCats: $('rRecCats'),
    rListMeta: $('rListMeta'),
    rSongList: $('rSongList'),
    rSongModal: $('rSongModal'),
    rModalTitle: $('rModalTitle'),
    rModalSub: $('rModalSub'),
    rModalThumb: $('rModalThumb'),
    rActAddQueue: $('rActAddQueue'),
    rActPlayNext: $('rActPlayNext'),
    rActPlayNow: $('rActPlayNow'),
    rActToggleFav: $('rActToggleFav'),
    rActCancel: $('rActCancel'),
    toast: $('toast'),
  };

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2200);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function extractYouTubeId(text) {
    const m = text.trim().match(/(?:youtube\.com\/watch\?.*v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : null;
  }

  // --- Room Connection & Polling ---
  function connectRoom(code) {
    const clean = String(code || '').trim();
    if (!clean) {
      showToast('กรุณากรอกรหัสห้อง 4 หลัก');
      return;
    }
    state.roomCode = clean;
    el.roomInput.value = clean;
    clearInterval(pollTimer);
    pollRoomState();
    pollTimer = setInterval(pollRoomState, 2000);
  }

  async function pollRoomState() {
    if (!state.roomCode || pollInFlight) return;
    pollInFlight = true;
    try {
      const resp = await fetchWithTimeout(
        `/api/room/${encodeURIComponent(state.roomCode)}/state?clientId=${encodeURIComponent(clientId)}`,
        {},
        4000
      );
      const data = await resp.json();
      if (data && data.ok && data.exists && data.state) {
        state.connected = true;
        const s = data.state;
        state.currentTrack = s.currentTrack || null;
        state.isPlaying = Boolean(s.isPlaying);
        state.queue = Array.isArray(s.queue) ? s.queue : [];
        state.favorites = Array.isArray(s.favorites) ? s.favorites : [];
        state.volume = typeof s.volume === 'number' ? s.volume : 100;
        state.isMuted = Boolean(s.isMuted);

        el.connBadge.textContent = data.hostOnline
          ? `🟢 เชื่อมต่อห้อง ${state.roomCode} แล้ว`
          : `🟡 ห้อง ${state.roomCode} (รอหน้าจอหลัก)`;
        el.connBadge.classList.toggle('ok', Boolean(data.hostOnline));
        el.roomForm.classList.add('hidden');
        updateNowPlayingUI();
        el.rTabQueue.textContent = `🎵 คิว (${state.queue.length})`;
        if (state.activeTab === 'queue' || state.activeTab === 'favorites') {
          renderList();
        }
      } else {
        state.connected = false;
        el.connBadge.textContent = `🔴 ไม่พบห้อง ${state.roomCode}`;
        el.connBadge.classList.remove('ok');
        el.roomForm.classList.remove('hidden');
      }
    } catch {
      state.connected = false;
      el.connBadge.textContent = '🔴 ขาดการเชื่อมต่อเซิร์ฟเวอร์';
      el.connBadge.classList.remove('ok');
    } finally {
      pollInFlight = false;
    }
  }

  function updateNowPlayingUI() {
    if (state.currentTrack) {
      el.rStatus.textContent = state.isPlaying
        ? `▶ กำลังเล่น · เสียง ${state.isMuted ? 'ปิด' : state.volume + '%'}`
        : `⏸ พักเพลง · เสียง ${state.isMuted ? 'ปิด' : state.volume + '%'}`;
      el.rNowPlaying.textContent = state.currentTrack.artist
        ? `${state.currentTrack.title} — ${state.currentTrack.artist}`
        : state.currentTrack.title;
    } else {
      el.rStatus.textContent = 'พร้อมร้องคาราโอเกะ';
      el.rNowPlaying.textContent = 'ยังไม่มีเพลงที่กำลังเล่น';
    }
  }

  async function sendCommand(type, payload = null, successMsg = '') {
    if (!state.roomCode) {
      showToast('กรุณาเชื่อมต่อห้องก่อน');
      return false;
    }
    try {
      const resp = await fetch(`/api/room/${encodeURIComponent(state.roomCode)}/cmd`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, type, payload }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        showToast(data.error || 'ส่งคำสั่งไม่สำเร็จ');
        return false;
      }
      if (successMsg) showToast(successMsg);
      setTimeout(pollRoomState, 350);
      return true;
    } catch {
      showToast('ไม่สามารถส่งคำสั่งได้');
      return false;
    }
  }

  // --- Recommended Songs ---
  async function loadRecommended(cat = 'hot') {
    state.recCat = cat;
    state.isRecommendedView = true;
    state.activeTab = 'search';
    state.lastQuery = '';
    state.isSearching = true;
    updateTabUI();
    updateRecPillsUI();
    el.rListMeta.textContent = 'กำลังโหลดเพลงแนะนำ...';
    el.rSongList.innerHTML = `<div class="empty-list"><div class="spinner"></div><div>กำลังโหลดเพลงแนะนำ...</div></div>`;

    try {
      const resp = await fetchWithTimeout(`/api/recommended?cat=${encodeURIComponent(cat)}`, {}, 12000);
      const data = await resp.json();
      if (!resp.ok || !data.ok) throw new Error(data.error || 'โหลดเพลงแนะนำไม่สำเร็จ');
      state.recLabel = data.label || '🔥 ฮิตแนะนำ';
      state.searchResults = data.items || [];
      state.isSearching = false;
      renderList();
    } catch (err) {
      state.isSearching = false;
      state.searchResults = [];
      el.rListMeta.textContent = 'โหลดเพลงแนะนำไม่สำเร็จ';
      el.rSongList.innerHTML = `<div class="empty-list"><div>⚠️ ${escapeHtml(err.message)}</div></div>`;
    }
  }

  function updateRecPillsUI() {
    if (!el.rRecCats) return;
    el.rRecCats.querySelectorAll('.rec-pill').forEach((btn) => {
      btn.classList.toggle('active', state.isRecommendedView && btn.dataset.cat === state.recCat);
    });
  }

  // --- Search YouTube ---
  async function performSearch(rawQuery) {
    const trimmed = (rawQuery || '').trim();
    if (!trimmed) {
      loadRecommended(state.recCat);
      return;
    }

    const directId = extractYouTubeId(trimmed);
    if (directId) {
      openSongModal({
        videoId: directId,
        title: `YouTube Video (${directId})`,
        artist: 'ลิงก์ YouTube โดยตรง',
        duration: 'YT',
        thumbnail: `https://i.ytimg.com/vi/${directId}/mqdefault.jpg`,
      });
      return;
    }

    let finalQuery = trimmed;
    if (state.searchMode === 'karaoke' && !/คาราโอเกะ|karaoke/i.test(finalQuery)) {
      finalQuery = `${finalQuery} คาราโอเกะ`;
    } else if (state.searchMode === 'mv' && !/official|mv/i.test(finalQuery)) {
      finalQuery = `${finalQuery} Official MV`;
    } else if (state.searchMode === 'lyrics' && !/เนื้อเพลง|lyric/i.test(finalQuery)) {
      finalQuery = `${finalQuery} เนื้อเพลง lyrics`;
    }

    state.activeTab = 'search';
    state.isRecommendedView = false;
    updateTabUI();
    updateRecPillsUI();
    state.isSearching = true;
    state.lastQuery = finalQuery;
    el.rListMeta.textContent = `กำลังค้นหา "${finalQuery}"...`;
    el.rSongList.innerHTML = `<div class="empty-list"><div class="spinner"></div><div>กำลังค้นหาเพลงจาก YouTube...</div></div>`;

    try {
      const resp = await fetchWithTimeout(`/api/yt?q=${encodeURIComponent(finalQuery)}`, {}, 12000);
      const data = await resp.json();
      if (!resp.ok || !data.ok) throw new Error(data.error || 'ค้นหาไม่สำเร็จ');
      state.searchResults = data.items || [];
      state.isSearching = false;
      renderList();
    } catch (err) {
      state.isSearching = false;
      state.searchResults = [];
      el.rListMeta.textContent = 'ค้นหาไม่สำเร็จ';
      el.rSongList.innerHTML = `<div class="empty-list"><div>⚠️ ${escapeHtml(err.message)}</div></div>`;
    }
  }

  function updateTabUI() {
    el.rTabSearch.classList.toggle('active', state.activeTab === 'search');
    el.rTabQueue.classList.toggle('active', state.activeTab === 'queue');
    if (el.rTabFav) el.rTabFav.classList.toggle('active', state.activeTab === 'favorites');
    el.rSearchArea.style.display = state.activeTab === 'search' ? 'flex' : 'none';
  }

  function renderList() {
    updateTabUI();

    if (state.activeTab === 'search') {
      if (state.isSearching) return;
      if (state.searchResults.length === 0) {
        el.rListMeta.textContent = state.lastQuery
          ? `ไม่พบเพลงสำหรับ "${state.lastQuery}"`
          : 'พิมพ์ชื่อเพลง YouTube แล้วกดค้นหา หรือเลือกคำค้นแนะนำ';
        el.rSongList.innerHTML = `
          <div class="empty-list">
            <div class="chips">
              ${QUICK_CHIPS.map((c) => `<button type="button" class="chip" data-chip="${escapeHtml(c)}">🔍 ${escapeHtml(c)}</button>`).join('')}
            </div>
          </div>
        `;
        el.rSongList.querySelectorAll('.chip').forEach((chip) => {
          chip.addEventListener('click', () => {
            el.rSearchInput.value = chip.dataset.chip;
            performSearch(chip.dataset.chip);
          });
        });
        return;
      }

      el.rListMeta.textContent = state.isRecommendedView
        ? `เพลงแนะนำ · ${state.recLabel} (${state.searchResults.length} เพลง)`
        : `พบ ${state.searchResults.length} เพลงจาก YouTube`;
      el.rSongList.innerHTML = state.searchResults
        .map(
          (item, idx) => `
          <div class="row" data-idx="${idx}">
            <div class="row-thumb">
              <img src="${escapeHtml(item.thumbnail)}" alt="" loading="lazy" />
              <div class="play-badge">▶</div>
            </div>
            <div class="row-info">
              <div class="row-title">${escapeHtml(item.title)}</div>
              <div class="row-artist">${escapeHtml(item.artist)}</div>
            </div>
            <span class="dur-badge">${escapeHtml(item.duration || 'YT')}</span>
          </div>
        `
        )
        .join('');

      el.rSongList.querySelectorAll('.row').forEach((row) => {
        row.addEventListener('click', () => {
          const track = state.searchResults[Number(row.dataset.idx)];
          if (track) openSongModal(track);
        });
      });
      return;
    }

    if (state.activeTab === 'favorites') {
      el.rListMeta.textContent = `เพลงโปรดและเพลงที่ร้องบ่อย (${state.favorites.length} เพลง)`;
      if (state.favorites.length === 0) {
        el.rSongList.innerHTML = `<div class="empty-list"><div>ยังไม่มีเพลงโปรด</div><div style="font-size:12px">กดเลือกเพลงแล้วกด ❤️ เพื่อเก็บไว้ หรือร้องบ่อยๆ จะขึ้นมาที่นี่อัตโนมัติ</div></div>`;
        return;
      }
      el.rSongList.innerHTML = state.favorites
        .map((item, idx) => {
          const badge = item._isFav
            ? `❤️ โปรด${item._count > 0 ? ` · ${item._count}x` : ''}`
            : `🔥 ${item._count || 1}x`;
          return `
            <div class="row" data-fidx="${idx}">
              <div class="row-thumb">
                <img src="${escapeHtml(item.thumbnail || `https://i.ytimg.com/vi/${item.videoId}/default.jpg`)}" alt="" loading="lazy" />
                <div class="play-badge">▶</div>
              </div>
              <div class="row-info">
                <div class="row-title">${escapeHtml(item.title)}</div>
                <div class="row-artist">${escapeHtml(item.artist)}</div>
              </div>
              <span class="fav-count-badge">${badge}</span>
            </div>
          `;
        })
        .join('');
      el.rSongList.querySelectorAll('.row').forEach((row) => {
        row.addEventListener('click', () => {
          const track = state.favorites[Number(row.dataset.fidx)];
          if (track) openSongModal(track);
        });
      });
      return;
    }

    // Queue tab
    el.rListMeta.textContent = `คิวเพลงทั้งหมด ${state.queue.length} เพลง`;
    if (state.queue.length === 0) {
      el.rSongList.innerHTML = `<div class="empty-list"><div>ยังไม่มีเพลงในคิว</div></div>`;
      return;
    }

    el.rSongList.innerHTML = state.queue
      .map(
        (item, idx) => `
        <div class="row" data-qidx="${idx}">
          <div class="queue-num">#${idx + 1}</div>
          <div class="row-info">
            <div class="row-title">${escapeHtml(item.title)}</div>
            <div class="row-artist">${escapeHtml(item.artist)}</div>
          </div>
          <div class="row-actions">
            ${idx > 0 ? `<button type="button" class="mini-btn up" title="เลื่อนขึ้น">↑</button>` : ''}
            <button type="button" class="mini-btn play" title="เล่นทันที">▶</button>
            <button type="button" class="mini-btn del" title="ลบออกจากคิว">✕</button>
          </div>
        </div>
      `
      )
      .join('');

    el.rSongList.querySelectorAll('.row').forEach((row) => {
      const idx = Number(row.dataset.qidx);
      const btnUp = row.querySelector('.up');
      const btnPlay = row.querySelector('.play');
      const btnDel = row.querySelector('.del');
      if (btnUp) {
        btnUp.addEventListener('click', (e) => {
          e.stopPropagation();
          sendCommand('queue_up', { index: idx }, 'เลื่อนลำดับคิวแล้ว');
        });
      }
      btnPlay.addEventListener('click', (e) => {
        e.stopPropagation();
        sendCommand('queue_play', { index: idx }, 'กำลังเล่นเพลงที่เลือก');
      });
      btnDel.addEventListener('click', (e) => {
        e.stopPropagation();
        sendCommand('queue_remove', { index: idx }, 'ลบเพลงออกจากคิวแล้ว');
      });
    });
  }

  function openSongModal(track) {
    state.selectedTrack = track;
    el.rModalTitle.textContent = track.title;
    el.rModalSub.textContent = `${track.artist || 'YouTube'} · ${track.duration || 'YT'}`;
    el.rModalThumb.src = track.thumbnail || `https://i.ytimg.com/vi/${track.videoId}/mqdefault.jpg`;
    el.rSongModal.classList.add('open');
  }

  function closeSongModal() {
    el.rSongModal.classList.remove('open');
  }

  // Voice Search
  function startVoiceSearch() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      showToast('เบราว์เซอร์นี้ไม่รองรับการค้นหาด้วยเสียง');
      return;
    }
    const rec = new SR();
    rec.lang = 'th-TH';
    rec.interimResults = false;
    el.rBtnVoice.classList.add('listening');
    showToast('กำลังฟัง... พูดชื่อเพลงได้เลย');
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript;
      el.rSearchInput.value = text;
      performSearch(text);
    };
    rec.onerror = () => showToast('ไม่ได้ยินเสียงหรือถูกยกเลิก');
    rec.onend = () => el.rBtnVoice.classList.remove('listening');
    rec.start();
  }

  // Event listeners
  el.roomForm.addEventListener('submit', (e) => {
    e.preventDefault();
    connectRoom(el.roomInput.value);
  });

  el.connBadge.addEventListener('click', () => {
    el.roomForm.classList.toggle('hidden');
  });

  el.btnTogglePad.addEventListener('click', () => {
    el.remotePad.classList.toggle('collapsed');
  });

  el.remotePad.querySelectorAll('[data-cmd]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sendCommand(btn.dataset.cmd);
    });
  });

  if (el.remoteSfx) {
    el.remoteSfx.querySelectorAll('[data-sfx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sendCommand('sfx', { name: btn.dataset.sfx }, `ส่งเสียง ${btn.textContent.trim()} แล้ว!`);
      });
    });
  }

  if (el.rBtnToggleLyrics) {
    el.rBtnToggleLyrics.addEventListener('click', () => {
      sendCommand('toggle_lyrics', null, 'สลับการแสดงเนื้อเพลงแล้ว');
    });
  }

  if (el.remoteLyricsBar) {
    el.remoteLyricsBar.querySelectorAll('[data-ldelta]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sendCommand('lyrics_offset', { delta: Number(btn.dataset.ldelta) }, `ปรับจังหวะเนื้อเพลง ${btn.textContent.trim()}`);
      });
    });
  }

  if (el.rSearchModes) {
    el.rSearchModes.querySelectorAll('.mode-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.searchMode = btn.dataset.mode;
        el.rSearchModes.querySelectorAll('.mode-pill').forEach((b) => {
          b.classList.toggle('active', b.dataset.mode === state.searchMode);
        });
        if (el.rSearchInput.value.trim()) {
          performSearch(el.rSearchInput.value);
        }
      });
    });
  }

  [el.rTabSearch, el.rTabQueue, el.rTabFav].filter(Boolean).forEach((tab) => {
    tab.addEventListener('click', () => {
      state.activeTab = tab.dataset.tab;
      renderList();
    });
  });

  el.rSearchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    performSearch(el.rSearchInput.value);
  });

  if (el.rRecCats) {
    el.rRecCats.querySelectorAll('.rec-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        el.rSearchInput.value = '';
        loadRecommended(btn.dataset.cat);
      });
    });
  }

  el.rBtnVoice.addEventListener('click', startVoiceSearch);

  el.rActAddQueue.addEventListener('click', () => {
    const t = state.selectedTrack;
    closeSongModal();
    if (t) sendCommand('add_queue', t, `เพิ่ม "${t.title}" เข้าคิวแล้ว`);
  });

  el.rActPlayNext.addEventListener('click', () => {
    const t = state.selectedTrack;
    closeSongModal();
    if (t) sendCommand('play_next', t, `เพิ่ม "${t.title}" เป็นเพลงถัดไปแล้ว`);
  });

  el.rActPlayNow.addEventListener('click', () => {
    const t = state.selectedTrack;
    closeSongModal();
    if (t) sendCommand('play_now', t, `สั่งเล่น "${t.title}" ทันทีแล้ว`);
  });

  if (el.rActToggleFav) {
    el.rActToggleFav.addEventListener('click', () => {
      const t = state.selectedTrack;
      closeSongModal();
      if (t) sendCommand('toggle_fav', t, `อัปเดตเพลงโปรดแล้ว ❤️`);
    });
  }

  el.rActCancel.addEventListener('click', closeSongModal);
  el.rSongModal.addEventListener('click', (e) => {
    if (e.target === el.rSongModal) closeSongModal();
  });

  // Init from ?room= query param
  const savedTheme = localStorage.getItem('ytk_theme');
  if (savedTheme) document.documentElement.setAttribute('data-theme', savedTheme);

  const params = new URLSearchParams(window.location.search);
  const initialRoom = params.get('room');
  if (initialRoom) {
    connectRoom(initialRoom);
  }
  renderList();
  loadRecommended('hot');
})();
