/* 婚礼请柬（日本版）页面逻辑。内容改 config.js，这里一般不用动。 */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var params = new URLSearchParams(location.search);
  var root = document.documentElement;
  root.classList.add('js');

  /* ---------- 配置 ---------- */
  var cfg = window.INVITE || {};
  if (params.get('sample') === '1' && window.INVITE_SAMPLE) {
    cfg = Object.assign({}, cfg, { event: window.INVITE_SAMPLE.event });
  }
  var ev = cfg.event || {};
  var venue = ev.venue || {};
  var couple = cfg.couple || {};
  var rsvpCfg = cfg.rsvp || {};
  var isDemo = !rsvpCfg.type || cfg.preview === true || params.get('preview') === '1';
  if (isDemo) rsvpCfg = {};

  /* ---------- 语言 ---------- */
  var lang = 'ja';
  try {
    var saved = localStorage.getItem('invite_lang');
    var q = params.get('lang');
    if (q === 'ja' || q === 'zh') lang = q;
    else if (saved === 'ja' || saved === 'zh') lang = saved;
    else if (/^zh/i.test(navigator.language || '')) lang = 'zh';
  } catch (e) { /* localStorage 不可用时保持日语 */ }

  function t(ja, zh) { return lang === 'zh' ? zh : ja; }

  function setLang(next) {
    lang = next;
    root.setAttribute('data-lang', lang);
    root.setAttribute('lang', lang === 'zh' ? 'zh-Hans' : 'ja');
    try { localStorage.setItem('invite_lang', lang); } catch (e) {}
    $$('.js-lang').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-set-lang') === lang));
    });
    $$('[data-ph-ja]').forEach(function (el) {
      el.placeholder = el.getAttribute(lang === 'zh' ? 'data-ph-zh' : 'data-ph-ja');
    });
    renderDynamic();
    renderCompanionTexts();
    renderAnswered();
    if (!confirmEl.hidden) renderConfirm(lastData);
  }

  /* ---------- 日期工具（一律按日本时间） ---------- */
  var WD_JA = ['日', '月', '火', '水', '木', '金', '土'];
  var WD_ZH = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  var WD_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function parseYmd(s) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s || '');
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    return { y: y, m: mo, d: d, wd: new Date(Date.UTC(y, mo - 1, d)).getUTCDay() };
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function jst(ymd, hm) {
    var p = parseYmd(ymd); if (!p) return null;
    var tm = /^(\d{1,2}):(\d{2})$/.exec(hm || '') ? hm : '00:00';
    var h = tm.split(':');
    return new Date(Date.UTC(p.y, p.m - 1, p.d, +h[0] - 9, +h[1]));
  }
  function longDate(s) {
    var p = parseYmd(s);
    if (!p) return t('◯◯◯◯年◯月◯日（◯）', '◯◯◯◯年◯月◯日（星期◯）');
    return t(p.y + '年' + p.m + '月' + p.d + '日（' + WD_JA[p.wd] + '）',
             p.y + '年' + p.m + '月' + p.d + '日（' + WD_ZH[p.wd] + '）');
  }
  var firstTime = ev.ceremonyTime || ev.partyTime || ev.receptionTime || '';
  var startAt = jst(ev.date, firstTime);

  /* ---------- 付箋：专属链接里用 ?f=kcust 指定（k亲属 c观礼 u接待 s致辞 t祝酒） ---------- */
  var fusenFlags = (params.get('f') || '').toLowerCase().replace(/[^kcust]/g, '');
  var showCeremony = ev.ceremonyForAll !== false || /[kc]/.test(fusenFlags);
  function jaTime(hm) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(hm || '');
    if (!m) return t('午前◯時◯分', '◯点◯分');
    var h = +m[1], ap = h < 12 ? t('午前', '上午') : t('午後', '下午'), h12 = h % 12 === 0 ? 12 : h % 12;
    return ap + h12 + t('時', '点') + (m[2] === '00' && lang === 'zh' ? '' : m[2] + '分');
  }
  function renderFusen() {
    var box = $('.js-fusen'); if (!box) return;
    var f = ev.fusen || {}, notes = [];
    var start = t('挙式開始　', '仪式开始　') + jaTime(ev.ceremonyTime);
    if (/k/.test(fusenFlags)) notes.push(t(
      '誠に恐縮でございますが\n結婚式にもご列席いただきたく\n当日 ' + (f.kinPlace || '親族控室') + 'に\n' + jaTime(f.kinTime) + '迄に お越しくださいますよう\nお願い申し上げます\n\n' + start,
      '想请您也一起参加结婚仪式，\n当天请在 ' + jaTime(f.kinTime) + ' 之前到 ' + (f.kinPlace || '亲属休息室') + '。\n\n' + start));
    else if (/c/.test(fusenFlags)) notes.push(t(
      '誠に恐縮でございますが\n結婚式にもご列席いただきたく\n当日 ' + (f.ceremonyPlace || 'チャペル前') + 'に\n' + jaTime(f.ceremonyTime) + '迄に お越しくださいますよう\nお願い申し上げます\n\n' + start,
      '想请您也一起参加结婚仪式，\n当天请在 ' + jaTime(f.ceremonyTime) + ' 之前到 ' + (f.ceremonyPlace || '教堂前') + '。\n\n' + start));
    if (/u/.test(fusenFlags)) notes.push(t(
      '誠に恐れ入りますが\n受付係をお願いいたしたく\n当日 ' + jaTime(f.uketsukeTime) + '迄に\nお越しくださいますよう\nお願い申し上げます',
      '想麻烦您当天帮忙做接待（受付），\n请在 ' + jaTime(f.uketsukeTime) + ' 之前到场，拜托了。'));
    if (/s/.test(fusenFlags)) notes.push(t(
      '誠に恐れいりますが\n当日 一言 お言葉を賜りますよう\nお願い申し上げます',
      '想请您当天为我们说几句话，拜托了。'));
    if (/t/.test(fusenFlags)) notes.push(t(
      '誠に恐れいりますが\n当日 乾杯のご発声を賜りたく\nお願い申し上げます',
      '想请您当天为我们领祝酒，拜托了。'));
    box.innerHTML = ''; box.hidden = !notes.length;
    notes.forEach(function (n, i) {
      var d = document.createElement('div'); d.className = 'fusen__note';
      if (i === 0) { var h = document.createElement('p'); h.className = 'fusen__title'; h.textContent = t('追伸', '另外'); d.appendChild(h); }
      var b = document.createElement('p'); b.className = 'fusen__text'; b.textContent = n; d.appendChild(b);
      box.appendChild(d);
    });
  }

  /* ---------- 把配置填进页面 ---------- */
  function text(sel, value) { $$(sel).forEach(function (el) { el.textContent = value; }); }
  function show(el, on) { if (el) el.hidden = !on; }
  /* 客人在中国大陆吗：看手机时区（和音乐那边同一个判断）；网址加 ?cn=1 / ?cn=0 可以强制，方便测试 */
  function inMainland() {
    if (/[?&]cn=1\b/.test(location.search)) return true;
    if (/[?&]cn=0\b/.test(location.search)) return false;
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    return /^Asia\/(Shanghai|Chongqing|Chungking|Harbin|Urumqi|Kashgar)$/.test(tz);
  }

  function renderDynamic() {
    var g = couple.groom || {}, b = couple.bride || {};
    var groomName = t(g.kanji, g.zh) || '';
    var brideName = t(b.kanji, b.zh) || '';
    text('.js-groom-first, .js-groom-kanji', groomName);
    text('.js-bride-first, .js-bride-kanji', brideName);
    // Page title and share title use the same exact name spellings as the visible page.
    var pageTitle = groomName + '\u30fb' + brideName + t(' \u7d50\u5a5a\u5f0f\u306e\u3054\u6848\u5185', ' \u5a5a\u793c\u8bf7\u67ec');
    document.title = pageTitle;
    var shareTitle = document.querySelector('meta[property="og:title"]');
    if (shareTitle) shareTitle.setAttribute('content', pageTitle);
    $$('.js-groom-kana').forEach(function (el) { el.textContent = g.kana || ''; el.hidden = !g.kana || lang === 'zh'; });
    $$('.js-bride-kana').forEach(function (el) { el.textContent = b.kana || ''; el.hidden = !b.kana || lang === 'zh'; });

    [['.js-groom-intro', g], ['.js-bride-intro', b]].forEach(function (x) {
      var v = t(x[1].intro, x[1].introZh || x[1].intro) || '';
      $$(x[0]).forEach(function (el) { el.textContent = v; el.hidden = !v; });
    });

    // 首屏日期
    var p = parseYmd(ev.date);
    text('.js-hero-date', p ? p.y + '.' + pad(p.m) + '.' + pad(p.d) + ' ' + WD_EN[p.wd] : '◯◯◯◯.◯◯.◯◯');
    text('.js-hero-place', t(venue.name, venue.nameEn || 'CONRAD TOKYO') || '');
    $$('.js-hero-place').forEach(function (el) { el.hidden = !venue.name; });

    // 落款年月
    var lm = /^(\d{4})-(\d{1,2})$/.exec(ev.letterDate || '');
    $$('.js-letter-date').forEach(function (el) {
      el.hidden = !lm;
      if (lm) el.textContent = t(lm[1] + '年' + (+lm[2]) + '月吉日', lm[1] + '年' + (+lm[2]) + '月');
    });

    // 季节问候
    $$('.js-season').forEach(function (el) { el.textContent = ev.seasonGreeting || ''; el.hidden = !ev.seasonGreeting; });

    // 时间
    text('.js-info-date', longDate(ev.date));
    renderFusen();
    var rows = [
      [t('受付', '签到'), ev.receptionTime],
      [t('挙式', '仪式'), showCeremony ? ev.ceremonyTime : '', t(ev.ceremonyPlace, ev.ceremonyPlace === '1階 チャペル' ? '1层 教堂' : ev.ceremonyPlace)],
      [t('披露宴', '婚宴'), ev.partyTime, t(ev.partyPlace, ev.partyPlace === '1階 浜離宮' ? '1层 浜离宫厅' : ev.partyPlace)],
    ];
    if (rows.some(function (r) { return r[1]; }) && ev.endTime) rows.push([t('お開き（予定）', '预计结束'), ev.endTime]);
    var anyTime = rows.some(function (r) { return r[1]; });
    var dl = $('.js-info-times');
    if (dl) {
      dl.innerHTML = '';
      rows.forEach(function (r) {
        if (anyTime && !r[1]) return;
        var dt = document.createElement('dt'); dt.textContent = r[0];
        if (r[2]) { var pl = document.createElement('span'); pl.className = 'info__times-place'; pl.textContent = r[2]; dt.appendChild(pl); }
        var dd = document.createElement('dd'); dd.textContent = r[1] || '◯◯:◯◯';
        dl.appendChild(dt); dl.appendChild(dd);
      });
    }

    // 会场
    text('.js-venue-name', t(venue.name, venue.nameZh || venue.nameEn || venue.name) || '');
    var addr = [venue.zip ? '〒' + venue.zip : '', venue.address || ''].filter(Boolean).join(' ');
    $$('.js-venue-addr').forEach(function (el) { el.textContent = addr; el.hidden = !addr; });
    $$('.js-venue-tel').forEach(function (el) {
      el.hidden = !venue.tel; el.innerHTML = '';
      if (venue.tel) {
        el.appendChild(document.createTextNode('TEL '));
        var a = document.createElement('a'); a.href = 'tel:' + venue.tel.replace(/[^\d+]/g, ''); a.textContent = venue.tel;
        el.appendChild(a);
      }
    });
    $$('.js-venue-access').forEach(function (el) { el.textContent = t(venue.access, venue.accessZh || venue.access) || ''; el.hidden = !venue.access; });

    var mapQ = venue.mapQuery || [venue.name, venue.address].filter(Boolean).join(' ');
    var mapBox = $('.js-map'), mapLink = $('.js-map-link'), urlLink = $('.js-venue-url');
    // 中国大陆打不开谷歌地图（只会是一块空白）：那边的客人只看地址和下面的官方步行指引图
    var gmap = !!mapQ && !inMainland();
    show(mapBox, gmap); show(mapLink, gmap); show(urlLink, !!venue.url);
    if (gmap) {
      var src = 'https://www.google.com/maps?q=' + encodeURIComponent(mapQ) + '&output=embed&hl=' + (lang === 'zh' ? 'zh-CN' : 'ja');
      var frame = $('iframe', mapBox);
      if (!frame) {
        frame = document.createElement('iframe');
        frame.loading = 'lazy'; frame.title = 'Google Maps';
        frame.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
        mapBox.appendChild(frame);
      }
      if (frame.getAttribute('src') !== src) frame.setAttribute('src', src);
      mapLink.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(mapQ);
    }
    if (venue.url) urlLink.href = venue.url;

    // 会场官方的步行指引图
    var accBox = $('.js-access'), accPdf = $('.js-access-pdf');
    if (accBox) {
      show(accBox, !!venue.accessMapImg);
      if (venue.accessMapImg) {
        $('.js-access-img').src = venue.accessMapImg;
        $('.js-access-link').href = venue.accessMapPdf || venue.accessMapImg;
      }
      show(accPdf, !!venue.accessMapPdf);
      if (venue.accessMapPdf) accPdf.href = venue.accessMapPdf;
    }

    // 会费 / 礼金
    var giftBox = $('.js-gift');
    if (giftBox) {
      var gs = ev.giftStyle, gTitle = '', gText = '';
      if (gs === 'kaihi') {
        gTitle = t('会費', '会费');
        gText = t('当日は会費制とさせていただきます\n会費 お一人様 ' + (ev.feeAmount || '◯◯円') + '\nご祝儀などのお気遣いは\nなさいませんようお願い申し上げます',
                  '当天采用会费制，每位 ' + (ev.feeAmount || '◯◯日元') + '。\n请不必另外准备礼金。');
      } else if (gs === 'jitai') {
        gTitle = t('ご祝儀について', '关于礼金');
        gText = t('誠に勝手ながら\nご祝儀などのお気遣いは\nなさいませんようお願い申し上げます', '心意已领，请不必准备礼金。');
      }
      giftBox.hidden = !gText;
      text('.js-gift-title', gTitle); text('.js-gift-text', gText);
    }

    // 补充说明
    var notes = ev.notes || [], ul = $('.js-notes');
    if (ul) {
      ul.innerHTML = ''; ul.hidden = !notes.length;
      notes.forEach(function (n) { var li = document.createElement('li'); li.textContent = t(n.ja, n.zh || n.ja); ul.appendChild(li); });
    }

    // 回执截止
    var dp = parseYmd(ev.rsvpDeadline);
    text('.js-deadline-ja', dp ? dp.y + '年' + dp.m + '月' + dp.d + '日（' + WD_JA[dp.wd] + '）' : '');
    text('.js-deadline-zh', dp ? dp.y + '年' + dp.m + '月' + dp.d + '日（' + WD_ZH[dp.wd] + '）' : '');

    renderCalendar();
  }

  /* ---------- 加到日历 ---------- */
  function renderCalendar() {
    var box = $('.js-cal-actions');
    show(box, !!startAt);
    if (!startAt) return;
    var endAt = jst(ev.date, ev.endTime);
    if (!ev.endTime || !endAt || endAt <= startAt) endAt = new Date(startAt.getTime() + 3 * 3600 * 1000);
    var fmt = function (d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); };
    var g = couple.groom || {}, b = couple.bride || {};
    var title = t((g.kanji || '') + '・' + (b.kanji || '') + ' 結婚式', (g.zh || '') + ' & ' + (b.zh || '') + ' 婚礼');
    var where = [venue.name, venue.address].filter(Boolean).join(' ');
    show($('.js-cal-google'), !inMainland()); // 谷歌日历在中国大陆打不开，那边只留「添加至手机日历」
    $('.js-cal-google').href = 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
      '&text=' + encodeURIComponent(title) +
      '&dates=' + fmt(startAt) + '/' + fmt(endAt) +
      '&location=' + encodeURIComponent(where);
    var esc = function (s) { return String(s).replace(/([,;\\])/g, '\\$1'); };
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//wedding-invitation//JP', 'BEGIN:VEVENT',
      'UID:wedding-' + fmt(startAt) + '@invitation', 'DTSTAMP:' + fmt(new Date()),
      'DTSTART:' + fmt(startAt), 'DTEND:' + fmt(endAt),
      'SUMMARY:' + esc(title), 'LOCATION:' + esc(where), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    $('.js-cal-ics').href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
  }

  /* ---------- Calendar-day countdown, always Asia/Tokyo ---------- */
  (function () {
    var sec = $('.js-countdown'), date = parseYmd(ev.date);
    if (!sec || !date) return;
    sec.hidden = false;
    var targetDay = Date.UTC(date.y, date.m - 1, date.d);
    function tick() {
      var now = new Date(Date.now() + 9 * 3600000);
      var today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
      var days = Math.round((targetDay - today) / 86400000);
      $('.countdown__grid',sec).hidden = days <= 0;
      var done = $('.js-cd-done',sec);
      done.hidden = days > 0;
      $('.js-cd-d',sec).textContent = Math.max(0,days);
      done.querySelector('.t-ja').textContent = days === 0 ? 'いよいよ当日です' : '温かな祝福をありがとうございました';
      done.querySelector('.t-zh').textContent = days === 0 ? '今日相聚' : '感谢您的温暖祝福';
    }
    tick(); setInterval(tick,60000);
    document.addEventListener('visibilitychange',function(){if(!document.hidden)tick();});
  })();

  /* ---------- 滚动出现 ---------- */
  (function () {
    var items = $$('.js-reveal');
    if (!('IntersectionObserver' in window)) { items.forEach(function (el) { el.classList.add('is-visible'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
    items.forEach(function (el) { io.observe(el); });
  })();

  /* ---------- 回执表单 ---------- */
  var form = $('.js-form'), confirmEl = $('.js-confirm'), doneEl = $('.js-done');
  var companionsBox = $('.js-companions'), addBtn = $('.js-add-companion');
  var MAX_COMPANIONS = 5;
  var lastData = null;
  var TYPES = [
    { v: 'adult', ja: '大人', zh: '成人' },
    { v: 'child', ja: 'お子様', zh: '儿童' },
    { v: 'infant', ja: '乳幼児', zh: '婴幼儿' },
  ];
  function typeLabel(v) { var x = TYPES.filter(function (o) { return o.v === v; })[0]; return x ? t(x.ja, x.zh) : ''; }

  function addCompanion() {
    if ($$('.companions__row', companionsBox).length >= MAX_COMPANIONS) return;
    var row = document.createElement('div'); row.className = 'companions__row';
    var name = document.createElement('input');
    name.type = 'text'; name.className = 'form__input companions__name'; name.name = 'companion_name';
    var sel = document.createElement('select'); sel.className = 'form__input companions__type'; sel.name = 'companion_type';
    TYPES.forEach(function (o) { var op = document.createElement('option'); op.value = o.v; sel.appendChild(op); });
    var del = document.createElement('button'); del.type = 'button'; del.className = 'companions__remove';
    del.addEventListener('click', function () { row.remove(); renderCompanionTexts(); });
    row.appendChild(name); row.appendChild(sel); row.appendChild(del);
    companionsBox.appendChild(row);
    renderCompanionTexts();
    name.focus();
  }
  function renderCompanionTexts() {
    if (!companionsBox) return;
    var rows = $$('.companions__row', companionsBox);
    rows.forEach(function (row) {
      $('.companions__name', row).placeholder = t('ご同伴者様のお名前', '同行宾客姓名');
      $('.companions__name', row).maxLength = 80;
      $('.companions__name', row).setAttribute('aria-label', t('ご同伴者様のお名前', '同行宾客姓名'));
      $('.companions__type', row).setAttribute('aria-label', t('区分', '类别'));
      $$('option', row).forEach(function (op, i) { op.textContent = t(TYPES[i].ja, TYPES[i].zh); });
      $('.companions__remove', row).textContent = t('削除', '删除');
    });
    if (addBtn) addBtn.hidden = rows.length >= MAX_COMPANIONS;
    text('.js-party-size', String(1 + rows.length));
  }

  function attendance() { var c = $('input[name="attendance"]:checked', form); return c ? c.value : ''; }
  function syncAttendance() {
    var a = attendance();
    show($('.js-attend-only'), a === 'attend');
    show($('.js-absent-only'), a === 'absent');
    syncAllergy();
  }

  function syncAllergy() {
    var present = attendance() === 'attend';
    var selected = $('input[name="allergy_status"]:checked',form);
    var yes = present && selected && selected.value === 'yes';
    show($('.js-allergy-detail'),yes);
    $$('input[name="allergy_status"]',form).forEach(function(el){el.required=present;el.disabled=!present;});
    form.elements.allergy.required=!!yes;
    form.elements.allergy.disabled=!yes;
    if(!yes) setError('allergy_detail',false);
    if(!present) setError('allergy_status',false);
  }

  function collect() {
    var fd = new FormData(form);
    var val = function (k) { return String(fd.get(k) || '').trim(); };
    var attend = val('attendance') === 'attend';
    var companions = attend ? $$('.companions__row', companionsBox).map(function (row) {
      return { name: $('.companions__name', row).value.trim(), type: $('.companions__type', row).value };
    }).filter(function (c) { return c.name; }) : [];
    return {
      attendance: val('attendance'), side: val('side'),
      last_name: val('last_name'), first_name: val('first_name'),
      last_kana: val('last_kana'), first_kana: val('first_kana'),
      email: val('email'),
      companions: companions,
      allergyStatus: attend ? val('allergy_status') : '',
      allergyDetail: attend && val('allergy_status') === 'yes' ? val('allergy') : '',
      message: val('message'),
      lang: lang,
      website: val('website'),
    };
  }

  function setError(key, on) {
    var el = $('.js-err[data-for="' + key + '"]', form);
    if (el) {
      el.hidden = !on;
      var group = el.closest('.form__group') || el.parentElement;
      if(group) $$('input,textarea,select',group).forEach(function(input){ input.setAttribute('aria-invalid',String(on)); });
    }
  }
  function validate(d) {
    var bad = [];
    var check = function (key, ok, focusSel) { setError(key, !ok); if (!ok) bad.push(focusSel); };
    check('attendance', !!d.attendance, 'input[name="attendance"]');
    check('side', !!d.side, 'input[name="side"]');
    check('name', !!(d.last_name && d.first_name), d.last_name ? 'input[name="first_name"]' : 'input[name="last_name"]');
    check('email', !d.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email), 'input[name="email"]');
    if (d.attendance === 'attend') {
      check('companions', $$('.companions__name', companionsBox).every(function(el){return !!el.value.trim();}), '.companions__name');
      check('allergy_status', d.allergyStatus === 'none' || d.allergyStatus === 'yes', 'input[name="allergy_status"]');
      check('allergy_detail', d.allergyStatus !== 'yes' || !!d.allergyDetail, 'textarea[name="allergy"]');
    } else { ['companions','allergy_status','allergy_detail'].forEach(function(k){setError(k,false);}); }

    if (bad.length) {
      var first = $(bad[0], form);
      if (first) { first.focus({ preventScroll: true }); (first.closest('.form__group') || first).scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      return false;
    }
    return true;
  }

  function renderConfirm(d) {
    if (!d) return;
    var list = $('.js-confirm-list'); list.innerHTML = '';
    var none = t('（なし）', '（无）');
    var rows = [
      [t('ご出欠', '是否出席'), d.attendance === 'attend' ? t('ご出席', '出席') : t('ご欠席', '缺席')],
      [t('ご招待の区分', '宾客关系'), d.side === 'groom' ? t('新郎ゲスト', '新郎方') : t('新婦ゲスト', '新娘方')],
      [t('お名前', '姓名'), d.last_name + ' ' + d.first_name],
    ];
    if (d.last_kana || d.first_kana) rows.push([t('ふりがな', '读音'), (d.last_kana + ' ' + d.first_kana).trim()]);
    if (d.email) rows.push([t('メールアドレス', '邮箱'), d.email]);
    if (d.attendance === 'attend') {
      rows.push([t('ご出席人数', '出席人数'), (1 + d.companions.length) + t('名（ご本人様を含む）','位（含本人）')]);
      rows.push([t('ご同伴者様', '同行宾客'), d.companions.length
        ? d.companions.map(function (c) { return c.name + '（' + typeLabel(c.type) + '）'; }).join('\n') : none]);
      rows.push([t('食物アレルギー', '食物过敏'), d.allergyStatus === 'yes' ? t('あり','有') + '\n' + d.allergyDetail : t('なし（ご本人様・ご同伴者様を確認済み）','无（已确认本人及同行宾客）')]);
    }
    rows.push([t('お祝いのメッセージ', '祝福留言'), d.message || none]);
    rows.forEach(function (r) {
      var dt = document.createElement('dt'); dt.textContent = r[0];
      var dd = document.createElement('dd'); dd.textContent = r[1];
      list.appendChild(dt); list.appendChild(dd);
    });
  }

  /* 回执画面（点按钮才打开）。三步：1 填写 → 2 确认 → 3 完成 */
  var sheet = $('.js-sheet'), sheetBody = $('.js-sheet-body'), dock = $('.js-dock');
  var sheetOpener = null;

  function goto(el) {
    [form, confirmEl, doneEl].forEach(function (x) { x.hidden = x !== el; });
    if (sheet) sheet.setAttribute('data-step', el === form ? '1' : el === confirmEl ? '2' : '3');
    if (sheet) sheet.scrollTop = 0;
    if (el !== form) el.focus({ preventScroll: true });
  }
  function setBackgroundInert(on) {
    $$('main,.footer,.lang,.js-dock,.js-music').forEach(function(el){el.inert=on;});
  }
  function openSheet(opener) {
    if (!sheet) return;
    sheetOpener = opener || null;
    goto(form);
    sheet.hidden = false;
    root.classList.add('is-sheet');
    sheet.scrollTop = 0;
    var first=$('input[name="attendance"]',form);if(first)first.focus({preventScroll:true});
    setBackgroundInert(true);
  }
  function closeSheet() {
    if (!sheet || sheet.hidden) return;
    sheet.hidden = true;
    root.classList.remove('is-sheet');
    setBackgroundInert(false);
    if (sheetOpener && sheetOpener.focus) sheetOpener.focus({ preventScroll: true });
  }

  /* 记住这台设备已经回答过，页面上显示「已回答」 */
  function readAnswered() {
    if(isDemo) return null;
    try { return JSON.parse(localStorage.getItem('invite_rsvp_answered') || 'null'); } catch (e) { return null; }
  }
  function renderAnswered() {
    var a = readAnswered();
    root.classList.toggle('is-answered', !!a);
    var box = $('.js-rsvp-status');
    if (!box) return;
    box.hidden = !a;
    if (a) {
      text('.js-rsvp-status-text', a.attendance === 'attend'
        ? t('「ご出席」でご回答いただいております\nありがとうございます', '您已回复「出席」，谢谢。')
        : t('「ご欠席」でご回答いただいております\nありがとうございます', '您已回复「缺席」，谢谢。'));
    }
  }

  /* 回执走两条路（双保险）：① 存进名单页的数据库 ② 发邮件到新人指定的邮箱。
     任何一条成功，客人就看到「已收到」；两条都失败才提示重试。 */
  var notifyCfg = isDemo ? {} : (cfg.notify || {});

  function saveToList(body) {
    if (rsvpCfg.type === 'supabase') {
      return fetch(rsvpCfg.url.replace(/\/$/, '') + '/rest/v1/wedding_rsvp', {
        method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'application/json', apikey: rsvpCfg.key, Authorization: 'Bearer ' + rsvpCfg.key, Prefer: 'return=minimal' },
        body: JSON.stringify(body),
      }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); });
    }
    if (rsvpCfg.type === 'gas') {
      return fetch(rsvpCfg.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (j) { if (!j || j.ok !== true) throw new Error('rejected'); });
    }
    // Local preview: do not send or persist guest data.
    return new Promise(function(resolve){setTimeout(resolve,250);});
  }

  function mailEnabled() { return notifyCfg.type === 'formsubmit' && !!notifyCfg.id; }

  function sendMail(body, savedOk) {
    if (!mailEnabled()) return Promise.reject(new Error('mail off'));
    var TYPE = { adult: '大人', child: '儿童', infant: '婴幼儿' };
    var attend = body.attendance === 'attend';
    var name = body.last_name + ' ' + body.first_name;
    var now = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Tokyo', hour12: false });
    var mail = {
      _subject: '【婚礼回执】' + name + '：' + (attend ? '出席（共' + body.party_size + '人）' : '缺席') + (savedOk ? '' : '（名单页未存上）'),
      _template: 'table',
      _captcha: 'false',
      '出席': attend ? '出席' : '缺席',
      '哪一方': body.side === 'groom' ? '新郎方' : '新娘方',
      '姓名': name,
      '读音': ((body.last_kana || '') + ' ' + (body.first_kana || '')).trim() || '（未填）',
      '出席人数': String(body.party_size),
      '同行的人': (body.companions || []).map(function (c) { return c.name + '（' + (TYPE[c.type] || '') + '）'; }).join('、') || '（无）',
      '食物过敏': body.allergy || '（无）',
      '留言': body.message || '（无）',
      '提交时间（日本）': now,
      '名单页': savedOk ? '已同时保存到名单页' : '【注意】这一条没有存进名单页，请以这封邮件为准',
    };
    if (body.email) mail.email = body.email;          // 客人留了邮箱：新人可以直接回复这封邮件
    if (notifyCfg.cc) mail._cc = notifyCfg.cc;
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 9000);
    return fetch('https://formsubmit.co/ajax/' + encodeURIComponent(notifyCfg.id), {
      method: 'POST', keepalive: true, signal: ctrl ? ctrl.signal : undefined,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(mail),
    }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) { if (!j || String(j.success) !== 'true') throw new Error('mail rejected'); })
      .then(function () { clearTimeout(timer); }, function (e) { clearTimeout(timer); throw e; });
  }

  function allergySummary(d) {
    if(d.attendance !== 'attend') return '';
    var value = d.allergyStatus === 'yes' ? '食物アレルギー / 食物过敏：あり / 有\n' + d.allergyDetail : '食物アレルギー / 食物过敏：なし / 无（全員確認済み / 已确认全体出席者）';
    return value;
  }
  function send(d) {
    var body = {
      attendance: d.attendance, side: d.side,
      last_name: d.last_name, first_name: d.first_name,
      last_kana: d.last_kana, first_kana: d.first_kana,
      email: d.email, companions: d.companions,
      party_size: d.attendance === 'attend' ? 1 + d.companions.length : 0,
      allergy: allergySummary(d), message: d.message, lang: d.lang,
    };
    if (d.website) return Promise.resolve();            // 机器人填了隐藏栏：假装成功，不保存
    var savedOk = false;
    return saveToList(body).then(function () { savedOk = true; }, function () { savedOk = false; })
      .then(function () {
        if (!mailEnabled()) { if (!savedOk) throw new Error('save failed'); return; }
        return sendMail(body, savedOk).then(null, function () {
          if (!savedOk) throw new Error('both channels failed');   // 两条路都没通：让客人重试
        });
      });
  }

  if (form) {
    $$('input[name="attendance"]', form).forEach(function (r) { r.addEventListener('change', function () { syncAttendance(); setError('attendance', false); }); });
    $$('input[name="side"]', form).forEach(function (r) { r.addEventListener('change', function () { setError('side', false); }); });
    ['last_name', 'first_name'].forEach(function (n) { form.elements[n].addEventListener('input', function () { setError('name', false); }); });
    form.elements.email.addEventListener('input', function () { setError('email', false); });
    addBtn.addEventListener('click', addCompanion);
    $$('input[name="allergy_status"]',form).forEach(function(r){r.addEventListener('change',function(){syncAllergy();setError('allergy_status',false);});});
    form.elements.allergy.addEventListener('input',function(){setError('allergy_detail',false);});
    companionsBox.addEventListener('input',function(){setError('companions',false);});

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = collect();
      if (!validate(d)) return;
      lastData = d;
      renderConfirm(d);
      show($('.js-send-error'), false);
      goto(confirmEl);
    });
    $('.js-edit').addEventListener('click', function () { goto(form); });
    $('.js-send').addEventListener('click', function () {
      var btn = this;
      if (btn.disabled || !lastData) return;
      btn.disabled = true; btn.classList.add('is-loading');
      show($('.js-send-error'), false);
      send(lastData).then(function () {
        show($('.js-done-attend'), lastData.attendance === 'attend');
        show($('.js-done-absent'), lastData.attendance !== 'attend');
        if (!isDemo) try { localStorage.setItem('invite_rsvp_answered', JSON.stringify({ attendance: lastData.attendance, at: new Date().toISOString() })); } catch (e) {}
        renderAnswered();
        if (isDemo) {
          $$('.done__title .t-ja').forEach(function(el){el.textContent='プレビュー完了（未送信）';});
          $$('.done__title .t-zh').forEach(function(el){el.textContent='预览完成 · 未提交';});
          $$('.done__text .t-ja').forEach(function(el){el.textContent='入力内容は送信・保存されていません。';});
          $$('.done__text .t-zh').forEach(function(el){el.textContent='填写内容未发送，也未保存。';});
          $('.done__note').hidden=true;
        }
        goto(doneEl);
      }).catch(function () {
        show($('.js-send-error'), true);
      }).then(function () { btn.disabled = false; btn.classList.remove('is-loading'); });
    });
    $('.js-again').addEventListener('click', function () { goto(form); });

    $$('.js-open-rsvp').forEach(function (b) { b.addEventListener('click', function () { openSheet(b); }); });
    $$('.js-sheet-close').forEach(function (b) { b.addEventListener('click', closeSheet); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeSheet();
      if (e.key === 'Tab' && !sheet.hidden) {
        var focusable=$$('button,input,textarea,select,a[href]',sheet).filter(function(el){return !el.disabled&&el.getClientRects().length;});
        var first=focusable[0],last=focusable[focusable.length-1];
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
      }
    });
  }

  /* ---------- 专属链接：?sei=山田&mei=太郎&side=bride ---------- */
  (function () {
    var sei = (params.get('sei') || '').trim().slice(0, 20), mei = (params.get('mei') || '').trim().slice(0, 20);
    var side = { groom: 'groom', g: 'groom', bride: 'bride', b: 'bride' }[params.get('side') || ''];
    var full = [sei, mei].filter(Boolean).join(' ');
    if (full) {
      text('.js-guest-name', full);
      $$('.js-guest-line').forEach(function (el) { el.hidden = false; });
      if (form) { form.elements.last_name.value = sei; form.elements.first_name.value = mei; }
    }
    if (side && form) { var r = $('input[name="side"][value="' + side + '"]', form); if (r) r.checked = true; }
  })();

  /* ---------- 音乐 ---------- */
  var audio = $('.js-audio'), musicBtn = $('.js-music');
  var sound = window.InvitationSoundtrack;
  var hasMusic = !!(audio && cfg.music !== false && sound && sound.available);
  function setMusic(on) { if (hasMusic) sound.setPlaying(on); }
  if (hasMusic) {
    musicBtn.addEventListener('click', function () { sound.toggle(); });
  } else {
    $$('.js-open-music-wrap').forEach(function (el) { el.hidden = true; });
  }

  /* ---------- Open the paper envelope, then reveal the invitation ---------- */
  (function () {
    var intro = $('.js-intro'), opened = false, revealTimer, leaving = false;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    function afterOpen() {
      if (musicBtn && hasMusic) musicBtn.hidden = false;
      if (dock) dock.hidden = false;
    }
    if (!intro) { afterOpen(); return; }
    function finishOpen() {
      clearTimeout(revealTimer);
      intro.hidden = true;
      root.classList.remove('is-intro');
      intro.removeAttribute('aria-busy');
      afterOpen();
      var mainHead=$('.folio-prologue');
      if(mainHead)mainHead.focus({preventScroll:true});
      window.dispatchEvent(new Event('invitation-opened'));
    }
    function openInvite(skip) {
      if(opened){if(skip)finishOpen();return;}
      opened=true;
      var sw=$('.js-open-music',intro);
      if(hasMusic && sw && sw.checked) setMusic(true);
      intro.setAttribute('aria-busy','true');
      $$('.js-open,.js-skip-intro',intro).forEach(function(b){b.disabled=true;});
      if(skip || reduce.matches) { finishOpen(); return; }
      intro.classList.add('is-opening');
      revealTimer=setTimeout(function(){
        intro.classList.add('is-card-ready');
        intro.removeAttribute('aria-busy');
        var next=$('.js-continue-intro',intro);next.hidden=false;next.focus({preventScroll:true});
      },1550);
    }
    if(params.get('intro')==='0'||params.get('rsvp')==='1'){intro.hidden=true;afterOpen();return;}
    root.classList.add('is-intro');
    $$('.js-open',intro).forEach(function(b){b.addEventListener('click',function(){openInvite(false);});});
    $$('.js-skip-intro',intro).forEach(function(b){b.addEventListener('click',function(){openInvite(true);});});
    $('.js-continue-intro',intro).addEventListener('click',function(){if(leaving)return;leaving=true;intro.classList.add('is-leaving');setTimeout(finishOpen,450);});
    document.addEventListener('keydown',function(e){
      if(intro.hidden)return;
      if(e.key==='Escape'){openInvite(true);return;}
      if(e.key==='Tab'){
        var available=$$('.lang .js-lang,.js-intro button,.js-intro input').filter(function(el){return !el.disabled&&el.getClientRects().length;});
        if(!available.length)return;
        var first=available[0],last=available[available.length-1];
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
      }
    });
  })();

  /* ---------- 启动 ---------- */
  $$('.js-lang').forEach(function (b) { b.addEventListener('click', function () { setLang(b.getAttribute('data-set-lang')); }); });
  show($('.js-demo-banner'), isDemo);
  setLang(lang);
  syncAttendance();
  renderAnswered();
  if (params.get('rsvp') === '1') openSheet(null);   // 网址带 ?rsvp=1 时直接打开回执画面
})();
