/*
 * 背景音乐：The Afters「Life Is Beautiful」
 * 不在网站里放音频文件（商业歌曲有版权），只用视频网站的官方嵌入播放器：
 *   - 平时用 YouTube 播放乐队官方频道的音源（日本等地的客人）。
 *   - 中国大陆打不开 YouTube：手机时区是中国，或 YouTube 加载失败时，改用 B 站的嵌入播放器。
 * YouTube 版：播放器平时放在屏幕外面，客人看不到；封面勾选框和左上角 ♪ 控制它。
 *   浏览器不允许网页替客人按播放时，客人点 ♪，屏幕中间临时弹出小播放框，点 ▶ 就开始放，开始后自动收起。
 * B 站版：B 站播放器不能由网页控制，也读不到是否在放，所以每次都弹出小播放框，
 *   客人点 ▶ 播放、点「关闭」收起，音乐继续；点 ♪ 停止。
 * 测试 B 站版：网址后面加 ?bgm=bili
 * 对外接口和旧版一样：window.InvitationSoundtrack = { available, setPlaying, toggle, open }
 */
(function () {
  'use strict';
  var cfg = window.INVITE || {}, track = cfg.musicTrack || {};
  var vid = track.youtubeId || '';
  var bvid = track.bilibiliId || '';
  var root = document.documentElement;
  var btn = document.querySelector('.js-music');
  var wrap = document.querySelector('.js-open-music-wrap'), sw = document.querySelector('.js-open-music');
  var available = cfg.music !== false && !!(vid || bvid);

  var mode = 'yt';                       // 'yt' 或 'bili'
  var player = null, ready = false, failed = false;
  var playing = false, wantPlay = false, blocked = false, fadeIn = false, sheetOnFail = false;
  var biliOn = false;
  var checkTimer = null, fadeTimer = null, failTimer = null, closeTimer = null, openTimer = null;
  var sheet = null, lastFocus = null;
  var VOLUME = 80;

  function isOn() { return mode === 'bili' ? biliOn : (playing || (wantPlay && !blocked)); }
  function render() {
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(isOn()));
    btn.setAttribute('title', 'Life Is Beautiful - The Afters');
  }

  /* 中国大陆的客人：手机时区是中国就直接用 B 站，不用等 YouTube 加载失败 */
  function preferBili() {
    if (!bvid) return false;
    if (/[?&]bgm=bili\b/.test(location.search)) return true;
    if (/[?&]bgm=yt\b/.test(location.search)) return false;
    if (!vid) return true;
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    return /^Asia\/(Shanghai|Chongqing|Chungking|Harbin|Urumqi|Kashgar)$/.test(tz);
  }

  /* ---- 平时藏在屏幕外的播放器；需要客人自己按 ▶ 时才弹出来 ---- */
  function noteHtml() {
    return mode === 'bili'
      ? '<span class="t-ja">▶ を押すと音楽が流れます<br>流れたら「閉じる」を押してください</span><span class="t-zh">点 ▶ 播放音乐<br>响了以后点「关闭」，音乐会继续</span>'
      : '<span class="t-ja">▶ を押すと音楽が流れます</span><span class="t-zh">点 ▶ 即可播放音乐</span>';
  }
  function buildSheet() {
    sheet = document.createElement('div');
    sheet.className = 'bgm-sheet';
    sheet.setAttribute('aria-hidden', 'true');
    sheet.inert = true;
    sheet.innerHTML =
      '<div class="bgm-sheet__card" role="dialog" aria-modal="true" aria-label="Music">' +
        '<p class="bgm-sheet__title">Life Is Beautiful<span>The Afters</span></p>' +
        '<div class="bgm-sheet__frame"><div id="soundtrack-player"></div></div>' +
        '<p class="bgm-sheet__note">' + noteHtml() + '</p>' +
        '<button class="bgm-sheet__close" type="button"><span class="t-ja">閉じる</span><span class="t-zh">关闭</span></button>' +
      '</div>';
    document.body.appendChild(sheet);
    sheet.querySelector('.bgm-sheet__close').addEventListener('click', closeSheet);
    sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheet.classList.contains('is-open')) closeSheet(); });
  }
  function openSheet() {
    if (!sheet || (failed && mode !== 'bili')) return;
    clearTimeout(closeTimer);
    lastFocus = document.activeElement;
    sheet.inert = false;
    sheet.setAttribute('aria-hidden', 'false');
    sheet.classList.add('is-open');
    var c = sheet.querySelector('.bgm-sheet__close');
    if (c) c.focus({ preventScroll: true });
  }
  function closeSheet() {
    clearTimeout(openTimer);
    if (!sheet || !sheet.classList.contains('is-open')) return;
    clearTimeout(closeTimer);
    sheet.classList.remove('is-open');
    sheet.setAttribute('aria-hidden', 'true');
    sheet.inert = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  /* ================= B 站版 ================= */
  function useBili() {
    mode = 'bili';
    failed = false;
    clearTimeout(failTimer); clearTimeout(checkTimer); clearInterval(fadeTimer);
    playing = false; wantPlay = false; blocked = false;
    root.classList.remove('no-music');
    root.classList.add('bgm-bili');
    if (wrap) wrap.hidden = false;
    var note = sheet && sheet.querySelector('.bgm-sheet__note');
    if (note) note.innerHTML = noteHtml();
    var box = document.getElementById('soundtrack-player');   // 去掉 YouTube 留下的东西
    if (box) box.innerHTML = '';
    render();
  }
  function biliSrc() {
    // iPhone 上必须同时带 aid 和 cid，只给 bvid 会显示「非常抱歉…无法正常播放」
    var q = 'bvid=' + encodeURIComponent(bvid);
    if (track.bilibiliAid) q = 'aid=' + encodeURIComponent(track.bilibiliAid) + '&' + q;
    if (track.bilibiliCid) q += '&cid=' + encodeURIComponent(track.bilibiliCid);
    return 'https://player.bilibili.com/player.html?' + q + '&p=1&autoplay=1&danmaku=0';
  }
  function biliStart(fromButton) {
    var box = document.getElementById('soundtrack-player');
    if (!box) return;
    box.innerHTML = '';
    var f = document.createElement('iframe');
    f.src = biliSrc();
    f.title = 'Life Is Beautiful - The Afters';
    f.setAttribute('allow', 'autoplay; encrypted-media; fullscreen');
    f.setAttribute('allowfullscreen', '');
    f.setAttribute('scrolling', 'no');
    f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    box.appendChild(f);
    biliOn = true;
    render();
    // 封面刚打开时等翻页动画结束再弹框
    clearTimeout(openTimer);
    openTimer = setTimeout(openSheet, fromButton ? 0 : 700);
  }
  function biliStop() {
    biliOn = false;
    clearTimeout(openTimer);
    var box = document.getElementById('soundtrack-player');
    if (box) box.innerHTML = '';                // 拿掉播放器 = 停止
    closeSheet();
    render();
  }

  /* ================= YouTube 版 ================= */
  /* YouTube 打不开（例如在中国大陆）：有 B 站版就换过去，没有就藏起 ♪ 和勾选框 */
  function fail() {
    if (ready || mode === 'bili') return;
    if (bvid) { useBili(); return; }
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
    if (mode === 'bili') return;
    var vars = { playsinline: 1, rel: 0, fs: 0, iv_load_policy: 3 };
    if (/^https?:$/.test(location.protocol)) vars.origin = location.origin;
    player = new window.YT.Player('soundtrack-player', {
      videoId: vid,
      width: '100%',
      height: '100%',
      playerVars: vars,
      events: {
        onReady: function () {
          if (mode === 'bili') return;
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
    if (mode === 'bili') return;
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

  /* ================= 对外接口 ================= */
  function setPlaying(on, fromButton) {
    if (!available) return;
    if (mode === 'bili') { if (on) biliStart(fromButton); else biliStop(); return; }
    if (failed) return;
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
  function toggle() { setPlaying(!isOn(), true); }

  function status() {
    var s = null, t = null;
    try { s = player.getPlayerState(); t = Math.round(player.getCurrentTime()); } catch (e) {}
    return { mode: mode, ready: ready, failed: failed, playing: playing, wantPlay: wantPlay, blocked: blocked, biliOn: biliOn, sheetOpen: !!(sheet && sheet.classList.contains('is-open')), ytState: s, time: t };
  }

  if (available) {
    buildSheet();
    if (wrap) wrap.hidden = false;
    if (sw) sw.checked = true;          // 默认「伴随音乐打开」，客人可以取消勾选
    if (preferBili()) useBili(); else loadApi();
    // 客人切走 LINE / 微信 / 锁屏时停下来，回来不自动响
    document.addEventListener('visibilitychange', function () { if (document.hidden && isOn()) setPlaying(false); });
    window.addEventListener('pagehide', function () { if (isOn()) setPlaying(false); });
  } else if (wrap) {
    wrap.hidden = true;
  }

  window.InvitationSoundtrack = { available: available, setPlaying: setPlaying, toggle: toggle, open: openSheet, status: status };
  render();
})();
