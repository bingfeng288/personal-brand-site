/* ==========================================================================
   柳秉含个人品牌站 · 双主题切换逻辑（index.html / chat.html 共用）
   模式：auto（跟随系统） → light → dark → auto
   持久化：localStorage['theme']
   ========================================================================== */
(function () {
    'use strict';

    const THEME_KEY = 'theme';
    const THEME_ORDER = ['auto', 'light', 'dark'];
    const THEME_COLOR = {
        dark: '#0A1221',
        light: '#F7FAFC'
    };

    function getStoredTheme() {
        try {
            const v = localStorage.getItem(THEME_KEY);
            return THEME_ORDER.includes(v) ? v : 'auto';
        } catch (e) {
            return 'auto';
        }
    }

    function setStoredTheme(mode) {
        try {
            localStorage.setItem(THEME_KEY, mode);
        } catch (e) { /* 隐私模式下忽略 */ }
    }

    function isDark(mode) {
        return mode === 'dark' ||
            (mode === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }

    function applyTheme(mode) {
        const root = document.documentElement;
        if (mode === 'auto') root.removeAttribute('data-theme');
        else root.setAttribute('data-theme', mode);

        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.content = isDark(mode) ? THEME_COLOR.dark : THEME_COLOR.light;

        updateThemeLabels();
        try {
            window.dispatchEvent(new CustomEvent('themechange', { detail: { mode: mode } }));
        } catch (e) { /* 旧浏览器忽略 */ }
    }

    function cycleTheme() {
        const current = getStoredTheme();
        const next = THEME_ORDER[(THEME_ORDER.indexOf(current) + 1) % THEME_ORDER.length];
        setStoredTheme(next);
        applyTheme(next);
        return next;
    }

    function updateThemeLabels() {
        const mode = getStoredTheme();
        const lang = (document.documentElement.lang || 'zh-CN').toLowerCase().startsWith('en') ? 'en' : 'zh';
        const names = lang === 'en'
            ? { auto: 'Auto', light: 'Light', dark: 'Dark' }
            : { auto: '跟随系统', light: '浅色', dark: '深色' };
        const label = (lang === 'en' ? 'Switch theme: ' : '切换主题：') + names[mode] +
            (lang === 'en' ? ' (click to cycle)' : '（点击切换）');
        document.querySelectorAll('.theme-toggle').forEach(function (btn) {
            btn.setAttribute('aria-label', label);
            btn.setAttribute('title', label);
        });
    }

    // 立即应用，避免首屏闪烁（FOUC）
    applyTheme(getStoredTheme());

    if (window.matchMedia) {
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        if (mq.addEventListener) {
            mq.addEventListener('change', function () {
                if (getStoredTheme() === 'auto') applyTheme('auto');
            });
        }
    }

    window.getStoredTheme = getStoredTheme;
    window.applyTheme = applyTheme;
    window.cycleTheme = cycleTheme;
    window.updateThemeLabels = updateThemeLabels;
})();
