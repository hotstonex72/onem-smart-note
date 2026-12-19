/* OneM · WorkBuddy 账号登录 OAuth 回调分发（必须落在站点根路径）
 * 静态站点无 history fallback，回调只允许落在 /；成功后按登录意图跳回看板。
 */
(function () {
  'use strict';
  if (!window.WorkBuddyCloud) return;
  var url = new URL(location.href);
  if (!url.searchParams.has('code') && !url.searchParams.has('error')) return;
  var provider = url.searchParams.get('provider');
  if (provider !== 'workbuddy') return;
  var cloud = window.__onemCloud || WorkBuddyCloud.createWorkBuddyCloud({
    endpoint: 'https://onem-art-center.app.workbuddy.host',
    oauthRelayBaseUrl: 'https://www.workbuddy.cn/v2/as/genie-baas/oauth',
    publishableKey: 'wbpk_MPl06ho0Wab29NqHQBS5At_7rlw2yFRZzmEg1x9rW1uxbD7Vv8iXbac'
  });
  if (typeof cloud.auth.handleWorkBuddyCallback !== 'function') return;
  Promise.resolve(cloud.auth.handleWorkBuddyCallback()).then(function (res) {
    if (res && res.error) {
      console.warn('[OneM] WorkBuddy login failed:', res.error.message);
      return;
    }
    if (res && res.data) {
      ['code', 'state', 'provider'].forEach(function (k) { url.searchParams.delete(k); });
      history.replaceState(null, '', url.pathname + url.search + url.hash);
      var intent = null;
      try { intent = sessionStorage.getItem('onem_admin_login'); } catch (e) {}
      if (intent === '1') {
        try { sessionStorage.removeItem('onem_admin_login'); } catch (e) {}
        var sc = url.searchParams.get('sharecode');
        location.replace('./analytics.html' + (sc ? '?sharecode=' + encodeURIComponent(sc) : ''));
      }
    }
  }).catch(function (e) {
    console.warn('[OneM] callback handling error:', e && e.message);
  });
})();
