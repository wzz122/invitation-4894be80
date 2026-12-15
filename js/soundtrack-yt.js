/*
 * 背景音乐：The Afters「Life Is Beautiful」
 * 不在网站里放音频文件（商业歌曲有版权），而是用 YouTube 官方嵌入播放器播放乐队官方频道的音源。
 * 页面底部有一个看得见的播放器；封面「音楽とともにひらく」勾选框和左上角 ♪ 按钮都控制同一个播放器。
 * 某些手机浏览器不允许网页替客人按播放：这时 ♪ 会把页面带到底部播放器，客人直接点它就能听。
 * 对外接口和旧版一样：window.InvitationSoundtrack = { available, setPlaying, toggle, open }
 */
(function () {
  'use strict';
  var cfg = window.INVITE || {}, track = cfg.musicTrack || {};
  var vid = track.youtubeId || '';
  var root = document.documentElement;
  var btn = document.querySelector('.js-music');
  var wrap = document.querySelector('.js-open-music-wrap'), sw = document.querySelector('.js-open-music');
  var footer = document.querySelector('.footer');
  var available = cfg.music !== false && !!vid && !!footer;

  var player = null, ready = false, failed = false;
  var playing = false, wantPlay = false, blocked = false, fadeIn = false;
  var checkTimer = null, fadeTimer = null, failTimer = null, box = null;
  var VOLUME = 80;

  function render() {
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(playing || (wantPlay && !blocked)));
    btn.setAttribute('title', 'Life Is Beautiful - The Afters');
  }

  /* ---- 页面底部的「MUSIC」播放器（取代原来的🔗链接） ---- */
  function buildBox() {
    box = document.createElement('section');
    box.className = 'soundtrack';
    box.id = 'soundtrack';
    box.setAttribute('aria-label', 'Music');
    box.innerHTML =
      '<p class="soundtrack__over">MUSIC</p>' +
      '<p class="soundtrack__title">Life Is Beautiful</p>' +
      '<p class="soundtrack__artist">The Afters</p>' +
      '<div class="soundtrack__frame"><div id="soundtrack-player"></div></div>' +
      '<p class="soundtrack__note">' +
        '<span class="t-ja">音楽が流れないときは上の再生ボタンを押してください</span>' +
        '<span class="t-zh">如果音乐没有自动播放，请点上面的播放键</span>' +
      '</p>' +
      '<p class="soundtrack__fallback" hidden>' +
        '<a href="https://www.youtube.com/watch?v=' + encodeURIComponent(vid) + '" target="_blank" rel="noopener noreferrer">' +
        '<span class="t-ja">YouTubeで聴く</span><span class="t-zh">在 YouTube 收听</span></a>' +
      '</p>';
    var langs = footer.querySelector('.footer-languages');
    footer.insertBefore(box, langs || null);
  }

  /* YouTube 打不开（例如在中国大陆、网络被挡）时：藏起 ♪ 和勾选框，底部只留一个文字链接 */
  function fail() {
    if (ready) return;
    failed = true;
    root.classList.add('no-music');
    if (wrap) wrap.hidden = true;
    if (box) {
      box.querySelector('.soundtrack__frame').hidden = true;
      box.querySelector('.soundtrack__note').hidden = true;
      box.querySelector('.soundtrack__fallback').hidden = false;
    }
  }
  function recover() {
    failed = false;
    root.classList.remove('no-music');
    if (wrap) wrap.hidden = false;
    if (box) {
      box.querySelector('.soundtrack__frame').hidden = false;
      box.querySelector('.soundtrack__note').hidden = false;
      box.querySelector('.soundtrack__fallback').hidden = true;
    }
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
          if (wantPlay) startPlay();
        },
        onStateChange: onState,
        onError: function () { if (!ready) { clearTimeout(failTimer); fail(); } }
      }
    });
  }

  function onState(e) {
    var S = window.YT.PlayerState;
    if (e.data === S.PLAYING) {
      playing = true; blocked = false; wantPlay = true;
      clearTimeout(checkTimer);
      if (fadeIn) startFade(); else safeVolume(VOLUME);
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

  function startPlay() {
    blocked = false;
    fadeIn = true;
    safeVolume(0);
    try { player.playVideo(); } catch (e) {}
    // 3.5 秒后还没开始播：多半是浏览器不允许网页代按播放
    clearTimeout(checkTimer);
    checkTimer = setTimeout(function () { checkStarted(0); }, 3500);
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
  }

  function goToPlayer() {
    if (!box) return;
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    box.classList.remove('is-hint');
    void box.offsetWidth;
    box.classList.add('is-hint');
    setTimeout(function () { box.classList.remove('is-hint'); }, 2600);
  }

  function setPlaying(on) {
    if (!available || failed) return;
    if (!on) {
      wantPlay = false; fadeIn = false;
      clearTimeout(checkTimer);
      if (player && ready) { try { player.pauseVideo(); } catch (e) {} }
      render();
      return;
    }
    if (blocked) { goToPlayer(); return; }
    wantPlay = true;
    if (ready) startPlay(); else render();
  }
  function toggle() { setPlaying(!(playing || (wantPlay && !blocked))); }

  if (available) {
    buildBox();
    if (wrap) wrap.hidden = false;
    if (sw) sw.checked = true;          // 默认「伴随音乐打开」，客人可以取消勾选
    loadApi();
    // 客人切走 LINE / 锁屏时停下来，回来不自动响
    document.addEventListener('visibilitychange', function () { if (document.hidden && (playing || wantPlay)) setPlaying(false); });
    window.addEventListener('pagehide', function () { setPlaying(false); });
  } else if (wrap) {
    wrap.hidden = true;
  }

  function status() {
    var s = null, t = null;
    try { s = player.getPlayerState(); t = Math.round(player.getCurrentTime()); } catch (e) {}
    return { ready: ready, failed: failed, playing: playing, wantPlay: wantPlay, blocked: blocked, ytState: s, time: t };
  }
  window.InvitationSoundtrack = { available: available, setPlaying: setPlaying, toggle: toggle, open: goToPlayer, status: status };
  render();
})();
