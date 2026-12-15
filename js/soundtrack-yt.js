/*
 * 背景音乐：The Afters「Life Is Beautiful」
 * 不在网站里放音频文件（商业歌曲有版权），用 YouTube 官方嵌入播放器播放乐队官方频道的音源。
 * 播放器平时放在屏幕外面，客人看不到；封面「音楽とともにひらく」勾选框和左上角 ♪ 按钮控制它。
 * 某些手机浏览器不允许网页替客人按播放：这时客人点 ♪，屏幕中间临时弹出小播放框，
 * 点 ▶ 就开始放，开始后小框自动收起。
 * 对外接口和旧版一样：window.InvitationSoundtrack = { available, setPlaying, toggle, open }
 */
(function () {
  'use strict';
  var cfg = window.INVITE || {}, track = cfg.musicTrack || {};
  var vid = track.youtubeId || '';
  var root = document.documentElement;
  var btn = document.querySelector('.js-music');
  var wrap = document.querySelector('.js-open-music-wrap'), sw = document.querySelector('.js-open-music');
  var available = cfg.music !== false && !!vid;

  var player = null, ready = false, failed = false;
  var playing = false, wantPlay = false, blocked = false, fadeIn = false, sheetOnFail = false;
  var checkTimer = null, fadeTimer = null, failTimer = null, closeTimer = null;
  var sheet = null, lastFocus = null;
  var VOLUME = 80;

  function render() {
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(playing || (wantPlay && !blocked)));
    btn.setAttribute('title', 'Life Is Beautiful - The Afters');
  }

  /* ---- 平时藏在屏幕外的播放器；只有浏览器拦住自动播放时才弹出来 ---- */
  function buildSheet() {
    sheet = document.createElement('div');
    sheet.className = 'bgm-sheet';
    sheet.setAttribute('aria-hidden', 'true');
    sheet.inert = true;
    sheet.innerHTML =
      '<div class="bgm-sheet__card" role="dialog" aria-modal="true" aria-label="Music">' +
        '<p class="bgm-sheet__title">Life Is Beautiful<span>The Afters</span></p>' +
        '<div class="bgm-sheet__frame"><div id="soundtrack-player"></div></div>' +
        '<p class="bgm-sheet__note"><span class="t-ja">▶ を押すと音楽が流れます</span><span class="t-zh">点 ▶ 即可播放音乐</span></p>' +
        '<button class="bgm-sheet__close" type="button"><span class="t-ja">閉じる</span><span class="t-zh">关闭</span></button>' +
      '</div>';
    document.body.appendChild(sheet);
    sheet.querySelector('.bgm-sheet__close').addEventListener('click', closeSheet);
    sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheet.classList.contains('is-open')) closeSheet(); });
  }
  function openSheet() {
    if (!sheet || failed) return;
    clearTimeout(closeTimer);
    lastFocus = document.activeElement;
    sheet.inert = false;
    sheet.setAttribute('aria-hidden', 'false');
    sheet.classList.add('is-open');
    var c = sheet.querySelector('.bgm-sheet__close');
    if (c) c.focus({ preventScroll: true });
  }
  function closeSheet() {
    if (!sheet || !sheet.classList.contains('is-open')) return;
    clearTimeout(closeTimer);
    sheet.classList.remove('is-open');
    sheet.setAttribute('aria-hidden', 'true');
    sheet.inert = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  /* YouTube 打不开（例如在中国大陆）时：藏起 ♪ 和勾选框，页面其他部分照常 */
  function fail() {
    if (ready) return;
    failed = true;
    root.classList.add('no-music');
    if (wrap) wrap.hidden = true;
    closeSheet();
  }
  function recover() {
    failed = false;
    root.classList.remove('no-music');
    if (wrap) wrap.hidden = false;
  }

  function loadApi() {
    failTimer = setTimeout(fail, 15000);
    if (window.YT && window.YT.Player) { create(); return; }
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      if (typeof prev === 'function') { try { prev(); } catch (e) {} }
      create();
    };
    var s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    s.onerror = function () { clearTimeout(failTimer); fail(); };
    document.head.appendChild(s);
  }

  function create() {
    var vars = { playsinline: 1, rel: 0, fs: 0, iv_load_policy: 3 };
    if (/^https?:$/.test(location.protocol)) vars.origin = location.origin;
    player = new window.YT.Player('soundtrack-player', {
      videoId: vid,
      width: '100%',
      height: '100%',
      playerVars: vars,
      events: {
        onReady: function () {
          ready = true;
          clearTimeout(failTimer);
          if (failed) recover();
          var frame = player.getIframe && player.getIframe();
          if (frame) frame.setAttribute('title', 'Life Is Beautiful - The Afters');
          if (wantPlay) startPlay(false);
        },
        onStateChange: onState,
        onError: function () { if (!ready) { clearTimeout(failTimer); fail(); } }
      }
    });
  }

  function onState(e) {
    var S = window.YT.PlayerState;
    if (e.data === S.PLAYING) {
      playing = true; blocked = false; wantPlay = true; sheetOnFail = false;
      clearTimeout(checkTimer);
      if (fadeIn) startFade(); else safeVolume(VOLUME);
      // 客人在弹出框里点了 ▶：开始放了就自动收起
      if (sheet && sheet.classList.contains('is-open')) { clearTimeout(closeTimer); closeTimer = setTimeout(closeSheet, 900); }
    } else if (e.data === S.ENDED) {
      // 当背景音乐时循环播放
      if (wantPlay) { player.seekTo(0, true); player.playVideo(); return; }
      playing = false;
    } else if (e.data === S.PAUSED) {
      playing = false; wantPlay = false;
    }
    render();
  }

  function safeVolume(v) { try { player.setVolume(v); } catch (e) {} }
  function startFade() {
    fadeIn = false;
    clearInterval(fadeTimer);
    var v = 0;
    fadeTimer = setInterval(function () {
      v += 8;
      if (v >= VOLUME) { v = VOLUME; clearInterval(fadeTimer); }
      safeVolume(v);
    }, 120);
  }

  // fromButton：客人点了 ♪。放不出来就弹出播放框；封面那次放不出来只是安静地不响
  function startPlay(fromButton) {
    fadeIn = true;
    sheetOnFail = !!fromButton;
    safeVolume(0);
    try { player.playVideo(); } catch (e) {}
    clearTimeout(checkTimer);
    checkTimer = setTimeout(function () { checkStarted(0); }, fromButton && blocked ? 1500 : 3500);
    render();
  }
  function checkStarted(round) {
    var s = -1;
    try { s = player.getPlayerState(); } catch (e) {}
    if (s === 1) return;
    if (s === 3 && round < 2) { checkTimer = setTimeout(function () { checkStarted(round + 1); }, 2500); return; }
    blocked = true; wantPlay = false; fadeIn = false;
    clearInterval(fadeTimer);
    safeVolume(VOLUME);
    render();
    if (sheetOnFail) openSheet();
  }

  function setPlaying(on, fromButton) {
    if (!available || failed) return;
    if (!on) {
      wantPlay = false; fadeIn = false;
      clearTimeout(checkTimer);
      if (player && ready) { try { player.pauseVideo(); } catch (e) {} }
      render();
      return;
    }
    wantPlay = true;
    if (ready) startPlay(fromButton); else render();
  }
  function toggle() { setPlaying(!(playing || (wantPlay && !blocked)), true); }

  function status() {
    var s = null, t = null;
    try { s = player.getPlayerState(); t = Math.round(player.getCurrentTime()); } catch (e) {}
    return { ready: ready, failed: failed, playing: playing, wantPlay: wantPlay, blocked: blocked, sheetOpen: !!(sheet && sheet.classList.contains('is-open')), ytState: s, time: t };
  }

  if (available) {
    buildSheet();
    if (wrap) wrap.hidden = false;
    if (sw) sw.checked = true;          // 默认「伴随音乐打开」，客人可以取消勾选
    loadApi();
    // 客人切走 LINE / 锁屏时停下来，回来不自动响
    document.addEventListener('visibilitychange', function () { if (document.hidden && (playing || wantPlay)) setPlaying(false); });
    window.addEventListener('pagehide', function () { setPlaying(false); });
  } else if (wrap) {
    wrap.hidden = true;
  }

  window.InvitationSoundtrack = { available: available, setPlaying: setPlaying, toggle: toggle, open: openSheet, status: status };
  render();
})();
