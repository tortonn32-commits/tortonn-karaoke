(() => {
  'use strict';

  const THEMES = {
    luxury: [
      { id: 'midnight-neon', name: 'Midnight Neon', color: 'linear-gradient(135deg,#7c3aed,#db2777)' },
      { id: 'black-gold', name: '24K Black Gold', color: 'linear-gradient(135deg,#b45309,#eab308)' },
      { id: 'royal-ruby', name: 'Royal Ruby VIP', color: 'linear-gradient(135deg,#be123c,#f43f5e)' },
      { id: 'emerald-lounge', name: 'Emerald Lounge', color: 'linear-gradient(135deg,#059669,#14b8a6)' },
      { id: 'sapphire-club', name: 'Sapphire Club', color: 'linear-gradient(135deg,#2563eb,#06b6d4)' },
      { id: 'obsidian-rose', name: 'Obsidian Rose', color: 'linear-gradient(135deg,#9333ea,#ec4899)' },
    ],
    glass: [
      { id: 'liquid-crystal', name: 'Liquid Crystal', color: 'linear-gradient(135deg,#3b82f6,#8b5cf6)' },
      { id: 'liquid-aurora', name: 'Liquid Aurora', color: 'linear-gradient(135deg,#06b6d4,#8b5cf6)' },
      { id: 'liquid-rose', name: 'Liquid Rose Quartz', color: 'linear-gradient(135deg,#db2777,#fb7185)' },
      { id: 'liquid-champagne', name: 'Liquid Champagne', color: 'linear-gradient(135deg,#d97706,#f59e0b)' },
      { id: 'liquid-emerald', name: 'Liquid Emerald Mist', color: 'linear-gradient(135deg,#10b981,#06b6d4)' },
      { id: 'liquid-frost', name: 'Liquid Frost Obsidian', color: 'linear-gradient(135deg,#6366f1,#a855f7)' },
    ],
  };

  const QUICK_CHIPS = [
    'GMM Karaoke เพลงฮิต',
    'คาราโอเกะ เพลงไทย 90',
    'ลูกทุ่ง คาราโอเกะ',
    'Bodyslam คาราโอเกะ',
    'Sing King Karaoke',
    'คาราโอเกะ เพลงสากล',
  ];

  // State
  const state = {
    activeTab: 'search', // 'search' | 'queue' | 'history'
    searchResults: [],
    lastQuery: '',
    isSearching: false,
    recCat: 'hot',
    recLabel: '🔥 ฮิตแนะนำ',
    isRecommendedView: true,
    searchMode: loadJSON('ytk_search_mode', 'karaoke'),
    settings: Object.assign(
      {
        autoFullscreen: true,
        autoDj: true,
        endScreen: true,
        autoApplause: true,
        showLyrics: true,
      },
      loadJSON('ytk_settings', {})
    ),
    lyricsLines: [],
    lyricsOffset: 0,
    lyricsTrackTitle: '',
    queue: loadJSON('ytk_queue', []),
    history: loadJSON('ytk_history', []),
    favorites: loadJSON('ytk_favorites', []),
    playCounts: loadJSON('ytk_play_counts', {}),
    autoDjNext: null,
    autoDjFetchingFor: '',
    currentTrack: null,
    selectedTrack: null,
    volume: loadJSON('ytk_volume', 100),
    isMuted: false,
    playbackRate: 1,
    isSeeking: false,
    ytReady: false,
    pendingTrack: null,
    secondWin: null,
    roomCode: '',
    lanBaseUrl: window.location.origin,
    connectedClients: 0,
    isPlaying: false,
  };

  let player = null;
  let pollTimer = null;
  let hostSyncTimer = null;
  let toastTimer = null;
  const stageChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('yt-karaoke-stage') : null;

  // DOM Elements
  const $ = (id) => document.getElementById(id);
  const el = {
    stageWrap: $('stageWrap'),
    nowPlaying: $('nowPlaying'),
    statusText: $('statusText'),
    timeText: $('timeText'),
    seekBar: $('seekBar'),
    fsTitle: $('fsTitle'),
    fsNext: $('fsNext'),
    fsPlayPause: $('fsPlayPause'),
    fsRestart: $('fsRestart'),
    fsNextBtn: $('fsNextBtn'),
    fsExit: $('fsExit'),
    btnPlayPause: $('btnPlayPause'),
    btnRestart: $('btnRestart'),
    btnNext: $('btnNext'),
    btnStop: $('btnStop'),
    btnAudio: $('btnAudio'),
    btnLyrics: $('btnLyrics'),
    btnFullscreen: $('btnFullscreen'),
    btnSecondScreen: $('btnSecondScreen'),
    btnRemoteQr: $('btnRemoteQr'),
    hdrRoomCode: $('hdrRoomCode'),
    btnTheme: $('btnTheme'),
    btnSettings: $('btnSettings'),
    btnQueueHeader: $('btnQueueHeader'),
    tabSearch: $('tabSearch'),
    tabQueue: $('tabQueue'),
    tabFavorites: $('tabFavorites'),
    tabHistory: $('tabHistory'),
    upNextBanner: $('upNextBanner'),
    upNextTag: $('upNextTag'),
    upNextTitle: $('upNextTitle'),
    sfxBanner: $('sfxBanner'),
    lyricsOverlay: $('lyricsOverlay'),
    lyricCur: $('lyricCur'),
    lyricNext: $('lyricNext'),
    endOverlay: $('endOverlay'),
    endSongTitle: $('endSongTitle'),
    endCountdown: $('endCountdown'),
    endNextTitle: $('endNextTitle'),
    btnEndNextNow: $('btnEndNextNow'),
    btnEndClose: $('btnEndClose'),
    searchArea: $('searchArea'),
    searchForm: $('searchForm'),
    searchInput: $('searchInput'),
    btnVoice: $('btnVoice'),
    searchModes: $('searchModes'),
    recCats: $('recCats'),
    btnBackRec: $('btnBackRec'),
    listMeta: $('listMeta'),
    btnClearList: $('btnClearList'),
    songList: $('songList'),
    songModal: $('songModal'),
    songModalTitle: $('songModalTitle'),
    songModalSub: $('songModalSub'),
    songModalThumb: $('songModalThumb'),
    actPlayNow: $('actPlayNow'),
    actPlayNext: $('actPlayNext'),
    actAddQueue: $('actAddQueue'),
    actToggleFav: $('actToggleFav'),
    actCancel: $('actCancel'),
    audioModal: $('audioModal'),
    volSlider: $('volSlider'),
    volVal: $('volVal'),
    btnMuteToggle: $('btnMuteToggle'),
    speedVal: $('speedVal'),
    speedPills: $('speedPills'),
    btnAudioDone: $('btnAudioDone'),
    themeModal: $('themeModal'),
    luxuryThemes: $('luxuryThemes'),
    glassThemes: $('glassThemes'),
    btnThemeClose: $('btnThemeClose'),
    qrModal: $('qrModal'),
    qrImg: $('qrImg'),
    qrRoomCode: $('qrRoomCode'),
    qrStatus: $('qrStatus'),
    qrUrlInput: $('qrUrlInput'),
    btnCopyQrUrl: $('btnCopyQrUrl'),
    btnNewRoom: $('btnNewRoom'),
    btnQrClose: $('btnQrClose'),
    lyricsModal: $('lyricsModal'),
    lyricsModalStatus: $('lyricsModalStatus'),
    lyricsToggleState: $('lyricsToggleState'),
    btnToggleLyrics: $('btnToggleLyrics'),
    lyricsOffsetVal: $('lyricsOffsetVal'),
    lyricsOffsetBtns: $('lyricsOffsetBtns'),
    btnLyricsClose: $('btnLyricsClose'),
    settingsModal: $('settingsModal'),
    setAutoFs: $('setAutoFs'),
    setAutoDj: $('setAutoDj'),
    setEndScreen: $('setEndScreen'),
    setAutoApplause: $('setAutoApplause'),
    setShowLyrics: $('setShowLyrics'),
    btnSettingsClose: $('btnSettingsClose'),
    toast: $('toast'),
  };

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore storage quota errors
    }
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2200);
  }

  function fmtTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const s = Math.floor(sec);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  function extractYouTubeId(text) {
    const t = text.trim();
    const patterns = [
      /(?:youtube\.com\/watch\?.*v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/,
    ];
    for (const p of patterns) {
      const m = t.match(p);
      if (m) return m[1];
    }
    return null;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // --- YouTube IFrame API ---
  function loadYouTubeAPI() {
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(tag);
  }

  window.onYouTubeIframeAPIReady = () => {
    player = new YT.Player('ytPlayer', {
      width: '100%',
      height: '100%',
      playerVars: {
        autoplay: 1,
        controls: isTvDevice ? 0 : 1,
        disablekb: isTvDevice ? 1 : 0,
        fs: isTvDevice ? 0 : 1,
        modestbranding: 1,
        rel: 0,
        iv_load_policy: 3,
        playsinline: 1,
        origin: window.location.origin,
      },
      events: {
        onReady: () => {
          state.ytReady = true;
          applyAudioSettings();
          if (state.pendingTrack) {
            const t = state.pendingTrack;
            state.pendingTrack = null;
            playTrack(t);
          }
          startTimePoller();
        },
        onStateChange: onPlayerStateChange,
        onError: (evt) => {
          const code = evt ? Number(evt.data) : 0;
          const vid = state.currentTrack ? state.currentTrack.videoId : '';
          if ((code === 101 || code === 150) && vid && window.AndroidTv && typeof window.AndroidTv.openYouTube === 'function') {
            el.statusText.textContent = 'เจ้าของช่องปิดการฝัง · กำลังเปิดในแอป YouTube บนทีวี...';
            showToast('กำลังเปิดเพลงนี้ในแอป YouTube บนทีวี...');
            if (isTvDevice) exitCssFullscreen();
            window.AndroidTv.openYouTube(vid);
            return;
          }
          el.statusText.textContent = `วิดีโอนี้เจ้าของช่องจำกัดให้เล่นบนแอป YouTube เท่านั้น (รหัส ${code})`;
          showToast('คลิปนี้เจ้าของช่องไม่ให้เล่นแบบฝัง กรุณาเลือกเวอร์ชันอื่น (เช่น GMM Karaoke)');
          if (state.queue.length > 0) {
            setTimeout(playNextInQueue, 1800);
          } else {
            state.currentTrack = null;
            state.isPlaying = false;
            if (isTvDevice) exitCssFullscreen();
            syncHostRoom();
          }
        },
      },
    });
  };

  function onPlayerStateChange(evt) {
    const s = evt.data;
    if (s === YT.PlayerState.PLAYING) {
      state.isPlaying = true;
      el.btnPlayPause.textContent = '⏸ พัก';
      el.fsPlayPause.textContent = '⏸ พัก';
      el.statusText.textContent = 'กำลังเล่นจาก YouTube';
      syncSecondScreen('play');
      syncHostRoom();
    } else if (s === YT.PlayerState.PAUSED) {
      state.isPlaying = false;
      el.btnPlayPause.textContent = '▶ เล่น';
      el.fsPlayPause.textContent = '▶ เล่น';
      el.statusText.textContent = 'พักเพลงชั่วคราว';
      syncSecondScreen('pause');
      syncHostRoom();
    } else if (s === YT.PlayerState.BUFFERING) {
      el.statusText.textContent = 'กำลังโหลดวิดีโอ...';
    } else if (s === YT.PlayerState.ENDED) {
      state.isPlaying = false;
      hideUpNextBanner();
      hideLyricsOverlay();
      handleSongEnded();
    }
  }

  const isTvDevice = new URLSearchParams(window.location.search).get('tv') === '1';

  function startTimePoller() {
    clearInterval(pollTimer);
    pollTimer = setInterval(() => {
      if (!player || !state.ytReady || !state.currentTrack || state.isSeeking) return;
      try {
        const cur = player.getCurrentTime() || 0;
        const dur = player.getDuration() || 0;
        if (dur > 0) {
          el.seekBar.value = Math.round((cur / dur) * 1000);
          el.timeText.textContent = `${fmtTime(cur)} / ${fmtTime(dur)}`;
          updateSyncedLyricsUI(cur);
          const remaining = dur - cur;
          if (remaining > 1 && remaining <= 18) {
            if (state.queue.length > 0) {
              showUpNextBanner('⏭ เพลงถัดไปในคิว', state.queue[0].title, 0);
            } else if (state.settings.autoDj && state.autoDjNext) {
              showUpNextBanner('🎲 เล่นต่ออัตโนมัติ', state.autoDjNext.title, 0);
            } else if (state.settings.autoDj && state.currentTrack) {
              prepareAutoDjNext(state.currentTrack);
            }
          } else if (remaining > 20 && !upNextTempTimer) {
            hideUpNextBanner();
          }
        }
      } catch {
        // ignore if player not ready
      }
    }, isTvDevice ? 1000 : 400);
  }

  // --- Playback Controls ---
  function playTrack(track) {
    if (!track || !track.videoId) return;
    if (!state.ytReady || !player) {
      state.pendingTrack = track;
      el.statusText.textContent = 'กำลังเตรียม YouTube Player...';
      return;
    }

    state.currentTrack = track;
    el.stageWrap.classList.remove('is-empty');
    const displayTitle = track.artist ? `${track.title} — ${track.artist}` : track.title;
    el.nowPlaying.textContent = displayTitle;
    el.fsTitle.textContent = displayTitle;
    el.statusText.textContent = 'กำลังโหลดจาก YouTube...';
    el.seekBar.value = 0;
    el.timeText.textContent = `0:00 / ${track.duration || '0:00'}`;

    hideEndOverlay();
    if (isTvDevice) {
      player.loadVideoById({ videoId: track.videoId, suggestedQuality: 'hd720' });
      [el.songModal, el.audioModal, el.themeModal, el.qrModal, el.lyricsModal, el.settingsModal].filter(Boolean).forEach(closeModal);
      if (state.settings.autoFullscreen) {
        enterCssFullscreen();
      }
    } else {
      player.loadVideoById(track.videoId);
    }
    applyAudioSettings();
    addToHistory(track);
    recordPlayCount(track);
    hideUpNextBanner();
    state.autoDjNext = null;
    if (state.settings.autoDj) {
      prepareAutoDjNext(track);
    }
    loadLyricsForTrack(track);
    updateQueueBadges();
    renderList();
    syncSecondScreen('load');
    syncHostRoom();
  }

  // --- Synced Lyrics (LRCLIB) ---
  function parseLrc(lrcText) {
    const out = [];
    if (!lrcText) return out;
    for (const rawLine of lrcText.split(/\r?\n/)) {
      const m = rawLine.match(/\[(\d+):(\d+(?:\.\d+)?)\](.*)/);
      if (!m) continue;
      const t = parseInt(m[1], 10) * 60 + parseFloat(m[2]);
      const txt = m[3].trim();
      if (txt) out.push({ time: t, text: txt });
    }
    out.sort((a, b) => a.time - b.time);
    return out;
  }

  function cleanSongTitleForLyrics(track) {
    if (!track) return '';
    return (track.title || '')
      .replace(/\[.*?\]|\(.*?\)|【.*?】/g, ' ')
      .replace(/คาราโอเกะ|karaoke|original|official|mv|music video|lyric|lyrics|เนื้อเพลง|hd|4k/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  async function loadLyricsForTrack(track) {
    state.lyricsLines = [];
    state.lyricsOffset = 0;
    state.lyricsTrackTitle = '';
    hideLyricsOverlay();
    updateLyricsModalUI();
    if (!track) return;
    const q = cleanSongTitleForLyrics(track);
    if (!q) return;
    if (el.lyricsModalStatus) el.lyricsModalStatus.textContent = `กำลังค้นหาเนื้อเพลง: "${q}"...`;
    try {
      const resp = await fetch(`/api/lyrics?q=${encodeURIComponent(q)}`);
      const data = await resp.json();
      if (!state.currentTrack || state.currentTrack.videoId !== track.videoId) return;
      if (data && data.ok && data.syncedLyrics) {
        state.lyricsLines = parseLrc(data.syncedLyrics);
        state.lyricsTrackTitle = data.trackName || q;
      }
      updateLyricsModalUI();
    } catch {
      updateLyricsModalUI();
    }
  }

  function hideLyricsOverlay() {
    if (el.lyricsOverlay) el.lyricsOverlay.classList.remove('visible');
  }

  function updateSyncedLyricsUI(currentSec) {
    if (!el.lyricsOverlay) return;
    if (!state.settings.showLyrics || state.lyricsLines.length === 0 || !state.currentTrack) {
      el.lyricsOverlay.classList.remove('visible');
      return;
    }
    const t = currentSec + state.lyricsOffset;
    let idx = -1;
    for (let i = 0; i < state.lyricsLines.length; i++) {
      if (state.lyricsLines[i].time <= t) idx = i;
      else break;
    }
    if (idx < 0) {
      el.lyricCur.textContent = `🎵 ${state.lyricsTrackTitle || state.currentTrack.title}`;
      el.lyricNext.textContent = state.lyricsLines[0] ? state.lyricsLines[0].text : '';
    } else {
      el.lyricCur.textContent = state.lyricsLines[idx].text;
      el.lyricNext.textContent = state.lyricsLines[idx + 1] ? state.lyricsLines[idx + 1].text : '';
    }
    el.lyricsOverlay.classList.add('visible');
  }

  function updateLyricsModalUI() {
    if (el.lyricsToggleState) {
      el.lyricsToggleState.textContent = state.settings.showLyrics ? 'เปิด' : 'ปิด';
    }
    if (el.lyricsOffsetVal) {
      const sign = state.lyricsOffset > 0 ? '+' : '';
      el.lyricsOffsetVal.textContent = `${sign}${state.lyricsOffset.toFixed(1)}s`;
    }
    if (el.btnLyrics) {
      el.btnLyrics.classList.toggle('active-toggle', Boolean(state.settings.showLyrics && state.lyricsLines.length > 0));
    }
    if (el.lyricsModalStatus) {
      if (state.lyricsLines.length > 0) {
        el.lyricsModalStatus.textContent = `พบเนื้อเพลงซิงก์แล้ว (${state.lyricsLines.length} บรรทัด)`;
      } else if (state.currentTrack) {
        el.lyricsModalStatus.textContent = 'ไม่พบเนื้อเพลงซิงก์สำหรับเพลงนี้ในฐานข้อมูล LRCLIB';
      } else {
        el.lyricsModalStatus.textContent = 'ค้นหาเนื้อเพลงซิงก์อัตโนมัติ (LRCLIB)';
      }
    }
  }

  function adjustLyricsOffset(delta) {
    if (delta === 0) state.lyricsOffset = 0;
    else state.lyricsOffset = Math.round((state.lyricsOffset + delta) * 10) / 10;
    updateLyricsModalUI();
    showToast(`⏱ จังหวะเนื้อเพลง: ${state.lyricsOffset > 0 ? '+' : ''}${state.lyricsOffset.toFixed(1)}s`);
  }

  // --- End-of-Song Overlay & Countdown ---
  let endCountdownTimer = null;
  function hideEndOverlay() {
    clearInterval(endCountdownTimer);
    endCountdownTimer = null;
    if (el.endOverlay) el.endOverlay.classList.remove('visible');
  }

  function proceedAfterSongEnd() {
    hideEndOverlay();
    if (state.queue.length > 0) {
      playNextInQueue();
    } else if (state.settings.autoDj) {
      playAutoDjNext();
    } else {
      el.btnPlayPause.textContent = '▶ เล่น';
      el.fsPlayPause.textContent = '▶ เล่น';
      el.statusText.textContent = 'เล่นจบแล้ว · เลือกเพลงใหม่ได้เลย';
      if (isTvDevice) exitCssFullscreen();
      syncHostRoom();
    }
  }

  function handleSongEnded() {
    const finishedTitle = state.currentTrack ? state.currentTrack.title : '';
    if (state.settings.autoApplause) {
      playSoundEffect('clap');
    }
    if (!state.settings.endScreen || !el.endOverlay) {
      proceedAfterSongEnd();
      return;
    }

    const nextTrack = state.queue.length > 0 ? state.queue[0] : (state.settings.autoDj ? state.autoDjNext : null);
    el.endSongTitle.textContent = finishedTitle;
    el.endNextTitle.textContent = nextTrack
      ? (state.queue.length > 0 ? `⏭ ${nextTrack.title}` : `🎲 ${nextTrack.title}`)
      : (state.settings.autoDj ? '🎲 กำลังสุ่มเพลงใกล้เคียง...' : 'ไม่มีเพลงในคิวถัดไป');

    let sec = 4;
    el.endCountdown.textContent = nextTrack || state.settings.autoDj
      ? `กำลังขึ้นเพลงถัดไปใน ${sec} วินาที...`
      : 'จบคิวเพลงแล้ว';
    el.endOverlay.classList.add('visible');

    clearInterval(endCountdownTimer);
    endCountdownTimer = setInterval(() => {
      sec -= 1;
      if (sec <= 0) {
        proceedAfterSongEnd();
      } else {
        el.endCountdown.textContent = nextTrack || state.settings.autoDj
          ? `กำลังขึ้นเพลงถัดไปใน ${sec} วินาที...`
          : `กำลังกลับหน้าหลักใน ${sec} วินาที...`;
      }
    }, 1000);
  }

  // --- Up Next Banner & Auto-DJ ---
  let upNextTempTimer = null;
  function showUpNextBanner(tag, title, autoHideMs = 0) {
    if (!el.upNextBanner || !title) return;
    el.upNextTag.textContent = tag;
    el.upNextTitle.textContent = title;
    el.upNextBanner.classList.add('visible');
    clearTimeout(upNextTempTimer);
    upNextTempTimer = null;
    if (autoHideMs > 0) {
      upNextTempTimer = setTimeout(() => {
        upNextTempTimer = null;
        el.upNextBanner.classList.remove('visible');
      }, autoHideMs);
    }
  }

  function hideUpNextBanner() {
    clearTimeout(upNextTempTimer);
    upNextTempTimer = null;
    if (el.upNextBanner) el.upNextBanner.classList.remove('visible');
  }

  function buildSimilarQuery(track) {
    if (!track) return 'คาราโอเกะ เพลงไทย ยอดนิยม';
    const artist = (track.artist || '').trim();
    const cleanTitle = (track.title || '')
      .replace(/\[.*?\]|\(.*?\)/g, ' ')
      .replace(/คาราโอเกะ|karaoke|original|official|mv|hd/gi, ' ')
      .trim();
    if (artist && !/gmm karaoke|sing king|youtube/i.test(artist)) {
      return `${artist} คาราโอเกะ`;
    }
    const dashParts = cleanTitle.split(/[-–—]/).map((s) => s.trim()).filter(Boolean);
    if (dashParts.length >= 2) {
      return `${dashParts[dashParts.length - 1]} คาราโอเกะ`;
    }
    return `${cleanTitle.slice(0, 32)} คาราโอเกะ`.trim();
  }

  async function prepareAutoDjNext(seedTrack) {
    if (!seedTrack || !seedTrack.videoId) return;
    if (state.autoDjFetchingFor === seedTrack.videoId) return;
    state.autoDjFetchingFor = seedTrack.videoId;

    const recentIds = new Set([
      seedTrack.videoId,
      ...state.history.slice(0, 10).map((t) => t.videoId),
      ...state.queue.map((t) => t.videoId),
    ]);

    try {
      const q = buildSimilarQuery(seedTrack);
      const resp = await fetch(`/api/yt?q=${encodeURIComponent(q)}`);
      const data = await resp.json();
      let pool = (data && data.ok && Array.isArray(data.items) ? data.items : []).filter(
        (it) => it.videoId && !recentIds.has(it.videoId)
      );
      if (pool.length === 0) {
        const recResp = await fetch('/api/recommended?cat=hot');
        const recData = await recResp.json();
        pool = (recData && recData.ok && Array.isArray(recData.items) ? recData.items : []).filter(
          (it) => it.videoId && !recentIds.has(it.videoId)
        );
      }
      if (pool.length > 0) {
        const pickIdx = Math.floor(Math.random() * Math.min(pool.length, 8));
        state.autoDjNext = pool[pickIdx];
      }
    } catch {
      // ignore background auto-dj fetch error
    }
  }

  async function playAutoDjNext() {
    if (state.autoDjNext) {
      const next = state.autoDjNext;
      state.autoDjNext = null;
      showToast(`🎲 เล่นเพลงใกล้เคียงอัตโนมัติ: ${next.title}`);
      playTrack(next);
      return;
    }
    if (state.currentTrack) {
      el.statusText.textContent = 'กำลังสุ่มเพลงใกล้เคียงเล่นต่อ...';
      state.autoDjFetchingFor = '';
      await prepareAutoDjNext(state.currentTrack);
      if (state.autoDjNext) {
        const next = state.autoDjNext;
        state.autoDjNext = null;
        showToast(`🎲 เล่นเพลงใกล้เคียงอัตโนมัติ: ${next.title}`);
        playTrack(next);
        return;
      }
    }
    el.btnPlayPause.textContent = '▶ เล่น';
    el.fsPlayPause.textContent = '▶ เล่น';
    el.statusText.textContent = 'เล่นจบแล้ว · เลือกเพลงใหม่ได้เลย';
    if (isTvDevice) exitCssFullscreen();
    syncHostRoom();
  }

  // --- Favorites & Play Counts ---
  function isFavorited(videoId) {
    return state.favorites.some((t) => t.videoId === videoId);
  }

  function recordPlayCount(track) {
    if (!track || !track.videoId) return;
    const prev = state.playCounts[track.videoId] || { count: 0, track };
    state.playCounts[track.videoId] = { count: (prev.count || 0) + 1, track };
    saveJSON('ytk_play_counts', state.playCounts);
  }

  function toggleFavorite(track) {
    if (!track || !track.videoId) return false;
    const exists = isFavorited(track.videoId);
    if (exists) {
      state.favorites = state.favorites.filter((t) => t.videoId !== track.videoId);
      showToast(`ลบ "${track.title}" ออกจากเพลงโปรดแล้ว`);
    } else {
      state.favorites = [track, ...state.favorites].slice(0, 50);
      showToast(`❤️ เพิ่ม "${track.title}" ในเพลงโปรดแล้ว`);
    }
    saveJSON('ytk_favorites', state.favorites);
    renderList();
    syncHostRoom();
    return !exists;
  }

  function getFavoritesAndTopList() {
    const out = [];
    const seen = new Set();
    for (const fav of state.favorites) {
      const c = state.playCounts[fav.videoId]?.count || 0;
      out.push({ ...fav, _isFav: true, _count: c });
      seen.add(fav.videoId);
    }
    const frequent = Object.values(state.playCounts)
      .filter((entry) => entry && entry.track && entry.track.videoId && !seen.has(entry.track.videoId))
      .sort((a, b) => (b.count || 0) - (a.count || 0))
      .slice(0, 15);
    for (const entry of frequent) {
      out.push({ ...entry.track, _isFav: false, _count: entry.count || 1 });
    }
    return out;
  }

  // --- Soundboard Effects (Real Crowd MP3s with Web Audio fallback) ---
  let sfxBannerTimer = null;
  let activeSfxAudio = null;
  const SFX_FILES = {
    clap: '/sfx-clap.mp3',
    cheer: '/sfx-cheer.mp3',
    horn: '/sfx-horn.mp3',
    drum: '/sfx-drum.mp3',
    sparkle: '/sfx-sparkle.mp3',
  };

  function playSoundEffect(name) {
    const labels = {
      clap: '👏 ปรบมือรัวๆ!!',
      cheer: '🎉 หิ้ววว!! เย้!! สุดยอด!',
      horn: '🎺 แป๊นนน!! ปาร์ตี้!',
      drum: '🥁 ตึงโป๊ะ!!',
      sparkle: '✨ หวานซึ้งกินใจ!',
    };
    if (el.sfxBanner) {
      el.sfxBanner.textContent = labels[name] || '🎉 เย้!';
      el.sfxBanner.classList.add('visible');
      clearTimeout(sfxBannerTimer);
      sfxBannerTimer = setTimeout(() => el.sfxBanner.classList.remove('visible'), 2800);
    }

    const src = SFX_FILES[name] || SFX_FILES.clap;
    try {
      if (activeSfxAudio) {
        activeSfxAudio.pause();
        activeSfxAudio.currentTime = 0;
      }
      const audio = new Audio(src);
      audio.volume = 1.0;
      activeSfxAudio = audio;
      audio.play().catch(() => {});
    } catch {
      // ignore playback errors
    }
  }

  function addToHistory(track) {
    state.history = [track, ...state.history.filter((t) => t.videoId !== track.videoId)].slice(0, 30);
    saveJSON('ytk_history', state.history);
  }

  function playNextInQueue() {
    if (state.queue.length === 0) {
      showToast('ไม่มีเพลงในคิวถัดไป');
      return;
    }
    const next = state.queue.shift();
    saveJSON('ytk_queue', state.queue);
    updateQueueBadges();
    playTrack(next);
  }

  function togglePlayPause() {
    if (!state.currentTrack) {
      if (state.queue.length > 0) {
        playNextInQueue();
      } else {
        showToast('กรุณาเลือกเพลงจาก YouTube ก่อน');
      }
      return;
    }
    if (!player || !state.ytReady) return;
    const st = player.getPlayerState();
    if (st === YT.PlayerState.PLAYING) {
      player.pauseVideo();
    } else {
      player.playVideo();
    }
  }

  function restartTrack() {
    if (!player || !state.ytReady || !state.currentTrack) return;
    player.seekTo(0, true);
    player.playVideo();
    syncSecondScreen('seek', 0);
  }

  function stopTrack() {
    if (player && state.ytReady) {
      player.stopVideo();
    }
    state.currentTrack = null;
    el.stageWrap.classList.add('is-empty');
    el.nowPlaying.textContent = 'พร้อมร้องคาราโอเกะ';
    el.fsTitle.textContent = 'พร้อมร้องคาราโอเกะ';
    el.statusText.textContent = 'โหมด YouTube พร้อมใช้งาน';
    el.timeText.textContent = '0:00 / 0:00';
    el.seekBar.value = 0;
    el.btnPlayPause.textContent = '▶ เล่น';
    el.fsPlayPause.textContent = '▶ เล่น';
    if (isTvDevice) exitCssFullscreen();
    renderList();
    syncSecondScreen('stop');
  }

  function applyAudioSettings() {
    if (player && state.ytReady) {
      const hasSecond = state.secondWin && !state.secondWin.closed;
      if (state.isMuted || hasSecond) {
        player.mute();
      } else {
        player.unMute();
        player.setVolume(state.volume);
      }
      try {
        player.setPlaybackRate(state.playbackRate);
      } catch {
        // ignore unsupported rate
      }
    }
    el.volSlider.value = state.volume;
    el.volVal.textContent = state.isMuted ? 'ปิดเสียง' : `${state.volume}%`;
    el.btnAudio.textContent = state.isMuted ? '🔇 ปิด' : `🔊 ${state.volume}%`;
    el.btnMuteToggle.textContent = state.isMuted ? '🔊 เปิดเสียง (Unmute)' : '🔇 ปิดเสียง (Mute)';
    el.speedVal.textContent = `${state.playbackRate}x`;
    el.speedPills.querySelectorAll('.speed-pill').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.rate) === state.playbackRate);
    });
  }

  // --- Second Screen Sync ---
  function syncSecondScreen(action, seekSec = null) {
    if (!stageChannel) return;
    const hasSecond = state.secondWin && !state.secondWin.closed;
    if (!hasSecond) return;
    let time = seekSec;
    if (time === null && player && state.ytReady) {
      try { time = player.getCurrentTime() || 0; } catch { time = 0; }
    }
    stageChannel.postMessage({
      action,
      track: state.currentTrack,
      time: time || 0,
      volume: state.volume,
      muted: state.isMuted,
      rate: state.playbackRate,
    });
  }

  if (stageChannel) {
    stageChannel.onmessage = (e) => {
      if (e.data && e.data.action === 'stage-ready') {
        syncSecondScreen('load');
      } else if (e.data && e.data.action === 'stage-closed') {
        state.secondWin = null;
        updateSecondScreenBtn();
        applyAudioSettings();
      }
    };
  }

  function updateSecondScreenBtn() {
    const open = state.secondWin && !state.secondWin.closed;
    el.btnSecondScreen.textContent = open ? '🖥 จอที่ 2 : เปิด' : '🖥 จอที่ 2 : ปิด';
    el.btnSecondScreen.classList.toggle('active-toggle', Boolean(open));
  }

  function toggleSecondScreen() {
    if (state.secondWin && !state.secondWin.closed) {
      state.secondWin.close();
      state.secondWin = null;
      updateSecondScreenBtn();
      applyAudioSettings();
      showToast('ปิดหน้าต่างจอที่ 2 แล้ว');
      return;
    }
    const w = window.open('/stage.html', 'yt_karaoke_stage', 'width=1280,height=720,menubar=no,toolbar=no,location=no');
    if (!w) {
      showToast('เบราว์เซอร์บล็อกป๊อปอัป กรุณาอนุญาตป๊อปอัปเพื่อเปิดจอที่ 2');
      return;
    }
    state.secondWin = w;
    updateSecondScreenBtn();
    applyAudioSettings();
    showToast('เปิดจอที่ 2 แล้ว (ปิดเสียงจอหลักอัตโนมัติ)');
    const checker = setInterval(() => {
      if (!state.secondWin || state.secondWin.closed) {
        clearInterval(checker);
        state.secondWin = null;
        updateSecondScreenBtn();
        applyAudioSettings();
      }
    }, 1000);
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
    el.btnBackRec.style.display = 'none';
    el.listMeta.textContent = 'กำลังโหลดเพลงแนะนำจาก YouTube...';
    el.songList.innerHTML = `<div class="empty-list"><div class="spinner"></div><div>กำลังโหลดเพลงแนะนำ...</div></div>`;

    try {
      const resp = await fetch(`/api/recommended?cat=${encodeURIComponent(cat)}`);
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'ไม่สามารถโหลดเพลงแนะนำได้');
      }
      state.recLabel = data.label || '🔥 ฮิตแนะนำ';
      state.searchResults = data.items || [];
      state.isSearching = false;
      renderList();
    } catch (err) {
      state.isSearching = false;
      state.searchResults = [];
      el.listMeta.textContent = 'โหลดเพลงแนะนำไม่สำเร็จ';
      el.songList.innerHTML = `<div class="empty-list"><div>⚠️ ${escapeHtml(err.message)}</div></div>`;
    }
  }

  function updateRecPillsUI() {
    if (!el.recCats) return;
    el.recCats.querySelectorAll('.rec-pill').forEach((btn) => {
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

    // Check if user pasted a direct YouTube link
    const directId = extractYouTubeId(trimmed);
    if (directId) {
      const directTrack = {
        videoId: directId,
        title: `YouTube Video (${directId})`,
        artist: 'ลิงก์ YouTube โดยตรง',
        duration: 'YT',
        thumbnail: `https://i.ytimg.com/vi/${directId}/mqdefault.jpg`,
      };
      openSongModal(directTrack);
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
    el.btnBackRec.style.display = 'inline-block';
    el.listMeta.textContent = `กำลังค้นหา "${finalQuery}" จาก YouTube...`;
    el.songList.innerHTML = `<div class="empty-list"><div class="spinner"></div><div>กำลังค้นหาเพลงจาก YouTube...</div></div>`;

    try {
      const resp = await fetch(`/api/yt?q=${encodeURIComponent(finalQuery)}`);
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'เกิดข้อผิดพลาดในการค้นหา');
      }
      state.searchResults = data.items || [];
      state.isSearching = false;
      renderList();
    } catch (err) {
      state.isSearching = false;
      state.searchResults = [];
      el.listMeta.textContent = 'ค้นหาไม่สำเร็จ';
      el.songList.innerHTML = `<div class="empty-list"><div>⚠️ ${escapeHtml(err.message)}</div></div>`;
    }
  }

  // --- Queue & UI Rendering ---
  function updateQueueBadges() {
    const n = state.queue.length;
    el.tabQueue.textContent = `🎵 คิว (${n})`;
    el.btnQueueHeader.textContent = `🎵 เพลลิสต์ (${n})`;
    el.fsNext.textContent = n > 0 ? `ถัดไป: ${state.queue[0].title}` : '';
  }

  function updateTabUI() {
    el.tabSearch.classList.toggle('active', state.activeTab === 'search');
    el.tabQueue.classList.toggle('active', state.activeTab === 'queue');
    if (el.tabFavorites) el.tabFavorites.classList.toggle('active', state.activeTab === 'favorites');
    el.tabHistory.classList.toggle('active', state.activeTab === 'history');
    el.searchArea.style.display = state.activeTab === 'search' ? 'flex' : 'none';
  }

  function renderList() {
    updateTabUI();
    el.btnClearList.style.display = 'none';
    el.btnBackRec.style.display =
      state.activeTab === 'search' && !state.isRecommendedView ? 'inline-block' : 'none';

    if (state.activeTab === 'search') {
      if (state.isSearching) return;
      if (state.searchResults.length === 0) {
        el.listMeta.textContent = state.lastQuery
          ? `ไม่พบเพลงสำหรับ "${state.lastQuery}"`
          : 'พิมพ์ชื่อเพลง YouTube แล้วกดค้นหา หรือเลือกคำค้นแนะนำด้านล่าง';
        el.songList.innerHTML = `
          <div class="empty-list">
            <div style="font-size:14px;font-weight:700;color:var(--white)">ค้นหาเพลงคาราโอเกะจาก YouTube</div>
            <div class="chips">
              ${QUICK_CHIPS.map((c) => `<button type="button" class="chip" data-chip="${escapeHtml(c)}">🔍 ${escapeHtml(c)}</button>`).join('')}
            </div>
          </div>
        `;
        el.songList.querySelectorAll('.chip').forEach((chip) => {
          chip.addEventListener('click', () => {
            el.searchInput.value = chip.dataset.chip;
            performSearch(chip.dataset.chip);
          });
        });
        return;
      }

      el.listMeta.textContent = state.isRecommendedView
        ? `เพลงแนะนำ · ${state.recLabel} (${state.searchResults.length} เพลง)`
        : `พบ ${state.searchResults.length} เพลงจาก YouTube`;
      const visibleResults = isTvDevice ? state.searchResults.slice(0, 12) : state.searchResults;
      el.songList.innerHTML = visibleResults
        .map((item, idx) => {
          const isPlaying = state.currentTrack && state.currentTrack.videoId === item.videoId;
          const thumbSrc = isTvDevice
            ? `https://i.ytimg.com/vi/${item.videoId}/default.jpg`
            : item.thumbnail;
          return `
            <div class="row ${isPlaying ? 'is-playing' : ''}" data-idx="${idx}">
              <div class="row-thumb">
                <img src="${escapeHtml(thumbSrc)}" alt="" loading="lazy" />
                <div class="play-badge">▶</div>
              </div>
              <div class="row-info">
                <div class="row-title">${escapeHtml(item.title)}</div>
                <div class="row-artist">${escapeHtml(item.artist)}${item.views ? ` · ${escapeHtml(item.views)}` : ''}</div>
              </div>
              <span class="dur-badge">${escapeHtml(item.duration || 'YT')}</span>
            </div>
          `;
        })
        .join('');

      el.songList.querySelectorAll('.row').forEach((row) => {
        row.addEventListener('click', () => {
          const track = state.searchResults[Number(row.dataset.idx)];
          if (track) openSongModal(track);
        });
      });
      return;
    }

    if (state.activeTab === 'queue') {
      el.listMeta.textContent = `คิวเพลงทั้งหมด ${state.queue.length} เพลง`;
      if (state.queue.length > 0) {
        el.btnClearList.style.display = 'inline-block';
      }
      if (state.queue.length === 0) {
        el.songList.innerHTML = `
          <div class="empty-list">
            <div>ยังไม่มีเพลงในคิว</div>
            <div style="font-size:12px">ค้นหาเพลงจาก YouTube แล้วกด "เพิ่มเข้าคิวเพลง" ได้เลย</div>
          </div>
        `;
        return;
      }

      el.songList.innerHTML = state.queue
        .map(
          (item, idx) => `
          <div class="row" data-qidx="${idx}">
            <div class="queue-num">#${idx + 1}</div>
            <div class="row-info">
              <div class="row-title">${escapeHtml(item.title)}</div>
              <div class="row-artist">${escapeHtml(item.artist)}</div>
            </div>
            <span class="dur-badge">${escapeHtml(item.duration || 'YT')}</span>
            <div class="row-actions">
              ${idx > 0 ? `<button type="button" class="mini-btn up" title="เลื่อนขึ้น">↑</button>` : ''}
              <button type="button" class="mini-btn play" title="เล่นทันที">▶</button>
              <button type="button" class="mini-btn del" title="ลบออกจากคิว">✕</button>
            </div>
          </div>
        `
        )
        .join('');

      el.songList.querySelectorAll('.row').forEach((row) => {
        const idx = Number(row.dataset.qidx);
        const btnUp = row.querySelector('.up');
        const btnPlay = row.querySelector('.play');
        const btnDel = row.querySelector('.del');

        if (btnUp) {
          btnUp.addEventListener('click', (e) => {
            e.stopPropagation();
            const tmp = state.queue[idx - 1];
            state.queue[idx - 1] = state.queue[idx];
            state.queue[idx] = tmp;
            saveJSON('ytk_queue', state.queue);
            updateQueueBadges();
            renderList();
          });
        }
        btnPlay.addEventListener('click', (e) => {
          e.stopPropagation();
          const [picked] = state.queue.splice(idx, 1);
          saveJSON('ytk_queue', state.queue);
          updateQueueBadges();
          playTrack(picked);
        });
        btnDel.addEventListener('click', (e) => {
          e.stopPropagation();
          state.queue.splice(idx, 1);
          saveJSON('ytk_queue', state.queue);
          updateQueueBadges();
          renderList();
          showToast('ลบเพลงออกจากคิวแล้ว');
        });
      });
      return;
    }

    if (state.activeTab === 'favorites') {
      const favList = getFavoritesAndTopList();
      el.listMeta.textContent = `เพลงโปรดและเพลงที่ร้องบ่อย (${favList.length} เพลง)`;
      if (favList.length === 0) {
        el.songList.innerHTML = `<div class="empty-list"><div>ยังไม่มีเพลงโปรด</div><div style="font-size:12px">กดเลือกเพลงแล้วกด ❤️ เพื่อเก็บไว้ หรือร้องบ่อยๆ ระบบจะบันทึกให้อัตโนมัติ</div></div>`;
        return;
      }
      el.songList.innerHTML = favList
        .map((item, idx) => {
          const thumbSrc = isTvDevice
            ? `https://i.ytimg.com/vi/${item.videoId}/default.jpg`
            : item.thumbnail;
          const badge = item._isFav
            ? `❤️ โปรด${item._count > 0 ? ` · ${item._count}x` : ''}`
            : `🔥 ${item._count} ครั้ง`;
          return `
            <div class="row" data-fidx="${idx}">
              <div class="row-thumb">
                <img src="${escapeHtml(thumbSrc)}" alt="" loading="lazy" />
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

      el.songList.querySelectorAll('.row').forEach((row) => {
        row.addEventListener('click', () => {
          const track = favList[Number(row.dataset.fidx)];
          if (track) openSongModal(track);
        });
      });
      return;
    }

    if (state.activeTab === 'history') {
      el.listMeta.textContent = `ประวัติเพลงที่เพิ่งเล่น (${state.history.length} เพลง)`;
      if (state.history.length > 0) {
        el.btnClearList.style.display = 'inline-block';
      }
      if (state.history.length === 0) {
        el.songList.innerHTML = `<div class="empty-list"><div>ยังไม่มีประวัติการเล่นเพลง</div></div>`;
        return;
      }

      el.songList.innerHTML = state.history
        .map(
          (item, idx) => `
          <div class="row" data-hidx="${idx}">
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

      el.songList.querySelectorAll('.row').forEach((row) => {
        row.addEventListener('click', () => {
          const track = state.history[Number(row.dataset.hidx)];
          if (track) openSongModal(track);
        });
      });
    }
  }

  // --- Modals ---
  function openSongModal(track) {
    state.selectedTrack = track;
    el.songModalTitle.textContent = track.title;
    el.songModalSub.textContent = `${track.artist || 'YouTube'} · ${track.duration || 'YT'}`;
    el.songModalThumb.src = track.thumbnail || `https://i.ytimg.com/vi/${track.videoId}/mqdefault.jpg`;
    if (el.actToggleFav) {
      el.actToggleFav.textContent = isFavorited(track.videoId)
        ? '❤️ ลบออกจากเพลงโปรด'
        : '🤍 เพิ่มในเพลงโปรด';
    }
    el.songModal.classList.add('open');
  }

  function closeModal(modalEl) {
    modalEl.classList.remove('open');
  }

  function initThemes() {
    const saved = localStorage.getItem('ytk_theme') || 'midnight-neon';
    applyTheme(saved);

    const renderGroup = (container, list) => {
      container.innerHTML = list
        .map(
          (t) => `
          <button type="button" class="theme-btn" data-theme-id="${t.id}">
            <span class="theme-dot" style="background:${t.color}"></span>
            <span>${t.name}</span>
          </button>
        `
        )
        .join('');
      container.querySelectorAll('.theme-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          applyTheme(btn.dataset.themeId);
          showToast(`เปลี่ยนธีมเป็น ${btn.textContent.trim()}`);
        });
      });
    };

    renderGroup(el.luxuryThemes, THEMES.luxury);
    renderGroup(el.glassThemes, THEMES.glass);
    highlightActiveTheme(saved);
  }

  function applyTheme(themeId) {
    document.documentElement.setAttribute('data-theme', themeId);
    localStorage.setItem('ytk_theme', themeId);
    highlightActiveTheme(themeId);
  }

  function highlightActiveTheme(themeId) {
    document.querySelectorAll('.theme-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.themeId === themeId);
    });
  }

  // --- Voice Search (Thai) ---
  function startVoiceSearch() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      showToast('เบราว์เซอร์นี้ไม่รองรับการค้นหาด้วยเสียง');
      return;
    }
    const rec = new SR();
    rec.lang = 'th-TH';
    rec.interimResults = false;
    el.btnVoice.classList.add('listening');
    showToast('กำลังฟัง... พูดชื่อเพลงได้เลย');
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript;
      el.searchInput.value = text;
      performSearch(text);
    };
    rec.onerror = () => showToast('ไม่ได้ยินเสียงหรือถูกยกเลิก');
    rec.onend = () => el.btnVoice.classList.remove('listening');
    rec.start();
  }

  // --- Fullscreen ---
  let fsHintTimer = null;
  function enterCssFullscreen() {
    document.body.classList.add('is-fs-mode');
    el.stageWrap.classList.add('is-fs');
    const hint = $('fsHint');
    if (hint) {
      hint.classList.add('visible');
      clearTimeout(fsHintTimer);
      fsHintTimer = setTimeout(() => hint.classList.remove('visible'), 3500);
    }
  }

  function exitCssFullscreen() {
    document.body.classList.remove('is-fs-mode');
    el.stageWrap.classList.remove('is-fs');
    const hint = $('fsHint');
    if (hint) hint.classList.remove('visible');
  }

  function toggleFullscreen() {
    if (isTvDevice) {
      if (document.body.classList.contains('is-fs-mode')) {
        exitCssFullscreen();
      } else {
        enterCssFullscreen();
      }
      return;
    }
    if (!document.fullscreenElement && !document.body.classList.contains('is-fs-mode')) {
      if (el.stageWrap.requestFullscreen) {
        el.stageWrap.requestFullscreen().catch(() => enterCssFullscreen());
      } else {
        enterCssFullscreen();
      }
    } else {
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
      exitCssFullscreen();
    }
  }

  // --- Event Listeners ---
  el.searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    performSearch(el.searchInput.value);
  });

  if (el.recCats) {
    el.recCats.querySelectorAll('.rec-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        el.searchInput.value = '';
        loadRecommended(btn.dataset.cat);
      });
    });
  }

  if (el.btnBackRec) {
    el.btnBackRec.addEventListener('click', () => {
      el.searchInput.value = '';
      loadRecommended(state.recCat);
    });
  }

  el.btnVoice.addEventListener('click', startVoiceSearch);

  [el.tabSearch, el.tabQueue, el.tabFavorites, el.tabHistory].filter(Boolean).forEach((tab) => {
    tab.addEventListener('click', () => {
      state.activeTab = tab.dataset.tab;
      renderList();
    });
  });

  el.btnQueueHeader.addEventListener('click', () => {
    state.activeTab = 'queue';
    renderList();
  });

  el.btnClearList.addEventListener('click', () => {
    if (state.activeTab === 'queue') {
      state.queue = [];
      saveJSON('ytk_queue', []);
      updateQueueBadges();
      renderList();
      showToast('ล้างคิวเพลงทั้งหมดแล้ว');
    } else if (state.activeTab === 'history') {
      state.history = [];
      saveJSON('ytk_history', []);
      renderList();
      showToast('ล้างประวัติเพลงแล้ว');
    }
  });

  // Song Modal Actions
  el.actPlayNow.addEventListener('click', () => {
    const t = state.selectedTrack;
    closeModal(el.songModal);
    if (t) playTrack(t);
  });

  el.actPlayNext.addEventListener('click', () => {
    const t = state.selectedTrack;
    closeModal(el.songModal);
    if (!t) return;
    state.queue.unshift(t);
    saveJSON('ytk_queue', state.queue);
    updateQueueBadges();
    renderList();
    showToast(`เพิ่ม "${t.title}" เป็นเพลงถัดไปแล้ว`);
  });

  el.actAddQueue.addEventListener('click', () => {
    const t = state.selectedTrack;
    closeModal(el.songModal);
    if (!t) return;
    state.queue.push(t);
    saveJSON('ytk_queue', state.queue);
    updateQueueBadges();
    renderList();
    showToast(`เพิ่ม "${t.title}" เข้าคิวลำดับที่ ${state.queue.length}`);
  });

  if (el.actToggleFav) {
    el.actToggleFav.addEventListener('click', () => {
      const t = state.selectedTrack;
      if (!t) return;
      const nowFav = toggleFavorite(t);
      el.actToggleFav.textContent = nowFav ? '❤️ ลบออกจากเพลงโปรด' : '🤍 เพิ่มในเพลงโปรด';
    });
  }

  el.actCancel.addEventListener('click', () => closeModal(el.songModal));

  // Transport buttons
  el.btnPlayPause.addEventListener('click', togglePlayPause);
  el.fsPlayPause.addEventListener('click', togglePlayPause);
  el.btnRestart.addEventListener('click', restartTrack);
  el.fsRestart.addEventListener('click', restartTrack);
  el.btnNext.addEventListener('click', playNextInQueue);
  el.fsNextBtn.addEventListener('click', playNextInQueue);
  el.btnStop.addEventListener('click', stopTrack);
  el.btnFullscreen.addEventListener('click', toggleFullscreen);
  el.fsExit.addEventListener('click', toggleFullscreen);
  el.btnSecondScreen.addEventListener('click', toggleSecondScreen);

  // Seek bar
  el.seekBar.addEventListener('input', () => {
    state.isSeeking = true;
    if (player && state.ytReady && state.currentTrack) {
      const dur = player.getDuration() || 0;
      const target = (Number(el.seekBar.value) / 1000) * dur;
      el.timeText.textContent = `${fmtTime(target)} / ${fmtTime(dur)}`;
    }
  });

  el.seekBar.addEventListener('change', () => {
    state.isSeeking = false;
    if (player && state.ytReady && state.currentTrack) {
      const dur = player.getDuration() || 0;
      const target = (Number(el.seekBar.value) / 1000) * dur;
      player.seekTo(target, true);
      syncSecondScreen('seek', target);
    }
  });

  // Audio & Speed modal + Lyrics modal + Settings modal
  el.btnAudio.addEventListener('click', () => el.audioModal.classList.add('open'));
  el.btnAudioDone.addEventListener('click', () => closeModal(el.audioModal));

  if (el.btnLyrics) {
    el.btnLyrics.addEventListener('click', () => {
      updateLyricsModalUI();
      el.lyricsModal.classList.add('open');
    });
  }
  if (el.btnLyricsClose) {
    el.btnLyricsClose.addEventListener('click', () => closeModal(el.lyricsModal));
  }
  if (el.btnToggleLyrics) {
    el.btnToggleLyrics.addEventListener('click', () => {
      state.settings.showLyrics = !state.settings.showLyrics;
      saveJSON('ytk_settings', state.settings);
      if (!state.settings.showLyrics) hideLyricsOverlay();
      updateLyricsModalUI();
      syncSettingsUI();
      showToast(state.settings.showLyrics ? '📝 เปิดแถบเนื้อเพลงแล้ว' : '📝 ปิดแถบเนื้อเพลงแล้ว');
    });
  }
  if (el.lyricsOffsetBtns) {
    el.lyricsOffsetBtns.querySelectorAll('[data-delta]').forEach((b) => {
      b.addEventListener('click', () => adjustLyricsOffset(Number(b.dataset.delta)));
    });
  }

  function syncSettingsUI() {
    if (el.setAutoFs) el.setAutoFs.checked = Boolean(state.settings.autoFullscreen);
    if (el.setAutoDj) el.setAutoDj.checked = Boolean(state.settings.autoDj);
    if (el.setEndScreen) el.setEndScreen.checked = Boolean(state.settings.endScreen);
    if (el.setAutoApplause) el.setAutoApplause.checked = Boolean(state.settings.autoApplause);
    if (el.setShowLyrics) el.setShowLyrics.checked = Boolean(state.settings.showLyrics);
  }

  function saveSettingsFromUI() {
    state.settings.autoFullscreen = Boolean(el.setAutoFs?.checked);
    state.settings.autoDj = Boolean(el.setAutoDj?.checked);
    state.settings.endScreen = Boolean(el.setEndScreen?.checked);
    state.settings.autoApplause = Boolean(el.setAutoApplause?.checked);
    state.settings.showLyrics = Boolean(el.setShowLyrics?.checked);
    saveJSON('ytk_settings', state.settings);
    if (!state.settings.showLyrics) hideLyricsOverlay();
    updateLyricsModalUI();
  }

  if (el.btnSettings) {
    el.btnSettings.addEventListener('click', () => {
      syncSettingsUI();
      el.settingsModal.classList.add('open');
    });
  }
  if (el.btnSettingsClose) {
    el.btnSettingsClose.addEventListener('click', () => {
      saveSettingsFromUI();
      closeModal(el.settingsModal);
      showToast('บันทึกการตั้งค่าแล้ว');
    });
  }
  [el.setAutoFs, el.setAutoDj, el.setEndScreen, el.setAutoApplause, el.setShowLyrics].filter(Boolean).forEach((chk) => {
    chk.addEventListener('change', saveSettingsFromUI);
  });

  if (el.btnEndNextNow) {
    el.btnEndNextNow.addEventListener('click', proceedAfterSongEnd);
  }
  if (el.btnEndClose) {
    el.btnEndClose.addEventListener('click', () => {
      hideEndOverlay();
      stopTrack();
    });
  }

  if (el.searchModes) {
    const updateSearchModePills = () => {
      el.searchModes.querySelectorAll('.mode-pill').forEach((b) => {
        b.classList.toggle('active', b.dataset.mode === state.searchMode);
      });
    };
    updateSearchModePills();
    el.searchModes.querySelectorAll('.mode-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.searchMode = btn.dataset.mode;
        saveJSON('ytk_search_mode', state.searchMode);
        updateSearchModePills();
        if (el.searchInput.value.trim()) {
          performSearch(el.searchInput.value);
        }
      });
    });
  }

  el.volSlider.addEventListener('input', () => {
    state.volume = Number(el.volSlider.value);
    state.isMuted = state.volume === 0;
    saveJSON('ytk_volume', state.volume);
    applyAudioSettings();
    syncSecondScreen('audio');
  });

  el.btnMuteToggle.addEventListener('click', () => {
    state.isMuted = !state.isMuted;
    applyAudioSettings();
    syncSecondScreen('audio');
  });

  el.speedPills.querySelectorAll('.speed-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      state.playbackRate = Number(pill.dataset.rate);
      applyAudioSettings();
      syncSecondScreen('audio');
    });
  });

  // --- Remote QR & Room Sync ---
  function generateRoomCode() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  async function initRemoteRoom() {
    let code = '';
    try {
      code = localStorage.getItem('ytk_room_code') || '';
    } catch {}
    if (!/^\d{4}$/.test(code)) {
      code = generateRoomCode();
      try { localStorage.setItem('ytk_room_code', code); } catch {}
    }
    state.roomCode = code;

    try {
      const resp = await fetch('/api/info');
      const info = await resp.json();
      if (info && info.ok && info.baseUrl) {
        state.lanBaseUrl = info.baseUrl;
      }
    } catch {
      state.lanBaseUrl = window.location.origin;
    }

    updateQrUI();
    syncHostRoom();
    clearInterval(hostSyncTimer);
    hostSyncTimer = setInterval(syncHostRoom, isTvDevice ? 2000 : 1000);
  }

  function updateQrUI() {
    const remoteUrl = `${state.lanBaseUrl}/remote?room=${state.roomCode}`;
    el.hdrRoomCode.textContent = state.roomCode;
    el.qrRoomCode.textContent = state.roomCode;
    el.qrUrlInput.value = remoteUrl;
    el.qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(remoteUrl)}`;
    updateConnectedClientsUI(state.connectedClients);
  }

  function updateConnectedClientsUI(count) {
    state.connectedClients = count;
    el.btnRemoteQr.textContent = count > 0 ? `📱 รีโมต (${count})` : '📱 รีโมต (QR)';
    el.btnRemoteQr.classList.toggle('active-toggle', count > 0);
    el.qrStatus.textContent = `📱 มือถือที่เชื่อมต่ออยู่: ${count} เครื่อง`;
  }

  let hostSyncInFlight = false;
  async function syncHostRoom() {
    if (!state.roomCode || hostSyncInFlight) return;
    hostSyncInFlight = true;
    try {
      const resp = await fetch(`/api/room/${encodeURIComponent(state.roomCode)}/host`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          state: {
            currentTrack: state.currentTrack,
            isPlaying: state.isPlaying,
            queue: state.queue,
            favorites: getFavoritesAndTopList().slice(0, 25),
            volume: state.volume,
            isMuted: state.isMuted,
            playbackRate: state.playbackRate,
          },
        }),
      });
      const data = await resp.json();
      if (!data || !data.ok) return;
      if (typeof data.connectedClients === 'number' && data.connectedClients !== state.connectedClients) {
        updateConnectedClientsUI(data.connectedClients);
      }
      if (Array.isArray(data.commands) && data.commands.length > 0) {
        for (const cmd of data.commands) {
          handleRemoteCommand(cmd);
        }
      }
    } catch {
      // ignore transient network errors
    } finally {
      hostSyncInFlight = false;
    }
  }

  function handleRemoteCommand(cmd) {
    if (!cmd || !cmd.type) return;
    const p = cmd.payload || {};
    switch (cmd.type) {
      case 'play_now':
        if (p.videoId) {
          playTrack(p);
          showToast(`📱 รีโมตสั่งเล่น: ${p.title}`);
        }
        break;
      case 'play_next':
        if (p.videoId) {
          if (!state.currentTrack) {
            playTrack(p);
            showToast(`📱 รีโมตเริ่มเล่น: ${p.title}`);
          } else {
            state.queue.unshift(p);
            saveJSON('ytk_queue', state.queue);
            updateQueueBadges();
            renderList();
            showUpNextBanner('⏭ เพลงถัดไป (จากมือถือ)', p.title, 4500);
            showToast(`📱 รีโมตเพิ่มเพลงถัดไป: ${p.title}`);
          }
        }
        break;
      case 'add_queue':
        if (p.videoId) {
          if (!state.currentTrack) {
            playTrack(p);
            showToast(`📱 รีโมตเริ่มเล่น: ${p.title}`);
          } else {
            state.queue.push(p);
            saveJSON('ytk_queue', state.queue);
            updateQueueBadges();
            renderList();
            if (state.queue.length === 1) {
              showUpNextBanner('⏭ เพลงถัดไป (จากมือถือ)', p.title, 4500);
            }
            showToast(`📱 รีโมตเพิ่มเข้าคิว: ${p.title}`);
          }
        }
        break;
      case 'sfx':
        playSoundEffect(p.name || 'clap');
        break;
      case 'toggle_fav':
        if (p.videoId) toggleFavorite(p);
        break;
      case 'toggle_lyrics':
        state.settings.showLyrics = !state.settings.showLyrics;
        saveJSON('ytk_settings', state.settings);
        if (!state.settings.showLyrics) hideLyricsOverlay();
        updateLyricsModalUI();
        showToast(state.settings.showLyrics ? '📱 เปิดเนื้อเพลงซิงก์แล้ว' : '📱 ปิดเนื้อเพลงซิงก์แล้ว');
        break;
      case 'lyrics_offset':
        adjustLyricsOffset(Number(p.delta || 0));
        break;
      case 'toggle_play':
        togglePlayPause();
        break;
      case 'restart':
        restartTrack();
        break;
      case 'next':
        playNextInQueue();
        break;
      case 'stop':
        stopTrack();
        break;
      case 'vol_up':
        state.isMuted = false;
        state.volume = Math.min(100, state.volume + 10);
        saveJSON('ytk_volume', state.volume);
        applyAudioSettings();
        syncSecondScreen('audio');
        showToast(`📱 ความดังเสียง ${state.volume}%`);
        break;
      case 'vol_down':
        state.volume = Math.max(0, state.volume - 10);
        state.isMuted = state.volume === 0;
        saveJSON('ytk_volume', state.volume);
        applyAudioSettings();
        syncSecondScreen('audio');
        showToast(`📱 ความดังเสียง ${state.volume}%`);
        break;
      case 'toggle_mute':
        state.isMuted = !state.isMuted;
        applyAudioSettings();
        syncSecondScreen('audio');
        break;
      case 'queue_play':
        if (typeof p.index === 'number' && state.queue[p.index]) {
          const [picked] = state.queue.splice(p.index, 1);
          saveJSON('ytk_queue', state.queue);
          updateQueueBadges();
          playTrack(picked);
        }
        break;
      case 'queue_remove':
        if (typeof p.index === 'number' && state.queue[p.index]) {
          state.queue.splice(p.index, 1);
          saveJSON('ytk_queue', state.queue);
          updateQueueBadges();
          renderList();
        }
        break;
      case 'queue_up':
        if (typeof p.index === 'number' && p.index > 0 && state.queue[p.index]) {
          const tmp = state.queue[p.index - 1];
          state.queue[p.index - 1] = state.queue[p.index];
          state.queue[p.index] = tmp;
          saveJSON('ytk_queue', state.queue);
          updateQueueBadges();
          renderList();
        }
        break;
      case 'fullscreen':
        toggleFullscreen();
        break;
      default:
        break;
    }
  }

  // Theme modal
  el.btnTheme.addEventListener('click', () => el.themeModal.classList.add('open'));
  el.btnThemeClose.addEventListener('click', () => closeModal(el.themeModal));

  // Remote QR modal
  el.btnRemoteQr.addEventListener('click', () => el.qrModal.classList.add('open'));
  el.btnQrClose.addEventListener('click', () => {
    closeModal(el.qrModal);
    if (isTvDevice && state.currentTrack && state.isPlaying) {
      enterCssFullscreen();
    }
  });
  el.btnCopyQrUrl.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(el.qrUrlInput.value);
      showToast('คัดลอกลิงก์รีโมตแล้ว');
    } catch {
      el.qrUrlInput.select();
      document.execCommand('copy');
      showToast('คัดลอกลิงก์รีโมตแล้ว');
    }
  });
  el.btnNewRoom.addEventListener('click', () => {
    state.roomCode = generateRoomCode();
    try { localStorage.setItem('ytk_room_code', state.roomCode); } catch {}
    state.connectedClients = 0;
    updateQrUI();
    syncHostRoom();
    showToast(`สร้างห้องใหม่แล้ว: ${state.roomCode}`);
  });

  // Backdrop click & Escape to close modals
  [el.songModal, el.audioModal, el.themeModal, el.qrModal, el.lyricsModal, el.settingsModal].filter(Boolean).forEach((m) => {
    m.addEventListener('click', (e) => {
      if (e.target === m) closeModal(m);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      [el.songModal, el.audioModal, el.themeModal, el.qrModal, el.lyricsModal, el.settingsModal].filter(Boolean).forEach(closeModal);
      return;
    }
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    if (e.code === 'Space') {
      e.preventDefault();
      togglePlayPause();
    } else if (e.key.toLowerCase() === 'f') {
      toggleFullscreen();
    } else if (e.key.toLowerCase() === 'n') {
      playNextInQueue();
    }
  });

  // TV Remote Back Handler & ?tv=1 mode
  window.handleTvBack = () => {
    if (el.endOverlay && el.endOverlay.classList.contains('visible')) {
      hideEndOverlay();
      return true;
    }
    for (const m of [el.songModal, el.audioModal, el.themeModal, el.qrModal, el.lyricsModal, el.settingsModal].filter(Boolean)) {
      if (m.classList.contains('open')) {
        closeModal(m);
        if (m === el.qrModal && isTvDevice && state.currentTrack && state.isPlaying && state.settings.autoFullscreen) {
          enterCssFullscreen();
        }
        return true;
      }
    }
    if (document.body.classList.contains('is-fs-mode')) {
      exitCssFullscreen();
      return true;
    }
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
      return true;
    }
    return false;
  };

  if (new URLSearchParams(window.location.search).get('tv') === '1') {
    el.btnSecondScreen.style.display = 'none';
  }

  // Init
  initThemes();
  updateQueueBadges();
  applyAudioSettings();
  renderList();
  loadYouTubeAPI();
  initRemoteRoom();
  loadRecommended('hot');
})();
