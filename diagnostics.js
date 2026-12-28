// Manual, per-navigation diagnostics. No analytics, persistence or network calls.
(() => {
    const panel = document.createElement('details');
    panel.open = true;
    panel.style.cssText = 'position:fixed;bottom:12px;left:12px;z-index:9999;padding:10px 14px;border-radius:12px;background:#172033;color:white;font:14px/1.6 system-ui;max-width:85vw';
    const title = document.createElement('summary');
    title.textContent = '本次访问性能';
    title.style.cursor = 'pointer';
    const values = document.createElement('div');
    values.style.whiteSpace = 'pre-line';
    panel.append(title, values);
    document.body.append(panel);
    const metrics = {};
    const display = () => {
        values.textContent = Object.entries(metrics).map(([key, value]) => key + '  ' + value).join('\n');
    };
    const ms = value => Math.round(value) + ' ms';
    function observe(type, update) {
        if (!window.PerformanceObserver?.supportedEntryTypes?.includes(type)) return;
        new PerformanceObserver(list => {
            for (const entry of list.getEntries()) update(entry);
            display();
        }).observe({type, buffered: true});
    }
    const nav = performance.getEntriesByType('navigation')[0];
    if (nav) metrics['首字节'] = ms(nav.responseStart);
    observe('paint', entry => {
        if (entry.name === 'first-contentful-paint') metrics.FCP = ms(entry.startTime);
    });
    observe('largest-contentful-paint', entry => {
        if (!panel.contains(entry.element)) metrics.LCP = ms(entry.startTime);
    });
    let start = 0, last = 0, score = 0, max = 0;
    observe('layout-shift', entry => {
        if (entry.hadRecentInput) return;
        if (entry.startTime - last >= 1000 || entry.startTime - start >= 5000) {
            score = 0;
            start = entry.startTime;
        }
        last = entry.startTime;
        score += entry.value;
        max = Math.max(max, score);
        metrics.CLS = max.toFixed(3);
    });
    let longest = 0;
    observe('longtask', entry => {
        longest = Math.max(longest, entry.duration);
        metrics['最长任务'] = ms(longest);
    });
    const loaded = () => {
        const fonts = performance.getEntriesByType('resource').filter(entry => entry.name.endsWith('.woff2'));
        metrics['已加载字体'] = Math.round(fonts.reduce((n, entry) => n + entry.encodedBodySize, 0) / 1024) + ' KiB';
        display();
    };
    window.blogFontsReady?.then(loaded);
    if (document.readyState === 'complete') loaded();
    else window.addEventListener('load', loaded, {once: true});
    observe('mark', entry => {
        if (entry.name !== 'article-math-ready') return;
        metrics['首屏公式就绪'] = ms(entry.startTime);
        requestAnimationFrame(() => document.fonts.ready.then(loaded));
    });
    display();
})();
