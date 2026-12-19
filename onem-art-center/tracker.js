/* OneM 访客数据收集 · 匿名埋点 + 授权留资
 * 合规边界：手机号仅由访客主动填写并勾选同意后写入；访问数据仅含匿名设备 ID 与技术信息。
 */
(function () {
  'use strict';
  var CFG = {
    endpoint: 'https://onem-art-center.app.workbuddy.host',
    oauthRelayBaseUrl: 'https://www.workbuddy.cn/v2/as/genie-baas/oauth',
    publishableKey: 'wbpk_MPl06ho0Wab29NqHQBS5At_7rlw2yFRZzmEg1x9rW1uxbD7Vv8iXbac'
  };
  var CONSENT_TEXT = '我已阅读并同意《隐私说明》：同意 OneM 当代艺术中心为预约回访目的收集并使用我的姓名与手机号；同意站点以匿名设备标识统计访问数据，用于服务改进。';

  function cloud() {
    if (!window.WorkBuddyCloud) return null;
    if (!window.__onemCloud) window.__onemCloud = WorkBuddyCloud.createWorkBuddyCloud(CFG);
    return window.__onemCloud;
  }
  function makeId(prefix) {
    try {
      if (window.crypto && crypto.randomUUID) return prefix + crypto.randomUUID().replace(/-/g, '');
    } catch (e) {}
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  }
  var VID;
  try {
    VID = localStorage.getItem('onem_vid');
    if (!VID) { VID = makeId('v_'); localStorage.setItem('onem_vid', VID); }
  } catch (e) { VID = makeId('v_tmp_'); }
  var SID;
  try {
    SID = sessionStorage.getItem('onem_sid');
    if (!SID) { SID = makeId('s_'); sessionStorage.setItem('onem_sid', SID); }
  } catch (e) { SID = makeId('s_tmp_'); }

  var params = new URLSearchParams(location.search);
  var SHARECODE = params.get('sharecode') || '';
  var SOURCE = params.get('utm_source')
    ? 'utm:' + params.get('utm_source')
    : (SHARECODE ? 'qr' : (document.referrer && document.referrer.indexOf(location.origin) !== 0 ? 'referral' : 'direct'));

  function curPage() { return location.pathname + location.hash; }
  function short(s, n) { return (s || '').slice(0, n || 500); }

  function track(eventType, page) {
    var c = cloud();
    if (!c) return Promise.resolve();
    return c.database.from('visit_events').insert({
      visitor_id: VID,
      session_id: SID,
      event_type: eventType || 'page_view',
      page: short(page || curPage(), 300),
      title: short(document.title, 200),
      referrer: short(document.referrer, 500),
      source: SOURCE,
      sharecode: SHARECODE,
      user_agent: short(navigator.userAgent, 500),
      screen: (screen.width || 0) + 'x' + (screen.height || 0)
    }).then(function (r) {
      if (r && r.error) console.warn('[OneM] track failed:', r.error.message);
    }).catch(function (e) { console.warn('[OneM] track unavailable:', e && e.message); });
  }

  /* ---- 授权留资表单 ---- */
  var CSS = [
    '#onem-lead-btn{position:fixed;right:16px;bottom:76px;z-index:9998;border:none;cursor:pointer;',
    'background:#D40C1D;color:#fff;font:500 12px/1.4 "Noto Sans SC",sans-serif;letter-spacing:.04em;',
    'padding:11px 15px;box-shadow:0 6px 20px rgba(0,0,0,.22)}',
    '#onem-lead-overlay{position:fixed;inset:0;z-index:9999;background:rgba(13,13,13,.6);',
    'display:none;align-items:center;justify-content:center;padding:20px}',
    '#onem-lead-overlay.on{display:flex}',
    '.onem-lead-card{background:#FAFAF8;width:100%;max-width:360px;padding:24px 22px;',
    'font-family:"Noto Sans SC",sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.3)}',
    '.onem-lead-card h3{font-size:16px;font-weight:500;color:#0D0D0D;margin-bottom:6px}',
    '.onem-lead-card .sub{font-size:11px;color:#888;line-height:1.7;margin-bottom:18px}',
    '.onem-lead-card label{display:block;font-size:10px;letter-spacing:.1em;color:#888;margin:12px 0 5px}',
    '.onem-lead-card input[type=text],.onem-lead-card input[type=tel],.onem-lead-card select{',
    'width:100%;border:1px solid #E8E7E5;background:#fff;padding:10px 11px;font-size:13px;',
    'font-family:"Noto Sans SC",sans-serif;color:#0D0D0D;outline:none;box-sizing:border-box}',
    '.onem-lead-card input:focus,.onem-lead-card select:focus{border-color:#B98A55}',
    '.onem-consent{display:flex;gap:8px;align-items:flex-start;font-size:10.5px;line-height:1.7;',
    'color:#666;margin:16px 0 4px !important;letter-spacing:0 !important;cursor:pointer}',
    '.onem-consent input{margin-top:3px;flex-shrink:0}',
    '.onem-lead-submit{width:100%;background:#0D0D0D;color:#fff;border:none;padding:12px;',
    'font:400 13px "Noto Sans SC",sans-serif;cursor:pointer;margin-top:14px;letter-spacing:.06em}',
    '.onem-lead-close{background:none;border:none;color:#888;font-size:11px;cursor:pointer;',
    'display:block;margin:12px auto 0}',
    '.onem-lead-msg{font-size:11px;line-height:1.6;margin-top:10px;min-height:16px;color:#D40C1D}',
    '.onem-lead-msg.ok{color:#2E7D32}'
  ].join('');

  function buildUI() {
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    var btn = document.createElement('button');
    btn.id = 'onem-lead-btn';
    btn.textContent = '预约参观 · 专属顾问';
    document.body.appendChild(btn);

    var ov = document.createElement('div');
    ov.id = 'onem-lead-overlay';
    ov.innerHTML = [
      '<div class="onem-lead-card">',
      '<h3>预约参观 · 专属顾问</h3>',
      '<p class="sub">留下联系方式，专属顾问将在 24 小时内与您联系，安排 OneM 当代艺术中心参观与权益说明。</p>',
      '<form id="onem-lead-form" autocomplete="off">',
      '<label>称呼</label><input type="text" name="name" maxlength="30" placeholder="请输入您的称呼" required>',
      '<label>手机号码</label><input type="tel" name="phone" maxlength="11" placeholder="11 位中国大陆手机号" required>',
      '<label>意向</label><select name="intent"><option>预约参观</option><option>会员咨询</option>',
      '<option>活动报名</option><option>资料索取</option><option>海丝会咨询</option></select>',
      '<label class="onem-consent"><input type="checkbox" name="consent" required>',
      '<span>' + CONSENT_TEXT + '</span></label>',
      '<button class="onem-lead-submit" type="submit">提交预约</button>',
      '<p class="onem-lead-msg" id="onem-lead-msg"></p>',
      '</form>',
      '<button class="onem-lead-close" id="onem-lead-close">暂不预约</button>',
      '</div>'
    ].join('');
    document.body.appendChild(ov);

    btn.onclick = function () { ov.classList.add('on'); };
    document.getElementById('onem-lead-close').onclick = function () { ov.classList.remove('on'); };
    ov.onclick = function (e) { if (e.target === ov) ov.classList.remove('on'); };
    document.getElementById('onem-lead-form').onsubmit = submitLead;
  }

  function submitLead(e) {
    e.preventDefault();
    var form = e.target;
    var msg = document.getElementById('onem-lead-msg');
    var name = (form.name.value || '').trim();
    var phone = (form.phone.value || '').trim();
    var intent = form.intent.value;
    var consent = form.consent.checked;
    msg.className = 'onem-lead-msg';
    if (!name) { msg.textContent = '请填写称呼'; return; }
    if (!/^1\d{10}$/.test(phone)) { msg.textContent = '请输入正确的 11 位手机号'; return; }
    if (!consent) { msg.textContent = '请先阅读并勾选同意《隐私说明》'; return; }
    var c = cloud();
    if (!c) { msg.textContent = '网络暂不可用，请稍后重试'; return; }
    var submitBtn = form.querySelector('.onem-lead-submit');
    submitBtn.disabled = true; submitBtn.textContent = '提交中…';
    c.database.from('leads').insert({
      visitor_id: VID, name: name, phone: phone, intent: intent,
      consent: true, consent_text: CONSENT_TEXT, source: SOURCE
    }).then(function (r) {
      submitBtn.disabled = false; submitBtn.textContent = '提交预约';
      if (r && r.error) throw new Error(r.error.message);
      msg.className = 'onem-lead-msg ok';
      msg.textContent = '提交成功，专属顾问将在 24 小时内与您联系。';
      form.reset();
      track('lead_submit');
      setTimeout(function () { document.getElementById('onem-lead-overlay').classList.remove('on'); }, 2200);
    }).catch(function (err) {
      submitBtn.disabled = false; submitBtn.textContent = '提交预约';
      msg.textContent = '提交失败：' + (err && err.message ? err.message : '请稍后重试');
    });
  }

  /* ---- 启动 ---- */
  track('page_view');
  var last = curPage();
  function onRouteChange() {
    var p = curPage();
    if (p !== last) { last = p; track('page_view', p); }
  }
  window.addEventListener('popstate', onRouteChange);
  window.addEventListener('hashchange', onRouteChange);
  setInterval(onRouteChange, 3000);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildUI);
  else buildUI();

  window.OneMTracker = { track: track, visitorId: VID, source: SOURCE };
})();
