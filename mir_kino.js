(function () {
  'use strict';

  // ============================================================
  //  Mir Kino — источник для Lampa (Jellyfin-сервер mir-kino.pp.ru)
  //  Версия: 1.0.0
  // ============================================================

  if (window.plugin_mirkino_ready) return;
  window.plugin_mirkino_ready = true;

  var PLUGIN_VERSION = '1.0.0';
  var DEFAULT_SERVER = 'https://ru.mir-kino.pp.ru';
  var DEFAULT_LOGIN = 'rrrrrrrggsloooo@gmail.com';
  var DEFAULT_PASSWORD = 'DimaPolina2905';
  var FIELDS = 'Overview,ProductionYear,CommunityRating,Genres,MediaSources,RunTimeTicks,ChildCount';
  var PAGE_SIZE = 48;
  var IMG_PLACEHOLDER = './img/img_load.svg';

  var ICON =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">' +
    '<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/>' +
    '</svg>';

  var token = '';
  var userId = '';

  // ---------- локализация ----------
  function addLang() {
    Lampa.Lang.add({
      mirkino_title: { en: 'Mir Kino', ru: 'Mir Kino' },
      mirkino_watch: { en: 'Watch', ru: 'Смотреть' },
      mirkino_more: { en: 'Show all', ru: 'Показать все' },
      mirkino_search: { en: 'Search', ru: 'Поиск' },
      mirkino_search_title: { en: 'Search in Mir Kino', ru: 'Поиск по Mir Kino' },
      mirkino_search_btn: { en: 'Search movies and series', ru: 'Поиск фильмов и сериалов' },
      mirkino_resume: { en: 'Continue watching', ru: 'Продолжить просмотр' },
      mirkino_latest: { en: 'Recently added', ru: 'Новинки' },
      mirkino_quality: { en: 'Quality', ru: 'Качество' },
      mirkino_season: { en: 'Season', ru: 'Сезон' },
      mirkino_episodes: { en: 'Episodes', ru: 'Серии' },
      mirkino_watched: { en: 'Watched', ru: 'Просмотрено' },
      mirkino_empty: { en: 'Nothing found', ru: 'Ничего не найдено' },
      mirkino_empty_descr: { en: 'Try changing the query', ru: 'Попробуйте изменить запрос' },
      mirkino_error: { en: 'Failed to connect to Mir Kino', ru: 'Не удалось подключиться к Mir Kino' },
      mirkino_error_descr: {
        en: 'Check server address, login and password in the Mir Kino settings',
        ru: 'Проверьте адрес сервера, логин и пароль в настройках Mir Kino'
      },
      mirkino_retry: { en: 'Retry', ru: 'Повторить' },
      mirkino_settings: { en: 'Settings', ru: 'Настройки' },
      mirkino_auth_error: { en: 'Mir Kino: authorization failed, check login/password', ru: 'Mir Kino: ошибка авторизации, проверьте логин и пароль' },
      mirkino_checking: { en: 'Connecting to Mir Kino...', ru: 'Подключаемся к Mir Kino...' },
      mirkino_connected: { en: 'Mir Kino: connected', ru: 'Mir Kino: подключено' },
      mirkino_logged_out: { en: 'Mir Kino: authorization reset', ru: 'Mir Kino: авторизация сброшена' },
      mirkino_no_source: { en: 'No playable source found', ru: 'Не найден источник для воспроизведения' },
      mirkino_server: { en: 'Server address', ru: 'Адрес сервера' },
      mirkino_server_descr: { en: 'Mir Kino (Jellyfin) server URL', ru: 'Адрес сервера Mir Kino (Jellyfin)' },
      mirkino_login: { en: 'Login', ru: 'Логин' },
      mirkino_login_descr: { en: 'Mir Kino account login', ru: 'Логин аккаунта Mir Kino' },
      mirkino_password: { en: 'Password', ru: 'Пароль' },
      mirkino_password_descr: { en: 'Mir Kino account password', ru: 'Пароль аккаунта Mir Kino' },
      mirkino_quality_set: { en: 'Video quality', ru: 'Качество видео' },
      mirkino_quality_set_descr: {
        en: 'Preferred quality. "Auto" picks up to 1080p (H.264 when available)',
        ru: 'Предпочитаемое качество. «Авто» — до 1080p (H.264, если есть)'
      },
      mirkino_quality_auto: { en: 'Auto (up to 1080p)', ru: 'Авто (до 1080p)' },
      mirkino_quality_min: { en: 'Minimum', ru: 'Минимальное' },
      mirkino_menu_btn: { en: 'Menu button', ru: 'Кнопка в меню' },
      mirkino_menu_btn_descr: { en: 'Show Mir Kino button in the main menu', ru: 'Показывать кнопку Mir Kino в главном меню' },
      mirkino_check: { en: 'Check connection', ru: 'Проверить подключение' },
      mirkino_check_descr: { en: 'Authorize and send a test request', ru: 'Авторизоваться и выполнить тестовый запрос' },
      mirkino_logout: { en: 'Reset authorization', ru: 'Сбросить авторизацию' },
      mirkino_logout_descr: { en: 'Clear saved access token', ru: 'Очистить сохранённый токен доступа' },
      mirkino_minutes: { en: 'min', ru: 'мин' },
      mirkino_hours: { en: 'h', ru: 'ч' },
      mirkino_seasons_count: { en: 'Seasons', ru: 'Сезонов' }
    });
  }

  function t(key) {
    return Lampa.Lang.translate(key);
  }

  // ---------- конфигурация ----------
  function cfg(name, def) {
    return Lampa.Storage.get('mirkino_' + name, def);
  }

  function server() {
    return (cfg('server', DEFAULT_SERVER) + '').replace(/\/+$/, '').trim();
  }

  function deviceId() {
    var id = cfg('device_id', '');
    if (!id) {
      id = 'lampa-mirkino-' + Lampa.Utils.uid(12);
      Lampa.Storage.set('mirkino_device_id', id);
    }
    return id;
  }

  function authHeader(withToken) {
    var h = 'MediaBrowser Client="Lampa Mir Kino", Device="Lampa", DeviceId="' + deviceId() + '", Version="' + PLUGIN_VERSION + '"';
    if (withToken) h += ', Token="' + withToken + '"';
    return h;
  }

  // ---------- авторизация и API ----------
  function clearAuth() {
    token = '';
    userId = '';
    Lampa.Storage.set('mirkino_token', '');
    Lampa.Storage.set('mirkino_user_id', '');
  }

  function login(ok, fail) {
    $.ajax({
      url: server() + '/Users/AuthenticateByName',
      type: 'POST',
      contentType: 'application/json',
      dataType: 'json',
      timeout: 20000,
      headers: { 'X-Emby-Authorization': authHeader('') },
      data: JSON.stringify({
        Username: cfg('login', DEFAULT_LOGIN),
        Pw: cfg('password', DEFAULT_PASSWORD)
      }),
      success: function (json) {
        if (json && json.AccessToken && json.User) {
          token = json.AccessToken;
          userId = json.User.Id;
          Lampa.Storage.set('mirkino_token', token);
          Lampa.Storage.set('mirkino_user_id', userId);
          if (ok) ok(json);
        } else if (fail) fail(json);
      },
      error: function (xhr) {
        if (fail) fail(xhr);
      }
    });
  }

  function ensureAuth(call) {
    if (token && userId) return call(true);
    login(
      function () { call(true); },
      function () {
        Lampa.Noty.show(t('mirkino_auth_error'));
        call(false);
      }
    );
  }

  function api(method, path, params, body, ok, fail, retried) {
    ensureAuth(function (good) {
      if (!good) {
        if (fail) fail({ status: 0 });
        return;
      }
      var url = server() + path;
      var q = $.extend({}, params || {}, { api_key: token });
      url += (url.indexOf('?') >= 0 ? '&' : '?') + $.param(q);

      var opts = {
        url: url,
        type: method,
        dataType: 'json',
        timeout: 25000,
        headers: { 'X-Emby-Authorization': authHeader(token) },
        success: function (json) {
          if (ok) ok(json);
        },
        error: function (xhr) {
          if (xhr.status == 401 && !retried) {
            clearAuth();
            login(
              function () { api(method, path, params, body, ok, fail, true); },
              function () { if (fail) fail(xhr); }
            );
          } else if (fail) fail(xhr);
        }
      };
      if (body !== undefined && body !== null) {
        opts.contentType = 'application/json';
        opts.data = JSON.stringify(body);
      }
      $.ajax(opts);
    });
  }

  function apiGet(path, params, ok, fail) {
    api('GET', path, params, null, ok, fail);
  }

  // ---------- вспомогательные ----------
  function pad2(n) {
    n = parseInt(n, 10);
    if (isNaN(n)) return '00';
    return (n < 10 ? '0' : '') + n;
  }

  function minutesText(min) {
    if (!min) return '';
    var h = Math.floor(min / 60);
    var m = min % 60;
    return (h ? h + ' ' + t('mirkino_hours') + ' ' : '') + m + ' ' + t('mirkino_minutes');
  }

  function imageUrl(id, type, size, index) {
    var url = server() + '/Items/' + id + '/Images/' + type;
    if (type == 'Backdrop') url += '/' + (index || 0);
    url += '?' + (type == 'Backdrop' ? 'maxWidth=' : 'maxHeight=') + size + '&quality=90';
    return url;
  }

  function mapItem(it) {
    var poster = '';
    if (it.ImageTags && it.ImageTags.Primary) poster = imageUrl(it.Id, 'Primary', 450);
    else if (it.SeriesPrimaryImageTag && it.SeriesId) poster = imageUrl(it.SeriesId, 'Primary', 450);

    var bg = '';
    if (it.BackdropImageTags && it.BackdropImageTags.length) bg = imageUrl(it.Id, 'Backdrop', 1280, 0);
    else if (it.SeriesId) bg = imageUrl(it.SeriesId, 'Backdrop', 1280, 0);

    var cardTitle = it.Name || '';
    if (it.Type == 'Episode') {
      cardTitle = (it.SeriesName ? it.SeriesName + ' · ' : '') + 'S' + pad2(it.ParentIndexNumber) + 'E' + pad2(it.IndexNumber);
    }

    return {
      id: it.Id,
      type: it.Type,
      title: it.Name || '',
      cardTitle: cardTitle,
      year: it.ProductionYear || '',
      rating: it.CommunityRating ? Math.round(it.CommunityRating * 10) / 10 : '',
      overview: it.Overview || '',
      genres: (it.Genres || []).join(', '),
      runtime: Math.round((it.RunTimeTicks || 0) / 600000000),
      poster: poster,
      background: bg,
      sources: it.MediaSources || [],
      userdata: it.UserData || {},
      seriesId: it.SeriesId || '',
      seriesName: it.SeriesName || '',
      seasonId: it.SeasonId || '',
      seasonNum: it.ParentIndexNumber,
      episodeNum: it.IndexNumber,
      indexNumber: it.IndexNumber,
      raw: it
    };
  }

  function videoStream(source) {
    var streams = (source && source.MediaStreams) || [];
    for (var i = 0; i < streams.length; i++) {
      if (streams[i].Type == 'Video') return streams[i];
    }
    return null;
  }

  function sourceHeight(source) {
    var v = videoStream(source);
    return v && v.Height ? v.Height : 0;
  }

  function sourceCodec(source) {
    var v = videoStream(source);
    return v ? (v.Codec || '') : '';
  }

  function sourceLabel(source) {
    var h = sourceHeight(source);
    var label = source.Name || (h ? h + 'p' : '?');
    var codec = sourceCodec(source);
    if (codec && codec != 'h264') label += ' (' + codec.toUpperCase() + ')';
    return label;
  }

  function pickSource(sources) {
    if (!sources || !sources.length) return null;
    var pref = cfg('quality', 'auto') + '';
    var list = sources.slice().sort(function (a, b) {
      return sourceHeight(a) - sourceHeight(b);
    });
    if (pref == 'min') return list[0];

    var target = pref == 'auto' ? 1080 : parseInt(pref, 10);
    if (isNaN(target)) target = 1080;

    var under = [];
    var i;
    for (i = 0; i < list.length; i++) {
      if (sourceHeight(list[i]) <= target) under.push(list[i]);
    }
    if (pref == 'auto') {
      var h264 = [];
      for (i = 0; i < under.length; i++) {
        if (sourceCodec(under[i]) == 'h264') h264.push(under[i]);
      }
      if (h264.length) return h264[h264.length - 1];
    }
    if (under.length) return under[under.length - 1];
    return list[0];
  }

  function streamUrl(itemId, sourceId) {
    return server() + '/Videos/' + itemId + '/stream?static=true&mediaSourceId=' + encodeURIComponent(sourceId) + '&api_key=' + encodeURIComponent(token);
  }

  function qualityMap(row) {
    var map = {};
    var used = {};
    (row.sources || []).forEach(function (s) {
      if (s.SupportsDirectPlay === false && s.SupportsDirectStream === false) return;
      var h = sourceHeight(s);
      var key = h ? h + 'p' : (s.Name || 'video');
      if (used[key]) key += ' ' + sourceCodec(s);
      used[key] = true;
      map[key] = streamUrl(row.id, s.Id);
    });
    return map;
  }

  function playTitle(row) {
    if (row.type == 'Episode') {
      return (row.seriesName ? row.seriesName + ' — ' : '') +
        'S' + pad2(row.seasonNum) + 'E' + pad2(row.episodeNum) +
        (row.title ? ' — ' + row.title : '');
    }
    return row.title;
  }

  // ---------- воспроизведение ----------
  function buildPlayData(row) {
    var src = row.selectedSource || pickSource(row.sources);
    if (!src) return null;

    var url = streamUrl(row.id, src.Id);
    var hash = Lampa.Utils.hash('mirkino:' + row.id + ':' + src.Id);
    var timeline = Lampa.Timeline.view(hash);

    var ud = row.userdata || {};
    if (!timeline.percent && ud.PlaybackPositionTicks > 0) {
      var dur = ((row.raw && row.raw.RunTimeTicks) || 0) / 10000000;
      timeline.time = ud.PlaybackPositionTicks / 10000000;
      timeline.duration = dur;
      timeline.percent = dur ? Math.min(99, Math.round(timeline.time / dur * 100)) : 0;
    }

    return {
      url: url,
      title: playTitle(row),
      quality: qualityMap(row),
      timeline: timeline,
      mirkino: { itemId: row.id, mediaSourceId: src.Id }
    };
  }

  function playRows(rows, index) {
    var list = [];
    rows.forEach(function (r) {
      var d = buildPlayData(r);
      if (d) list.push(d);
    });
    if (!list.length) {
      Lampa.Noty.show(t('mirkino_no_source'));
      return;
    }
    var start = Math.max(0, Math.min(index || 0, list.length - 1));
    Lampa.Player.play(list[start]);
    if (list.length > 1) Lampa.Player.playlist(list);
  }

  // ---------- синхронизация прогресса с сервером ----------
  var playSession = {
    active: false,
    itemId: '',
    sourceId: '',
    sessionId: '',
    position: 0,
    duration: 0,
    lastReport: 0
  };

  function sessionBody(eventName) {
    var body = {
      ItemId: playSession.itemId,
      MediaSourceId: playSession.sourceId,
      PlaySessionId: playSession.sessionId,
      PositionTicks: Math.round(playSession.position * 10000000),
      IsPaused: false,
      IsMuted: false,
      CanSeek: true,
      PlayMethod: 'DirectStream'
    };
    if (eventName) body.EventName = eventName;
    return body;
  }

  function setupPlayerSync() {
    if (!Lampa.Player || !Lampa.Player.listener) return;

    Lampa.Player.listener.follow('start', function (data) {
      if (data && data.mirkino) {
        if (playSession.active && playSession.itemId != data.mirkino.itemId) {
          api('POST', '/Sessions/Playing/Stopped', null, sessionBody(), null, null);
        }
        playSession.active = true;
        playSession.itemId = data.mirkino.itemId;
        playSession.sourceId = data.mirkino.mediaSourceId;
        playSession.sessionId = Lampa.Utils.uid(16);
        playSession.position = (data.timeline && data.timeline.time) || 0;
        playSession.duration = (data.timeline && data.timeline.duration) || 0;
        playSession.lastReport = Date.now();
        api('POST', '/Sessions/Playing', null, sessionBody(), null, null);
      } else if (playSession.active) {
        api('POST', '/Sessions/Playing/Stopped', null, sessionBody(), null, null);
        playSession.active = false;
      }
    });

    if (Lampa.PlayerVideo && Lampa.PlayerVideo.listener) {
      Lampa.PlayerVideo.listener.follow('timeupdate', function (e) {
        if (!playSession.active || !e || typeof e.current != 'number' || !isFinite(e.current)) return;
        playSession.position = e.current;
        if (e.duration && isFinite(e.duration)) playSession.duration = e.duration;
        var now = Date.now();
        if (now - playSession.lastReport > 10000) {
          playSession.lastReport = now;
          api('POST', '/Sessions/Playing/Progress', null, sessionBody('timeupdate'), null, null);
        }
      });
    }

    Lampa.Player.listener.follow('close', function () {
      if (playSession.active) {
        api('POST', '/Sessions/Playing/Stopped', null, sessionBody(), null, null);
        playSession.active = false;
      }
    });
  }

  // ---------- карточки ----------
  function makeCard(row, ctx) {
    ctx = ctx || {};
    var card = Lampa.Template.get('card', {
      title: row.cardTitle || row.title,
      release_year: row.year || ''
    });

    var img = card.find('.card__img');
    if (row.poster) img.attr('src', row.poster);
    img.on('error', function () {
      this.src = IMG_PLACEHOLDER;
    });

    if (row.rating) {
      card.find('.card__view').append($('<div class="card__vote"></div>').text(row.rating));
    }

    var ud = row.userdata || {};
    if (ud.Played) {
      card.find('.card__icons-inner').append($('<div class="mirkino-card-watched">&#10003;</div>'));
    } else if (ud.PlaybackPositionTicks > 0 && row.raw && row.raw.RunTimeTicks) {
      var pct = Math.min(100, Math.round(ud.PlaybackPositionTicks / row.raw.RunTimeTicks * 100));
      var bar = $('<div class="mirkino-card-progress"><div></div></div>');
      bar.find('div').css('width', pct + '%');
      card.find('.card__view').append(bar);
    }

    card.on('hover:focus', function () {
      if (ctx.onFocus) ctx.onFocus(row, card);
    });
    card.on('hover:enter', function () {
      if (ctx.onEnter) ctx.onEnter(row, card);
      else openRow(row);
    });
    return card;
  }

  function makeMoreCard(onEnter, onFocus) {
    var card = Lampa.Template.get('card', { title: t('mirkino_more'), release_year: '' });
    card.addClass('mirkino-more');
    card.find('.card__img').attr('src', IMG_PLACEHOLDER);
    card.on('hover:focus', function () {
      if (onFocus) onFocus($(this));
    });
    card.on('hover:enter', function () {
      if (onEnter) onEnter();
    });
    return card;
  }

  // ---------- навигация ----------
  function openHub() {
    Lampa.Activity.push({
      url: 'mirkino://hub',
      title: 'Mir Kino',
      component: 'mirkino_hub',
      page: 1
    });
  }

  function pushCard(id, method, title, season) {
    var o = {
      component: 'mirkino_card',
      url: 'mirkino://card/' + method + '/' + id,
      title: title || '',
      id: id,
      method: method,
      page: 1
    };
    if (season) o.season = season;
    Lampa.Activity.push(o);
  }

  function openCatalog(params) {
    var key = params.search
      ? 'search/' + encodeURIComponent(params.search)
      : (params.libraryId || params.parentId || params.category || 'all');
    var o = {
      component: 'mirkino_catalog',
      url: 'mirkino://catalog/' + key,
      title: params.title || 'Mir Kino',
      page: 1
    };
    $.extend(o, params);
    Lampa.Activity.push(o);
  }

  function openRow(row) {
    if (row.type == 'Movie') pushCard(row.id, 'movie', row.title);
    else if (row.type == 'Series') pushCard(row.id, 'tv', row.title);
    else if (row.type == 'Episode') pushCard(row.seriesId, 'tv', row.seriesName || row.title, row.seasonNum);
    else if (row.type == 'Season') pushCard(row.seriesId, 'tv', row.seriesName || row.title, row.indexNumber);
    else if (row.type == 'BoxSet') openCatalog({ parentId: row.id, types: 'Movie', title: row.title });
    else if (row.type == 'Playlist') openCatalog({ parentId: row.id, types: 'Movie,Series', title: row.title });
  }

  function openSearch() {
    Lampa.Input.edit(
      { title: t('mirkino_search_title'), value: '', free: true, nosave: true },
      function (value) {
        value = (value || '').trim();
        if (value) openCatalog({ search: value, title: t('mirkino_search') + ': ' + value });
      }
    );
  }

  function renderState(body, title, descr, buttons) {
    var box = $('<div class="mirkino-state"></div>');
    box.append($('<div class="mirkino-state__title"></div>').text(title));
    if (descr) box.append($('<div class="mirkino-state__descr"></div>').text(descr));
    var btns = $('<div class="mirkino-state__buttons"></div>');
    (buttons || []).forEach(function (b) {
      var el = $('<div class="mirkino-state__btn selector"></div>').text(b.title);
      el.on('hover:enter', b.action);
      btns.append(el);
    });
    box.append(btns);
    body.append(box);
    return box;
  }

  // ============================================================
  //  Главная страница (хаб)
  // ============================================================
  function HubComponent(object) {
    var self = this;
    var scroll = new Lampa.Scroll({ mask: true, over: true, step: 250 });
    var html = $('<div class="mirkino-hub"></div>');
    var body = $('<div class="mirkino-hub__body"></div>');
    var lines = [];
    var last = null;

    scroll.append(body);
    html.append(scroll.render());

    scroll.onWheel = function (step) {
      if (!Lampa.Controller.own(self)) self.start();
      Navigator.move(step > 0 ? 'down' : 'up');
    };

    function focusCard(row, card, hscroll, line) {
      last = card[0];
      hscroll.update(card, true);
      scroll.update(line, false);
      if (row.background || row.poster) Lampa.Background.change(row.background || row.poster);
    }

    function buildLine(title, items, onMore) {
      var line = Lampa.Template.get('items_line', { title: title });
      var lbody = line.find('.items-line__body');
      var hscroll = new Lampa.Scroll({ horizontal: true, step: 300 });

      items.forEach(function (it) {
        var row = mapItem(it);
        var card = makeCard(row, {
          onFocus: function (r, c) {
            focusCard(r, c, hscroll, line);
          }
        });
        hscroll.append(card);
      });

      if (onMore) {
        hscroll.append(makeMoreCard(onMore, function (el) {
          last = el[0];
          hscroll.update(el, true);
          scroll.update(line, false);
        }));
      }

      lbody.append(hscroll.render());
      lines.push({ html: line, scroll: hscroll });
      body.append(line);
    }

    function buildSearch() {
      var btn = $(
        '<div class="mirkino-hub__search selector">' +
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27a6.5 6.5 0 1 0-.7.7l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"/></svg>' +
        '<span></span></div>'
      );
      btn.find('span').text(t('mirkino_search_btn'));
      btn.on('hover:focus', function () {
        last = this;
        scroll.update($(this), false);
      });
      btn.on('hover:enter', openSearch);
      body.append(btn);
    }

    function loadLibraries(views) {
      var libs = [];
      views.forEach(function (v) {
        var ct = v.CollectionType;
        if (ct == 'movies' || ct == 'tvshows' || ct == 'boxsets' || ct == 'playlists') libs.push(v);
      });
      if (!libs.length) return;

      var results = [];
      var pending = libs.length;

      libs.forEach(function (v, idx) {
        var types = 'Movie';
        if (v.CollectionType == 'tvshows') types = 'Series';
        else if (v.CollectionType == 'boxsets') types = 'BoxSet';
        else if (v.CollectionType == 'playlists') types = 'Playlist';

        apiGet(
          '/Users/' + userId + '/Items',
          {
            ParentId: v.Id,
            Recursive: true,
            IncludeItemTypes: types,
            SortBy: 'DateCreated',
            SortOrder: 'Descending',
            Limit: 12,
            Fields: FIELDS
          },
          function (json) {
            results[idx] = (json && json.Items) || [];
            step();
          },
          function () {
            results[idx] = [];
            step();
          }
        );
      });

      function step() {
        pending--;
        if (pending > 0) return;
        libs.forEach(function (v, idx) {
          var items = results[idx] || [];
          if (!items.length) return;
          buildLine(v.Name, items, function () {
            openCatalog({ libraryId: v.Id, collectionType: v.CollectionType, title: v.Name });
          });
        });
        self.activity.toggle();
      }
    }

    function load() {
      self.activity.loader(true);
      ensureAuth(function (good) {
        if (!good) {
          self.activity.loader(false);
          renderError();
          return;
        }

        var pending = 3;
        var failed = false;
        var views = [];
        var resume = [];
        var latest = [];

        function step() {
          pending--;
          if (pending > 0) return;
          self.activity.loader(false);
          if (failed) {
            renderError();
            return;
          }

          buildSearch();
          if (resume.length) buildLine(t('mirkino_resume'), resume);
          if (latest.length) buildLine(t('mirkino_latest'), latest);
          loadLibraries(views);
          self.activity.toggle();
        }

        apiGet('/Users/' + userId + '/Views', {}, function (json) {
          views = (json && json.Items) || [];
          step();
        }, function () {
          failed = true;
          step();
        });

        apiGet('/Users/' + userId + '/Items/Resume', { Limit: 12, MediaTypes: 'Video', Fields: FIELDS }, function (json) {
          resume = (json && json.Items) || [];
          step();
        }, function () { step(); });

        apiGet('/Users/' + userId + '/Items/Latest', { Limit: 16, Fields: FIELDS }, function (json) {
          latest = Array.isArray(json) ? json : ((json && json.Items) || []);
          step();
        }, function () { step(); });
      });
    }

    function renderError() {
      renderState(body, t('mirkino_error'), t('mirkino_error_descr'), [
        {
          title: t('mirkino_retry'),
          action: function () {
            Lampa.Activity.replace(object);
          }
        },
        {
          title: t('mirkino_settings'),
          action: function () {
            Lampa.Controller.toggle('settings');
          }
        }
      ]);
      self.activity.toggle();
    }

    this.create = function () {
      scroll.minus();
      load();
      return html;
    };

    this.start = function () {
      Lampa.Background.immediately('');
      Lampa.Controller.add('content', {
        link: self,
        toggle: function () {
          scroll.restorePosition();
          Lampa.Controller.collectionSet(scroll.render(true));
          Lampa.Controller.collectionFocus(last || false, scroll.render(true));
          if (last) scroll.update($(last), false);
        },
        left: function () {
          if (Navigator.canmove('left')) Navigator.move('left');
          else Lampa.Controller.toggle('menu');
        },
        right: function () {
          if (Navigator.canmove('right')) Navigator.move('right');
        },
        up: function () {
          if (Navigator.canmove('up')) Navigator.move('up');
          else Lampa.Controller.toggle('head');
        },
        down: function () {
          if (Navigator.canmove('down')) Navigator.move('down');
        },
        back: self.back
      });
      Lampa.Controller.toggle('content');
    };

    this.pause = function () {};
    this.stop = function () {};
    this.render = function () {
      return html;
    };
    this.destroy = function () {
      lines.forEach(function (l) {
        try { l.scroll.destroy(); } catch (e) {}
      });
      lines = [];
      scroll.destroy();
      html.remove();
    };
    this.back = function () {
      Lampa.Activity.backward();
    };
  }

  // ============================================================
  //  Каталог (библиотека / поиск / новинки / продолжение)
  // ============================================================
  function CatalogComponent(object) {
    var self = this;
    var scroll = new Lampa.Scroll({ mask: true, over: true, step: 250, end_ratio: 2 });
    var html = $('<div class="mirkino-catalog"></div>');
    var body = $('<div class="mapping--grid cols--6 mirkino-grid"></div>');
    var last = null;
    var loading = false;
    var hasMore = true;
    var startIndex = 0;
    var total = 0;

    scroll.append(body);
    html.append(scroll.render());

    scroll.onWheel = function (step) {
      if (!Lampa.Controller.own(self)) self.start();
      Navigator.move(step > 0 ? 'down' : 'up');
    };

    scroll.onEnd = function () {
      if (loading || !hasMore) return;
      loadMore();
    };

    function catalogQuery(start) {
      var path, params;
      if (object.search) {
        path = '/Users/' + userId + '/Items';
        params = {
          Recursive: true,
          SearchTerm: object.search,
          IncludeItemTypes: 'Movie,Series',
          Limit: PAGE_SIZE,
          StartIndex: start,
          Fields: FIELDS
        };
      } else if (object.category == 'resume') {
        path = '/Users/' + userId + '/Items/Resume';
        params = { MediaTypes: 'Video', Limit: PAGE_SIZE, StartIndex: start, Fields: FIELDS };
      } else if (object.category == 'latest') {
        path = '/Users/' + userId + '/Items/Latest';
        params = { Limit: 60, Fields: FIELDS };
      } else if (object.parentId) {
        path = '/Users/' + userId + '/Items';
        params = {
          ParentId: object.parentId,
          Recursive: true,
          IncludeItemTypes: object.types || 'Movie,Series',
          SortBy: 'SortName',
          SortOrder: 'Ascending',
          Limit: PAGE_SIZE,
          StartIndex: start,
          Fields: FIELDS
        };
      } else {
        var types = 'Movie';
        if (object.collectionType == 'tvshows') types = 'Series';
        else if (object.collectionType == 'boxsets') types = 'BoxSet';
        else if (object.collectionType == 'playlists') types = 'Playlist';
        path = '/Users/' + userId + '/Items';
        params = {
          ParentId: object.libraryId,
          Recursive: true,
          IncludeItemTypes: types,
          SortBy: 'SortName',
          SortOrder: 'Ascending',
          Limit: PAGE_SIZE,
          StartIndex: start,
          Fields: FIELDS
        };
      }
      return { path: path, params: params };
    }

    function normalize(json) {
      if (Array.isArray(json)) return { Items: json, TotalRecordCount: json.length, paged: false };
      return {
        Items: (json && json.Items) || [],
        TotalRecordCount: (json && json.TotalRecordCount) || 0,
        paged: true
      };
    }

    function buildGrid(items, append) {
      if (!append) body.empty();
      if (!items.length && !append) {
        renderState(body, t('mirkino_empty'), t('mirkino_empty_descr'));
        return;
      }
      items.forEach(function (it) {
        var row = mapItem(it);
        var card = makeCard(row, {
          onFocus: function (r, c) {
            last = c[0];
            scroll.update(c, false);
            if (r.background || r.poster) Lampa.Background.change(r.background || r.poster);
          }
        });
        body.append(card);
      });
    }

    function loadInitial() {
      loading = true;
      self.activity.loader(true);
      ensureAuth(function (good) {
        if (!good) {
          loading = false;
          self.activity.loader(false);
          renderError();
          return;
        }
        var q = catalogQuery(0);
        apiGet(q.path, q.params, function (json) {
          var data = normalize(json);
          total = data.TotalRecordCount;
          startIndex = data.Items.length;
          hasMore = data.paged && startIndex < total;
          buildGrid(data.Items, false);
          loading = false;
          self.activity.loader(false);
          self.activity.toggle();
        }, function () {
          loading = false;
          self.activity.loader(false);
          renderError();
        });
      });
    }

    function loadMore() {
      loading = true;
      var q = catalogQuery(startIndex);
      apiGet(q.path, q.params, function (json) {
        var data = normalize(json);
        startIndex += data.Items.length;
        hasMore = data.paged && startIndex < total && data.Items.length > 0;
        buildGrid(data.Items, true);
        loading = false;
      }, function () {
        loading = false;
      });
    }

    function renderError() {
      renderState(body, t('mirkino_error'), t('mirkino_error_descr'), [
        {
          title: t('mirkino_retry'),
          action: function () {
            Lampa.Activity.replace(object);
          }
        },
        {
          title: t('mirkino_settings'),
          action: function () {
            Lampa.Controller.toggle('settings');
          }
        }
      ]);
      self.activity.toggle();
    }

    this.create = function () {
      scroll.minus();
      loadInitial();
      return html;
    };

    this.start = function () {
      Lampa.Background.immediately('');
      Lampa.Controller.add('content', {
        link: self,
        toggle: function () {
          scroll.restorePosition();
          Lampa.Controller.collectionSet(scroll.render(true));
          Lampa.Controller.collectionFocus(last || false, scroll.render(true));
          if (last) scroll.update($(last), false);
        },
        left: function () {
          if (Navigator.canmove('left')) Navigator.move('left');
          else Lampa.Controller.toggle('menu');
        },
        right: function () {
          if (Navigator.canmove('right')) Navigator.move('right');
        },
        up: function () {
          if (Navigator.canmove('up')) Navigator.move('up');
          else Lampa.Controller.toggle('head');
        },
        down: function () {
          if (Navigator.canmove('down')) Navigator.move('down');
        },
        back: self.back
      });
      Lampa.Controller.toggle('content');
    };

    this.pause = function () {};
    this.stop = function () {};
    this.render = function () {
      return html;
    };
    this.destroy = function () {
      scroll.destroy();
      html.remove();
    };
    this.back = function () {
      Lampa.Activity.backward();
    };
  }

  // ============================================================
  //  Карточка фильма / сериала
  // ============================================================
  function CardComponent(object) {
    var self = this;
    var itemId = object.id;
    var method = object.method || 'movie';
    var initialSeason = parseInt(object.season, 10) || 0;
    var scroll = new Lampa.Scroll({ mask: true, over: true, step: 250 });
    var html = $('<div class="mirkino-full-wrap"></div>');
    var body = $('<div class="mirkino-full"></div>');
    var last = null;
    var row = null;
    var seasons = [];
    var episodes = [];
    var currentSeason = null;
    var selectedSource = null;
    var qualityBtn = null;

    scroll.append(body);
    html.append(scroll.render());

    scroll.onWheel = function (step) {
      if (!Lampa.Controller.own(self)) self.start();
      Navigator.move(step > 0 ? 'down' : 'up');
    };

    function focusEl(el) {
      last = el;
      scroll.update($(el), false);
    }

    function updateQualityBtn() {
      if (!qualityBtn) return;
      var src = selectedSource || pickSource(row.sources);
      qualityBtn.find('span').text(t('mirkino_quality') + ': ' + (src ? sourceLabel(src) : '—'));
    }

    function chooseQuality() {
      var items = [];
      (row.sources || []).forEach(function (s) {
        items.push({ title: sourceLabel(s), source: s });
      });
      if (!items.length) return;
      Lampa.Select.show({
        title: t('mirkino_quality'),
        items: items,
        onSelect: function (a) {
          selectedSource = a.source;
          row.selectedSource = a.source;
          updateQualityBtn();
          Lampa.Controller.toggle('content');
        },
        onBack: function () {
          Lampa.Controller.toggle('content');
        }
      });
    }

    function playMain() {
      if (method == 'tv') {
        if (!episodes.length) return;
        var idx = 0;
        for (var i = 0; i < episodes.length; i++) {
          var ud = episodes[i].userdata || {};
          if (!ud.Played) {
            idx = i;
            break;
          }
        }
        playRows(episodes, idx);
      } else {
        playRows([row], 0);
      }
    }

    function renderEpisodes() {
      var box = body.find('.mirkino-full__episodes');
      if (!box.length) return;
      box.empty();

      episodes.forEach(function (ep, idx) {
        var el = $('<div class="mirkino-episode selector"></div>');
        el.append($('<div class="mirkino-episode__num"></div>').text(ep.episodeNum || idx + 1));

        var imgbox = $('<div class="mirkino-episode__img"><img/></div>');
        var thumb = '';
        if (ep.raw && ep.raw.ImageTags && ep.raw.ImageTags.Primary) thumb = imageUrl(ep.id, 'Primary', 400);
        else if (ep.seriesId) thumb = imageUrl(ep.seriesId, 'Primary', 400);
        imgbox.find('img').attr('src', thumb || IMG_PLACEHOLDER).on('error', function () {
          this.src = IMG_PLACEHOLDER;
        });
        el.append(imgbox);

        var info = $('<div class="mirkino-episode__body"></div>');
        info.append($('<div class="mirkino-episode__title"></div>').text(ep.title));

        var meta = [];
        if (ep.runtime) meta.push(minutesText(ep.runtime));
        var ud = ep.userdata || {};
        if (ud.Played) meta.push(t('mirkino_watched'));
        info.append($('<div class="mirkino-episode__meta"></div>').text(meta.join(' • ')));

        if (ep.overview) info.append($('<div class="mirkino-episode__descr"></div>').text(ep.overview));

        if (!ud.Played && ud.PlaybackPositionTicks > 0 && ep.raw && ep.raw.RunTimeTicks) {
          var pct = Math.min(100, Math.round(ud.PlaybackPositionTicks / ep.raw.RunTimeTicks * 100));
          var bar = $('<div class="mirkino-episode__progress"><div></div></div>');
          bar.find('div').css('width', pct + '%');
          info.append(bar);
        }

        el.append(info);
        el.on('hover:focus', function () {
          focusEl(this);
        });
        el.on('hover:enter', function () {
          playRows(episodes, idx);
        });
        box.append(el);
      });
    }

    function selectSeason(s) {
      if (currentSeason && currentSeason.Id == s.Id) return;
      currentSeason = s;
      body.find('.mirkino-season').removeClass('active');
      body.find('.mirkino-season[data-id="' + s.Id + '"]').addClass('active');
      self.activity.loader(true);
      apiGet('/Shows/' + itemId + '/Episodes', { seasonId: s.Id, userId: userId, Fields: FIELDS }, function (json) {
        episodes = ((json && json.Items) || []).map(mapItem);
        renderEpisodes();
        self.activity.loader(false);
      }, function () {
        episodes = [];
        renderEpisodes();
        self.activity.loader(false);
      });
    }

    function renderCard() {
      body.empty();

      var poster = $('<div class="mirkino-full__poster"><img/></div>');
      poster.find('img').attr('src', row.poster || IMG_PLACEHOLDER).on('error', function () {
        this.src = IMG_PLACEHOLDER;
      });

      var info = $('<div class="mirkino-full__info"></div>');
      info.append($('<div class="mirkino-full__title"></div>').text(row.title));

      var meta = [];
      if (row.year) meta.push(row.year);
      if (method == 'tv' && row.raw && row.raw.ChildCount) meta.push(t('mirkino_seasons_count') + ': ' + row.raw.ChildCount);
      if (row.runtime) meta.push(minutesText(row.runtime));
      if (row.rating) meta.push('★ ' + row.rating);
      if (row.genres) meta.push(row.genres);
      info.append($('<div class="mirkino-full__meta"></div>').text(meta.join(' • ')));

      if (row.overview) info.append($('<div class="mirkino-full__descr"></div>').text(row.overview));

      var buttons = $('<div class="mirkino-full__buttons"></div>');
      var playBtn = $('<div class="mirkino-btn selector"><span class="mirkino-btn__ico">&#9654;</span><span></span></div>');
      playBtn.find('span:last').text(t('mirkino_watch'));
      playBtn.on('hover:focus', function () { focusEl(this); });
      playBtn.on('hover:enter', playMain);
      buttons.append(playBtn);

      if (row.sources.length > 1) {
        qualityBtn = $('<div class="mirkino-btn selector mirkino-btn--quality"><span></span></div>');
        updateQualityBtn();
        qualityBtn.on('hover:focus', function () { focusEl(this); });
        qualityBtn.on('hover:enter', chooseQuality);
        buttons.append(qualityBtn);
      }
      info.append(buttons);

      if (method == 'tv') {
        var seasonsBox = $('<div class="mirkino-full__seasons"></div>');
        seasons.forEach(function (s) {
          var chip = $('<div class="mirkino-season selector" data-id="' + s.Id + '"></div>').text(s.Name);
          if (currentSeason && s.Id == currentSeason.Id) chip.addClass('active');
          chip.on('hover:focus', function () { focusEl(this); });
          chip.on('hover:enter', function () { selectSeason(s); });
          seasonsBox.append(chip);
        });
        info.append(seasonsBox);
        info.append($('<div class="mirkino-full__episodes"></div>'));
      }

      body.append(poster).append(info);
      if (method == 'tv') renderEpisodes();
      if (row.background || row.poster) Lampa.Background.change(row.background || row.poster);
      self.activity.toggle();
    }

    function load() {
      self.activity.loader(true);
      ensureAuth(function (good) {
        if (!good) {
          self.activity.loader(false);
          renderError();
          return;
        }
        apiGet('/Users/' + userId + '/Items/' + itemId, { Fields: FIELDS }, function (json) {
          if (!json || !json.Id) {
            self.activity.loader(false);
            renderError();
            return;
          }
          row = mapItem(json);
          if (method != 'tv') {
            self.activity.loader(false);
            renderCard();
            return;
          }
          apiGet('/Shows/' + itemId + '/Seasons', { userId: userId }, function (sj) {
            seasons = (sj && sj.Items) || [];
            currentSeason = null;
            if (initialSeason) {
              for (var i = 0; i < seasons.length; i++) {
                if (seasons[i].IndexNumber == initialSeason) {
                  currentSeason = seasons[i];
                  break;
                }
              }
            }
            if (!currentSeason) currentSeason = seasons[0];
            if (!currentSeason) {
              self.activity.loader(false);
              renderCard();
              return;
            }
            apiGet('/Shows/' + itemId + '/Episodes', { seasonId: currentSeason.Id, userId: userId, Fields: FIELDS }, function (ej) {
              episodes = ((ej && ej.Items) || []).map(mapItem);
              self.activity.loader(false);
              renderCard();
            }, function () {
              episodes = [];
              self.activity.loader(false);
              renderCard();
            });
          }, function () {
            seasons = [];
            self.activity.loader(false);
            renderCard();
          });
        }, function () {
          self.activity.loader(false);
          renderError();
        });
      });
    }

    function renderError() {
      renderState(body, t('mirkino_error'), t('mirkino_error_descr'), [
        {
          title: t('mirkino_retry'),
          action: function () {
            Lampa.Activity.replace(object);
          }
        }
      ]);
      self.activity.toggle();
    }

    this.create = function () {
      scroll.minus();
      load();
      return html;
    };

    this.start = function () {
      if (row && (row.background || row.poster)) Lampa.Background.immediately(row.background || row.poster);
      else Lampa.Background.immediately('');
      Lampa.Controller.add('content', {
        link: self,
        toggle: function () {
          scroll.restorePosition();
          Lampa.Controller.collectionSet(scroll.render(true));
          Lampa.Controller.collectionFocus(last || false, scroll.render(true));
          if (last) scroll.update($(last), false);
        },
        left: function () {
          if (Navigator.canmove('left')) Navigator.move('left');
          else Lampa.Controller.toggle('menu');
        },
        right: function () {
          if (Navigator.canmove('right')) Navigator.move('right');
        },
        up: function () {
          if (Navigator.canmove('up')) Navigator.move('up');
          else Lampa.Controller.toggle('head');
        },
        down: function () {
          if (Navigator.canmove('down')) Navigator.move('down');
        },
        back: self.back
      });
      Lampa.Controller.toggle('content');
    };

    this.pause = function () {};
    this.stop = function () {};
    this.render = function () {
      return html;
    };
    this.destroy = function () {
      scroll.destroy();
      html.remove();
    };
    this.back = function () {
      Lampa.Activity.backward();
    };
  }

  // ============================================================
  //  Настройки
  // ============================================================
  function addSettings() {
    Lampa.SettingsApi.addComponent({
      component: 'mirkino',
      name: 'Mir Kino',
      icon: ICON
    });

    Lampa.SettingsApi.addParam({
      component: 'mirkino',
      param: { name: 'mirkino_server', type: 'input', placeholder: '', values: '', default: DEFAULT_SERVER },
      field: { name: t('mirkino_server'), description: t('mirkino_server_descr') }
    });

    Lampa.SettingsApi.addParam({
      component: 'mirkino',
      param: { name: 'mirkino_login', type: 'input', placeholder: '', values: '', default: DEFAULT_LOGIN },
      field: { name: t('mirkino_login'), description: t('mirkino_login_descr') }
    });

    Lampa.SettingsApi.addParam({
      component: 'mirkino',
      param: { name: 'mirkino_password', type: 'input', placeholder: '', values: '', default: DEFAULT_PASSWORD },
      field: { name: t('mirkino_password'), description: t('mirkino_password_descr') }
    });

    Lampa.SettingsApi.addParam({
      component: 'mirkino',
      param: {
        name: 'mirkino_quality',
        type: 'select',
        values: {
          auto: t('mirkino_quality_auto'),
          '2160': '2160p (4K)',
          '1080': '1080p',
          '720': '720p',
          min: t('mirkino_quality_min')
        },
        default: 'auto'
      },
      field: { name: t('mirkino_quality_set'), description: t('mirkino_quality_set_descr') }
    });

    Lampa.SettingsApi.addParam({
      component: 'mirkino',
      param: { name: 'mirkino_menu', type: 'trigger', default: true },
      field: { name: t('mirkino_menu_btn'), description: t('mirkino_menu_btn_descr') }
    });

    Lampa.SettingsApi.addParam({
      component: 'mirkino',
      param: { name: 'mirkino_check', type: 'button' },
      field: { name: t('mirkino_check'), description: t('mirkino_check_descr') }
    });

    Lampa.SettingsApi.addParam({
      component: 'mirkino',
      param: { name: 'mirkino_logout', type: 'button' },
      field: { name: t('mirkino_logout'), description: t('mirkino_logout_descr') }
    });

    Lampa.Settings.listener.follow('open', function (e) {
      if (e.name != 'mirkino') return;

      var check = e.body.find('[data-name="mirkino_check"]');
      check.off('hover:enter').on('hover:enter', function () {
        Lampa.Noty.show(t('mirkino_checking'));
        clearAuth();
        login(function (json) {
          var name = (json.User && json.User.Name) || '';
          Lampa.Noty.show(t('mirkino_connected') + ': ' + name);
        }, function () {
          Lampa.Noty.show(t('mirkino_auth_error'));
        });
      });

      var logout = e.body.find('[data-name="mirkino_logout"]');
      logout.off('hover:enter').on('hover:enter', function () {
        clearAuth();
        Lampa.Noty.show(t('mirkino_logged_out'));
      });
    });

    Lampa.Storage.listener.follow('change', function (e) {
      if (e.name == 'mirkino_server' || e.name == 'mirkino_login' || e.name == 'mirkino_password') {
        clearAuth();
      }
      if (e.name == 'mirkino_menu') syncMenuButton();
    });
  }

  // ---------- кнопка меню ----------
  var menuBtn = null;

  function syncMenuButton() {
    var v = Lampa.Storage.get('mirkino_menu', true);
    var show = v === true || v === 'true' || typeof v == 'undefined';
    if (show && !menuBtn && Lampa.Menu && Lampa.Menu.addButton) {
      menuBtn = Lampa.Menu.addButton(ICON, 'Mir Kino', openHub);
    } else if (!show && menuBtn) {
      menuBtn.remove();
      menuBtn = null;
    }
  }

  // ---------- стили ----------
  function registerStyles() {
    Lampa.Template.add('mirkino_style',
      '<style>' +
      '.mirkino-hub__search{display:-webkit-box;display:-webkit-flex;display:flex;-webkit-box-align:center;-webkit-align-items:center;align-items:center;margin:0 1em 1.2em;padding:.8em 1.2em;background:rgba(255,255,255,.08);-webkit-border-radius:.5em;border-radius:.5em;font-size:1.2em}' +
      '.mirkino-hub__search.focus{background:#fff;color:#000}' +
      '.mirkino-hub__search svg{width:1.3em;height:1.3em;margin-right:.6em;-webkit-flex-shrink:0;flex-shrink:0}' +
      '.mirkino-more .card__view{display:-webkit-box;display:-webkit-flex;display:flex;-webkit-box-align:center;-webkit-align-items:center;align-items:center;-webkit-box-pack:center;-webkit-justify-content:center;justify-content:center;background:rgba(255,255,255,.06)}' +
      '.mirkino-state{padding:3em 1em;text-align:center;width:100%}' +
      '.mirkino-state__title{font-size:1.6em;margin-bottom:.5em}' +
      '.mirkino-state__descr{opacity:.6;margin-bottom:1.5em}' +
      '.mirkino-state__btn{display:inline-block;padding:.6em 1.5em;background:rgba(255,255,255,.1);-webkit-border-radius:.4em;border-radius:.4em;margin:0 .3em}' +
      '.mirkino-state__btn.focus{background:#fff;color:#000}' +
      '.mirkino-card-watched{position:absolute;top:.3em;left:.3em;background:rgba(0,0,0,.6);-webkit-border-radius:50%;border-radius:50%;width:1.6em;height:1.6em;display:-webkit-box;display:-webkit-flex;display:flex;-webkit-box-align:center;-webkit-align-items:center;align-items:center;-webkit-box-pack:center;-webkit-justify-content:center;justify-content:center;font-size:.9em;color:#7ddc7d}' +
      '.mirkino-card-progress{position:absolute;left:0;right:0;bottom:0;height:.3em;background:rgba(255,255,255,.2)}' +
      '.mirkino-card-progress>div{height:100%;background:#fff}' +
      '.mirkino-full{display:-webkit-box;display:-webkit-flex;display:flex;padding:1em}' +
      '.mirkino-full__poster{width:22em;-webkit-flex-shrink:0;flex-shrink:0;margin-right:2em}' +
      '.mirkino-full__poster img{width:100%;-webkit-border-radius:.5em;border-radius:.5em}' +
      '.mirkino-full__info{-webkit-box-flex:1;-webkit-flex:1;flex:1;min-width:0}' +
      '.mirkino-full__title{font-size:2.4em;font-weight:700;margin-bottom:.3em}' +
      '.mirkino-full__meta{opacity:.7;margin-bottom:1em}' +
      '.mirkino-full__descr{line-height:1.5;margin-bottom:1.5em;max-width:55em}' +
      '.mirkino-full__buttons{display:-webkit-box;display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;margin-bottom:1.5em}' +
      '.mirkino-btn{display:-webkit-box;display:-webkit-flex;display:flex;-webkit-box-align:center;-webkit-align-items:center;align-items:center;padding:.7em 1.4em;background:rgba(255,255,255,.1);-webkit-border-radius:.4em;border-radius:.4em;margin:0 .8em .5em 0;font-size:1.1em}' +
      '.mirkino-btn.focus{background:#fff;color:#000}' +
      '.mirkino-btn__ico{margin-right:.5em}' +
      '.mirkino-full__seasons{display:-webkit-box;display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;margin-bottom:1em}' +
      '.mirkino-season{padding:.4em 1em;-webkit-border-radius:2em;border-radius:2em;background:rgba(255,255,255,.08);margin:0 .5em .5em 0}' +
      '.mirkino-season.active{background:rgba(255,255,255,.25)}' +
      '.mirkino-season.focus{background:#fff;color:#000}' +
      '.mirkino-episode{display:-webkit-box;display:-webkit-flex;display:flex;padding:.8em;-webkit-border-radius:.5em;border-radius:.5em;margin-bottom:.5em;background:rgba(255,255,255,.03)}' +
      '.mirkino-episode.focus{background:rgba(255,255,255,.15)}' +
      '.mirkino-episode__num{width:2em;font-size:1.4em;opacity:.6;-webkit-flex-shrink:0;flex-shrink:0;text-align:center}' +
      '.mirkino-episode__img{width:12em;-webkit-flex-shrink:0;flex-shrink:0;margin-right:1em}' +
      '.mirkino-episode__img img{width:100%;-webkit-border-radius:.3em;border-radius:.3em}' +
      '.mirkino-episode__body{-webkit-box-flex:1;-webkit-flex:1;flex:1;min-width:0}' +
      '.mirkino-episode__title{font-size:1.2em;font-weight:600}' +
      '.mirkino-episode__meta{opacity:.6;font-size:.9em;margin:.2em 0}' +
      '.mirkino-episode__descr{opacity:.75;font-size:.95em;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
      '.mirkino-episode__progress{height:.25em;background:rgba(255,255,255,.15);-webkit-border-radius:.2em;border-radius:.2em;margin-top:.4em}' +
      '.mirkino-episode__progress>div{height:100%;background:#fff;-webkit-border-radius:.2em;border-radius:.2em}' +
      '@media screen and (max-width:767px){.mirkino-full{-webkit-box-orient:vertical;-webkit-box-direction:normal;-webkit-flex-direction:column;flex-direction:column}.mirkino-full__poster{width:14em;margin:0 0 1em}.mirkino-episode__img{width:8em}}' +
      '</style>'
    );
    $('body').append(Lampa.Template.get('mirkino_style', {}, true));
  }

  // ---------- инициализация ----------
  function init() {
    addLang();
    token = cfg('token', '');
    userId = cfg('user_id', '');
    addSettings();
    registerStyles();
    Lampa.Component.add('mirkino_hub', HubComponent);
    Lampa.Component.add('mirkino_catalog', CatalogComponent);
    Lampa.Component.add('mirkino_card', CardComponent);
    Lampa.Manifest.plugins = {
      type: 'video',
      version: PLUGIN_VERSION,
      author: 'Mir Kino',
      name: 'Mir Kino',
      description: 'Источник Mir Kino (mir-kino.pp.ru): фильмы и сериалы с вашего аккаунта, поиск, выбор качества, продолжение просмотра и синхронизация прогресса с сервером.',
      component: 'mirkino',
      icon: ICON
    };
    syncMenuButton();
    setupPlayerSync();
  }

  if (window.appready) init();
  else {
    Lampa.Listener.follow('app', function (e) {
      if (e.type == 'ready') init();
    });
  }
})();