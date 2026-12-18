/* Ana Gomes Arquitetura | GTM e consentimento básico.
 * Nenhuma tag Google é carregada antes de consentimento positivo.
 * Configure o modelo de consentimento no GTM conforme o guia.
 */
(function () {
  'use strict';
  var GTM_ID = 'GTM-KHSQR883';
  var KEY = 'aga_cookie_preferences_v1';
  var DAYS = 180;
  var layer = window.dataLayer = window.dataLayer || [];
  var loaded = false;
  var state = readPreferences();
  var changing = false;

  function readPreferences() {
    try {
      var obj = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (obj && typeof obj.analytics === 'boolean' && typeof obj.ads === 'boolean' &&
          Number.isFinite(obj.expires) && obj.expires > Date.now()) return obj;
      if (obj) localStorage.removeItem(KEY);
    } catch (_) { /* Storage indisponível: o padrão continua sendo negar. */ }
    return null;
  }

  function persist(analytics, ads) {
    state = { analytics: analytics, ads: ads, expires: Date.now() + DAYS * 86400000 };
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {}
  }

  function publishState() {
    layer.push({
      aga_analytics_allowed: !!(state && state.analytics),
      aga_ads_allowed: !!(state && state.ads)
    });
  }

  // Trecho de carregamento oficial do GTM adaptado para execução condicional.
  function startContainer() {
    if (loaded || !state || (!state.analytics && !state.ads)) return;
    loaded = true;
    layer.push({'gtm.start': Date.now(), event: 'gtm.js'});
    var first = document.getElementsByTagName('script')[0];
    var tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM_ID;
    first.parentNode.insertBefore(tag, first);
  }

  // Tenta remover cookies Google próprios acessíveis ao JavaScript.
  // Cookies de terceiros/HttpOnly não são removíveis por este código.
  function clearOptionalCookies(analytics, ads) {
    try {
      var host = location.hostname;
      var domains = ['', host, '.' + host];
      if (host === 'anagomesarquitetura.com' || host.endsWith('.anagomesarquitetura.com')) {
        domains.push('anagomesarquitetura.com', '.anagomesarquitetura.com');
      }
      document.cookie.split(';').forEach(function (part) {
        var name = part.trim().split('=')[0];
        var isAnalytics = /^(_ga($|_)|_gid$|_gat($|_))/.test(name);
        var isAds = /^(_gcl($|_)|_gac($|_))/.test(name);
        if ((!analytics && isAnalytics) || (!ads && isAds)) {
          domains.forEach(function (domain) {
            document.cookie = name + '=; Max-Age=0; Path=/' + (domain ? '; Domain=' + domain : '');
          });
        }
      });
    } catch (_) {}
  }

  publishState();
  if (state) clearOptionalCookies(state.analytics, state.ads);
  else clearOptionalCookies(false, false);
  startContainer();

  // Um clique gera um evento. Não capturamos telefone, e-mail, URL de destino ou respostas.
  var allowed = ['click_whatsapp','click_arquitetura','click_interiores','click_telefone','click_email','click_instagram','click_pinterest','click_facebook'];
  function trackClick(event) {
    if (changing || !state || !state.analytics || state.expires <= Date.now()) return;
    if (event.type === 'auxclick' && event.button !== 1) return;
    var node = event.target instanceof Element ? event.target.closest('a[data-aga-event]') : null;
    if (!node || allowed.indexOf(node.dataset.agaEvent) === -1) return;
    var position = node.dataset.agaPosition;
    if (['contato', 'flutuante', 'rodape'].indexOf(position) === -1) return;
    layer.push({event: node.dataset.agaEvent, button_location: position});
  }
  document.addEventListener('click', trackClick, true);
  document.addEventListener('auxclick', trackClick, true);

  document.addEventListener('DOMContentLoaded', function () {
    var banner = document.getElementById('aga-cookie-banner');
    if (!banner) return;
    var options = document.getElementById('aga-cookie-options');
    var analytics = document.getElementById('aga-cookie-analytics');
    var ads = document.getElementById('aga-cookie-ads');
    var settings = document.getElementById('aga-cookie-settings');
    var footer = document.getElementById('aga-cookie-open');

    function setOptions(open) {
      options.hidden = !open;
      settings.setAttribute('aria-expanded', String(open));
    }
    function show(customize, focus) {
      analytics.checked = !!(state && state.analytics);
      ads.checked = !!(state && state.ads);
      banner.hidden = false;
      setOptions(customize);
      if (focus) settings.focus();
    }
    function save(a, b) {
      var changed = !state || a !== state.analytics || b !== state.ads;
      persist(a, b);
      banner.hidden = true;
      if (document.activeElement && banner.contains(document.activeElement)) footer.focus({preventScroll:true});
      if (!changed) return;
      publishState();
      if (!loaded) {
        clearOptionalCookies(a, b);
        startContainer();
        return;
      }
      // Atualiza o consentimento na página atual pelo modelo GTM,
      // depois reinicia a página para não deixar tags antigas carregadas.
      changing = true;
      var finished = false;
      function finish() {
        if (finished) return;
        finished = true;
        clearOptionalCookies(a, b);
        location.reload();
      }
      layer.push({event:'aga_consent_changed', eventCallback:finish, eventTimeout:700});
      setTimeout(finish, 900);
    }

    settings.addEventListener('click', function () { setOptions(options.hidden); });
    footer.addEventListener('click', function () { show(true, true); });
    document.getElementById('aga-cookie-accept').addEventListener('click', function () { save(true,true); });
    document.getElementById('aga-cookie-reject').addEventListener('click', function () { save(false,false); });
    document.getElementById('aga-cookie-save').addEventListener('click', function () { save(analytics.checked, ads.checked); });
    if (location.hash === '#preferencias-cookies') {
      // Remover somente o hash de abertura, sem modificar parâmetros de campanha.
      history.replaceState(null, '', location.pathname + location.search);
      show(true, false);
    } else if (!state) show(false, false);

    // Sincroniza alteração feita em outra aba, inclusive revogação.
    window.addEventListener('storage', function (event) {
      if (event.key !== KEY && event.key !== null) return;
      var incoming = readPreferences();
      if (loaded) {
        state = incoming;
        changing = true;
        publishState();
        var reloading = false;
        function reload() {
          if (reloading) return;
          reloading = true;
          clearOptionalCookies(!!(state && state.analytics), !!(state && state.ads));
          location.reload();
        }
        layer.push({event:'aga_consent_changed', eventCallback:reload, eventTimeout:700});
        setTimeout(reload, 900);
      } else {
        state = incoming;
        publishState();
        clearOptionalCookies(!!(state && state.analytics), !!(state && state.ads));
        startContainer();
        if (state) banner.hidden = true; else show(false, false);
      }
    });
  });
})();
