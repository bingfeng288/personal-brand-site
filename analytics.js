/**
 * 统一流量埋点脚本（无第三方 Cookie、无设备指纹）
 * 主站 GitHub Pages 静态托管，本文件随仓库部署；计数 API 在 mars-ai-chat EdgeOne 项目上。
 *
 * 用法：
 *   1) 微软 Clarity：在下方 clarityId 填入你的项目 ID（注册 clarity.microsoft.com 后获得），留空则不加载。
 *   2) 自建匿名计数：selfTrack 设为 true 即可上报；KV 未开通时服务端优雅降级，不报错。
 */
(function () {
    'use strict';

    // ===== 可配置项 =====
    var CFG = {
        clarityId: 'zx0t1xbz15',   // ← Clarity 项目 ID；留空 = 不启用
        selfTrack: false, // 自建匿名计数开关（EdgeOne 401 鉴权解除 + KV 绑定后再开启）
        endpoint: 'https://mars-ai-chat-ykcfxzbb.edgeone.run/api/track'
    };

    // ===== Microsoft Clarity（行为/来源/搜索词/热力图）=====
    if (CFG.clarityId && CFG.clarityId !== 'YOUR_CLARITY_ID') {
        (function (c, l, a, r, i, t, y) {
            c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
            t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
            y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
        })(window, document, 'clarity', 'script', CFG.clarityId);
    }

    // ===== 自建匿名计数（PV/UV/来源，数据存自己的 KV）=====
    if (!CFG.selfTrack) return;

    // 会话级随机 ID：仅存 sessionStorage，不写 Cookie、不跨会话追踪、不做指纹
    var vid = '';
    try {
        vid = sessionStorage.getItem('__pv_vid') || '';
        if (!vid) {
            vid = 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
            sessionStorage.setItem('__pv_vid', vid);
        }
    } catch (e) { vid = 'v' + Math.random().toString(36).slice(2); }

    function safeGet(key) {
        try { return document.referrer ? new URL(document.referrer).hostname : ''; }
        catch (e) { return ''; }
    }

    var payload = JSON.stringify({
        page: location.pathname || '/',
        ref: safeGet('referrer'),
        lang: document.documentElement.lang || '',
        vid: vid,
        tz: new Date().getTimezoneOffset()
    });

    var sent = false;
    function send() {
        if (sent) return;
        sent = true;
        try {
            if (navigator.sendBeacon) {
                navigator.sendBeacon(CFG.endpoint, new Blob([payload], { type: 'application/json' }));
            } else {
                fetch(CFG.endpoint, {
                    method: 'POST',
                    body: payload,
                    headers: { 'Content-Type': 'application/json' },
                    keepalive: true
                }).catch(function () {});
            }
        } catch (e) { /* 埋点失败不影响页面 */ }
    }

    if (document.readyState === 'complete') send();
    else window.addEventListener('load', send, { once: true });
})();
