// ==UserScript==
// @name         X / Twitter - Auto show full posts, more replies, full links, and hide promoted tweets
// @name:en      X / Twitter - Auto show full posts, more replies, full links, and hide promoted tweets
// @namespace    https://greasyfork.org/scripts/609453-x-twitter-full-posts-and-real-links
// @version      1.0.9
// @lastUpdate   2027-01-01T22:32:59+01:00
// @description  Automatically expands tweets and replies while blocking promoted messages.
// @description  1. Show full posts: X renders full text on scroll, translations preserved.
// @description  2. Show more replies: hidden replies and probable spam open in the conversation.
// @description  3. Display real links: real destinations and labels in posts, cards, bios.
// @description  4. Hide promoted tweets: Promoted posts hidden in feeds and conversations.
// @description  5. Block Metrics: Blocks X's metric requests (client events, impressions, engagement) sent through fetch, XHR and sendBeacon.
// @description  Debug mode: Shows the script in action in real time in the F12 browser console.
// @description  Credits: "X.com Heavy JS Optimizer+" 1.3.9 (Oppai1442), "X/Twitter Clean-up & Wide Layout Display" 14.8 (Hzbrrbmin). MIT.
// @author       kasscrout
// @match        https://x.com/*
// @icon         data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%23000'/%3E%3Cpath d='M12 16h11l9 13 9-13h11L40 35l13 13H42l-9-12-9 12H12l13-13z' fill='%23fff'/%3E%3C/svg%3E
// @license      MIT
// @supportURL   https://greasyfork.org/scripts/609453-x-twitter-full-posts-and-real-links/feedback
// @grant        GM_registerMenuCommand
// @run-at       document-start
// ==/UserScript==

// Source code, issues and releases:
// https://github.com/kasscrout/x-twitter-display-full-posts-replies-links

// ---------------------------------------------------------------------------
// Third-party notices
//
// This script contains code adapted from the following MIT-licensed projects.
// The MIT permission notice below applies to each of them.
//
// 1) "X.com Heavy JS Optimizer+" 1.3.9
//    https://greasyfork.org/scripts/553367
//    Copyright (c) Oppai1442
//
// 2) "X/Twitter Clean-up & Wide Layout Display" 14.8
//    https://greasyfork.org/scripts/545419
//    Copyright (c) Hzbrrbmin and contributors
//
// MIT License
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.
//
// This script itself is Copyright (c) 2026 kasscrout and released under MIT.
// ---------------------------------------------------------------------------


(function () {
    'use strict';

    // Debug switch. The injected page script keeps its own copy of this flag.
    const DEBUG = (function () {
        try { return localStorage.getItem('__xnopt_debug') === '1'; } catch (e) { return false; }
    })();

    try {
        if (DEBUG) console.log('X/Twitter fixes is running');

        const patch = function () {
            try { document.documentElement.setAttribute('data-xnopt-alive', '1'); } catch (e) {}
            const DEBUG = (function () {
                try { return localStorage.getItem('__xnopt_debug') === '1'; } catch (e) { return false; }
            })();

            // Feature flags: a storage failure must not silently change the feature set.
            const on = function (k) {
                try { return localStorage.getItem(k) !== '0'; } catch (e) { return true; }
            };

            // Report a non-fatal failure. The timeline must keep working.
            function error(str) {
                try { console.error('[xnopt]', str); } catch (e) { /* no-op */ }
            }

        //==================================================================
        // OPTIMISATIONS - promoted-post hiding and metric blocking.
        // Adapted from "X.com Heavy JS Optimizer+" 1.3.9 by Oppai1442 (MIT),
        // rewritten for the current X markup.
        // Kept: promoted-post hiding and metric blocking.
        // Deliberately excluded (friction measured on 2026-11-30):
        //   - fixed-height DOM clipping (holes in the timeline and in reply threads)
        //   - global setTimeout/setInterval clamp and requestAnimationFrame cap
        //   - forced passive listeners (preventDefault remains required)
        //   - removal of the React DevTools hook and of preload/prefetch
        //   - CSS un-blurring of sensitive media
        //==================================================================
        const OPT = {
            css:     on('__xnopt_css'),
            metrics: on('__xnopt_metrics'),
        };

        if (OPT.css) {
            try {
                const st = document.createElement('style');
                st.id = '__xnopt_css';
                st.textContent = [

                    // Promoted-post hiding is the only rule kept here. No global
                    // backdrop-filter neutralisation: a `*` selector forces a style
                    // recalculation over the whole DOM on every X mutation and can leave
                    // unpainted bands (artifact reported in 2026-12), which the few
                    // blurred X buttons do not justify.
                    //
                    // Hide promoted posts in every timeline, including /status/ pages:
                    // ads between replies are ads too. The only post that must stay
                    // readable is the one the reader opened directly; syncAds()
                    // marks it __xnopt-primary below.
                    // The marker must be the ad's impression pixels, not
                    // data-testid="placementTracking": playing a video inline makes X
                    // wrap the player in its own placementTracking node, and hiding on
                    // that selector made the video disappear on click (2026-12-06).
                    '.xnopt-no-ads [data-testid="cellInnerDiv"]:not(.__xnopt-primary):has([data-testid="top-impression-pixel"]) { display: none !important; }',
                    // X removes and re-adds the impression-pixel nodes on each
                    // re-render. The :has() rule alone then lets the ad flash
                    // back into view. A cell once seen as an ad keeps its mark.
                    '.xnopt-no-ads [data-testid="cellInnerDiv"].__xnopt-ad { display: none !important; }'
                ].join('\n');
                (document.head || document.documentElement).appendChild(st);
                // X is a SPA: the ad-hiding class applies to every route. On a
                // status page, exempt the post the reader opened directly so the
                // page stays readable even when that post itself is promoted.
                // Only a real change of status id clears that exemption: X drops
                // the permalink link on ordinary re-renders, and clearing on every
                // tick made the marker flicker between 1 and 0.
                let lastStatusId = '';
                const syncAds = function () {
                    try {
                        document.documentElement.classList.add('xnopt-no-ads');
                        const m = /^\/[^/]+\/status\/(\d+)/.exec(location.pathname);
                        const id = m ? m[1] : '';
                        if (id !== lastStatusId) {
                            const old = document.querySelectorAll('[data-testid="cellInnerDiv"].__xnopt-primary');
                            for (let i = 0; i < old.length; i++) old[i].classList.remove('__xnopt-primary');
                            lastStatusId = id;
                        }
                        if (!id) return;
                        if (document.querySelector('[data-testid="cellInnerDiv"].__xnopt-primary')) return;
                        // The permalink of the opened post carries a <time> element;
                        // a quoted or promoted cell linking to it does not.
                        const self = '/status/' + id;
                        const links = document.querySelectorAll('a[href*="' + self + '"]');
                        for (let i = 0; i < links.length; i++) {
                            const art = links[i].closest ? links[i].closest('article') : null;
                            if (!art || !art.querySelector('time')) continue;
                            const cell = art.closest('[data-testid="cellInnerDiv"]');
                            if (cell) cell.classList.add('__xnopt-primary');
                            break;
                        }
                    } catch (e) { error(e); }
                };
                // Mark a cell as soon as it shows an ad pixel, then keep the mark
                // for a short grace period after the pixel disappears. X swaps the
                // pixel nodes out on every re-render; without the mark the cell
                // alternates between hidden and visible while scrolling.
                const AD_TTL = 6000;
                // Content signature of a cell: status id of its permalink plus the
                // presence of a <time> element. React reuses a cell node for another
                // post, and the old ad mark would then hide a real post until the TTL.
                const cellSig = function (cell) {
                    const link = cell.querySelector('a[href*="/status/"]');
                    const m = link ? /\/status\/(\d+)/.exec(link.getAttribute('href') || '') : null;
                    return (m ? m[1] : '') + '|' + (cell.querySelector('time') ? '1' : '0');
                };
                const scanAds = function () {
                    try {
                        const cells = document.querySelectorAll('[data-testid="cellInnerDiv"]');
                        const now = Date.now();
                        for (let i = 0; i < cells.length; i++) {
                            const cell = cells[i];
                            const primary = cell.classList.contains('__xnopt-primary');
                            const pixel = cell.querySelector('[data-testid="top-impression-pixel"]');
                            if (cell.classList.contains('__xnopt-ad')) {
                                const sig = cellSig(cell);
                                // Another post in the same cell, or the cell became the
                                // opened post: drop the mark at once. A pixel that only
                                // blinks keeps the same signature and keeps the mark.
                                if (primary || cell.__xnoptAdSig !== sig) {
                                    cell.classList.remove('__xnopt-ad');
                                    cell.__xnoptAdSeen = 0;
                                    cell.__xnoptAdSig = '';
                                }
                            }
                            if (pixel) {
                                if (!primary) {
                                    cell.__xnoptAdSeen = now;
                                    if (!cell.classList.contains('__xnopt-ad')) {
                                        cell.__xnoptAdSig = cellSig(cell);
                                        cell.classList.add('__xnopt-ad');
                                    }
                                }
                            } else if (cell.classList.contains('__xnopt-ad') && now - (cell.__xnoptAdSeen || 0) > AD_TTL) {
                                cell.classList.remove('__xnopt-ad');
                                cell.__xnoptAdSeen = 0;
                                cell.__xnoptAdSig = '';
                            }
                        }
                    } catch (e) { error(e); }
                };
                let adTimer = null;
                const scheduleAds = function () {
                    if (adTimer) return;
                    adTimer = setTimeout(function () { adTimer = null; scanAds(); }, 150);
                };
                scanAds();
                syncAds();
                setInterval(syncAds, 1000);
                setInterval(scanAds, 1000);
                try {
                    new MutationObserver(scheduleAds).observe(document.documentElement, { childList: true, subtree: true });
                } catch (e) { error(e); }
            } catch (e) { error(e); }
        }

        if (OPT.metrics) {
            // Safety guard: a GraphQL operation is never blocked (the whole timeline depends on it).
            // Metric endpoints only: X's own API paths (/i/api/ and /1.1/jot/), never a CDN file or a page URL.
            const METRIC_RE = /(?:^|[\/_.-])(client_event|scribe|ad_event|impression|engagement|metrics)(?:[\/_.-]|$)/i;
            const isMetricUrl = function (input) {
                let u = '';
                try { u = (typeof input === 'string') ? input : ((input && input.url) || ''); } catch (e) { return false; }
                if (!u) return false;
                let parsed;
                try { parsed = new URL(u, location.href); } catch (e) { return false; }
                if (!/(^|\.)(x|twitter)\.com$/i.test(parsed.hostname)) return false;
                if (parsed.pathname.indexOf('/i/api/graphql/') !== -1) return false;
                // api.x.com serves jot events under /1.1/jot/, x.com under /i/api/.
                if (parsed.pathname.indexOf('/i/api/') !== 0 && parsed.pathname.indexOf('/1.1/jot/') !== 0) return false;
                return METRIC_RE.test(parsed.pathname);
            };

            try {
                const origFetch = window.fetch;
                if (origFetch) {
                    window.fetch = function (input, init) {
                        if (isMetricUrl(input)) {
                            if (DEBUG) console.log('[xnopt] fetch blocked', (typeof input === 'string') ? input : input && input.url);
                            return Promise.resolve(new Response(null, { status: 204 }));
                        }
                        return origFetch.apply(this, arguments);
                    };
                }
            } catch (e) { error(e); }

            try {
                const XHR = window.XMLHttpRequest;
                const origOpen = XHR.prototype.open;
                const origSend = XHR.prototype.send;
                XHR.prototype.open = function (method, url) {
                    // Drop the own properties left by a blocked call: an instance reused
                    // for a real request must not keep a frozen readyState/status/body.
                    try { delete this.__xnopt_metric; } catch (e) {}
                    try {
                        delete this.readyState;
                        delete this.status;
                        delete this.responseText;
                        delete this.response;
                    } catch (e) {}
                    try { this.__xnopt_metric = isMetricUrl(String(url || '')); } catch (e) { this.__xnopt_metric = false; }
                    return origOpen.apply(this, arguments);
                };
                XHR.prototype.send = function () {
                    if (this.__xnopt_metric) {
                        if (DEBUG) console.log('[xnopt] xhr blocked');
                        try { this.abort(); } catch (e) {}
                        try {
                            Object.defineProperty(this, 'readyState', { value: 4, configurable: true });
                            Object.defineProperty(this, 'status', { value: 204, configurable: true });
                            Object.defineProperty(this, 'responseText', { value: '', configurable: true });
                            Object.defineProperty(this, 'response', { value: '', configurable: true });
                        } catch (e) {}
                        // Release a caller waiting on the usual events, as a real
                        // request would, but outside send().
                        const xhr = this;
                        setTimeout(function () {
                            try {
                                xhr.dispatchEvent(new Event('readystatechange'));
                                xhr.dispatchEvent(new ProgressEvent('load'));
                                xhr.dispatchEvent(new ProgressEvent('loadend'));
                            } catch (e) {}
                        }, 0);
                        return;
                    }
                    return origSend.apply(this, arguments);
                };
            } catch (e) { error(e); }

            try {
                const origBeacon = navigator.sendBeacon;
                if (origBeacon) {
                    navigator.sendBeacon = function (url, data) {
                        if (isMetricUrl(String(url || ''))) return true;
                        return origBeacon.apply(navigator, arguments);
                    };
                }
            } catch (e) { error(e); }
        }

        //==================================================================
        // LONG TWEET EXPANSION
        // The server-rendered page is no longer usable: X answers fetches with a
        // JavaScript-disabled placeholder. Clicking the "Show more" button makes X
        // render the complete text itself, with no request from this script and no
        // rewriting of the node, so a displayed translation stays intact.
        // Click rate is capped and every button is clicked at most once.
        // Approach adapted from "X/Twitter Clean-up & Wide Layout Display" 14.8 by
        // Hzbrrbmin (MIT).
        //==================================================================
        try {
            const UNFOLD = on('__xnopt_unfold');
            if (UNFOLD) {
                // The test id is language-independent; the label fallback is only
                // used if X drops it (English UI).
                const MORELINK = 'article [data-testid="tweet-text-show-more-link"]';
                const LABELS = ['Show more'];
                const clicked = new WeakSet();
                const MAX = 500;     // safety net only; a long timeline can exceed 30 posts
                const GAP = 700;     // ms between two clicks
                let count = 0;
                let timer = null;
                let idle = 0;
                // X switches timelines inside /home without changing the path.
                // A tab change is a new page for the click budget.
                const scope = function () {
                    const tab = document.querySelector('[role="tab"][aria-selected="true"]');
                    return location.pathname + '|' + (tab ? (tab.innerText || '').trim() : '');
                };
                let path = scope();

                const expand = function () {
                    if (count >= MAX) return false;
                    // 1. Stable test id, independent of the UI language.
                    const byId = document.querySelector(MORELINK);
                    // A "Show more" nested in a link or in the sidebar is not a button.
                    if (byId && !clicked.has(byId) && !byId.closest('a') && !byId.closest('aside')) {
                        clicked.add(byId);
                        try { byId.click(); } catch (e) { error(e); }
                        count++;
                        if (DEBUG) console.log('[xnopt] expand click ' + count + '/' + MAX + ' (testid)');
                        return true;
                    }
                    // 2. Fallback: English label if the test id is absent.
                    const articles = document.querySelectorAll('article');
                    for (let i = 0; i < articles.length; i++) {
                        const btns = articles[i].querySelectorAll('button');
                        for (let b = 0; b < btns.length; b++) {
                            const btn = btns[b];
                            if (clicked.has(btn)) continue;
                            if (LABELS.indexOf((btn.innerText || '').trim()) < 0) continue;
                            if (btn.closest('a')) continue;
                            clicked.add(btn);
                            try { btn.click(); } catch (e) { error(e); }
                            count++;
                            if (DEBUG) console.log('[xnopt] expand click ' + count + '/' + MAX);
                            return true;   // one click per pass, the next one is scheduled
                        }
                    }
                    return false;
                };

                const schedule = function (delay) {
                    // A new timeline (path or selected tab) starts a new budget.
                    const now = scope();
                    if (now !== path) { path = now; count = 0; idle = 0; }
                    if (timer || count >= MAX) return;
                    timer = setTimeout(function () {
                        timer = null;
                        if (expand()) { idle = 0; schedule(GAP); }
                        else if (++idle < 3) schedule(GAP);
                    }, delay || GAP);
                };

                schedule(900);
                document.addEventListener('DOMContentLoaded', function () { schedule(900); });
                window.addEventListener('load', function () { schedule(900); });
                try {
                    new MutationObserver(function () { schedule(GAP); }).observe(document.documentElement, { childList: true, subtree: true });
                } catch (e) { error(e); }
            }
        } catch (e) { error(e); }

        //==================================================================
        // REPLY EXPANSION
        // In a conversation X hides lower-ranked replies behind "Show replies"
        // or "Show probable spam" buttons. Clicking one makes X render the
        // replies itself, with no request and no DOM rewriting by this script.
        // Only real <button> elements are clicked: the same wording in the
        // timeline is a link to the conversation and must be left alone.
        //==================================================================
        try {
            const REPLIES = on('__xnopt_replies');
            if (REPLIES) {
                const LABEL = /^(?:show\s+(?:all\s+|more\s+|probable\s+)?(?:replies|reply)|voir\s+(?:les?\s+|plus\s+de\s+)?r[ée]ponses(?:\s+probables?)?|afficher\s+(?:plus\s+de\s+|les\s+)?r[ée]ponses)$/i;
                // Language-independent test. X renders "Show replies", "Show more
                // replies" and "Show probable spam" from timelineCursor entries of
                // cursorType ShowMoreThreads / ShowMoreThreadsPrompt. The label is
                // translated by X, the cursor type is a server enum that is not.
                const isExpandCursor = function (btn) {
                    try {
                        const keys = Object.keys(btn);
                        let fiber = null;
                        for (let i = 0; i < keys.length; i++) {
                            if (keys[i].indexOf('__reactFiber') === 0) { fiber = btn[keys[i]]; break; }
                        }
                        for (let d = 0; fiber && d < 40; d++) {
                            const props = fiber.memoizedProps;
                            const entry = props && props.entry;
                            if (entry && entry.type) {
                                const c = entry.content;
                                return entry.type === 'timelineCursor' && !!c &&
                                    (c.cursorType === 'ShowMoreThreads' || c.cursorType === 'ShowMoreThreadsPrompt');
                            }
                            fiber = fiber.return;
                        }
                    } catch (e) { /* no fiber on this node */ }
                    return false;
                };
                const clicked = new WeakSet();
                const MAX = 40;      // click cap per SPA page
                const GAP = 700;     // ms between two clicks
                let count = 0;
                let timer = null;
                let idle = 0;
                let path = location.pathname;

                const expand = function () {
                    if (count >= MAX) return false;
                    const btns = document.querySelectorAll('button');
                    for (let i = 0; i < btns.length; i++) {
                        const btn = btns[i];
                        if (clicked.has(btn)) continue;
                        // "Show replies" and "Show probable spam" sit in a cellInnerDiv
                        // outside any <article>: skip the buttons of the posts themselves
                        // so the fiber walk below only runs on expansion candidates.
                        if (btn.closest('article')) continue;
                        // The feed uses an <a> with the same wording to open the
                        // conversation; clicking it would navigate away.
                        if (btn.closest('a') || btn.closest('aside')) continue;
                        const label = (btn.innerText || btn.textContent || '').trim();
                        if (!LABEL.test(label) && !isExpandCursor(btn)) continue;
                        clicked.add(btn);
                        try { btn.click(); } catch (e) { error(e); }
                        count++;
                        if (DEBUG) console.log('[xnopt] replies: click ' + count + '/' + MAX + ' (' + label + ')');
                        return true;   // one click per pass, the next one is scheduled
                    }
                    return false;
                };

                const schedule = function (delay) {
                    // X is a SPA: a new path means a new page, so the cap starts over.
                    if (location.pathname !== path) { path = location.pathname; count = 0; idle = 0; }
                    if (timer || count >= MAX) return;
                    timer = setTimeout(function () {
                        timer = null;
                        if (expand()) { idle = 0; schedule(GAP); }
                        else if (++idle < 3) schedule(GAP);
                    }, delay || GAP);
                };

                schedule(1100);
                document.addEventListener('DOMContentLoaded', function () { schedule(1100); });
                window.addEventListener('load', function () { schedule(1100); });
                try {
                    new MutationObserver(function () { schedule(GAP); }).observe(document.documentElement, { childList: true, subtree: true });
                } catch (e) { error(e); }
            }
        } catch (e) { error(e); }

        //==================================================================
        // REAL URLS WITHOUT t.co REDIRECTION
        // The GraphQL hook that rewrote entities.urls[].url is gone since
        // 2026-12: timeline links point back to https://t.co/xxx.
        // Three sources, no request to t.co:
        //   1. the title attribute of the anchor (link cards);
        //   2. the React props of the tweet, where X keeps the pair
        //      {url: https://t.co/xxx, expanded_url: https://...}. This covers links
        //      written inside the tweet text, whose anchor has no title;
        //   3. the SSR page of the tweet, or of the profile for the bio, which
        //      carries entities.urls[].expanded_url. Kept as a fallback: since
        //      2026-12 X often answers with a JavaScript-disabled placeholder.
        //==================================================================
        try {
            const UNSHORTEN = on('__xnopt_unshorten');
            if (UNSHORTEN) {
                const SEL = 'a[href^="https://t.co/"], a[href^="http://t.co/"]';
                const dest = function (a) {
                    const t = (a.getAttribute('title') || '').trim();
                    if (!/^https?:\/\//.test(t)) return null;
                    if (/^https?:\/\/t\.co\//.test(t)) return null;
                    return t;
                };

                // ---- destinations read from the page's own React tree -----------
                // X stores the resolved URL next to the short one in the tweet data,
                // as {url: "https://t.co/xxx", expanded_url: "https://..."}. Those
                // pairs live in the props of the components that render the tweet,
                // not on the anchor, so they are harvested from the React fiber
                // subtree of the article (or of the page for a bio link). Nothing is
                // requested: since 2026-12 X answers a fetch of /<user>/status/<id>
                // with a 319 KB "JavaScript n'est pas disponible." placeholder, so
                // the former server-rendered-page fallback could never resolve a link.
                const urlCache = new Map();     // absolute t.co url -> destination
                // X sometimes appends a tracking query to the t.co href
                // (?twclid=...), while the React pair keeps the bare short URL.
                const bare = function (href) {
                    if (!href) return href;
                    const i = href.indexOf('?');
                    return i > 0 ? href.slice(0, i) : href;
                };

                const collectPairs = function (obj, depth, seen) {
                    if (!obj || typeof obj !== 'object' || depth > 12 || seen.has(obj)) return;
                    seen.add(obj);
                    const u = obj.url;
                    const ex = obj.expanded_url || obj.expandedUrl;
                    if (typeof u === 'string' && /t\.co\//.test(u) && typeof ex === 'string' && /^https?:\/\//.test(ex)) {
                        if (!urlCache.has(u)) urlCache.set(u, ex);
                    }
                    const keys = Object.keys(obj);
                    for (let i = 0; i < keys.length && i < 120; i++) {
                        const k = keys[i];
                        if (k === 'return' || k === 'child' || k === 'sibling') continue;
                        let v;
                        try { v = obj[k]; } catch (e) { continue; }
                        if (v && typeof v === 'object') collectPairs(v, depth + 1, seen);
                    }
                };

                // React keeps a fiber node on every host element it rendered.
                const fiberOf = function (el) {
                    if (!el) return null;
                    const keys = Object.keys(el);
                    for (let i = 0; i < keys.length; i++) {
                        if (keys[i].indexOf('__reactFiber') === 0 || keys[i].indexOf('__reactContainer') === 0) {
                            try { return el[keys[i]]; } catch (e) { return null; }
                        }
                    }
                    return null;
                };

                // React mounts the root on #react-root via __reactContainer$; body and
                // html carry no fiber key. Walk down to the first element that has one.
                const fiberOfAny = function (el) {
                    const f = fiberOf(el);
                    if (f) return f;
                    if (!el || !el.children) return null;
                    for (let i = 0; i < el.children.length; i++) {
                        const cf = fiberOfAny(el.children[i]);
                        if (cf) return cf;
                    }
                    return null;
                };

                // Walk a fiber subtree and harvest every t.co -> destination pair.
                const harvest = function (rootFiber, budget) {
                    if (!rootFiber) return;
                    const seen = new WeakSet();
                    const stack = [rootFiber.child];
                    let n = 0;
                    while (stack.length && n < budget) {
                        const f = stack.pop();
                        if (!f || seen.has(f)) continue;
                        seen.add(f);
                        n++;
                        if (f.memoizedProps) {
                            try { collectPairs(f.memoizedProps, 0, new WeakSet()); } catch (e) { /* getter that throws */ }
                        }
                        if (f.child) stack.push(f.child);
                        if (f.sibling) stack.push(f.sibling);
                    }
                    if (DEBUG) console.log('[xnopt] pairs harvested: ' + urlCache.size + ' (nodes ' + n + ')');
                };

                const harvestState = new WeakMap();
                const harvestArticle = function (art) {
                    if (!art) return;
                    const now = Date.now();
                    const st = harvestState.get(art) || { tries: 0, t: 0 };
                    // Cards and expanded text can hydrate late: retry once per second
                    // for up to 20 s instead of giving up after three passes.
                    if (st.tries >= 20 || now - st.t < 1000) return;
                    st.tries++;
                    st.t = now;
                    harvestState.set(art, st);
                    harvest(fiberOf(art), 4000);
                };
                const pageState = new Map();     // href -> { tries, t, done }
                let harvestPath = location.pathname;
                const harvestPage = function (href) {
                    if (!href || document.readyState !== 'complete') return;
                    if (location.pathname !== harvestPath) {
                        harvestPath = location.pathname;
                        pageState.clear();
                    }
                    const now = Date.now();
                    const st = pageState.get(href) || { tries: 0, t: 0, done: false };
                    if (st.done) return;
                    if (st.tries >= 3) {
                        if (now - st.t < 60000) return;
                        st.tries = 0;
                    }
                    st.tries++;
                    st.t = now;
                    pageState.set(href, st);
                    // Bio/sidebar links sit outside any article: walk the body, then the
                    // document root if the link is still unknown (the first scan can run
                    // before React hydration). The fiber lives on #react-root, not body.
                    const bodyFiber = fiberOfAny(document.body);
                    if (bodyFiber) harvest(bodyFiber, 60000);
                    if (!urlCache.has(href)) {
                        const docFiber = fiberOfAny(document.documentElement);
                        if (docFiber && docFiber !== bodyFiber) harvest(docFiber, 60000);
                    }
                    if (urlCache.has(href)) st.done = true;
                };

                // Fallback source for links the React tree does not carry. A reply whose
                // card is its only content keeps just {rest_id, card_data} in the client
                // state (card_data.url is the t.co, no expanded_url anywhere), while the
                // server-rendered payload of the same URL still holds the urls_entities
                // pairs. Re-fetch the current page once per path and read those pairs.
                // Triggered only when a t.co anchor is still unresolved after hydration.
                const htmlState = new Map();     // path -> { t, tries }
                let htmlTimer = 0;
                const harvestHtml = function () {
                    const key = location.pathname;
                    const now = Date.now();
                    const st = htmlState.get(key) || { t: 0, tries: 0 };
                    if (st.tries >= 3 && now - st.t < 30000) return;
                    if (now - st.t < 1500) return;
                    st.t = now;
                    st.tries++;
                    htmlState.set(key, st);
                    if (DEBUG) console.log('[xnopt] page payload fetch for missing links');
                    fetch(location.origin + key, { credentials: 'same-origin', headers: { Accept: 'text/html' } })
                        .then(function (r) { return r.ok ? r.text() : ''; })
                        .then(function (html) {
                            if (!html) return;
                            // Only a t.co anchor still present in the page and still
                            // unresolved can be completed from this payload.
                            const pending = new Set();
                            const anchors = document.querySelectorAll('a[href^="https://t.co/"], a[href^="http://t.co/"]');
                            for (let i = 0; i < anchors.length; i++) {
                                const href = anchors[i].getAttribute('href') || '';
                                if (href && !urlCache.has(href) && !urlCache.has(bare(href))) pending.add(bare(href));
                            }
                            if (!pending.size) return;
                            // The payload is JSON escaped several times inside a script:
                            // unescape repeatedly until stable, then pair the fields.
                            let t = html;
                            for (let i = 0; i < 6; i++) {
                                const n = t.replace(/\\\\"/g, '"').replace(/\\"/g, '"').replace(/\\\\\//g, '/').replace(/\\\//g, '/');
                                if (n === t) break;
                                t = n;
                            }
                            const add = function (u, ex) {
                                const short = bare(u);
                                if (!pending.has(short) || urlCache.has(short)) return;
                                if (!/^https?:\/\//.test(ex) || /^https?:\/\/t\.co\//.test(ex)) return;
                                urlCache.set(short, ex);
                                pending.delete(short);
                            };
                            // Pairs are read from the entity arrays only (urls_entities,
                            // entities.urls): scanning the whole page text would let the
                            // text of a post forge an expanded_url/t.co pair. Inside those
                            // arrays X keeps its own order: expanded_url, indices, url.
                            const ENTITY = /(?:"?urls_entities"?|"?entities"?\s*:\s*\{\s*"?urls"?)\s*:\s*\[/g;
                            const PAIR = /"expanded_url"\s*:\s*"(https?:\/\/[^"]+)"\s*,\s*"indices"\s*:\s*\[\s*\d+\s*,\s*\d+\s*\]\s*,\s*"url"\s*:\s*"(https?:\/\/t\.co\/[A-Za-z0-9]+)"/g;
                            let block;
                            while ((block = ENTITY.exec(t))) {
                                // Walk to the matching end of the array; quotes skipped.
                                const from = block.index + block[0].length;
                                const limit = Math.min(t.length, from + 40000);
                                let i = from;
                                let depth = 1;
                                let quote = false;
                                for (; i < limit && depth > 0; i++) {
                                    const ch = t.charAt(i);
                                    if (quote) {
                                        if (ch === '\\') { i++; continue; }
                                        if (ch === '"') quote = false;
                                        continue;
                                    }
                                    if (ch === '"') { quote = true; continue; }
                                    if (ch === '{' || ch === '[') depth++;
                                    else if (ch === '}' || ch === ']') depth--;
                                }
                                const stop = depth > 0 ? limit : i;
                                PAIR.lastIndex = from;
                                let m;
                                while ((m = PAIR.exec(t)) && m.index < stop) add(m[2], m[1]);
                            }
                            if (DEBUG) console.log('[xnopt] payload pairs: ' + urlCache.size);
                            scan();
                        })
                        .catch(function () {});
                };
                const scheduleHtml = function () {
                    if (htmlTimer) return;
                    htmlTimer = setTimeout(function () { htmlTimer = 0; harvestHtml(); }, 1200);
                };

                // X truncates the visible label of a link written in the tweet text
                // ("diegomarcos.com/vibecodevember..."). Since the real URL is known, the
                // full label is displayed instead. Only the label changes; the href is
                // already corrected and any React re-render is caught by the next scan.
                const showFull = function (a, url) {
                    // tweetText is the usual host; div[dir="auto"][lang] is the fallback
                    // when X renames the test id (seen in 2026-12). Profile bio links
                    // live in UserProfileHeader_Items and display the domain without
                    // its scheme ("t.me/…" instead of "https://t.me/…").
                    const host = a.closest ? a.closest('[data-testid="tweetText"], div[dir="auto"][lang], [data-testid="UserProfileHeader_Items"]') : null;
                    if (!host) return;
                    const profile = host.getAttribute && host.getAttribute('data-testid') === 'UserProfileHeader_Items';
                    const label = url.replace(/^https?:\/\/(?:www\.)?/i, '');
                    if (!label) return;
                    // X renders the scheme in a visually hidden span and appends its
                    // truncation ellipsis in the span right after the anchor. Both
                    // survive an href fix: the ellipsis makes a complete URL look cut
                    // ("github.com/foo/bar…") and the hidden scheme doubles the text
                    // in innerText. Strip only that leading ellipsis, keeping the rest
                    // of the sibling (it also carries the next list item number).
                    const schemeSpan = a.querySelector(':scope > span[aria-hidden="true"]');
                    if (schemeSpan && /^https?:\/\/$/i.test((schemeSpan.textContent || '').trim())) {
                        schemeSpan.remove();
                    }
                    const after = a.nextElementSibling;
                    if (after && after.firstChild && after.firstChild.nodeType === 3) {
                        const tail = after.firstChild.nodeValue;
                        if (/^\u2026/.test(tail)) {
                            after.firstChild.nodeValue = tail.replace(/^\u2026/, '');
                            if (DEBUG) console.log('[xnopt] stale ellipsis removed: ' + url);
                        }
                    }
                    const shown = (a.innerText || '').replace(/\s+/g, '');
                    if (shown === label) return;
                    // Only widen a label that was actually shortened. Profile labels
                    // omit the scheme, so check that the visible text prefixes the URL.
                    if (profile) {
                        const bare = shown.replace(/\u2026/g, '');
                        if (!bare || shown.indexOf('\u2026') < 0 || label.toLowerCase().indexOf(bare.toLowerCase()) !== 0) return;
                    } else if (shown.indexOf('\u2026') < 0 && shown.length >= label.length) return;
                    a.style.setProperty('word-break', 'break-all');
                    const curTitle = a.getAttribute('title') || '';
                    if (!curTitle || /^https?:\/\/t\.co\//i.test(curTitle)) a.setAttribute('title', url);
                    // Never replace the content of an anchor that wraps a card image
                    // or another non-text element. X wraps ordinary link labels in
                    // plain <span>s (including the ellipsis), which are safe to replace.
                    if (a.children.length === 0) {
                        a.textContent = label;
                    } else {
                        let textOnly = true;
                        for (let i = 0; i < a.children.length; i++) {
                            if (a.children[i].tagName !== 'SPAN') { textOnly = false; break; }
                        }
                        if (textOnly) a.textContent = label;
                        else if (profile) {
                            // Profile links keep a leading SVG icon: rewrite only the
                            // text span(s), never the icon.
                            const spans = a.querySelectorAll('span');
                            if (spans.length) {
                                spans[0].textContent = label;
                                for (let i = 1; i < spans.length; i++) spans[i].remove();
                            }
                        }
                    }
                };

                // X builds a link label as several <span>s plus a hard-truncated
                // display URL (~30 chars) ending with "…". A link that is not a
                // t.co (the link to a quoted post or an internal path) is not in SEL
                // and has no pair to harvest, so its label stayed cut. Only the
                // label is widened: the href is X's own routing and is left alone,
                // so mentions, hashtags and SPA navigation keep working.
                const TEXT_LINKS = '[data-testid="tweetText"] a[href], div[dir="auto"][lang] a[href], [data-testid="UserProfileHeader_Items"] a[href]';
                const widen = function (root) {
                    const list = (root || document).querySelectorAll(TEXT_LINKS);
                    for (let i = 0; i < list.length; i++) {
                        const a = list[i];
                        const profile = a.closest('[data-testid="UserProfileHeader_Items"]');
                        if (a.__xnoptUrl) { showFull(a, a.__xnoptUrl); continue; }
                        const href = a.getAttribute('href') || '';
                        if (/^https?:\/\/t\.co\//i.test(href)) continue;
                        // A URL label always starts with its scheme; @mentions and
                        // #hashtags never do, so they cannot be caught here. Profile
                        // labels omit the scheme ("t.me/…"): showFull checks that the
                        // truncated text is a prefix of the resolved URL.
                        const shown = (a.innerText || '').replace(/\s+/g, '');
                        if (!/^https?:\/\//i.test(shown) || shown.indexOf('\u2026') < 0) {
                            if (!profile || shown.indexOf('\u2026') < 0) continue;
                        }
                        const target = dest(a) || (/^https?:/i.test(href) ? href : location.origin + href);
                        showFull(a, target);
                    }
                };

                // X's SSR title and Open Graph tags keep the t.co URL even after the
                // visible anchor is fixed. Replace every known t.co there too.
                const fixMeta = function () {
                    const swap = function (s) {
                        if (!s || s.indexOf('t.co/') < 0) return s;
                        return s.replace(/https?:\/\/t\.co\/[A-Za-z0-9]+/g, function (m) { return urlCache.get(m) || m; });
                    };
                    try {
                        if (document.title) document.title = swap(document.title);
                        const nodes = document.querySelectorAll('meta[property="og:title"], meta[name="twitter:title"], meta[property="og:description"], meta[name="description"], link[rel="alternate"][title]');
                        for (let i = 0; i < nodes.length; i++) {
                            const el = nodes[i];
                            if (el.tagName === 'META') {
                                const v = el.getAttribute('content');
                                if (v) { const s = swap(v); if (s !== v) el.setAttribute('content', s); }
                            } else {
                                const v = el.getAttribute('title');
                                if (v) { const s = swap(v); if (s !== v) el.setAttribute('title', s); }
                            }
                        }
                    } catch (e) { error(e); }
                };

                const fix = function (a, url) {
                    if (!url) return false;
                    const old = a.getAttribute('href') || '';
                    // X re-renders a tweet after an expansion and restores the t.co href
                    // on the SAME DOM node: __xnoptUrl survives that. Compare the live
                    // href instead of trusting the marker, otherwise the restored t.co
                    // is never replaced again.
                    if (a.__xnoptUrl === url && old === url) return false;
                    if (/^https?:\/\/t\.co\//i.test(old)) {
                        urlCache.set(old, url);
                        urlCache.set(bare(old), url);
                    }
                    a.__xnoptUrl = url;
                    if (old !== url) a.setAttribute('href', url);
                    const curTitle = a.getAttribute('title') || '';
                    if (!curTitle || /^https?:\/\/t\.co\//i.test(curTitle)) a.setAttribute('title', url);
                    showFull(a, url);
                    fixMeta();
                    if (DEBUG) console.log('[xnopt] real url: ' + url);
                    return true;
                };

                // Destination of one anchor: title attribute, then the harvested pairs
                // (harvesting the article, or the page for bio and sidebar links).
                const resolve = function (a) {
                    const t = dest(a);
                    if (t) return t;
                    const href = a.getAttribute('href');
                    let known = urlCache.get(href) || urlCache.get(bare(href));
                    if (known) return known;
                    const art = a.closest ? a.closest('article') : null;
                    if (art) harvestArticle(art); else harvestPage(href);
                    known = urlCache.get(href) || urlCache.get(bare(href));
                    if (known) return known;
                    // Still unknown: the pair may exist only in the server-rendered
                    // payload; a debounced fetch of the page resolves it and rescans.
                    if (document.readyState === 'complete') scheduleHtml();
                    if (DEBUG && !a.__xnoptMiss) { a.__xnoptMiss = true; console.log('[xnopt] unresolved link ' + href); }
                    return null;
                };

                const scan = function (root) {
                    const list = (root || document).querySelectorAll(SEL);
                    for (let i = 0; i < list.length; i++) {
                        const a = list[i];
                        if (a.__xnoptUrl) {
                            // React may have put the t.co href back on this node.
                            if (a.getAttribute('href') !== a.__xnoptUrl) fix(a, a.__xnoptUrl);
                            else showFull(a, a.__xnoptUrl);
                            continue;
                        }
                        const t = resolve(a);
                        if (t) fix(a, t);
                    }
                    widen(root);
                    fixMeta();
                };
                const schedule = (function () {
                    let timer = null;
                    return function (delay) {
                        if (timer) return;
                        timer = setTimeout(function () { timer = null; scan(); }, delay || 500);
                    };
                })();

                // Safety net: if React restored the t.co href between two scans, the click
                // goes straight to the real destination.
                document.addEventListener('click', function (ev) {
                    if (ev.defaultPrevented || ev.button !== 0) return;
                    const a = ev.target && ev.target.closest ? ev.target.closest(SEL) : null;
                    if (!a) return;
                    const t = dest(a) || a.__xnoptUrl;
                    if (!t) return;
                    // The href is normally already correct: let the browser handle the
                    // click (modifiers, middle-click, context menu). Intercept only when
                    // React has restored a t.co href between two scans.
                    if (a.getAttribute('href') === t) return;
                    ev.preventDefault();
                    ev.stopPropagation();
                    window.open(t, '_blank', 'noopener');
                }, true);

                scan();
                document.addEventListener('DOMContentLoaded', function () { schedule(300); });
                window.addEventListener('load', function () { schedule(300); });
                window.addEventListener('scroll', function () { schedule(700); }, { passive: true });
                try {
                    let buf = [], scheduled = false;
                    const drain = function () {
                        scheduled = false;
                        const batch = buf.splice(0, 200);
                        for (let i = 0; i < batch.length; i++) {
                            const n = batch[i];
                            if (n.matches && n.matches(SEL)) {
                                const t = resolve(n);
                                if (t) fix(n, t);
                            }
                            if (n.querySelectorAll) scan(n);
                        }
                        if (buf.length) {
                            scheduled = true;
                            requestAnimationFrame(drain);
                        } else {
                            schedule(500);
                        }
                    };
                    new MutationObserver(function (recs) {
                        for (let i = 0; i < recs.length; i++) {
                            const added = recs[i].addedNodes;
                            for (let j = 0; j < added.length; j++) {
                                const n = added[j];
                                if (n && n.nodeType === 1) buf.push(n);
                            }
                        }
                        if (scheduled) return;
                        scheduled = true;
                        requestAnimationFrame(drain);
                    }).observe(document.documentElement, { childList: true, subtree: true });
                } catch (e) { error(e); }
            }
        } catch (e) { error(e); }

    };



// ---- ViolentMonkey menu: optimisation toggles (values stored per origin) ----
try {
    if (typeof GM_registerMenuCommand === 'function') {
        const on = function (k) { try { return localStorage.getItem(k) !== '0'; } catch (e) { return true; } };
        const debugOn = function () { try { return localStorage.getItem('__xnopt_debug') === '1'; } catch (e) { return false; } };
        const toggle = function (k) {
            try { localStorage.setItem(k, on(k) ? '0' : '1'); } catch (e) { return; }
            location.reload();
        };
        GM_registerMenuCommand('Show full posts: ' + (on('__xnopt_unfold') ? 'ON' : 'OFF'), function () { toggle('__xnopt_unfold'); });
        GM_registerMenuCommand('Show more replies: ' + (on('__xnopt_replies') ? 'ON' : 'OFF'), function () { toggle('__xnopt_replies'); });
        GM_registerMenuCommand('Display real links: ' + (on('__xnopt_unshorten') ? 'ON' : 'OFF'), function () { toggle('__xnopt_unshorten'); });
        GM_registerMenuCommand('Hide promoted tweets: ' + (on('__xnopt_css') ? 'ON' : 'OFF'), function () { toggle('__xnopt_css'); });
        GM_registerMenuCommand('Block Metrics: ' + (on('__xnopt_metrics') ? 'ON' : 'OFF'), function () { toggle('__xnopt_metrics'); });

        GM_registerMenuCommand('Debug mode: ' + (debugOn() ? 'ON' : 'OFF'), function () {
            try { localStorage.setItem('__xnopt_debug', debugOn() ? '0' : '1'); } catch (e) { return; }
            location.reload();
        });
    }
} catch (e) { console.error(e); }

(async () => {
    try {
        // Wait for X's CSP nonce, but never forever: if it never shows up, inject
        // without one (the browser may block it, but the script must not hang).
        const findNonceScript = () => document.querySelector('script[nonce]');
        let existingScript = findNonceScript();
        if (!existingScript) {
            if (DEBUG) console.log('No script[nonce] found, waiting up to 5 s...');
            const deadline = Date.now() + 5000;
            while (!existingScript && Date.now() < deadline) {
                await new Promise(r => setTimeout(r, 25));
                existingScript = findNonceScript();
            }
        }

        const script = document.createElement('script');
        if (existingScript && existingScript.nonce) script.setAttribute('nonce', existingScript.nonce);
        script.textContent = `(${patch.toString()})()`;
        // Must be appended to <html> (documentElement) since <head>/<body> don't exist yet at document-start
        (document.documentElement || document.head || document).prepend(script);
        script.remove();
        setTimeout(function () {
            try {
                if (!document.documentElement.hasAttribute('data-xnopt-alive')) {
                    console.warn('[xnopt] page injection blocked (CSP)');
                }
            } catch (e) {}
        }, 1000);
        if (DEBUG) console.log('Script inserted');
    } catch (e) {
        if (DEBUG) console.error(e);
    }
})();

} catch (e) {
    if (DEBUG) console.error(e);
}


})();