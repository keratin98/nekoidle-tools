// ==UserScript==
// @name         估值工艺
// @namespace    nekoidle.suite
// @version      2.3.10
// @description  只读工具集合：加工上限、资产统计、历史记录估值、研究效率。市场图标显示原始最低收购价；全局行情由「行情拉取」栏目统一管理（上线与定时自动拉取默认均关闭），并展示缓存的左一右一。研究效率按当前角色期望估算经典研究资料路径；炼金耗时计入研究阶差加成；估值方式区分市场售价（左一）与市场销价（右一），历史记录可分开选择生产物/消耗物估值；物品详情可单独拉取行情；工具栏目可折叠；检查更新栏目支持页内检查版本。不会自动点击、不会进行游戏操作。
// @author       NEKOIDLE 数据包
// @match        https://nekoidle.com/*
// @match        https://www.nekoidle.com/*
// @run-at       document-end
// @grant        none
// @noframes
// @updateURL    https://raw.githubusercontent.com/keratin98/nekoidle-tools/latest/%E4%BC%B0%E5%80%BC%E5%B7%A5%E8%89%BA.user.js
// @downloadURL  https://raw.githubusercontent.com/keratin98/nekoidle-tools/latest/%E4%BC%B0%E5%80%BC%E5%B7%A5%E8%89%BA.user.js
// ==/UserScript==
/*
 * 估值工艺 v2.3.10
 * ────────────────────────────────────────────────
 * 只读脚本，内部保留七个相互独立的模块：
 *   1. 加工上限（nkc-）：生产 / 烹饪 / 炼金上限与预计耗时
 *   2. 资产统计（nka-）：背包、货币、市场在售与求购冻结
 *   3. 历史记录估值（nkr-）：日志卡片估值与物品图标总价
 *   4. 通用功能（nkgu-）：检查更新栏目、工具栏目折叠
 *   5. 市场收购价（nkm-）：市场商品图标左下角显示原始最低收购价
 *   6. 研究效率（nke-）：设置页内按当前角色期望估算经典研究资料路径
 *   7. 单物品行情（nkm-）：物品详情按需单独拉取单条行情
 *   8. 行情拉取（nkm-）：统一管理全局行情的上线/定时拉取与缓存左一右一展示
 *
 * 资产统计与历史记录估值共用 window.__NK_MARKET__，行情只拉一次。
 * 全局行情仅由「行情拉取」栏目管理（上线自动拉取与定时全局拉取默认均关闭，定时可选 5/10/30/60 分钟或不自动拉取），其他栏目只读取缓存。
 * 市场销价（右一）= 最高求购价（原始价，不扣税）；市场售价（左一）= 最低出售价（原始价，不扣税）；无对应挂单或行情不可用时回退出售价。
 * 市场图标显示的是原始最低收购价，不扣税，仅用于市场界面展示。
 * v2.2.5 修正（已继承）：市场页渲染后补装饰；游戏 WebSocket 未 OPEN 时不发送行情请求，避免「连接状态：NULL」弹窗。
 * v2.2.6 更新：@updateURL/@downloadURL 改为稳定的 latest 标签地址，不再随版本号换文件名。
 * v2.2.7 修复：v2.2.6 过渡版本误用空壳导致功能丢失；本版恢复完整脚本，旧地址与稳定地址均提供完整内容。
 * v2.2.8 修复：任务直接产出喵点（物品 ID 1）时，历史记录估值按 1:1 计入收益；检查更新栏目增加页内版本检查（稳定地址读不到时自动改用 GitHub API / jsDelivr）。
 * v2.3.0 新增：设置 → 其他 →「研究效率」面板，按当前角色期望估算经典研究资料路径的耗时、单位时间产出与步骤次数；时间段复用 nkr_span，全程只读。
 * v2.3.1 修复：炼金操作预计耗时按游戏实际口径计算（研究基础 8 秒，点金/分解 16 秒，其余 20 秒），并计入研究效率与炼金阶差转化加成。
 * v2.3.2 新增：设置 → 其他中的脚本工具栏目支持折叠；估值方式新增「市场售价（左一）」，与「市场销价（右一）」区分，共用同一次行情缓存，不额外请求 API。
 * v2.3.3 调整：市场销价（右一）不再扣 2% 税，与市场售价（左一）均使用原始挂单价；折叠按钮改为明确的「▾ 折叠 / ▸ 展开」文字，并对旧版已注入栏目补挂按钮。
 * v2.3.4 调整：资产统计标题与其他工具栏目统一，刷新按钮与更新时间移入可折叠内容，折叠时只保留标题与折叠按钮。
 * v2.3.5 调整：历史记录估值支持生产物/消耗物分别选择估值方式；物品详情菜单增加「拉取行情」按钮，可单独拉取该物品最新行情。
 * v2.3.6 修复：单物品「拉取行情」仅删除该物品本地缓存并请求单条行情，不再误清整份市场缓存；失败时恢复原缓存。
 * v2.3.7 新增：「行情拉取」栏目统一管理全局行情（上线自动拉取开关、5/10/30/60 分钟或不自动拉取、手动立即拉取、缓存左一右一完整列表与搜索）；其他栏目不再主动拉取行情。
 * v2.3.8 调整：「上线自动拉取」默认关闭（需手动开启），避免进页面时因整市场行情导致卡顿。
 * v2.3.9 优化：合并行情到达后的重复全量重算（150ms 防抖）、行情缓存列表默认仅渲染前 50 行且隐藏时不渲染、加工上限与市场标签的 DOM 监听降频。
 * v2.3.10 调整：「定时全局拉取」默认改为「不自动拉取」；「立即拉取」按钮明确显示 立即拉取 / 拉取中… / 拉取成功 / 拉取失败，成功与失败 10 秒后恢复。
 * 详细变更记录见同目录「更新日志.md」。
 */
/* ==================== 通用：脚本工具栏目折叠 ==================== */(function () {
    'use strict';

    const KEY = 'nkgu_collapsed';
    const CSS_ID = 'nkgu-collapse-style';
    const readState = () => {
        try {
            const obj = JSON.parse(localStorage.getItem(KEY) || '{}');
            return obj && typeof obj === 'object' ? obj : {};
        } catch (e) { return {}; }
    };
    const writeState = obj => {
        try { localStorage.setItem(KEY, JSON.stringify(obj)); } catch (e) { /* 忽略 */ }
    };

    let collapsed = readState();

    function injectCSS() {
        if (document.getElementById(CSS_ID)) return;
        const st = document.createElement('style');
        st.id = CSS_ID;
        st.textContent = `
.nkgu-collapse-btn { margin-left: auto; flex: 0 0 auto; align-self: center; height: 18px; padding: 0 7px; line-height: 16px; font-size: 11px; font-family: inherit; color: inherit; opacity: .8; background: rgba(0, 0, 0, .3); border: 1px solid rgba(var(--r), var(--g), var(--b), .28); border-radius: 4px; cursor: pointer; user-select: none; white-space: nowrap; }
.nkgu-collapse-btn:hover { opacity: 1; color: #74F9BC; border-color: #74F9BC; }
.nkgu-collapsed > *:not(.section-title) { display: none !important; }
`;
        document.head.appendChild(st);
    }

    function apply(sec, key, btn) {
        const off = !!collapsed[key];
        sec.classList.toggle('nkgu-collapsed', off);
        if (btn) {
            btn.textContent = off ? '▸ 展开' : '▾ 折叠';
            btn.title = off ? '展开此栏目' : '折叠此栏目';
            btn.setAttribute('aria-expanded', off ? 'false' : 'true');
        }
    }

    function attach(sec, key) {
        if (!sec || !key || sec.dataset.nkguCollapse) return;
        const title = sec.querySelector('.section-title');
        if (!title) return;
        injectCSS();
        sec.dataset.nkguCollapse = key;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'nkgu-collapse-btn';
        btn.addEventListener('click', e => {
            e.preventDefault();
            e.stopPropagation();
            collapsed = readState();
            collapsed[key] = !collapsed[key];
            writeState(collapsed);
            apply(sec, key, btn);
        });
        title.appendChild(btn);
        apply(sec, key, btn);
    }

    window.__NK_TOOL_COLLAPSE__ = { attach: attach, key: KEY };
})();
/* ==================== 模块 1：加工上限 ==================== */(function () {
    'use strict';

    const VERSION = '2.3.10';
    const TAG = '[加工上限]';
    const DEBOUNCE = 250;
    const RESCAN_MS = 15000;
    const OBS_SELECTORS = [
        '.active-container', '.active-queue', '.page',
        '.action-modal-content', '.modal-root', '.cooking-page', '.alchemy-page', '.production-page'
    ];

    // 重复加载保护：两条 @match 同时命中也只跑一份
    if (window.__NK_CRAFTLIMIT__) {
        console.warn(TAG, '已经加载过，跳过这一次重复注入');
        return;
    }

    const ZW = /[\u200b\u200c\u200d\ufeff]/g;
    const cleanName = s => String(s == null ? '' : s).replace(ZW, '').trim();

    const fmt = n => (n === Infinity) ? '∞'
        : (n == null || !isFinite(n)) ? '—'
        : Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

    function fmtShort(n) {
        if (n === Infinity) return '∞';
        if (!isFinite(n)) return '—';
        if (n >= 100000000) return (n / 100000000).toFixed(1) + '亿';
        if (n >= 10000) return (n / 10000).toFixed(1) + '万';
        return fmt(n);
    }

    function durLong(sec) {
        if (!isFinite(sec) || sec <= 0) return '—';
        const m = Math.floor(sec / 60), s = Math.round(sec % 60);
        if (m < 60) return m ? m + ' 分' + (s ? ' ' + s + ' 秒' : '') : s + ' 秒';
        const h = Math.floor(m / 60), mm = m % 60;
        if (h < 24) return h + ' 小时' + (mm ? ' ' + mm + ' 分' : '');
        return Math.floor(h / 24) + ' 天 ' + (h % 24) + ' 小时';
    }

    function durSec(sec) {
        if (!isFinite(sec) || sec <= 0) return '—';
        if (sec < 10) return sec.toFixed(2) + ' 秒';
        if (sec < 60) return sec.toFixed(1) + ' 秒';
        return durLong(sec);
    }

    /* 队列角标用的紧凑耗时：7分21秒 / 3时05分 / 2天3时 */
    function durShort(sec) {
        if (!isFinite(sec) || sec <= 0) return '—';
        sec = Math.round(sec);
        const d = Math.floor(sec / 86400);
        const h = Math.floor((sec % 86400) / 3600);
        const m = Math.floor((sec % 3600) / 60);
        const s = sec % 60;
        const pad = n => (n < 10 ? '0' + n : String(n));
        if (d > 0) return d + '天' + (h ? h + '时' : '');
        if (h > 0) return h + '时' + (m ? pad(m) + '分' : '');
        if (m > 0) return m + '分' + (s ? pad(s) + '秒' : '');
        return s + '秒';
    }

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[c]);
    }

    function game() {
        try {
            if (typeof UI === 'undefined' || !UI || !UI.game) return null;
            if (typeof Data === 'undefined' || !Data || !Data.actions) return null;
            return UI.game;
        } catch (e) { return null; }
    }

    function itemName(id) {
        try {
            const def = (UI.game && UI.game.getItem(id)) || (Data.items && Data.items[id]);
            return def ? cleanName(def.name) : ('#' + id);
        } catch (e) { return '#' + id; }
    }

    /* ---------------- 材料 / 次数 ---------------- */

    function limitFromCosts(costs, getHave) {
        let max = Infinity;
        const rows = [];
        (costs || []).forEach(c => {
            const have = getHave(c.itemId, c.enh || 0);
            const qty = +c.qty;
            const n = qty > 0 ? Math.floor(have / qty) : Infinity;
            rows.push({ itemId: c.itemId, qty: qty, baseQty: c.baseQty, enh: c.enh || 0, have: have, max: n });
            if (n < max) max = n;
        });
        return {
            max: isFinite(max) ? max : Infinity,
            rows: rows,
            bottleneck: rows.reduce((best, r) => (!best || r.max < best.max ? r : best), null)
        };
    }

    function inventoryStock(g) {
        const stock = new Map();
        (g.inventory || []).forEach(it => {
            if (!it || !(it.quantity > 0)) return;
            const key = it.item + '|' + (it.enhancement || 0);
            stock.set(key, (stock.get(key) || 0) + it.quantity);
        });
        return stock;
    }

    function stockHave(stock, itemId, enh) {
        return stock.get(itemId + '|' + (enh || 0)) || 0;
    }

    function deductCosts(stock, costs, count) {
        if (!(count > 0) || !isFinite(count)) return;
        (costs || []).forEach(c => {
            const key = c.itemId + '|' + (c.enh || 0);
            stock.set(key, Math.max(0, (stock.get(key) || 0) - c.qty * count));
        });
    }

    function sigOf(r) {
        if (!r) return '';
        return [
            r.kind, r.label, r.pendingSecondary ? 1 : 0, r.max,
            r.multiplier || 1, r.maxMultiplier || 1,
            (r.limits || []).map(x => x.m + ':' + x.max).join(','),
            isFinite(r.seconds) ? (+r.seconds).toFixed(3) : '-',
            r.succ, r.blocked ? 1 : 0, r.noQueue ? 1 : 0,
            (r.rows || []).map(x => x.itemId + ':' + x.qty + ':' + x.have + ':' + x.max).join(',')
        ].join('|');
    }

    /* ---------------- 三种玩法的计算 ---------------- */

    /* 批量工序信息：最高倍率 / 研究等级 / 熟练度（旧版本没有该机制时安全回退为 1 倍） */
    function batchInfo(g, action) {
        let maxMul = 1, researchLv = 0, prof = 0;
        try {
            if (action && +action.action === 6 && typeof UI.getCraftBatchMaxMultiplier === 'function') {
                let st = {};
                try {
                    const info = g.getLevelInfo(action.action);
                    if (typeof UI.getActionLevelState === 'function') {
                        st = UI.getActionLevelState(action, info) || {};
                    }
                } catch (e) { st = {}; }
                maxMul = Math.max(1, Math.min(5, Math.floor(+UI.getCraftBatchMaxMultiplier(action, st)) || 1));
            }
        } catch (e) { maxMul = 1; }
        try {
            if (typeof UI.getCraftBatchResearchLevel === 'function') {
                researchLv = Math.max(0, +UI.getCraftBatchResearchLevel() || 0);
            }
        } catch (e) { researchLv = 0; }
        try {
            prof = +(g.proficiency && g.proficiency.action && g.proficiency.action[action.id]) || 0;
        } catch (e) { prof = 0; }
        return { maxMul: maxMul, researchLv: researchLv, prof: prof };
    }

    function productionSpec(g, action, multiplier) {
        const mul = Math.max(1, Math.min(5, Math.floor(+multiplier) || 1));
        const baseCosts = (action.requirements || []).map(r => ({
            itemId: r.itemId, qty: +r.quantity, enh: 0
        }));
        const costs = baseCosts.map(c => ({
            itemId: c.itemId, qty: c.qty * mul, baseQty: c.qty, enh: c.enh
        }));
        const lim = limitFromCosts(costs, (id, enh) => g.getItemQuantity(id, enh));

        // 每个已解锁倍率下的材料上限（用于卡片 / 详情提示）
        const batch = batchInfo(g, action);
        const limits = [];
        for (let m = 1; m <= batch.maxMul; m++) {
            const scaled = baseCosts.map(c => ({ itemId: c.itemId, qty: c.qty * m, enh: c.enh }));
            const one = limitFromCosts(scaled, (id, enh) => g.getItemQuantity(id, enh));
            limits.push({ m: m, max: one.max, bottleneck: one.bottleneck });
        }

        let seconds = 0, succ = 1, blocked = false;
        try {
            const info = g.getLevelInfo(action.action);
            const st = (typeof UI.getActionLevelState === 'function')
                ? (UI.getActionLevelState(action, info) || {}) : {};
            blocked = !!(st.blocked || st.status === 'red');
            if (!blocked) {
                succ = st.successRate == null ? 1 : Math.max(0.01, Math.min(1, +st.successRate / 100));
                let eff = 1;
                try {
                    const fac = g.getResearchFacilityIdForAction
                        ? g.getResearchFacilityIdForAction(action) : undefined;
                    eff = g.getEfficiency(action.type, fac) || 1;
                } catch (e) {
                    try { eff = g.getEfficiency(action.type) || 1; } catch (e2) { eff = 1; }
                }
                seconds = (action.time / 1000) / eff * (st.timeRate || 1);
            }
        } catch (e) {
            seconds = action.time / 1000;
        }

        return {
            kind: 'production', label: cleanName(action.name), action: action,
            costs: costs, baseCosts: baseCosts,
            multiplier: mul, maxMultiplier: batch.maxMul, limits: limits,
            max: lim.max, rows: lim.rows, bottleneck: lim.bottleneck,
            seconds: seconds, succ: succ, blocked: blocked,
            totalSeconds: (seconds > 0 && lim.max !== Infinity) ? (lim.max * seconds / succ) : 0
        };
    }

    function cookingSpec(g, recipe) {
        const costs = (recipe.ingredients || []).map(i => ({
            itemId: i.itemId, qty: i.quantity, enh: 0
        }));
        const lim = limitFromCosts(costs, (id, enh) => g.getItemQuantity(id, enh));

        let seconds = 0, succ = 1, blocked = false;
        try {
            const st = (typeof UI.getCookingLevelState === 'function')
                ? (UI.getCookingLevelState(recipe) || {}) : {};
            blocked = !!st.blocked;
            if (!blocked) {
                succ = st.successRate == null ? 1 : Math.max(0.01, Math.min(1, +st.successRate / 100));
                let eff = 1;
                try { eff = g.getEfficiency(9, 12) || 1; } catch (e) { eff = 1; }
                seconds = (recipe.time / 1000) / eff * (st.timeRate || 1);
            }
        } catch (e) {
            seconds = recipe.time / 1000;
        }

        return {
            kind: 'cooking', label: cleanName(recipe.name), recipe: recipe,
            costs: costs, max: lim.max, rows: lim.rows, bottleneck: lim.bottleneck,
            seconds: seconds, succ: succ, blocked: blocked,
            totalSeconds: (seconds > 0 && lim.max !== Infinity) ? (lim.max * seconds / succ) : 0
        };
    }

    /*
     * 炼金操作号：
     *   原子  1 点金 / 2 分解 / 6 研究
     *   神秘  3 提纯 / 4 还原 / 5 转换
     *   禁忌  6 蚀刻 / 8 净化（不占队列）
     *   量子  9 升级
     */
    function alchemySpec(g, key, info) {
        key = +key;
        if (!info || !info.item) return null;

        const itemId = +info.item;
        const itemDef = g.getItem(itemId);
        if (!itemDef) return null;

        const enh = +info.enhancement || 0;
        let costs = [];
        let label = '';
        let baseSeconds = 20;
        let noQueue = false;
        let succ = 1;

        if (key === 0) {
            if (+info.type === 1) {
                costs = [{ itemId: itemId, qty: itemDef.auri || 1, enh: enh }];
                label = '点金'; baseSeconds = 16;
            } else if (+info.type === 2) {
                costs = [{ itemId: itemId, qty: 1, enh: enh }];
                label = '分解'; baseSeconds = 16;
            } else if (+info.type === 6) {
                costs = [{ itemId: itemId, qty: 1, enh: enh }];
                label = '研究'; baseSeconds = 8;
            } else {
                return null;
            }
        } else if (key === 1) {
            const op = { 3: 'up', 4: 'down', 5: 'change' }[+info.type];
            if (!op) return null;
            const def = Data.alchemyOccultism && Data.alchemyOccultism[itemId]
                && Data.alchemyOccultism[itemId][op];
            if (!def) return null;
            costs = [{ itemId: itemId, qty: def.quantity || 1, enh: enh }];
            label = { up: '提纯', down: '还原', change: '转换' }[op];
            baseSeconds = 20;
        } else if (key === 2) {
            if (+info.type === 6) {
                costs = [{ itemId: 1200, qty: 10, enh: 0 }];
                label = '蚀刻'; noQueue = true; baseSeconds = 0;
            } else if (+info.type === 8) {
                costs = [{ itemId: 1200, qty: 3, enh: 0 }];
                label = '净化'; noQueue = true; baseSeconds = 0;
            } else {
                return null;
            }
        } else if (key === 3) {
            label = '升级'; baseSeconds = 20;
            if (!info.secondaryItem) {
                return {
                    kind: 'alchemy', label: label, pendingSecondary: true,
                    costs: [], rows: [], max: 0, bottleneck: null,
                    seconds: 0, succ: 1, blocked: false, noQueue: false, totalSeconds: 0
                };
            }
            const list = Data.alchemyQuantum && Data.alchemyQuantum[itemId];
            const recipe = list && list.find(r => r.secondary == info.secondaryItem);
            if (!recipe) return null;
            costs = [
                { itemId: itemId, qty: 1, enh: enh },
                { itemId: +recipe.secondary, qty: recipe.quantity, enh: 0 }
            ];
            succ = Math.max(0.01, Math.min(1, (+recipe.rate || 100) / 100));
        } else {
            return null;
        }

        const lim = limitFromCosts(costs, (id, e) => g.getItemQuantity(id, e));
        let eff = 1;
        try {
            const v = Number(g.getEfficiency(10, 13)) || 1;
            eff = v > 0 ? v : 1;
        } catch (e) { eff = 1; }
        /* 炼金阶差转化：与游戏队列/弹窗一致，作为耗时独立除项 */
        let over = 1;
        try {
            if (typeof g.getAlchemyOverLevelMultiplier === 'function') {
                const v = Number(g.getAlchemyOverLevelMultiplier(itemDef.grade)) || 1;
                over = v > 0 ? v : 1;
            }
        } catch (e) { over = 1; }
        const seconds = baseSeconds > 0 ? baseSeconds / eff / over : 0;

        return {
            kind: 'alchemy', label: label, costs: costs,
            max: lim.max, rows: lim.rows, bottleneck: lim.bottleneck,
            seconds: seconds, succ: succ, blocked: false, noQueue: noQueue,
            totalSeconds: (seconds > 0 && lim.max !== Infinity) ? lim.max * seconds : 0
        };
    }

    /* ---------------- 查询队列项目对应的配方 ---------------- */

    function queueSpec(g, q) {
        if (!q) return null;

        if (q.type === 'action') {
            const action = g.getAction(q.id);
            return (action && +action.type === 7)
                ? productionSpec(g, action, q.multiplier) : null;
        }

        if (q.type === 'cooking') {
            const recipe = Data.cookingRecipes && Data.cookingRecipes[q.id];
            return recipe ? cookingSpec(g, recipe) : null;
        }

        if (q.type === 'alchemy') {
            const op = +q.id;
            const item = q.item || {};
            let key, type;
            if (op === 1 || op === 2 || op === 6) { key = 0; type = op; }
            else if (op === 3 || op === 4 || op === 5) { key = 1; type = op; }
            else if (op === 9) { key = 3; type = 9; }
            else return null;
            return alchemySpec(g, key, {
                item: item.primaryItem,
                enhancement: item.enhancement || 0,
                type: type,
                secondaryItem: item.secondaryItem
            });
        }

        return null;
    }

    /* 队列顺序模拟：从队首开始，按剩余次数预留前面项目的材料 */
    function queueResults(g) {
        const map = new Map();
        const queue = Array.isArray(g.queue) ? g.queue : [];
        const stock = inventoryStock(g);
        for (let i = 0; i < queue.length; i++) {
            const spec = queueSpec(g, queue[i]);
            if (!spec) continue;

            const seq = limitFromCosts(spec.costs, (id, enh) => stockHave(stock, id, enh));
            if (i > 0) {
                const indep = limitFromCosts(spec.costs, (id, enh) => g.getItemQuantity(id, enh));
                map.set(i, { spec: spec, indep: indep, seq: seq });
            }

            const q = queue[i];
            let remaining = q.remaining;
            if (remaining == null) remaining = q.count;
            const planned = (remaining == null || remaining === -1)
                ? seq.max : Math.min(remaining, seq.max);
            deductCosts(stock, spec.costs, planned);
        }
        return map;
    }

    /* ---------------- 内嵌样式 ---------------- */

    const CSS = `
.nkc-chip{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;
  height:20px;padding:0 5px;border-radius:4px;font-size:10.5px;font-weight:700;
  white-space:nowrap;cursor:help;font-variant-numeric:tabular-nums;letter-spacing:.2px;
  background:rgba(61,219,192,.16);color:#7ff0d4;border:1px solid rgba(61,219,192,.42)}
.nkc-chip.warn{background:rgba(251,191,36,.14);color:#fcd34d;border-color:rgba(251,191,36,.42)}
.nkc-chip.bad{background:rgba(248,113,113,.14);color:#fca5a5;border-color:rgba(248,113,113,.42)}
.select-action-card .nkc-chip{position:absolute;right:8px;bottom:8px;z-index:2}
.action-queue-top .nkc-chip,.action-title .nkc-chip{height:18px;font-size:10px;line-height:16px}
.nkc-cook-chip{margin-left:4px;font-size:10.5px;font-weight:700;color:#7ff0d4;
  font-variant-numeric:tabular-nums}
.nkc-cook-chip.bad{color:#fca5a5}
.nkc-cook-chip.warn{color:#fcd34d}
.nkc-inline-limit{font-size:10.5px;font-weight:700;color:#7ff0d4;font-variant-numeric:tabular-nums}
.nkc-block{margin:8px 0 2px;padding:8px 10px;border-radius:8px;
  background:rgba(61,219,192,.05);border:1px solid rgba(61,219,192,.22);
  font-size:12.5px;line-height:1.7;color:#cfe6e0}
.nkc-block .nkc-h{font-size:11px;color:#7fd6c4;letter-spacing:.5px;margin-bottom:3px}
.nkc-block b{color:#5eead4;font-variant-numeric:tabular-nums}
.nkc-block .warn{color:#fcd34d}
.nkc-block .bad{color:#fca5a5}
.nkc-block .nkc-dim{font-size:11px;color:#82a79c;margin-top:3px;letter-spacing:.2px}
.nkc-mats{margin-top:5px;padding-top:4px;border-top:1px dashed rgba(61,219,192,.18)}
.nkc-mat{display:flex;justify-content:space-between;gap:10px;font-size:11.5px;
  color:#b9d8cf;font-variant-numeric:tabular-nums}
.nkc-mat .nkc-mat-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nkc-mat .nkc-mat-val{color:#8fb8ad;white-space:nowrap}
.nkc-mat b{color:#5eead4}
.nkc-alchemy{margin:0 8px 8px;padding:6px 9px;border-radius:7px;
  background:rgba(61,219,192,.05);border:1px solid rgba(61,219,192,.22);
  font-size:11.5px;line-height:1.65;color:#cfe6e0}
.nkc-alchemy .nkc-h{font-size:10.5px;color:#7fd6c4;letter-spacing:.5px;margin-bottom:2px}
.nkc-alchemy b{color:#5eead4;font-variant-numeric:tabular-nums}
.nkc-alchemy .nkc-dim{font-size:10.5px;color:#82a79c;margin-top:2px}
.cooking-detail .nkc-block{margin-top:6px}
`;

    function injectCSS() {
        if (document.getElementById('nkc-style')) return;
        const st = document.createElement('style');
        st.id = 'nkc-style';
        st.textContent = CSS;
        document.head.appendChild(st);
    }

    /* ---------------- 小标签 ---------------- */

    function chipClass(result) {
        if (result.blocked) return 'nkc-chip bad';
        if (!(result.max > 0)) return 'nkc-chip bad';
        if (result.max < 10) return 'nkc-chip warn';
        return 'nkc-chip';
    }

    function chipText(result, withTime) {
        if (result.pendingSecondary) return '待选材料';
        let text = (result.multiplier > 1 ? '×' + result.multiplier + ' ' : '') + fmtShort(result.max) + '次';
        if (withTime && result.max !== Infinity && result.totalSeconds > 0) {
            text += ' · ' + durShort(result.totalSeconds);
        }
        return text;
    }

    function chipTitle(result, extra) {
        const parts = [];
        if (result.pendingSecondary) {
            parts.push('请先选择次要材料');
        } else {
            parts.push('库存材料最多可做 ' + fmt(result.max) + ' 次' +
                (result.multiplier > 1 ? '（当前批量 ×' + result.multiplier + '）' : ''));
            if (result.maxMultiplier > 1) {
                parts.push('批量工序最高 ' + result.maxMultiplier + ' 倍');
                if (result.limits && result.limits.length) {
                    parts.push(result.limits.map(x => x.m + '倍 ' + fmt(x.max) + ' 次').join(' / '));
                }
            }
            if (result.seconds > 0) {
                parts.push('单次 ' + durSec(result.seconds));
                if (result.max > 0) parts.push('预计 ' + durLong(result.totalSeconds));
            }
            if (result.noQueue) parts.push('不占用行动队列');
            if (result.blocked) parts.push('等级不足，暂时无法执行');
            else if (result.succ < 1) {
                if (result.kind === 'alchemy') {
                    parts.push('成功率 ' + Math.round(result.succ * 100) + '%，失败仅消耗次要材料');
                } else {
                    parts.push('成功率 ' + Math.round(result.succ * 100) + '%，失败不消耗材料，预计耗时已计入重试');
                }
            }
            if (result.bottleneck) {
                const b = result.bottleneck;
                parts.push('瓶颈：' + itemName(b.itemId) + '（需 ' + fmt(b.qty) + ' / 有 ' + fmt(b.have) + '）');
            }
        }
        if (extra) parts.push(extra);
        return parts.join(' · ');
    }

    function applyChip(chip, result, extra, withTime) {
        const text = chipText(result, withTime);
        const cls = chipClass(result);
        const title = chipTitle(result, extra);
        if (chip.textContent !== text) chip.textContent = text;
        if (chip.className !== cls) chip.className = cls;
        if (chip.title !== title) chip.title = title;
    }

    function ensureChip(parent, insertBefore) {
        if (!parent) return null;
        let chip = parent.querySelector('.nkc-chip');
        if (!chip) {
            chip = document.createElement('span');
            chip.className = 'nkc-chip';
            if (insertBefore && insertBefore.parentNode === parent) {
                parent.insertBefore(chip, insertBefore);
            } else {
                parent.appendChild(chip);
            }
        }
        return chip;
    }

    /* ---------------- 大块内容 ---------------- */

    function blockHTML(result, title) {
        if (!result) return '';

        let html = '<div class="nkc-h">' + esc(title || '加工上限') +
            (result.label && result.kind === 'alchemy' ? ' · ' + esc(result.label) : '') + '</div>';

        if (result.pendingSecondary) {
            return html + '<div class="nkc-dim">请先选择次要材料，再计算可加工次数。</div>';
        }

        if (result.blocked) {
            html += '<div class="bad">等级不足，暂时无法执行；库存材料上限 ' + fmt(result.max) + ' 次</div>';
        } else {
            html += '<div>库存最多可做 <b>' + fmt(result.max) + '</b> 次' +
                (result.multiplier > 1 ? '（当前批量 ×' + result.multiplier + '）' : '') + '</div>';
        }

        if (result.maxMultiplier > 1) {
            html += '<div class="nkc-dim">批量工序最高 <b>' + result.maxMultiplier +
                '</b> 倍' + (result.multiplier > 1 ? ' · 当前 ×' + result.multiplier : '') +
                '（倍率放大材料消耗，不缩短单次耗时）</div>';
            html += '<div class="nkc-mats">';
            (result.limits || []).forEach(x => {
                html += '<div class="nkc-mat"><span class="nkc-mat-name">' + x.m + ' 倍' +
                    (x.m === result.multiplier ? '（当前）' : '') + '</span>' +
                    '<span class="nkc-mat-val">' +
                    (x.bottleneck ? '瓶颈 ' + esc(itemName(x.bottleneck.itemId)) + ' · ' : '') +
                    '<b>' + fmtShort(x.max) + ' 次</b></span></div>';
            });
            html += '</div>';
        }

        if (result.seconds > 0) {
            html += '<div>单次 <b>' + durSec(result.seconds) + '</b>';
            if (result.max > 0) html += ' · 预计 <b>' + durLong(result.totalSeconds) + '</b>';
            html += '</div>';
        } else if (result.noQueue) {
            html += '<div class="nkc-dim">不占用行动队列，可立即执行</div>';
        }

        if (!result.blocked && result.succ < 1) {
            html += '<div class="warn">成功率 ' + Math.round(result.succ * 100) +
                '%，失败不消耗材料；预计耗时已计入失败重试</div>';
        }

        if (result.rows && result.rows.length) {
            html += '<div class="nkc-mats">';
            result.rows.forEach(r => {
                const qtyText = (r.baseQty && result.multiplier > 1)
                    ? fmt(r.qty) + '（' + fmt(r.baseQty) + '×' + result.multiplier + '）'
                    : fmt(r.qty);
                html += '<div class="nkc-mat"><span class="nkc-mat-name">' +
                    esc(itemName(r.itemId)) + (r.enh ? ' +' + r.enh : '') + '</span>' +
                    '<span class="nkc-mat-val">需 ' + qtyText + ' · 有 ' + fmt(r.have) +
                    ' · <b>' + fmtShort(r.max) + ' 次</b></span></div>';
            });
            html += '</div>';
        }

        if (result.bottleneck) {
            html += '<div class="nkc-dim">瓶颈：' + esc(itemName(result.bottleneck.itemId)) + '</div>';
        }
        return html;
    }

    /* ---------------- 生产卡片 ---------------- */

    function decorateProduction(g) {
        const map = UI.actionMap;
        if (!map || typeof map.forEach !== 'function') return;
        map.forEach((card, key) => {
            if (!card || !card.isConnected) return;
            const m = /^7-(\d+)$/.exec(String(key));
            if (!m) return;
            const action = Data.actions[m[1]];
            if (!action || +action.type !== 7) return;
            const titleRow = card.querySelector('.action-card-title');
            if (!titleRow) return;
            // 旧版本把角标塞在标题行里，长配方名会被挤到换行；这里顺手清掉
            const stray = titleRow.querySelector('.nkc-chip');
            if (stray) stray.remove();
            // 角标绝对定位在卡片右下角的空白处，不占标题行宽度
            const chip = ensureChip(card);
            if (!chip) return;
            applyChip(chip, productionSpec(g, action));
        });
    }

    /* ---------------- 详情弹窗（生产） ---------------- */

    let productionIndex = null;
    function productionByName(name, lvHint) {
        if (!productionIndex) {
            productionIndex = Object.create(null);
            Object.keys(Data.actions).forEach(id => {
                const a = Data.actions[id];
                if (!a || +a.type !== 7) return;
                const n = cleanName(a.name);
                (productionIndex[n] || (productionIndex[n] = [])).push(a);
            });
        }
        const list = productionIndex[cleanName(name)];
        if (!list || !list.length) return null;
        if (list.length === 1) return list[0];
        if (lvHint != null) {
            for (let i = 0; i < list.length; i++) {
                if ((+list[i].level || 1) === lvHint) return list[i];
            }
        }
        return list[0];
    }

    function decorateActionModal(g) {
        document.querySelectorAll('.action-modal-content .modal-body').forEach(body => {
            const wrap = body.closest('.action-modal-content');
            const titleEl = wrap && wrap.querySelector('.modal-title');
            if (!titleEl) return;

            const raw = cleanName(titleEl.textContent);
            const idx = raw.indexOf(':');
            const name = idx >= 0 ? raw.slice(idx + 1).trim() : raw;
            const lvEl = wrap.querySelector('.action-level-value');
            const lvMatch = lvEl && /(\d+)/.exec(lvEl.textContent || '');
            const action = productionByName(name, lvMatch ? +lvMatch[1] : null);

            let block = body.querySelector('.nkc-detail-block');
            if (!action) { if (block) block.remove(); return; }

            // 批量工序：读取当前选中的加工倍数；倍率改变时立即重算
            let mul = 1;
            const checked = body.querySelector('input[name^="craft-multiplier"]:checked');
            if (checked) mul = Math.max(1, Math.min(5, Math.floor(+checked.value) || 1));
            if (!body.dataset.nkcMulBound) {
                body.dataset.nkcMulBound = '1';
                body.addEventListener('change', e => {
                    const t = e.target;
                    if (t && t.name && t.name.indexOf('craft-multiplier') === 0) schedule();
                });
            }

            const result = productionSpec(g, action, mul);
            const sig = sigOf(result);
            if (block && block.dataset.nkcSig === sig) return;

            if (!block) {
                block = document.createElement('div');
                block.className = 'modal-box-item nkc-detail-block';
                const anchor = body.querySelector('.modal-box-item');
                if (anchor) anchor.after(block);
                else body.prepend(block);
            }
            block.dataset.nkcSig = sig;
            block.innerHTML = '<div class="nkc-block">' + blockHTML(result, '加工上限') + '</div>';
        });
    }

    /* ---------------- 烹饪 ---------------- */

    function isCookingUnlocked(g, recipe) {
        if (!recipe.unlock_item) return true;
        const list = g.character && g.character.cookingUnlocked;
        if (!Array.isArray(list)) return false;
        return list.some(id => +id === +recipe.id);
    }

    function decorateCookingList(g) {
        document.querySelectorAll('.cooking-recipe-item').forEach(el => {
            const recipe = el._recipe;
            const levelRow = el.querySelector('.cooking-recipe-level');
            const oldChip = el.querySelector('.nkc-cook-chip');
            if (!recipe || !levelRow || !isCookingUnlocked(g, recipe)) {
                if (oldChip) oldChip.remove();
                return;
            }
            const result = cookingSpec(g, recipe);
            let chip = oldChip;
            if (!chip) {
                chip = document.createElement('span');
                chip.className = 'nkc-cook-chip';
                levelRow.appendChild(chip);
            }
            const text = ' · 材料' + fmtShort(result.max);
            const cls = 'nkc-cook-chip' + (result.blocked || !(result.max > 0) ? ' bad'
                : (result.max < 10 ? ' warn' : ''));
            const title = chipTitle(result);
            if (chip.textContent !== text) chip.textContent = text;
            if (chip.className !== cls) chip.className = cls;
            if (chip.title !== title) chip.title = title;
        });
    }

    function decorateCookingDetail(g) {
        document.querySelectorAll('.cooking-detail').forEach(panel => {
            const page = panel.closest('.cooking-page');
            const recipe = page && page._activeRecipe;
            let wrap = panel.querySelector('.nkc-cook-detail');

            if (!recipe || !isCookingUnlocked(g, recipe)) {
                if (wrap) wrap.remove();
                return;
            }

            const result = cookingSpec(g, recipe);
            const sig = sigOf(result);
            if (wrap && wrap.dataset.nkcSig === sig) return;

            if (!wrap) {
                wrap = document.createElement('div');
                wrap.className = 'cooking-detail-section nkc-cook-detail';
                const header = panel.querySelector('.cooking-detail-header');
                if (header) header.after(wrap);
                else panel.prepend(wrap);
            }
            wrap.dataset.nkcSig = sig;
            wrap.innerHTML = '<div class="nkc-block">' + blockHTML(result, '加工上限') + '</div>';
        });
    }

    /* ---------------- 炼金 ---------------- */

    function alchemyFooterHTML(result) {
        let html = '<div class="nkc-h">' + esc(result.label || '炼金') + ' · 材料上限</div>';
        if (result.pendingSecondary) {
            return html + '<div class="nkc-dim">请先选择次要材料</div>';
        }
        html += '<div>库存可做 <b>' + fmt(result.max) + '</b> 次';
        if (result.seconds > 0) {
            html += ' · 单次 <b>' + durSec(result.seconds) + '</b>';
            if (result.max > 0) html += ' · 预计 <b>' + durLong(result.totalSeconds) + '</b>';
        } else if (result.noQueue) {
            html += ' · 不占队列';
        }
        html += '</div>';
        if (result.rows && result.rows.length > 1) {
            html += '<div class="nkc-mats">';
            result.rows.forEach(r => {
                html += '<div class="nkc-mat"><span class="nkc-mat-name">' +
                    esc(itemName(r.itemId)) + (r.enh ? ' +' + r.enh : '') + '</span>' +
                    '<span class="nkc-mat-val">需 ' + fmt(r.qty) + ' · 有 ' + fmt(r.have) +
                    ' · <b>' + fmtShort(r.max) + ' 次</b></span></div>';
            });
            html += '</div>';
        }
        if (result.succ < 1) {
            html += '<div class="nkc-dim">成功率 ' + Math.round(result.succ * 100) +
                '%，失败仅消耗次要材料</div>';
        }
        if (result.bottleneck) {
            html += '<div class="nkc-dim">瓶颈：' + esc(itemName(result.bottleneck.itemId)) +
                '（需 ' + fmt(result.bottleneck.qty) + ' / 有 ' + fmt(result.bottleneck.have) + '）</div>';
        }
        return html;
    }

    function decorateAlchemy(g) {
        const pages = UI.alchemyPages;
        const infos = UI.alchemyInfo || {};
        if (!pages) return;

        Object.keys(pages).forEach(key => {
            const page = pages[key];
            if (!page || !page.isConnected) return;

            const info = infos[key];
            const result = info ? alchemySpec(g, key, info) : null;
            let box = page.querySelector('.nkc-alchemy');

            if (!result) { if (box) box.remove(); return; }

            const sig = sigOf(result);
            if (box && box.dataset.nkcSig === sig) return;

            if (!box) {
                box = document.createElement('div');
                box.className = 'nkc-alchemy';
                page.appendChild(box);
            }
            box.dataset.nkcSig = sig;
            box.innerHTML = alchemyFooterHTML(result);
            box.title = chipTitle(result);
        });
    }

    /* ---------------- 队列 / 当前行动 ---------------- */

    function decorateQueue(g) {
        const map = queueResults(g);
        document.querySelectorAll('.action-queue-item').forEach(el => {
            const idx = +el._queueIndex;
            const entry = map.get(idx);
            const row = el.querySelector('.action-queue-top');
            const chip = el.querySelector('.nkc-chip');

            if (!entry || !row) {
                if (chip) chip.remove();
                return;
            }

            const btn = row.querySelector('.action-queue-btn');
            const target = chip || ensureChip(row, btn);
            if (!target) return;
            // 独立上限用 indep，但耗时 / 成功率 / 等级状态来自 spec，合并后悬停提示才完整
            const result = Object.assign({}, entry.spec, {
                max: entry.indep.max,
                rows: entry.indep.rows,
                bottleneck: entry.indep.bottleneck
            });
            // 耗时按当前显示的独立上限重算，保证「次数 · 时间」口径一致
            result.totalSeconds = (result.seconds > 0 && result.max !== Infinity)
                ? (result.max * result.seconds / result.succ) : 0;
            const q = g.queue && g.queue[idx];
            let remTxt = '';
            if (q) {
                const rem = q.remaining == null ? q.count : q.remaining;
                remTxt = '队列剩余 ' + (rem == null || rem === -1 ? '∞' : fmt(rem)) + ' 次 · ';
            }
            let seqTxt = '按队列顺序预留前面项目后约 ' + fmt(entry.seq.max) + ' 次';
            if (entry.seq.max !== Infinity && entry.spec.seconds > 0) {
                seqTxt += '（约 ' + durShort(entry.seq.max * entry.spec.seconds / entry.spec.succ) + '）';
            }
            applyChip(target, result, remTxt + seqTxt, true);
        });
    }

    function decorateActive(g) {
        const container = document.querySelector('.active-container');
        if (!container) return;
        const row = container.querySelector('.action-title');
        if (!row) return;

        const q = g.queue && g.queue[0];
        const spec = q ? queueSpec(g, q) : null;
        const chip = row.querySelector('.nkc-chip');

        if (!spec) { if (chip) chip.remove(); return; }

        const lim = limitFromCosts(spec.costs, (id, enh) => g.getItemQuantity(id, enh));
        const result = Object.assign({}, spec, lim);
        const target = chip || ensureChip(row, row.querySelector('.action-cancel-btn'));
        if (!target) return;
        applyChip(target, result, '当前行动');
    }

    /* ---------------- 调度 ---------------- */

    let pending = null;
    function schedule() {
        if (pending) return;
        pending = setTimeout(() => {
            pending = null;
            run();
        }, DEBOUNCE);
    }

    function run() {
        if (document.hidden) return;
        const g = game();
        if (!g) return;
        try { injectCSS(); } catch (e) { /* 忽略 */ }
        try { decorateProduction(g); } catch (e) { /* 忽略 */ }
        try { decorateActionModal(g); } catch (e) { /* 忽略 */ }
        try { decorateCookingList(g); } catch (e) { /* 忽略 */ }
        try { decorateCookingDetail(g); } catch (e) { /* 忽略 */ }
        try { decorateAlchemy(g); } catch (e) { /* 忽略 */ }
        try { decorateQueue(g); } catch (e) { /* 忽略 */ }
        try { decorateActive(g); } catch (e) { /* 忽略 */ }
        watchDom();
    }

    let domObserver = null;
    let observedRoots = [];
    function watchDom() {
        const roots = OBS_SELECTORS.map(sel => document.querySelector(sel)).filter(Boolean);
        if (!roots.length) roots.push(document.body);
        if (!domObserver) {
            domObserver = new MutationObserver(schedule);
        } else {
            const same = roots.length === observedRoots.length &&
                roots.every((r, i) => r === observedRoots[i]);
            if (same) return;
            domObserver.disconnect();
        }
        observedRoots = roots;
        /* 只关心结构变动，不监听倒计时/数字等高频 characterData */
        roots.forEach(root => {
            try { domObserver.observe(root, { childList: true, subtree: true }); } catch (e) { /* 忽略 */ }
        });
    }

    function start() {
        if (!document.body) { setTimeout(start, 100); return; }
        injectCSS();
        schedule();
        watchDom();
        setInterval(() => { if (!document.hidden) schedule(); }, RESCAN_MS);
        document.addEventListener('visibilitychange', schedule);
        console.log(TAG, 'v' + VERSION + ' 已就绪（只读模式）');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }

    // 调试入口：可在控制台执行 __NK_CRAFTLIMIT__.decorate()
    window.__NK_CRAFTLIMIT__ = {
        version: VERSION,
        decorate: schedule,
        run: run,
    };
})();
/* ==================== 模块 2：资产统计 ==================== */(function () {
    'use strict';

    const VERSION = '2.3.10';
    const TAG = '[资产统计]';
    const BOOT_MS = 500;
    const MAX_ROWS = 200;

    if (window.__NK_ASSETS__) {
        console.warn(TAG, '已经加载过，跳过这一次重复注入');
        return;
    }

    /* ── 共享行情模块：两个助手共用同一份数据，避免重复请求 ── */
    (function () {
        const GLOBAL = '__NK_MARKET__';
        const MODE_KEY = 'nkr_mode';
        const REFRESH_MIN_MS = 30000;
        if (window[GLOBAL] && window[GLOBAL].version === '1.4') return;

        const listeners = new Set();
        const st = {
            prices: new Map(),
            askPrices: new Map(),
            mode: readMode(),
            loaded: false,
            loading: false,
            error: false,
            lastRequest: 0,
            updatedAt: 0,
            count: 0,
            cacheSize: 0,
            waitingSocket: false,
            promise: null,
            attached: false
        };

        function readMode() {
            let v = 'sell';
            try {
                if (typeof Utils !== 'undefined' && typeof Utils.getData === 'function') {
                    v = Utils.getData(MODE_KEY, 'sell');
                } else {
                    v = localStorage.getItem(MODE_KEY);
                    try { v = JSON.parse(v); } catch (e) { /* 原样使用 */ }
                }
            } catch (e) { /* ignore */ }
            return (v === 'market' || v === 'ask') ? v : 'sell';
        }

        function modePrices() {
            return st.mode === 'ask' ? st.askPrices : st.prices;
        }

        function writeMode(v) {
            try {
                if (typeof Utils !== 'undefined' && typeof Utils.setData === 'function') {
                    Utils.setData(MODE_KEY, v);
                } else {
                    localStorage.setItem(MODE_KEY, JSON.stringify(v));
                }
            } catch (e) { /* ignore */ }
        }

        function game() {
            return (typeof UI !== 'undefined' && UI.game) ? UI.game : null;
        }

        /* 游戏 WebSocket 未 OPEN 时不发任何消息，避免弹出「连接状态：NULL」 */
        function socketReady() {
            try {
                return !!(typeof MSG !== 'undefined' && MSG && MSG.ws && MSG.ws.readyState === 1);
            } catch (e) { return false; }
        }

        let socketPromise = null;
        function waitForSocket() {
            if (socketReady()) return Promise.resolve(true);
            if (socketPromise) return socketPromise;
            socketPromise = new Promise(resolve => {
                let ticks = 0;
                const timer = setInterval(() => {
                    ticks++;
                    if (socketReady()) {
                        clearInterval(timer);
                        socketPromise = null;
                        resolve(true);
                    } else if (ticks >= 600) {
                        clearInterval(timer);
                        socketPromise = null;
                        resolve(false);
                    }
                }, 500);
            });
            return socketPromise;
        }

        let dataEmitTimer = null;
        function emit(reason) {
            if (reason === 'data') {
                /* 整批行情与单物品刷新可能连续到达，150ms 内合并为一次重算 */
                if (dataEmitTimer) return;
                dataEmitTimer = setTimeout(() => {
                    dataEmitTimer = null;
                    listeners.forEach(fn => {
                        try { fn('data'); } catch (e) { console.warn('[共享行情] 订阅回调失败', e); }
                    });
                }, 150);
                return;
            }
            listeners.forEach(fn => {
                try { fn(reason); } catch (e) { console.warn('[共享行情] 订阅回调失败', e); }
            });
        }

        /* +0 优先；没有 +0 则取有挂单等级中的最低价
         * prices：市场销价（右一，最高求购价原始价，不扣税）
         * askPrices：市场售价（左一，最低出售价原始价，不扣税） */
        function rebuild(silent) {
            const g = game();
            if (!g || !g.marketCacheData || typeof g.marketCacheData.forEach !== 'function') return false;
            const map = new Map();
            const askMap = new Map();
            g.marketCacheData.forEach((snapshot, key) => {
                const levels = snapshot && Array.isArray(snapshot.levels) ? snapshot.levels : [];
                let base = 0, askBase = 0;
                const others = [], askOthers = [];
                for (let i = 0; i < levels.length; i++) {
                    const level = levels[i] || {};
                    const qty = Number(level.demand_qty);
                    const price = Number(level.demand_price);
                    if ((qty > 0) && (price > 0)) {
                        if ((Number(level.enhancement) || 0) === 0) {
                            if (price > base) base = price;
                        } else {
                            others.push(price);
                        }
                    }
                    const sellQty = Number(level.sell_qty);
                    const sellPrice = Number(level.sell_price);
                    if ((sellQty > 0) && (sellPrice > 0)) {
                        if ((Number(level.enhancement) || 0) === 0) {
                            if (sellPrice > askBase) askBase = sellPrice;
                        } else {
                            askOthers.push(sellPrice);
                        }
                    }
                }
                const chosen = base > 0 ? base : (others.length ? Math.min.apply(null, others) : 0);
                /* 最高求购价原始价，作为市场销价估值单价（不扣税） */
                if (chosen > 0) map.set(Number(key), chosen);
                const askChosen = askBase > 0 ? askBase : (askOthers.length ? Math.min.apply(null, askOthers) : 0);
                if (askChosen > 0) askMap.set(Number(key), askChosen);
            });
            st.prices = map;
            st.askPrices = askMap;
            st.count = modePrices().size;
            st.cacheSize = (g && g.marketCacheData) ? g.marketCacheData.size : 0;
            st.loaded = true;
            st.error = false;
            st.updatedAt = Date.now();
            if (!silent) emit('data');
            return true;
        }

        /* 游戏自己收到行情缓存时被动重算，不发请求；只挂一次 */
        function attach() {
            const g = game();
            if (!g || st.attached) return st.attached;
            ['setMarketCacheAll', 'setMarketCache'].forEach(name => {
                const orig = g[name];
                if (typeof orig !== 'function' || orig.__nkm) return;
                const wrapped = function () {
                    const result = orig.apply(this, arguments);
                    try { rebuild(true); emit('data'); } catch (e) { console.warn('[共享行情] 缓存更新处理失败', e); }
                    return result;
                };
                wrapped.__nkm = true;
                g[name] = wrapped;
            });
            st.attached = true;
            return true;
        }

        function status() {
            let text;
            if (st.mode === 'sell') {
                text = '当前使用出售价格；行情需在「行情拉取」栏目拉取后使用。';
            } else if (st.loading) {
                text = '行情加载中…（单条只读查询，不逐物品请求）';
            } else if (st.waitingSocket) {
                text = '等待游戏连接就绪后再加载行情（未发送请求）。';
            } else if (st.error) {
                text = '行情加载失败，已回退到出售价格；可在「行情拉取」栏目重试。';
            } else if (!st.loaded) {
                text = '行情未加载，当前回退到出售价格；请在「行情拉取」栏目拉取。';
            } else {
                const time = st.updatedAt ? new Date(st.updatedAt).toLocaleTimeString() : '';
                const gap = st.updatedAt ? Math.round((Date.now() - st.updatedAt) / 1000) + ' 秒前更新' : '';
                text = st.mode === 'ask'
                    ? '行情已加载（市场售价：最低出售价，不扣税）：' + st.count + ' 件物品有售价 · ' + time + '（' + gap + '）'
                    : '行情已加载（市场销价：最高求购价，不扣税）：' + st.count + ' 件物品有收购价 · ' + time + '（' + gap + '）';
            }
            return {
                mode: st.mode, loaded: st.loaded, loading: st.loading, error: st.error,
                waitingSocket: st.waitingSocket,
                count: st.count, cacheSize: st.cacheSize, updatedAt: st.updatedAt, lastRequest: st.lastRequest, text: text
            };
        }

        /* 唯一行情入口：在途复用 + 30 秒节流，两个脚本共享 */
        function ensure(force) {
            attach();
            if (st.loading && st.promise) return st.promise;
            if (!socketReady()) {
                st.waitingSocket = true;
                emit('status');
                return waitForSocket().then(ok => {
                    st.waitingSocket = false;
                    if (!ok) {
                        st.error = true;
                        emit('status');
                        return false;
                    }
                    emit('status');
                    return ensure(force);
                });
            }
            st.waitingSocket = false;
            const now = Date.now();
            if (!force && st.loaded) return Promise.resolve(false);
            if (now - st.lastRequest < REFRESH_MIN_MS && !(force && (st.error || !st.cacheSize))) return Promise.resolve(false);

            const g = game();
            if (!g || typeof g.loadMarketCache !== 'function') {
                st.error = true;
                emit('status');
                return Promise.resolve(false);
            }

            st.loading = true;
            st.error = false;
            st.lastRequest = now;
            emit('status');

            let promise;
            try {
                promise = Promise.resolve(g.loadMarketCache(!!force)).then(() => {
                    st.loading = false;
                    st.promise = null;
                    /* setMarketCacheAll 包装里已 rebuild + emit('data')，这里不再重复全量重算 */
                    const g2 = game();
                    if (!g2 || !g2.marketCacheData || !g2.marketCacheData.size) {
                        st.error = true;
                        emit('status');
                    }
                    return true;
                }, err => {
                    st.loading = false;
                    st.promise = null;
                    st.error = true;
                    console.warn('[共享行情] 加载失败，已回退到出售价格', err);
                    emit('status');
                    return false;
                });
            } catch (err) {
                st.loading = false;
                st.error = true;
                console.warn('[共享行情] 请求失败，已回退到出售价格', err);
                emit('status');
                return Promise.resolve(false);
            }
            st.promise = promise;
            return promise;
        }

        function setMode(v) {
            const next = (v === 'market' || v === 'ask') ? v : 'sell';
            if (st.mode === next) return;
            st.mode = next;
            st.count = modePrices().size;
            writeMode(next);
            emit('mode');
        }

        function pricesForMode(mode) {
            return mode === 'ask' ? st.askPrices : st.prices;
        }

        function valueInfoForMode(id, fallback, mode) {
            const f0 = Number(fallback);
            const f = (isFinite(f0) && f0 > 0) ? f0 : 0;
            const m = (mode === 'market' || mode === 'ask') ? mode : 'sell';
            if (m === 'sell' || !st.loaded) return { unit: f, better: false, hasMarket: false, mode: m };
            const p = pricesForMode(m).get(Number(id));
            if (!(p && p > 0)) return { unit: f, better: false, hasMarket: false, mode: m };
            return { unit: p, better: p > f, hasMarket: true, mode: m };
        }

        /* 手动拉取单个物品行情：只清该物品本地缓存后走游戏 getMarketCache 单条 API，不触碰其他物品 */
        function refreshItem(id) {
            attach();
            const g = game();
            const itemId = Number(id);
            if (!Number.isFinite(itemId) || itemId <= 0) return Promise.resolve({ ok: false, reason: 'bad_id' });
            if (!g || typeof g.getMarketCache !== 'function') {
                return Promise.resolve({ ok: false, reason: 'no_game' });
            }
            if (!socketReady()) {
                st.waitingSocket = true;
                emit('status');
                return waitForSocket().then(ok => {
                    st.waitingSocket = false;
                    emit('status');
                    if (!ok) return { ok: false, reason: 'socket' };
                    return refreshItem(itemId);
                });
            }
            const prev = (g.marketCacheData && typeof g.marketCacheData.get === 'function')
                ? g.marketCacheData.get(itemId)
                : undefined;
            try {
                // 只删除这一条，避免误清整份缓存；不要调用无参 clearMarketCache()
                if (g.marketCacheData && typeof g.marketCacheData.delete === 'function') {
                    g.marketCacheData.delete(itemId);
                }
            } catch (e) { /* ignore */ }
            return Promise.resolve(g.getMarketCache(itemId)).then(snapshot => {
                if (!snapshot && prev && g.marketCacheData && typeof g.marketCacheData.set === 'function') {
                    try { g.marketCacheData.set(itemId, prev); } catch (e) { /* ignore */ }
                }
                try { rebuild(true); emit('data'); } catch (e) { /* ignore */ }
                return { ok: !!snapshot, snapshot: snapshot || (prev || null) };
            }, err => {
                if (prev && g.marketCacheData && typeof g.marketCacheData.set === 'function') {
                    try { g.marketCacheData.set(itemId, prev); } catch (e) { /* ignore */ }
                }
                try { rebuild(true); emit('data'); } catch (e) { /* ignore */ }
                console.warn('[共享行情] 单物品行情加载失败', err);
                return { ok: false, reason: 'error', error: err, snapshot: prev || null };
            });
        }

        window[GLOBAL] = {
            version: '1.4',
            subscribe(fn) { if (typeof fn === 'function') listeners.add(fn); return () => listeners.delete(fn); },
            unsubscribe(fn) { listeners.delete(fn); },
            getMode() { return st.mode; },
            setMode: setMode,
            getPrices() { return st.prices; },
            getAskPrices() { return st.askPrices; },
            getPricesForMode: pricesForMode,
            priceOf(id, fallback) {
                if (st.mode === 'sell' || !st.loaded) return fallback;
                const p = modePrices().get(Number(id));
                return (p && p > 0) ? p : fallback;
            },
            hasPrice(id) {
                return st.mode !== 'sell' && st.loaded && (modePrices().get(Number(id)) > 0);
            },
            /* 当前市场估值高于系统出售价才算有效市场价 */
            isBetter(id, fallback) {
                if (st.mode === 'sell' || !st.loaded) return false;
                const p = modePrices().get(Number(id));
                const f = Number(fallback);
                return !!(p && p > 0) && (isFinite(f) ? p > f : true);
            },
            valueInfo(id, fallback) {
                const f0 = Number(fallback);
                const f = (isFinite(f0) && f0 > 0) ? f0 : 0;
                if (st.mode === 'sell' || !st.loaded) return { unit: f, better: false, hasMarket: false };
                const p = modePrices().get(Number(id));
                if (!(p && p > 0)) return { unit: f, better: false, hasMarket: false };
                return { unit: p, better: p > f, hasMarket: true };
            },
            valueInfoForMode: valueInfoForMode,
            status: status,
            ensure: ensure,
            ensureForMode() { return st.mode !== 'sell' ? ensure(false) : Promise.resolve(false); },
            refresh() { return ensure(true); },
            refreshItem: refreshItem,
            attach: attach,
            rebuild: rebuild
        };
    })();

    const ZW = /[\u200b\u200c\u200d\ufeff]/g;
    const cleanName = s => String(s == null ? '' : s).replace(ZW, '').trim();

    const state = {
        sec: null,
        data: null,
        lastAt: 0,
        search: '',
        filter: 'all'
    };

    function market() {
        return window.__NK_MARKET__;
    }

    function modeLabel() {
        const mk = market();
        const mode = mk ? mk.getMode() : 'sell';
        if (mode === 'ask') return '市场售价（左一）';
        if (mode === 'market') return '市场销价（右一）';
        return '系统出售价';
    }

    function syncModeUI(sec) {
        sec = sec || state.sec;
        if (!sec) return;
        const mk = market();
        const s = mk ? mk.status() : { mode: 'sell', loading: false, text: '' };
        const sel = sec.querySelector('.nka-mode-select');
        if (sel) sel.value = s.mode;
        const status = sec.querySelector('.nka-market-status');
        if (status) status.textContent = s.text;
    }

    /* 模式 / 行情变化：重算统计与背包角标；仅状态变化时不重算 */
    function onMarketChange(reason) {
        syncModeUI();
        if (reason !== 'status') {
            state.data = collect();
            render(state.data);
            decorateInventoryValues();
        }
    }

    market().subscribe(onMarketChange);

    /* ── 格式化 ───────────────────────────────── */

    function fmt(n) {
        if (n == null || !isFinite(n)) return '—';
        const neg = n < 0;
        const abs = Math.abs(n);
        const s = (Math.round(abs * 100) / 100).toString();
        const parts = s.split('.');
        const ip = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        return (neg ? '-' : '') + ip + (parts[1] ? '.' + parts[1] : '');
    }

    function fmtShortFallback(n) {
        if (n == null || !isFinite(n)) return '—';
        const neg = n < 0;
        const abs = Math.abs(n);
        let s;
        if (abs >= 1e12) s = (abs / 1e12).toFixed(2) + ' 万亿';
        else if (abs >= 1e8) s = (abs / 1e8).toFixed(2) + ' 亿';
        else if (abs >= 1e4) s = (abs / 1e4).toFixed(2) + ' 万';
        else s = fmt(abs);
        return (neg ? '-' : '') + s;
    }

    /* 跟随游戏「系统设置 → 界面 → 计数单位」：K/M/B 或 万/亿/兆/京 */
    function fmtUnit(n) {
        if (n == null || !isFinite(n)) return '—';
        try {
            if (typeof Utils !== 'undefined' && typeof Utils.formatNumber === 'function') {
                return Utils.formatNumber(n, Utils.getNumberUnit());
            }
        } catch (e) { /* 回退到内置格式 */ }
        return fmtShortFallback(n);
    }

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[c]);
    }

    function timeStr(d) {
        const p = n => (n < 10 ? '0' + n : String(n));
        return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
    }

    /* ── 数据访问 ─────────────────────────────── */

    function defOf(id) {
        const n = parseInt(id, 10);
        if (typeof Data === 'undefined' || !Data.items) return null;
        return Data.items[n] || null;
    }

    /* 与 ui.js 的 getItemIconId 保持一致 */
    function iconOf(id) {
        const n = parseInt(id, 10) || 0;
        if (n === 4) return 2;
        if (n === 107) return 202;
        if (n >= 9601 && n <= 9605) return 9601;
        if (n >= 9611 && n <= 9614) return 9611;
        if (n >= 3500 && n <= 3599) return 3500;
        return n;
    }

    /* 系统出售价：不可交易记 0 */
    function sellValue(def) {
        if (!def || !def.trade) return 0;
        const v = Number(def.value);
        return (isFinite(v) && v > 0) ? v : 0;
    }

    /* 统一估值信息：按当前估值方式取系统出售价 / 市场销价（右一）/ 市场售价（左一）；better 表示高于出售价 */
    function valueInfoOf(def) {
        const sell = sellValue(def);
        const mk = market();
        return mk ? mk.valueInfo(def.id, sell) : { unit: sell, better: false, hasMarket: false };
    }

    function unitValue(def) {
        return valueInfoOf(def).unit;
    }

    /* 物品图标上的数量文本可能带 K/M/万/亿 等单位 */
    function parseQuantityText(text) {
        const s = String(text == null ? '' : text).replace(/,/g, '').trim();
        const m = s.match(/^(-?\d+(?:\.\d+)?)\s*(万|亿|兆|京|K|M|B|T)?$/i);
        if (!m) return 0;
        const mult = {
            '万': 1e4, '亿': 1e8, '兆': 1e12, '京': 1e16,
            'K': 1e3, 'M': 1e6, 'B': 1e9, 'T': 1e12
        }[(m[2] || '').toUpperCase()] || 1;
        const value = parseFloat(m[1]) * mult;
        return isFinite(value) ? Math.round(value) : 0;
    }

    function makeRec(def, enh) {
        return {
            item: Number(def.id),
            name: cleanName(def.name) || ('#' + def.id),
            enh: enh,
            qty: 0,
            unit: unitValue(def),
            value: 0,
            rarity: Number(def.rarity) || 0
        };
    }

    function collect() {
        const g = (typeof UI !== 'undefined' && UI.game) ? UI.game : null;
        const out = {
            ok: false,
            inv: [],
            sell: [],
            currencies: [],
            invValue: 0,
            sellValue: 0,
            buyFrozen: 0,
            miao: 0,
            total: 0,
            invKinds: 0,
            invQty: 0,
            sellCount: 0,
            buyCount: 0
        };
        if (!g) return out;
        out.ok = true;

        const invMap = new Map();
        const curMap = new Map();
        const inventory = Array.isArray(g.inventory) ? g.inventory : [];

        inventory.forEach(row => {
            if (!row) return;
            const def = defOf(row.item);
            if (!def) return;
            const qty = Number(row.quantity) || 0;

            if (Number(def.type) === 1) {
                curMap.set(def.id, (curMap.get(def.id) || 0) + qty);
                return;
            }
            if (qty <= 0) return;

            const enh = Number(row.enhancement) || 0;
            const key = def.id + ':' + enh;
            let rec = invMap.get(key);
            if (!rec) {
                rec = makeRec(def, enh);
                invMap.set(key, rec);
            }
            rec.qty += qty;
        });

        invMap.forEach(rec => {
            rec.value = rec.qty * rec.unit;
            out.inv.push(rec);
            out.invValue += rec.value;
            out.invQty += rec.qty;
        });
        out.invKinds = out.inv.length;

        /* 货币：喵点始终显示，其余有余额才显示 */
        const CUR_ORDER = [1, 2, 4, 3, 501, 502, 503, 504];
        const curIds = new Set([...curMap.keys(), 1]);
        const curList = [];
        curIds.forEach(id => {
            const def = defOf(id);
            if (!def) return;
            curList.push({ id: Number(def.id), name: cleanName(def.name) || ('#' + def.id), qty: curMap.get(id) || 0 });
        });
        curList.sort((a, b) => {
            const ia = CUR_ORDER.indexOf(a.id);
            const ib = CUR_ORDER.indexOf(b.id);
            return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib) || a.id - b.id;
        });
        out.currencies = curList;
        out.miao = curMap.get(1) || 0;

        /* 市场挂单 */
        const sellMap = new Map();
        const orders = Array.isArray(g.order) ? g.order : [];
        orders.forEach(o => {
            if (!o) return;
            const side = Number(o.side);
            if (side === 1) {
                const qty = Math.max(0, (Number(o.quantity) || 0) - (Number(o.traded) || 0));
                if (qty <= 0) return;
                out.sellCount++;
                const def = defOf(o.item);
                if (!def) return;
                const enh = Number(o.enhancement) || 0;
                const key = def.id + ':' + enh;
                let rec = sellMap.get(key);
                if (!rec) {
                    rec = makeRec(def, enh);
                    sellMap.set(key, rec);
                }
                rec.qty += qty;
            } else if (side === 2) {
                const frozen = (Number(o.escrow) || 0) + (Number(o.deposit) || 0);
                if (frozen > 0) out.buyCount++;
                out.buyFrozen += frozen;
            }
        });
        sellMap.forEach(rec => {
            rec.value = rec.qty * rec.unit;
            out.sell.push(rec);
            out.sellValue += rec.value;
        });

        out.total = out.miao + out.invValue + out.sellValue + out.buyFrozen;
        return out;
    }

    /* ── 样式 ─────────────────────────────────── */

    function injectCSS() {
        if (document.getElementById('nka-style')) return;
        const st = document.createElement('style');
        st.id = 'nka-style';
        st.textContent = `
.nka-section { gap: 10px; }
.nka-tool-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; }
.nka-updated { font-size: 11px; opacity: .55; white-space: nowrap; }
.nka-refresh { flex: 0 0 auto; padding: 4px 9px; font-size: 12px; }
.nka-mode-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12px; }
.nka-mode-label { opacity: .7; flex: 0 0 auto; }
.nka-mode-select { flex: 0 0 auto; background: rgba(0, 0, 0, .35); border: 1px solid rgba(var(--r), var(--g), var(--b), .3); border-radius: 4px; color: inherit; padding: 4px 8px; font-size: 12px; font-family: inherit; outline: none; }
.nka-mode-select:focus { border-color: #74F9BC; }
.nka-market-status { font-size: 11px; opacity: .65; line-height: 1.5; min-height: 16px; }
.nka-item-value { position: absolute; left: 0; top: 0; z-index: 11; max-width: 50px; overflow: hidden; white-space: nowrap; height: 14px; padding: 2px 4px; box-sizing: content-box; border-radius: 0 0 6px 0; box-shadow: 0 4px 8px var(--c-mask-dim); line-height: 14px; background: rgba(254, 221, 51, .5); color: #FFFFFF; font-size: 12px; font-weight: 700; text-shadow: unset; pointer-events: none; }
.nka-item-value.nka-zero { opacity: .75; }
.nka-item-value.nka-market { background: rgba(116, 249, 188, .5); }
.nka-unit-price { position: absolute; left: 0; bottom: 0; z-index: 11; max-width: 44px; overflow: hidden; white-space: nowrap; padding: 1px 3px; box-sizing: border-box; border-radius: 0 5px 0 0; background: rgba(0, 0, 0, .58); color: #FFFFFF; font-size: 10px; line-height: 12px; font-weight: 600; text-shadow: unset; pointer-events: none; }
.small-icon .nka-item-value { max-width: 24px; height: 12px; line-height: 12px; padding: 1px 3px; font-size: 10px; border-radius: 0 0 4px 0; }
.small-icon .nka-unit-price { max-width: 28px; padding: 1px 2px; font-size: 9px; line-height: 11px; border-radius: 0 3px 0 0; }
.nka-cards { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.nka-card { background: rgba(var(--r), var(--g), var(--b), .1); border: 1px solid rgba(var(--r), var(--g), var(--b), .22); border-radius: 6px; padding: 8px 10px; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.nka-card-label { font-size: 12px; opacity: .7; }
.nka-card-value { font-size: 17px; font-weight: 600; color: #74F9BC; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nka-card-total .nka-card-value { color: #F7D732; }
.nka-card-sub { font-size: 11px; opacity: .55; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nka-currencies { display: flex; flex-wrap: wrap; gap: 6px; }
.nka-cur { display: flex; align-items: center; gap: 6px; background: rgba(var(--r), var(--g), var(--b), .08); border: 1px solid rgba(var(--r), var(--g), var(--b), .16); border-radius: 999px; padding: 3px 10px 3px 4px; font-size: 12px; }
.nka-cur-qty { font-weight: 600; color: #74F9BC; }
.nka-icon { width: 28px; height: 28px; flex: 0 0 28px; overflow: hidden; display: flex; align-items: center; justify-content: center; }
.nka-icon .itemicon { transform: scale(1); }
.nka-toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.nka-search { flex: 1 1 140px; min-width: 120px; background: rgba(0, 0, 0, .35); border: 1px solid rgba(var(--r), var(--g), var(--b), .3); border-radius: 4px; color: inherit; padding: 5px 8px; font-size: 13px; outline: none; }
.nka-search:focus { border-color: #74F9BC; }
.nka-filters { display: flex; gap: 4px; flex-wrap: wrap; }
.nka-filter { padding: 4px 10px; border-radius: 4px; font-size: 12px; cursor: pointer; background: rgba(var(--r), var(--g), var(--b), .12); border: 1px solid transparent; user-select: none; }
.nka-filter:hover { background: rgba(var(--r), var(--g), var(--b), .22); }
.nka-filter.active { border-color: #74F9BC; color: #74F9BC; background: rgba(116, 249, 188, .12); }
.nka-list { max-height: 340px; overflow-y: auto; display: flex; flex-direction: column; gap: 2px; padding-right: 2px; }
.nka-row { display: grid; grid-template-columns: 28px minmax(0, 1fr) auto 64px 84px 44px; align-items: center; gap: 8px; padding: 4px 6px; border-radius: 4px; border-left: 3px solid var(--nka-r, #aaa); background: rgba(var(--r), var(--g), var(--b), .05); }
.nka-row:hover { background: rgba(var(--r), var(--g), var(--b), .14); }
.nka-name { font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nka-enh { color: #F7D732; font-size: 11px; margin-left: 3px; }
.nka-qty, .nka-unit, .nka-sub { font-size: 12px; text-align: right; font-variant-numeric: tabular-nums; }
.nka-sub { color: #74F9BC; font-weight: 600; }
.nka-nosell { color: #888; font-weight: 400; }
.nka-src { font-size: 11px; text-align: center; border-radius: 3px; padding: 1px 0; }
.nka-src-inv { color: #7fd6ff; background: rgba(0, 212, 254, .12); }
.nka-src-sell { color: #F7D732; background: rgba(247, 215, 50, .12); }
.nka-empty { text-align: center; font-size: 12px; opacity: .5; padding: 14px 0; }
.nka-foot { font-size: 11px; opacity: .5; line-height: 1.5; }
.nka-r0 { --nka-r: #aaa; }
.nka-r1 { --nka-r: #92F75B; }
.nka-r2 { --nka-r: #00D4FE; }
.nka-r3 { --nka-r: #a846f0; }
.nka-r4 { --nka-r: #F74A82; }
.nka-r5 { --nka-r: #F7D732; }
.nka-r6 { --nka-r: #e9b9f1; }
@media (max-width: 720px) {
    .nka-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .nka-row { grid-template-columns: 28px minmax(0, 1fr) auto 84px; }
    .nka-unit, .nka-src { display: none; }
}
`;
        document.head.appendChild(st);
    }

    /* ── 界面 ─────────────────────────────────── */

    function buildSection() {
        state.search = '';
        state.filter = 'all';
        const sec = document.createElement('div');
        sec.className = 'neon-section nka-section';
        sec.innerHTML = `
            <div class="section-title">资产统计</div>
            <div class="nka-tool-row">
                <span class="nka-updated">未统计</span>
                <div class="btn s-btn nka-refresh">刷新</div>
            </div>
            <div class="nka-mode-row">
                <span class="nka-mode-label">估值方式</span>
                <select class="nka-mode-select">
                    <option value="sell">出售价格</option>
                    <option value="market">市场销价（右一）</option>
                    <option value="ask">市场售价（左一）</option>
                </select>
                <span class="nka-market-status"></span>
            </div>
            <div class="nka-cards">
                <div class="nka-card" data-k="inv">
                    <div class="nka-card-label">背包可出售</div>
                    <div class="nka-card-value" data-v>—</div>
                    <div class="nka-card-sub" data-s>—</div>
                </div>
                <div class="nka-card" data-k="sell">
                    <div class="nka-card-label">市场在售</div>
                    <div class="nka-card-value" data-v>—</div>
                    <div class="nka-card-sub" data-s>—</div>
                </div>
                <div class="nka-card" data-k="frozen">
                    <div class="nka-card-label">求购冻结</div>
                    <div class="nka-card-value" data-v>—</div>
                    <div class="nka-card-sub" data-s>—</div>
                </div>
                <div class="nka-card nka-card-total" data-k="total">
                    <div class="nka-card-label">合计（喵点）</div>
                    <div class="nka-card-value" data-v>—</div>
                    <div class="nka-card-sub" data-s>—</div>
                </div>
            </div>
            <div class="nka-currencies"></div>
            <div class="nka-toolbar">
                <input class="nka-search" type="text" placeholder="搜索物品名称 / ID" autocomplete="off">
                <div class="nka-filters">
                    <div class="nka-filter active" data-f="all">全部</div>
                    <div class="nka-filter" data-f="inv">背包</div>
                    <div class="nka-filter" data-f="sell">在售</div>
                    <div class="nka-filter" data-f="zero">不可售</div>
                </div>
            </div>
            <div class="nka-list"><div class="nka-empty">尚未统计，点击右上角「刷新」</div></div>
            <div class="nka-foot">仅在你点击「刷新」时读取背包与市场数据，不做后台轮询</div>
        `;

        sec.querySelector('.nka-refresh').addEventListener('click', () => refresh());

        sec.querySelector('.nka-mode-select').addEventListener('change', e => {
            const mk = market();
            if (mk) mk.setMode(e.target.value);
        });
        syncModeUI(sec);

        const search = sec.querySelector('.nka-search');
        search.addEventListener('input', () => {
            state.search = search.value.trim().toLowerCase();
            renderList();
        });

        sec.querySelectorAll('.nka-filter').forEach(el => {
            el.addEventListener('click', () => {
                state.filter = el.dataset.f;
                sec.querySelectorAll('.nka-filter').forEach(x => {
                    x.classList.toggle('active', x === el);
                });
                renderList();
            });
        });

        if (window.__NK_TOOL_COLLAPSE__) window.__NK_TOOL_COLLAPSE__.attach(sec, 'nka-section');
        return sec;
    }

    function setCard(sec, key, value, sub, title) {
        const card = sec.querySelector('.nka-card[data-k="' + key + '"]');
        if (!card) return;
        card.querySelector('[data-v]').textContent = value;
        card.querySelector('[data-s]').textContent = sub;
        if (title) card.title = title;
        else card.removeAttribute('title');
    }

    function renderCards(data) {
        const sec = state.sec;
        if (!sec) return;
        setCard(sec, 'inv',
            fmtUnit(data.invValue),
            data.invKinds + ' 种 / ' + fmtUnit(data.invQty) + ' 件',
            '背包可出售物品按' + modeLabel() + '合计 ' + fmt(data.invValue) + ' 喵点');
        setCard(sec, 'sell',
            fmtUnit(data.sellValue),
            data.sellCount + ' 个在售挂单',
            '市场在售物品按' + modeLabel() + '合计 ' + fmt(data.sellValue) + ' 喵点');
        setCard(sec, 'frozen',
            fmtUnit(data.buyFrozen),
            data.buyCount + ' 个求购挂单',
            '求购挂单冻结合计 ' + fmt(data.buyFrozen) + ' 喵点（托管 + 保证金）');
        setCard(sec, 'total',
            fmtUnit(data.total),
            '喵点余额 ' + fmtUnit(data.miao),
            '合计 = 喵点 ' + fmt(data.miao) +
            ' + 背包 ' + fmt(data.invValue) +
            ' + 在售 ' + fmt(data.sellValue) +
            ' + 求购冻结 ' + fmt(data.buyFrozen));
    }

    function renderCurrencies(data) {
        const sec = state.sec;
        if (!sec) return;
        const box = sec.querySelector('.nka-currencies');
        if (!data.currencies.length) {
            box.innerHTML = '';
            return;
        }
        box.innerHTML = data.currencies.map(c => {
            const full = fmt(c.qty);
            return '<div class="nka-cur" title="' + esc(c.name + ' × ' + full) + '">' +
                '<div class="nka-icon"><div class="itemicon itemicon-' + iconOf(c.id) + '"></div></div>' +
                '<div class="nka-cur-name">' + esc(c.name) + '</div>' +
                '<div class="nka-cur-qty">' + esc(fmtUnit(c.qty)) + '</div>' +
                '</div>';
        }).join('');
    }

    function renderList() {
        const sec = state.sec;
        const data = state.data;
        if (!sec || !data) return;

        const list = sec.querySelector('.nka-list');
        const foot = sec.querySelector('.nka-foot');
        const top = list.scrollTop;

        const rows = [];
        (data.inv || []).forEach(r => rows.push({ r: r, src: 'inv' }));
        (data.sell || []).forEach(r => rows.push({ r: r, src: 'sell' }));

        const q = state.search;
        const filtered = rows.filter(entry => {
            const r = entry.r;
            if (state.filter === 'inv' && entry.src !== 'inv') return false;
            if (state.filter === 'sell' && entry.src !== 'sell') return false;
            if (state.filter === 'zero' && r.unit > 0) return false;
            if (q) {
                const name = String(r.name || '').toLowerCase();
                if (name.indexOf(q) === -1 && String(r.item).indexOf(q) === -1) return false;
            }
            return true;
        });

        filtered.sort((a, b) => {
            const ra = a.r, rb = b.r;
            return (rb.value - ra.value) || (rb.qty - ra.qty) ||
                String(ra.name).localeCompare(String(rb.name), 'zh-CN');
        });

        const shown = filtered.slice(0, MAX_ROWS);
        let html = '';
        shown.forEach(entry => {
            const r = entry.r;
            const sellable = r.unit > 0;
            const title = r.name + (r.enh ? ' +' + r.enh : '') +
                '\n数量：' + fmt(r.qty) +
                '\n' + modeLabel() + '：' + (sellable ? fmt(r.unit) + ' 喵点' : '不可交易') +
                '\n小计：' + (sellable ? fmt(r.value) + ' 喵点' : '0') +
                '\n来源：' + (entry.src === 'inv' ? '背包' : '市场在售');
            html += '<div class="nka-row nka-r' + (r.rarity || 0) + '" title="' + esc(title) + '">' +
                '<div class="nka-icon"><div class="itemicon itemicon-' + iconOf(r.item) + '"></div></div>' +
                '<div class="nka-name">' + esc(r.name) +
                (r.enh ? '<span class="nka-enh">+' + r.enh + '</span>' : '') + '</div>' +
                '<div class="nka-qty">×' + esc(fmtUnit(r.qty)) + '</div>' +
                '<div class="nka-unit">' + (sellable ? esc(fmtUnit(r.unit)) : '—') + '</div>' +
                '<div class="nka-sub">' + (sellable ? esc(fmtUnit(r.value)) : '<span class="nka-nosell">不可售</span>') + '</div>' +
                '<div class="nka-src nka-src-' + entry.src + '">' + (entry.src === 'inv' ? '背包' : '在售') + '</div>' +
                '</div>';
        });

        if (!html) {
            html = '<div class="nka-empty">' +
                (data.ok ? '没有符合条件的物品' : '等待游戏数据加载…') + '</div>';
        }

        list.innerHTML = html;
        list.scrollTop = top;

        let footText = '共 ' + rows.length + ' 项 · 显示 ' + filtered.length + ' 项';
        if (filtered.length > MAX_ROWS) footText += '（仅列出前 ' + MAX_ROWS + ' 项）';
        footText += ' · 估值按' + modeLabel() + '，不可交易物品记 0';
        if (data.ok) footText += ' · 仅统计背包 / 货币 / 市场在售，已装备与时装未计入';
        foot.textContent = footText;
    }

    function render(data) {
        const sec = state.sec;
        if (!sec || !sec.isConnected) return;
        state.data = data;

        const up = sec.querySelector('.nka-updated');
        if (up) {
            up.textContent = data.ok
                ? ('更新于 ' + timeStr(new Date(state.lastAt || Date.now())))
                : '等待游戏数据加载…';
        }

        renderCards(data);
        renderCurrencies(data);
        renderList();
    }

    /* 只读缓存，不重新遍历背包 */
    function renderCached() {
        if (state.data) render(state.data);
    }

    function refresh() {
        if (!state.sec || !state.sec.isConnected) return;
        state.lastAt = Date.now();
        render(collect());
        decorateInventoryValues();
    }

    /* ── 背包物品图标左上角估值 ───────────────── */

    function decorateInventoryValues() {
        const grid = document.querySelector('.inventory-grid');
        if (!grid || typeof UI === 'undefined' || !UI.game) return;
        const byRow = new Map();
        const inv = Array.isArray(UI.game.inventory) ? UI.game.inventory : [];
        inv.forEach(row => { if (row && row.id != null) byRow.set(row.id, row); });

        grid.querySelectorAll('.item.inventory-item').forEach(el => {
            const st = el._itemTooltipState;
            const def = st && st.itemDef;
            if (!def) return;
            const rowId = st.param && st.param.item && st.param.item.id;
            const row = rowId != null ? byRow.get(rowId) : null;
            let qty = row ? Number(row.quantity)
                : parseQuantityText((el.querySelector('.item-quantity') || {}).textContent);
            if (!isFinite(qty) || qty <= 0) qty = 0;
            const info = valueInfoOf(def);
            const total = info.unit * qty;

            let tag = el.querySelector('.nka-item-value');
            if (!tag) {
                tag = document.createElement('div');
                el.appendChild(tag);
            }
            tag.className = 'nka-item-value' + (total > 0 ? '' : ' nka-zero') + (info.better ? ' nka-market' : '');
            tag.textContent = fmtUnit(total);

            let unitTag = el.querySelector('.nka-unit-price');
            if (info.better) {
                if (!unitTag) {
                    unitTag = document.createElement('div');
                    el.appendChild(unitTag);
                }
                unitTag.className = 'nka-unit-price';
                unitTag.textContent = fmtUnit(info.unit);
            } else if (unitTag) {
                unitTag.remove();
            }
        });
    }

    function wrapInventory() {
        if (typeof UI === 'undefined' || typeof UI.updateInventory !== 'function') return false;
        if (UI.updateInventory.__nka) return true;
        const orig = UI.updateInventory;
        const wrapped = function () {
            const result = orig.apply(this, arguments);
            try { decorateInventoryValues(); } catch (err) {
                console.warn(TAG, '背包图标估值失败', err);
            }
            return result;
        };
        wrapped.__nka = true;
        UI.updateInventory = wrapped;
        return true;
    }

    /* ── 注入 ─────────────────────────────────── */

    function injectInto(page) {
        if (!page || typeof page.querySelector !== 'function') return;
        const content = page.querySelector('.setting-content');
        if (!content) return;
        const existing = content.querySelector('.nka-section');
        if (existing) {
            if (window.__NK_TOOL_COLLAPSE__) window.__NK_TOOL_COLLAPSE__.attach(existing, 'nka-section');
            renderCached();
            return;
        }
        const sec = buildSection();
        content.appendChild(sec);
        state.sec = sec;
        syncModeUI(sec);
        renderCached();
    }

    function wrapUI() {
        if (typeof UI === 'undefined' || typeof UI.updateSettingPage !== 'function') return false;
        if (UI.updateSettingPage.__nka) return true;

        const orig = UI.updateSettingPage;
        const wrapped = function (type, page) {
            const result = orig.apply(this, arguments);
            try {
                if (type === 'other') injectInto(page);
            } catch (err) {
                console.warn(TAG, '注入设置页失败', err);
            }
            return result;
        };
        wrapped.__nka = true;
        UI.updateSettingPage = wrapped;
        return true;
    }

    /* 启动时补注入（只查 DOM，不统计） */
    function scan() {
        if (!wrapUI()) return false;
        const contents = document.querySelectorAll('.setting-page .setting-content');
        let target = null;
        contents.forEach(c => {
            if (c.querySelector('.redeem-code')) target = c;
        });
        if (!target) return false;

        let sec = target.querySelector('.nka-section');
        if (!sec) {
            sec = buildSection();
            target.appendChild(sec);
            state.sec = sec;
            syncModeUI(sec);
            renderCached();
        } else {
            if (window.__NK_TOOL_COLLAPSE__) window.__NK_TOOL_COLLAPSE__.attach(sec, 'nka-section');
            if (state.sec !== sec) {
                state.sec = sec;
                syncModeUI(sec);
                renderCached();
            }
        }
        return true;
    }

    /* ── 启动 ─────────────────────────────────── */

    injectCSS();

    // 等 UI 就绪后挂钩子；挂上后立即停表，之后不再有后台轮询
    function boot() {
        if (!wrapUI()) return false;
        market().attach();
        if (market().getMode() !== 'sell') market().rebuild();
        wrapInventory();
        decorateInventoryValues();
        scan();
        return true;
    }

    let bootTimer = setInterval(() => {
        if (boot()) {
            clearInterval(bootTimer);
            bootTimer = null;
        }
    }, BOOT_MS);

    if (boot()) {
        clearInterval(bootTimer);
        bootTimer = null;
    }

    window.__NK_ASSETS__ = {
        version: VERSION,
        refresh: () => refresh(),
        collect: collect,
        scan: scan,
        getMode: () => market().getMode(),
        getMarketStatus: () => market().status(),
        decorateInventory: decorateInventoryValues
    };

    console.log(TAG, 'v' + VERSION + ' 已加载（只读）');
})();
/* ==================== 模块 3：历史记录估值 ==================== */(function () {
    'use strict';

    const VERSION = '2.3.10';
    const TAG = '[历史记录估值]';
    const KEY = 'nkr_span';
    const BOOT_MS = 500;

    const SPANS = [
        { v: 60, label: '1 分钟', short: '分' },
        { v: 600, label: '10 分钟', short: '10分' },
        { v: 3600, label: '60 分钟', short: '时' },
        { v: 36000, label: '10 小时', short: '10时' },
        { v: 86400, label: '1 天', short: '天' }
    ];

    if (window.__NK_RECORDVALUE__) {
        console.warn(TAG, '已经加载过，跳过这一次重复注入');
        return;
    }

    /* ── 共享行情模块：两个助手共用同一份数据，避免重复请求 ── */
    (function () {
        const GLOBAL = '__NK_MARKET__';
        const MODE_KEY = 'nkr_mode';
        const REFRESH_MIN_MS = 30000;
        if (window[GLOBAL] && window[GLOBAL].version === '1.4') return;

        const listeners = new Set();
        const st = {
            prices: new Map(),
            askPrices: new Map(),
            mode: readMode(),
            loaded: false,
            loading: false,
            error: false,
            lastRequest: 0,
            updatedAt: 0,
            count: 0,
            cacheSize: 0,
            waitingSocket: false,
            promise: null,
            attached: false
        };

        function readMode() {
            let v = 'sell';
            try {
                if (typeof Utils !== 'undefined' && typeof Utils.getData === 'function') {
                    v = Utils.getData(MODE_KEY, 'sell');
                } else {
                    v = localStorage.getItem(MODE_KEY);
                    try { v = JSON.parse(v); } catch (e) { /* 原样使用 */ }
                }
            } catch (e) { /* ignore */ }
            return (v === 'market' || v === 'ask') ? v : 'sell';
        }

        function modePrices() {
            return st.mode === 'ask' ? st.askPrices : st.prices;
        }

        function writeMode(v) {
            try {
                if (typeof Utils !== 'undefined' && typeof Utils.setData === 'function') {
                    Utils.setData(MODE_KEY, v);
                } else {
                    localStorage.setItem(MODE_KEY, JSON.stringify(v));
                }
            } catch (e) { /* ignore */ }
        }

        function game() {
            return (typeof UI !== 'undefined' && UI.game) ? UI.game : null;
        }

        /* 游戏 WebSocket 未 OPEN 时不发任何消息，避免弹出「连接状态：NULL」 */
        function socketReady() {
            try {
                return !!(typeof MSG !== 'undefined' && MSG && MSG.ws && MSG.ws.readyState === 1);
            } catch (e) { return false; }
        }

        let socketPromise = null;
        function waitForSocket() {
            if (socketReady()) return Promise.resolve(true);
            if (socketPromise) return socketPromise;
            socketPromise = new Promise(resolve => {
                let ticks = 0;
                const timer = setInterval(() => {
                    ticks++;
                    if (socketReady()) {
                        clearInterval(timer);
                        socketPromise = null;
                        resolve(true);
                    } else if (ticks >= 600) {
                        clearInterval(timer);
                        socketPromise = null;
                        resolve(false);
                    }
                }, 500);
            });
            return socketPromise;
        }

        let dataEmitTimer = null;
        function emit(reason) {
            if (reason === 'data') {
                /* 整批行情与单物品刷新可能连续到达，150ms 内合并为一次重算 */
                if (dataEmitTimer) return;
                dataEmitTimer = setTimeout(() => {
                    dataEmitTimer = null;
                    listeners.forEach(fn => {
                        try { fn('data'); } catch (e) { console.warn('[共享行情] 订阅回调失败', e); }
                    });
                }, 150);
                return;
            }
            listeners.forEach(fn => {
                try { fn(reason); } catch (e) { console.warn('[共享行情] 订阅回调失败', e); }
            });
        }

        /* +0 优先；没有 +0 则取有挂单等级中的最低价
         * prices：市场销价（右一，最高求购价原始价，不扣税）
         * askPrices：市场售价（左一，最低出售价原始价，不扣税） */
        function rebuild(silent) {
            const g = game();
            if (!g || !g.marketCacheData || typeof g.marketCacheData.forEach !== 'function') return false;
            const map = new Map();
            const askMap = new Map();
            g.marketCacheData.forEach((snapshot, key) => {
                const levels = snapshot && Array.isArray(snapshot.levels) ? snapshot.levels : [];
                let base = 0, askBase = 0;
                const others = [], askOthers = [];
                for (let i = 0; i < levels.length; i++) {
                    const level = levels[i] || {};
                    const qty = Number(level.demand_qty);
                    const price = Number(level.demand_price);
                    if ((qty > 0) && (price > 0)) {
                        if ((Number(level.enhancement) || 0) === 0) {
                            if (price > base) base = price;
                        } else {
                            others.push(price);
                        }
                    }
                    const sellQty = Number(level.sell_qty);
                    const sellPrice = Number(level.sell_price);
                    if ((sellQty > 0) && (sellPrice > 0)) {
                        if ((Number(level.enhancement) || 0) === 0) {
                            if (sellPrice > askBase) askBase = sellPrice;
                        } else {
                            askOthers.push(sellPrice);
                        }
                    }
                }
                const chosen = base > 0 ? base : (others.length ? Math.min.apply(null, others) : 0);
                /* 最高求购价原始价，作为市场销价估值单价（不扣税） */
                if (chosen > 0) map.set(Number(key), chosen);
                const askChosen = askBase > 0 ? askBase : (askOthers.length ? Math.min.apply(null, askOthers) : 0);
                if (askChosen > 0) askMap.set(Number(key), askChosen);
            });
            st.prices = map;
            st.askPrices = askMap;
            st.count = modePrices().size;
            st.cacheSize = (g && g.marketCacheData) ? g.marketCacheData.size : 0;
            st.loaded = true;
            st.error = false;
            st.updatedAt = Date.now();
            if (!silent) emit('data');
            return true;
        }

        /* 游戏自己收到行情缓存时被动重算，不发请求；只挂一次 */
        function attach() {
            const g = game();
            if (!g || st.attached) return st.attached;
            ['setMarketCacheAll', 'setMarketCache'].forEach(name => {
                const orig = g[name];
                if (typeof orig !== 'function' || orig.__nkm) return;
                const wrapped = function () {
                    const result = orig.apply(this, arguments);
                    try { rebuild(true); emit('data'); } catch (e) { console.warn('[共享行情] 缓存更新处理失败', e); }
                    return result;
                };
                wrapped.__nkm = true;
                g[name] = wrapped;
            });
            st.attached = true;
            return true;
        }

        function status() {
            let text;
            if (st.mode === 'sell') {
                text = '当前使用出售价格；行情需在「行情拉取」栏目拉取后使用。';
            } else if (st.loading) {
                text = '行情加载中…（单条只读查询，不逐物品请求）';
            } else if (st.waitingSocket) {
                text = '等待游戏连接就绪后再加载行情（未发送请求）。';
            } else if (st.error) {
                text = '行情加载失败，已回退到出售价格；可在「行情拉取」栏目重试。';
            } else if (!st.loaded) {
                text = '行情未加载，当前回退到出售价格；请在「行情拉取」栏目拉取。';
            } else {
                const time = st.updatedAt ? new Date(st.updatedAt).toLocaleTimeString() : '';
                const gap = st.updatedAt ? Math.round((Date.now() - st.updatedAt) / 1000) + ' 秒前更新' : '';
                text = st.mode === 'ask'
                    ? '行情已加载（市场售价：最低出售价，不扣税）：' + st.count + ' 件物品有售价 · ' + time + '（' + gap + '）'
                    : '行情已加载（市场销价：最高求购价，不扣税）：' + st.count + ' 件物品有收购价 · ' + time + '（' + gap + '）';
            }
            return {
                mode: st.mode, loaded: st.loaded, loading: st.loading, error: st.error,
                waitingSocket: st.waitingSocket,
                count: st.count, cacheSize: st.cacheSize, updatedAt: st.updatedAt, lastRequest: st.lastRequest, text: text
            };
        }

        /* 唯一行情入口：在途复用 + 30 秒节流，两个脚本共享 */
        function ensure(force) {
            attach();
            if (st.loading && st.promise) return st.promise;
            if (!socketReady()) {
                st.waitingSocket = true;
                emit('status');
                return waitForSocket().then(ok => {
                    st.waitingSocket = false;
                    if (!ok) {
                        st.error = true;
                        emit('status');
                        return false;
                    }
                    emit('status');
                    return ensure(force);
                });
            }
            st.waitingSocket = false;
            const now = Date.now();
            if (!force && st.loaded) return Promise.resolve(false);
            if (now - st.lastRequest < REFRESH_MIN_MS && !(force && (st.error || !st.cacheSize))) return Promise.resolve(false);

            const g = game();
            if (!g || typeof g.loadMarketCache !== 'function') {
                st.error = true;
                emit('status');
                return Promise.resolve(false);
            }

            st.loading = true;
            st.error = false;
            st.lastRequest = now;
            emit('status');

            let promise;
            try {
                promise = Promise.resolve(g.loadMarketCache(!!force)).then(() => {
                    st.loading = false;
                    st.promise = null;
                    /* setMarketCacheAll 包装里已 rebuild + emit('data')，这里不再重复全量重算 */
                    const g2 = game();
                    if (!g2 || !g2.marketCacheData || !g2.marketCacheData.size) {
                        st.error = true;
                        emit('status');
                    }
                    return true;
                }, err => {
                    st.loading = false;
                    st.promise = null;
                    st.error = true;
                    console.warn('[共享行情] 加载失败，已回退到出售价格', err);
                    emit('status');
                    return false;
                });
            } catch (err) {
                st.loading = false;
                st.error = true;
                console.warn('[共享行情] 请求失败，已回退到出售价格', err);
                emit('status');
                return Promise.resolve(false);
            }
            st.promise = promise;
            return promise;
        }

        function setMode(v) {
            const next = (v === 'market' || v === 'ask') ? v : 'sell';
            if (st.mode === next) return;
            st.mode = next;
            st.count = modePrices().size;
            writeMode(next);
            emit('mode');
        }

        function pricesForMode(mode) {
            return mode === 'ask' ? st.askPrices : st.prices;
        }

        function valueInfoForMode(id, fallback, mode) {
            const f0 = Number(fallback);
            const f = (isFinite(f0) && f0 > 0) ? f0 : 0;
            const m = (mode === 'market' || mode === 'ask') ? mode : 'sell';
            if (m === 'sell' || !st.loaded) return { unit: f, better: false, hasMarket: false, mode: m };
            const p = pricesForMode(m).get(Number(id));
            if (!(p && p > 0)) return { unit: f, better: false, hasMarket: false, mode: m };
            return { unit: p, better: p > f, hasMarket: true, mode: m };
        }

        /* 手动拉取单个物品行情：只清该物品本地缓存后走游戏 getMarketCache 单条 API，不触碰其他物品 */
        function refreshItem(id) {
            attach();
            const g = game();
            const itemId = Number(id);
            if (!Number.isFinite(itemId) || itemId <= 0) return Promise.resolve({ ok: false, reason: 'bad_id' });
            if (!g || typeof g.getMarketCache !== 'function') {
                return Promise.resolve({ ok: false, reason: 'no_game' });
            }
            if (!socketReady()) {
                st.waitingSocket = true;
                emit('status');
                return waitForSocket().then(ok => {
                    st.waitingSocket = false;
                    emit('status');
                    if (!ok) return { ok: false, reason: 'socket' };
                    return refreshItem(itemId);
                });
            }
            const prev = (g.marketCacheData && typeof g.marketCacheData.get === 'function')
                ? g.marketCacheData.get(itemId)
                : undefined;
            try {
                // 只删除这一条，避免误清整份缓存；不要调用无参 clearMarketCache()
                if (g.marketCacheData && typeof g.marketCacheData.delete === 'function') {
                    g.marketCacheData.delete(itemId);
                }
            } catch (e) { /* ignore */ }
            return Promise.resolve(g.getMarketCache(itemId)).then(snapshot => {
                if (!snapshot && prev && g.marketCacheData && typeof g.marketCacheData.set === 'function') {
                    try { g.marketCacheData.set(itemId, prev); } catch (e) { /* ignore */ }
                }
                try { rebuild(true); emit('data'); } catch (e) { /* ignore */ }
                return { ok: !!snapshot, snapshot: snapshot || (prev || null) };
            }, err => {
                if (prev && g.marketCacheData && typeof g.marketCacheData.set === 'function') {
                    try { g.marketCacheData.set(itemId, prev); } catch (e) { /* ignore */ }
                }
                try { rebuild(true); emit('data'); } catch (e) { /* ignore */ }
                console.warn('[共享行情] 单物品行情加载失败', err);
                return { ok: false, reason: 'error', error: err, snapshot: prev || null };
            });
        }

        window[GLOBAL] = {
            version: '1.4',
            subscribe(fn) { if (typeof fn === 'function') listeners.add(fn); return () => listeners.delete(fn); },
            unsubscribe(fn) { listeners.delete(fn); },
            getMode() { return st.mode; },
            setMode: setMode,
            getPrices() { return st.prices; },
            getAskPrices() { return st.askPrices; },
            getPricesForMode: pricesForMode,
            priceOf(id, fallback) {
                if (st.mode === 'sell' || !st.loaded) return fallback;
                const p = modePrices().get(Number(id));
                return (p && p > 0) ? p : fallback;
            },
            hasPrice(id) {
                return st.mode !== 'sell' && st.loaded && (modePrices().get(Number(id)) > 0);
            },
            /* 当前市场估值高于系统出售价才算有效市场价 */
            isBetter(id, fallback) {
                if (st.mode === 'sell' || !st.loaded) return false;
                const p = modePrices().get(Number(id));
                const f = Number(fallback);
                return !!(p && p > 0) && (isFinite(f) ? p > f : true);
            },
            valueInfo(id, fallback) {
                const f0 = Number(fallback);
                const f = (isFinite(f0) && f0 > 0) ? f0 : 0;
                if (st.mode === 'sell' || !st.loaded) return { unit: f, better: false, hasMarket: false };
                const p = modePrices().get(Number(id));
                if (!(p && p > 0)) return { unit: f, better: false, hasMarket: false };
                return { unit: p, better: p > f, hasMarket: true };
            },
            valueInfoForMode: valueInfoForMode,
            status: status,
            ensure: ensure,
            ensureForMode() { return st.mode !== 'sell' ? ensure(false) : Promise.resolve(false); },
            refresh() { return ensure(true); },
            refreshItem: refreshItem,
            attach: attach,
            rebuild: rebuild
        };
    })();

    const state = {
        span: 60,
        mode: 'sell',      // 生产物 / 获得物品 估值方式
        costMode: 'sell',  // 消耗物品 估值方式
        data: null,
        market: {
            prices: new Map(),
            loaded: false,
            loading: false,
            error: false,
            lastRequest: 0,
            updatedAt: 0,
            count: 0,
            promise: null
        }
    };

    /* ── 格式化 ───────────────────────────────── */

    function fmt(n) {
        if (n == null || !isFinite(n)) return '—';
        const neg = n < 0;
        const abs = Math.abs(n);
        const s = (Math.round(abs * 100) / 100).toString();
        const parts = s.split('.');
        const ip = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        return (neg ? '-' : '') + ip + (parts[1] ? '.' + parts[1] : '');
    }

    function fmtUnit(n) {
        if (n == null || !isFinite(n)) return '—';
        const rounded = Math.round(n * 100) / 100;
        try {
            if (typeof Utils !== 'undefined' && typeof Utils.formatNumber === 'function') {
                return Utils.formatNumber(rounded, Utils.getNumberUnit());
            }
        } catch (e) { /* 回退 */ }
        const abs = Math.abs(rounded);
        const neg = rounded < 0;
        if (abs >= 1e8) return (neg ? '-' : '') + (abs / 1e8).toFixed(2) + ' 亿';
        if (abs >= 1e4) return (neg ? '-' : '') + (abs / 1e4).toFixed(2) + ' 万';
        return fmt(rounded);
    }

    /* 次数速率：小数保留 2 位，10 以上取整，过万走单位 */
    function fmtRate(n) {
        if (n == null || !isFinite(n)) return '—';
        const abs = Math.abs(n);
        if (abs >= 10000) return fmtUnit(n);
        if (abs >= 10) return fmt(Math.round(n));
        return fmt(n);
    }

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[c]);
    }

    function durationText(sec) {
        if (!isFinite(sec) || sec <= 0) return '—';
        const d = Math.floor(sec / 86400);
        const h = Math.floor((sec % 86400) / 3600);
        const m = Math.floor((sec % 3600) / 60);
        const s = Math.round(sec % 60);
        const parts = [];
        if (d) parts.push(d + ' 天');
        if (h) parts.push(h + ' 小时');
        if (m) parts.push(m + ' 分');
        if (s || !parts.length) parts.push(s + ' 秒');
        return parts.join(' ');
    }

    function parseNum(text) {
        const n = Number(String(text == null ? '' : text).replace(/[^\d.-]/g, ''));
        return isFinite(n) ? n : 0;
    }

    /* ── 单位时间段设置 ───────────────────────── */

    function loadSpan() {
        let v = 60;
        try {
            if (typeof Utils !== 'undefined' && typeof Utils.getData === 'function') {
                v = Utils.getData(KEY, 60);
            } else {
                v = localStorage.getItem(KEY);
                try { v = JSON.parse(v); } catch (e) { /* 原样使用 */ }
            }
        } catch (e) { /* ignore */ }
        v = Number(v);
        return SPANS.some(s => s.v === v) ? v : 60;
    }

    function saveSpan(v) {
        try {
            if (typeof Utils !== 'undefined' && typeof Utils.setData === 'function') {
                Utils.setData(KEY, v);
            } else {
                localStorage.setItem(KEY, String(v));
            }
        } catch (e) { /* ignore */ }
    }

    function currentSpan() {
        return SPANS.find(s => s.v === state.span) || SPANS[0];
    }

    /* ── 估值方式：消耗物 / 生产物可分别选择 ─────── */

    const OUT_KEY = 'nkr_out_mode';
    const COST_KEY = 'nkr_cost_mode';

    function market() {
        return window.__NK_MARKET__;
    }

    function normalizeMode(v) {
        return (v === 'market' || v === 'ask') ? v : 'sell';
    }

    function readModeKey(key, fallback) {
        let v = fallback;
        try {
            if (typeof Utils !== 'undefined' && typeof Utils.getData === 'function') {
                v = Utils.getData(key, fallback);
            } else {
                v = localStorage.getItem(key);
                try { v = JSON.parse(v); } catch (e) { /* 原样使用 */ }
            }
        } catch (e) { /* ignore */ }
        return normalizeMode(v == null ? fallback : v);
    }

    function writeModeKey(key, v) {
        try {
            if (typeof Utils !== 'undefined' && typeof Utils.setData === 'function') {
                Utils.setData(key, v);
            } else {
                localStorage.setItem(key, JSON.stringify(v));
            }
        } catch (e) { /* ignore */ }
    }

    function loadMode() {
        const mk = market();
        const fallback = mk ? mk.getMode() : 'sell';
        return readModeKey(OUT_KEY, fallback);
    }

    function loadCostMode() {
        const mk = market();
        const fallback = mk ? mk.getMode() : 'sell';
        return readModeKey(COST_KEY, fallback);
    }

    function saveMode(v) {
        state.mode = normalizeMode(v);
        writeModeKey(OUT_KEY, state.mode);
    }

    function saveCostMode(v) {
        state.costMode = normalizeMode(v);
        writeModeKey(COST_KEY, state.costMode);
    }

    function usesMarket() {
        return state.mode !== 'sell' || state.costMode !== 'sell';
    }

    /* 把共享模块的状态镜像到本脚本，供 API / 状态栏使用 */
    function syncMarket() {
        const mk = market();
        if (!mk) return;
        const s = mk.status();
        state.market.loaded = s.loaded;
        state.market.loading = s.loading;
        state.market.error = s.error;
        state.market.count = s.count;
        state.market.updatedAt = s.updatedAt;
        state.market.lastRequest = s.lastRequest;
        state.market.prices = mk.getPrices();
    }

    function onMarketChange(reason) {
        syncMarket();
        updateSettingStatus();
        const outSel = document.querySelector('.nkr-mode-select');
        if (outSel) outSel.value = state.mode;
        const costSel = document.querySelector('.nkr-cost-mode-select');
        if (costSel) costSel.value = state.costMode;
        if (reason !== 'status') decorateAll();
    }

    market().subscribe(onMarketChange);

    /* ── 估值 ─────────────────────────────────── */

    function itemDef(id) {
        const n = parseInt(id, 10);
        if (typeof Data === 'undefined' || !Data.items) return null;
        return Data.items[n] || null;
    }

    /* 系统出售价：与资产统计助手一致，不可交易或没有 value 记 0 */
    function sellValue(def) {
        if (!def || !def.trade) return 0;
        const v = Number(def.value);
        return (isFinite(v) && v > 0) ? v : 0;
    }

    /* 喵点是计价货币，直接按 1:1 计入收益，不参与市场/出售价估算 */
    const MIAO_ID = 1;

    function sellValueOfId(id) {
        const def = itemDef(id);
        if (def && Number(def.id) === MIAO_ID) return 1;
        return sellValue(def);
    }

    function modeLabelText(mode) {
        if (mode === 'ask') return '市场售价（左一）';
        if (mode === 'market') return '市场销价（右一）';
        return '系统出售价';
    }

    /* 统一估值信息：按指定估值方式取系统出售价 / 市场销价（右一）/ 市场售价（左一），市场价均不扣税 */
    function valueInfoOf(id, mode) {
        const def = itemDef(id);
        if (def && Number(def.id) === MIAO_ID) {
            return { unit: 1, better: false, hasMarket: false, mode: 'sell' };
        }
        const sell = sellValue(def);
        const mk = market();
        const m = normalizeMode(mode == null ? state.mode : mode);
        if (mk && typeof mk.valueInfoForMode === 'function') return mk.valueInfoForMode(id, sell, m);
        return { unit: sell, better: false, hasMarket: false, mode: m };
    }

    /* 角标、图标总价、DOM 兜底都走这里 */
    function itemValue(id, mode) {
        return valueInfoOf(id, mode).unit;
    }

    function updateSettingStatus() {
        const mk = market();
        const s = mk ? mk.status() : { mode: 'sell', loading: false, text: '', loaded: false, waitingSocket: false, error: false, count: 0, updatedAt: 0 };
        const status = document.querySelector('.nkr-market-status');
        if (status) {
            const extra = usesMarket()
                ? '当前记录估值：生产物=' + modeLabelText(state.mode) + '，消耗物=' + modeLabelText(state.costMode) + '。'
                : '当前记录估值：生产物与消耗物均使用系统出售价。';
            let marketText = s.text;
            if (usesMarket()) {
                if (s.loading) marketText = '行情加载中…（由「行情拉取」栏目管理）';
                else if (s.waitingSocket) marketText = '等待游戏连接就绪后再加载行情（未发送请求）。';
                else if (s.error) marketText = '行情加载失败，已回退到出售价格；可在「行情拉取」栏目重试。';
                else if (!s.loaded) marketText = '行情未加载，当前回退到出售价格；请在「行情拉取」栏目拉取。';
                else {
                    const time = s.updatedAt ? new Date(s.updatedAt).toLocaleTimeString() : '';
                    const gap = s.updatedAt ? Math.round((Date.now() - s.updatedAt) / 1000) + ' 秒前更新' : '';
                    marketText = '行情已加载：共 ' + (s.count || 0) + ' 件物品有对应市场价 · ' + time + '（' + gap + '）';
                }
            }
            status.textContent = marketText + ' ' + extra;
        }
    }

    function sumXp(xp) {
        if (!xp) return 0;
        let s = 0;
        Object.keys(xp).forEach(k => {
            const v = Number(xp[k]);
            if (isFinite(v)) s += v;
        });
        return s;
    }

    function metricsFromRecord(record) {
        const start = Number(record.start_time) * 1000;
        const end = record.end_time ? Number(record.end_time) * 1000 : Date.now();
        const duration = Math.max(0, (end - start) / 1000);
        const count = Number(record.count) || 0;
        const xp = sumXp(record.xp);

        let output = 0;
        let cost = 0;
        (record.add_items || []).forEach(it => {
            output += itemValue(it.item, state.mode) * (Number(it.quantity) || 0);
        });
        (record.remove_items || []).forEach(it => {
            cost += itemValue(it.item, state.costMode) * (Number(it.quantity) || 0);
        });

        const factor = duration > 0 ? state.span / duration : 0;
        const net = output - cost;
        return {
            duration: duration,
            count: count,
            xp: xp,
            output: output,
            cost: cost,
            net: net,
            countRate: count * factor,
            xpRate: xp * factor,
            outputRate: output * factor,
            netRate: net * factor
        };
    }

    /* ── DOM 兜底解析 ─────────────────────────── */

    function parseDuration(text) {
        let sec = 0;
        const re = /(\d+(?:\.\d+)?)\s*(天|小时|分|秒)/g;
        let m;
        while ((m = re.exec(text))) {
            const v = parseFloat(m[1]);
            sec += v * (m[2] === '天' ? 86400 : m[2] === '小时' ? 3600 : m[2] === '分' ? 60 : 1);
        }
        return sec;
    }

    /* 图标 ID 反查物品 ID（处理 getItemIconId 的合并区间） */
    function resolveIconId(iconId) {
        if (typeof Data === 'undefined' || !Data.items) return iconId;
        if (Data.items[iconId]) return iconId;
        const groups = [[9601, 9605], [9611, 9614], [3500, 3599]];
        for (let g = 0; g < groups.length; g++) {
            const a = groups[g][0];
            const b = groups[g][1];
            if (iconId === a) {
                for (let id = a; id <= b; id++) {
                    if (Data.items[id]) return id;
                }
            }
        }
        return iconId;
    }

    /* 数量文本可能带 K/M/B/万/亿 等单位，解析时还原倍数 */
    function parseQuantityText(text) {
        const s = String(text == null ? '' : text).replace(/,/g, '').trim();
        const m = s.match(/^(-?\d+(?:\.\d+)?)\s*(万|亿|兆|京|K|M|B|T)?$/i);
        if (!m) return parseNum(s);
        const mult = {
            '万': 1e4, '亿': 1e8, '兆': 1e12, '京': 1e16,
            'K': 1e3, 'M': 1e6, 'B': 1e9, 'T': 1e12
        }[(m[2] || '').toUpperCase()] || 1;
        const v = parseFloat(m[1]) * mult;
        return isFinite(v) ? Math.round(v) : 0;
    }

    function itemModeForEl(el) {
        const group = el && el.closest ? el.closest('.record-action-item') : null;
        const titleEl = group ? group.querySelector('.modal-container-title') : null;
        const title = titleEl ? titleEl.textContent : '';
        if (title.indexOf('消耗物品') !== -1) return state.costMode;
        return state.mode;
    }

    /* 优先从物品浮层状态读取精确物品与数量，退回图标/显示文本 */
    function itemInfoFromEl(el) {
        let itemId = 0;
        let quantity = null;
        const st = el._itemTooltipState;
        if (st && st.itemDef && st.itemDef.id != null) itemId = Number(st.itemDef.id);
        if (st && st.param && st.param.item && st.param.item.quantity != null) {
            const q = Number(st.param.item.quantity);
            if (isFinite(q)) quantity = q;
        }
        if (!itemId) {
            const icon = el.querySelector('.itemicon');
            if (icon) {
                const m = icon.className.match(/itemicon-(\d+)/);
                if (m) itemId = resolveIconId(Number(m[1]));
            }
        }
        if (quantity == null) {
            const qEl = el.querySelector('.item-quantity');
            quantity = qEl ? parseQuantityText(qEl.textContent) : 0;
        }
        const mode = itemModeForEl(el);
        const info = valueInfoOf(itemId, mode);
        return {
            id: itemId, quantity: quantity,
            value: info.unit, unit: info.unit,
            better: info.better, hasMarket: info.hasMarket,
            mode: mode
        };
    }

    function metricsFromDom(el) {
        const nameEl = el.querySelector('.record-name');
        const nameText = nameEl ? nameEl.textContent : '';
        const count = Number((nameText.match(/\((\d+)\s*次\)/) || [])[1]) || 0;

        let duration = 0;
        const spans = el.querySelectorAll('.action-item-container-value span');
        for (let i = 0; i < spans.length; i++) {
            if (spans[i].textContent.indexOf('持续时间') !== -1) {
                duration = parseDuration(spans[i].textContent);
                break;
            }
        }

        let output = 0;
        let cost = 0;
        let xp = 0;
        el.querySelectorAll('.record-action-item').forEach(group => {
            const titleEl = group.querySelector('.modal-container-title');
            const title = titleEl ? titleEl.textContent.trim() : '';
            if (title.indexOf('获得物品') !== -1) {
                group.querySelectorAll('.record-items .item').forEach(it => {
                    const info = itemInfoFromEl(it);
                    output += itemValue(info.id, state.mode) * info.quantity;
                });
            } else if (title.indexOf('消耗物品') !== -1) {
                group.querySelectorAll('.record-items .item').forEach(it => {
                    const info = itemInfoFromEl(it);
                    cost += itemValue(info.id, state.costMode) * info.quantity;
                });
            } else if (title.indexOf('获得经验') !== -1) {
                group.querySelectorAll('.action-item-container').forEach(row => {
                    if (row.querySelector('.action-icon-exp')) {
                        const v = row.querySelector('.action-item-container-value span');
                        xp += parseNum(v && v.textContent);
                    }
                });
            }
        });

        const factor = duration > 0 ? state.span / duration : 0;
        const net = output - cost;
        return {
            duration: duration,
            count: count,
            xp: xp,
            output: output,
            cost: cost,
            net: net,
            countRate: count * factor,
            xpRate: xp * factor,
            outputRate: output * factor,
            netRate: net * factor
        };
    }

    /* 记录内物品图标左上角的总价估值 */
    function decorateItemValues(cardEl) {
        cardEl.querySelectorAll('.record-items .item').forEach(itemEl => {
            const info = itemInfoFromEl(itemEl);
            const total = info.value * info.quantity;

            let tag = itemEl.querySelector('.nkr-item-value');
            if (!tag) {
                tag = document.createElement('div');
                itemEl.appendChild(tag);
            }
            tag.className = 'nkr-item-value' + (total > 0 ? '' : ' nkr-zero') + (info.better ? ' nkr-market' : '');
            tag.textContent = fmtUnit(total);

            let unitTag = itemEl.querySelector('.nkr-unit-price');
            if (info.better) {
                if (!unitTag) {
                    unitTag = document.createElement('div');
                    itemEl.appendChild(unitTag);
                }
                unitTag.className = 'nkr-unit-price';
                unitTag.textContent = fmtUnit(info.unit);
            } else if (unitTag) {
                unitTag.remove();
            }
        });
    }

    /* ── 角标 ─────────────────────────────────── */

    function decorateItem(el, m) {
        if (!el || !m) return;
        const titleRow = el.querySelector('.record-action-item');
        if (!titleRow) return;

        titleRow.classList.add('nkr-title-row');
        let badge = titleRow.querySelector('.nkr-badge');
        if (!badge) {
            badge = document.createElement('div');
            badge.className = 'nkr-badge';
            titleRow.appendChild(badge);
        }

        const sp = currentSpan();
        const suffix = '/' + sp.short;
        const rows = [
            ['次数', fmtRate(m.countRate) + suffix, ''],
            ['经验', fmtUnit(m.xpRate) + suffix, ''],
            ['收益', fmtUnit(m.outputRate) + suffix, 'nkr-gold']
        ];
        /* 有消耗时才单独列出净收益，避免与收益重复 */
        if (m.cost > 0) {
            rows.push(['净收益', fmtUnit(m.netRate) + suffix, m.netRate < 0 ? 'nkr-neg' : 'nkr-gold']);
        }
        badge.innerHTML = rows.map(row =>
            '<div class="nkr-k">' + esc(row[0]) + '</div>' +
            '<div class="nkr-v' + (row[2] ? ' ' + row[2] : '') + '">' + esc(row[1]) + '</div>'
        ).join('');

        badge.title = [
            '统计单位：每 ' + sp.label,
            '记录时长：' + durationText(m.duration),
            '执行次数：' + fmt(m.count) + ' 次 → ' + fmtRate(m.countRate) + ' 次/' + sp.short,
            '获得经验：' + fmt(m.xp) + ' → ' + fmtUnit(m.xpRate) + '/' + sp.short,
            '产出价值：' + fmt(m.output) + ' 喵点 → ' + fmtUnit(m.outputRate) + '/' + sp.short,
            '消耗价值：' + fmt(m.cost) + ' 喵点',
            '净收益：' + fmt(m.net) + ' 喵点 → ' + fmtUnit(m.netRate) + '/' + sp.short,
            '生产物估值：' + modeLabelText(state.mode),
            '消耗物估值：' + modeLabelText(state.costMode),
            '估值口径：市场价均为原始挂单价，不扣税（+0 优先，否则取有对应挂单等级的最低价；无对应挂单或行情不可用时回退该物品的系统出售价；高于出售价时图标标签变绿并显示数字）',
            '喵点按 1:1 计入；其他不可交易物品记 0；收益为产出物品价值，净收益已扣除消耗物品价值'
        ].join('\n');

        decorateItemValues(el);
    }

    function decorateAll() {
        const pages = document.querySelectorAll('.record-page');
        if (!pages.length) return false;
        const page = pages[pages.length - 1];
        const list = page.querySelector('.record-list');
        if (!list) return false;
        const items = list.querySelectorAll('.record-item');
        if (!items.length) return false;

        const data = state.data;
        if (data) {
            const recs = [];
            if (data.current) recs.push(data.current);
            if (Array.isArray(data.records)) recs.push.apply(recs, data.records);
            if (recs.length === items.length) {
                for (let i = 0; i < items.length; i++) {
                    decorateItem(items[i], metricsFromRecord(recs[i]));
                }
                return true;
            }
        }

        items.forEach(el => decorateItem(el, metricsFromDom(el)));
        return true;
    }

    /* ── 设置栏 ───────────────────────────────── */

    function buildSetting() {
        const sec = document.createElement('div');
        sec.className = 'neon-section nkr-setting';
        sec.innerHTML = `
            <div class="section-title">历史记录估值</div>
            <div class="setting-item">
                <div class="setting-name">单位时间段</div>
                <div class="setting-input">
                    <select class="nkr-span-select">
                        ${SPANS.map(s => '<option value="' + s.v + '">' + esc(s.label) + '</option>').join('')}
                    </select>
                </div>
            </div>
            <div class="setting-item">
                <div class="setting-name">生产物估值</div>
                <div class="setting-input">
                    <select class="nkr-mode-select">
                        <option value="sell">出售价格</option>
                        <option value="market">市场销价（右一）</option>
                        <option value="ask">市场售价（左一）</option>
                    </select>
                </div>
            </div>
            <div class="setting-item">
                <div class="setting-name">消耗物估值</div>
                <div class="setting-input">
                    <select class="nkr-cost-mode-select">
                        <option value="sell">出售价格</option>
                        <option value="market">市场销价（右一）</option>
                        <option value="ask">市场售价（左一）</option>
                    </select>
                </div>
            </div>
            <div class="nkr-market-status"></div>
            <div class="nkr-hint">日志卡片右上角显示每单位时间段的执行次数、获得经验与收益；有消耗的记录会额外显示净收益。记录内物品图标左上角显示总价；市场估值高于出售价时标签变绿，并在左下角只显示数字。生产物与消耗物可分别选择估值方式：市场销价（右一）取最高求购价原始价，市场售价（左一）取最低出售价原始价，均不扣税（+0 优先，否则取有对应挂单等级的最低价；无挂单或行情不可用时回退出售价）；喵点按 1:1 计入，其他不可交易物品记 0。行情由「行情拉取」栏目统一管理，本栏目只读取缓存，不主动拉取。</div>
        `;
        const sel = sec.querySelector('.nkr-span-select');
        sel.value = String(state.span);
        sel.addEventListener('change', () => {
            const v = Number(sel.value);
            state.span = SPANS.some(s => s.v === v) ? v : 60;
            saveSpan(state.span);
            decorateAll();
        });

        const modeSel = sec.querySelector('.nkr-mode-select');
        modeSel.value = state.mode;
        modeSel.addEventListener('change', () => {
            saveMode(modeSel.value);
            updateSettingStatus();
            decorateAll();
        });

        const costSel = sec.querySelector('.nkr-cost-mode-select');
        costSel.value = state.costMode;
        costSel.addEventListener('change', () => {
            saveCostMode(costSel.value);
            updateSettingStatus();
            decorateAll();
        });
        updateSettingStatus();
        if (window.__NK_TOOL_COLLAPSE__) window.__NK_TOOL_COLLAPSE__.attach(sec, 'nkr-setting');
        return sec;
    }

    function injectSetting(page) {
        if (!page || typeof page.querySelector !== 'function') return;
        const content = page.querySelector('.setting-content');
        if (!content) return;
        const existing = content.querySelector('.nkr-setting');
        if (existing) {
            if (window.__NK_TOOL_COLLAPSE__) window.__NK_TOOL_COLLAPSE__.attach(existing, 'nkr-setting');
            return;
        }
        content.appendChild(buildSetting());
        updateSettingStatus();
    }

    /* ── 挂钩 ─────────────────────────────────── */

    function wrapRecordList() {
        if (typeof UI === 'undefined' || typeof UI.updateRecordList !== 'function') return false;
        if (UI.updateRecordList.__nkr) return true;

        const orig = UI.updateRecordList;
        const wrapped = function (data) {
            const result = orig.apply(this, arguments);
            try {
                state.data = data;
                decorateAll();
            } catch (err) {
                console.warn(TAG, '装饰日志失败', err);
            }
            return result;
        };
        wrapped.__nkr = true;
        UI.updateRecordList = wrapped;
        return true;
    }

    function wrapSetting() {
        if (typeof UI === 'undefined' || typeof UI.updateSettingPage !== 'function') return false;
        if (UI.updateSettingPage.__nkr) return true;

        const orig = UI.updateSettingPage;
        const wrapped = function (type, page) {
            const result = orig.apply(this, arguments);
            try {
                if (type === 'other') injectSetting(page);
            } catch (err) {
                console.warn(TAG, '注入设置栏失败', err);
            }
            return result;
        };
        wrapped.__nkr = true;
        UI.updateSettingPage = wrapped;
        return true;
    }

    /* 脚本加载时设置页已经打开 */
    function scanSetting() {
        const contents = document.querySelectorAll('.setting-page .setting-content');
        let target = null;
        contents.forEach(c => {
            if (c.querySelector('.redeem-code')) target = c;
        });
        if (!target) return false;
        const sec = target.querySelector('.nkr-setting');
        if (!sec) {
            target.appendChild(buildSetting());
            updateSettingStatus();
        } else if (window.__NK_TOOL_COLLAPSE__) {
            window.__NK_TOOL_COLLAPSE__.attach(sec, 'nkr-setting');
        }
        return true;
    }

    /* ── 样式 ─────────────────────────────────── */

    function injectCSS() {
        if (document.getElementById('nkr-style')) return;
        const st = document.createElement('style');
        st.id = 'nkr-style';
        st.textContent = `
.nkr-title-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 4px 8px; flex-wrap: wrap; }
.nkr-title-row .record-name { min-width: 0; }
.nkr-badge { display: grid; grid-template-columns: auto auto; gap: 1px 6px; padding: 3px 7px; border-radius: 5px; background: rgba(var(--r), var(--g), var(--b), .08); border: 1px solid rgba(var(--r), var(--g), var(--b), .16); font-size: 11px; line-height: 1.45; text-align: right; white-space: nowrap; flex: 0 0 auto; margin-left: auto; max-width: 100%; }
.nkr-k { opacity: .55; }
.nkr-v { font-weight: 600; color: #74F9BC; font-variant-numeric: tabular-nums; }
.nkr-v.nkr-gold { color: #F7D732; }
.nkr-v.nkr-neg { color: #F74A82; }
.nkr-item-value { position: absolute; left: 0; top: 0; z-index: 11; max-width: 50px; overflow: hidden; white-space: nowrap; height: 14px; padding: 2px 4px; box-sizing: content-box; border-radius: 0 0 6px 0; box-shadow: 0 4px 8px var(--c-mask-dim); line-height: 14px; background: rgba(254, 221, 51, .5); color: #FFFFFF; font-size: 12px; font-weight: 700; text-shadow: unset; pointer-events: none; }
.nkr-item-value.nkr-zero { opacity: .75; }
.nkr-item-value.nkr-market { background: rgba(116, 249, 188, .5); }
.nkr-unit-price { position: absolute; left: 0; bottom: 0; z-index: 11; max-width: 44px; overflow: hidden; white-space: nowrap; padding: 1px 3px; box-sizing: border-box; border-radius: 0 5px 0 0; background: rgba(0, 0, 0, .58); color: #FFFFFF; font-size: 10px; line-height: 12px; font-weight: 600; text-shadow: unset; pointer-events: none; }
.small-icon .nkr-item-value { max-width: 24px; height: 12px; line-height: 12px; padding: 1px 3px; font-size: 10px; border-radius: 0 0 4px 0; }
.small-icon .nkr-unit-price { max-width: 28px; padding: 1px 2px; font-size: 9px; line-height: 11px; border-radius: 0 3px 0 0; }
.nkr-setting .nkr-hint { font-size: 11px; opacity: .55; line-height: 1.5; }
.nkr-setting .setting-item { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.nkr-setting .setting-name { flex: 0 0 auto; }
.nkr-setting .setting-input { flex: 1 1 130px; min-width: 0; max-width: 220px; }
.nkr-span-select, .nkr-mode-select { width: 100%; min-width: 0; background: rgba(0, 0, 0, .35); border: 1px solid rgba(var(--r), var(--g), var(--b), .3); border-radius: 4px; color: inherit; padding: 5px 8px; font-size: 13px; font-family: inherit; outline: none; }
.nkr-span-select:focus, .nkr-mode-select:focus { border-color: #74F9BC; }
.nkr-market-status { font-size: 11px; opacity: .7; line-height: 1.5; min-height: 16px; }
@media (max-width: 640px) {
    .nkr-badge { font-size: 10px; padding: 2px 5px; }
}
`;
        document.head.appendChild(st);
    }

    /* ── 启动 ─────────────────────────────────── */

    injectCSS();

    function boot() {
        const a = wrapRecordList();
        const b = wrapSetting();
        if (a && b) {
            state.span = loadSpan();
            const mk = market();
            mk.attach();
            syncMarket();
            /* 若游戏已有行情缓存，直接复用，不发请求 */
            if (state.mode !== 'sell') mk.rebuild();
            scanSetting();
            if (document.querySelector('.record-page')) decorateAll();
            return true;
        }
        return false;
    }

    let bootTimer = setInterval(() => {
        if (boot()) {
            clearInterval(bootTimer);
            bootTimer = null;
        }
    }, BOOT_MS);

    if (boot()) {
        clearInterval(bootTimer);
        bootTimer = null;
    }

    window.__NK_RECORDVALUE__ = {
        version: VERSION,
        decorate: decorateAll,
        getSpan: () => state.span,
        getMode: () => state.mode,
        getMarketStatus: () => ({
            loaded: state.market.loaded,
            loading: state.market.loading,
            error: state.market.error,
            count: state.market.count,
            updatedAt: state.market.updatedAt,
            lastRequest: state.market.lastRequest,
            text: market().status().text
        }),
    };

    console.log(TAG, 'v' + VERSION + ' 已加载（只读）');
})();
/* ==================== 模块 4：通用功能与设置栏目 ==================== */
(function () {
    'use strict';

    const VERSION = '2.3.10';
    const TAG = '[通用功能]';
    const UPDATE_URL = 'https://raw.githubusercontent.com/keratin98/nekoidle-tools/latest/%E4%BC%B0%E5%80%BC%E5%B7%A5%E8%89%BA.user.js';
    const MIRROR_URL = 'https://cdn.jsdelivr.net/gh/keratin98/nekoidle-tools@main/' + encodeURIComponent('估值工艺.user.js');
    const BOOT_MS = 500;

    if (window.__NK_GUJI_UPDATE__) {
        console.warn(TAG, '已经加载过，跳过这一次重复注入');
        return;
    }

    const state = {
        sec: null,
        updateText: '由 Tampermonkey 自动检查更新，也可点击「检查更新」查看远程版本'
    };

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[c]);
    }


    function setUpdateText(text) {
        state.updateText = text;
        const el = state.sec && state.sec.querySelector('.nkgu-status');
        if (el) el.textContent = text;
    }

    /* 页内检查更新：只读取远程版本号，不自动安装；真正的安装仍交给 Tampermonkey */
    function parseRemoteVersion(text) {
        const m = String(text || '').match(/\/\/\s*@version\s+([^\s]+)/);
        return m ? m[1].trim() : '';
    }

    function cmpVersion(a, b) {
        const pa = String(a || '').split(/[.\-+]/).map(v => parseInt(v, 10) || 0);
        const pb = String(b || '').split(/[.\-+]/).map(v => parseInt(v, 10) || 0);
        const len = Math.max(pa.length, pb.length);
        for (let i = 0; i < len; i++) {
            const x = pa[i] || 0;
            const y = pb[i] || 0;
            if (x !== y) return x > y ? 1 : -1;
        }
        return 0;
    }

    let checking = false;

    /* 依次尝试多个读取源：raw 在部分网络会被阻断，失败后自动换 GitHub API / jsDelivr */
    function versionSources() {
        const bust = 'nkgu_check=' + Date.now();
        return [
            {
                name: '稳定地址',
                url: UPDATE_URL + (UPDATE_URL.indexOf('?') === -1 ? '?' : '&') + bust,
                timeout: 8000
            },
            {
                name: 'GitHub API',
                url: 'https://api.github.com/repos/keratin98/nekoidle-tools/contents/' +
                    encodeURIComponent('估值工艺.user.js') + '?ref=latest&' + bust,
                headers: { Accept: 'application/vnd.github.raw' },
                timeout: 15000
            },
            {
                name: 'jsDelivr',
                url: MIRROR_URL + (MIRROR_URL.indexOf('?') === -1 ? '?' : '&') + bust,
                timeout: 10000
            }
        ];
    }

    function fetchRemoteVersion(src) {
        return new Promise((resolve, reject) => {
            const controller = typeof AbortController === 'function' ? new AbortController() : null;
            const timer = controller ? setTimeout(() => controller.abort(), src.timeout) : null;
            const opts = { cache: 'no-store' };
            if (src.headers) opts.headers = src.headers;
            if (controller) opts.signal = controller.signal;

            fetch(src.url, opts)
                .then(res => {
                    if (!res.ok) throw new Error('HTTP ' + res.status);
                    return res.text();
                })
                .then(text => {
                    if (timer) clearTimeout(timer);
                    const v = parseRemoteVersion(text);
                    if (!v) throw new Error('未读取到版本号');
                    resolve(v);
                })
                .catch(err => {
                    if (timer) clearTimeout(timer);
                    reject(err);
                });
        });
    }

    function checkForUpdate() {
        if (checking) return;
        const btn = state.sec && state.sec.querySelector('.nkgu-check');
        const oldText = btn ? btn.textContent : '';
        checking = true;
        if (btn) {
            btn.disabled = true;
            btn.textContent = '检查中…';
        }
        setUpdateText('正在检查更新…');

        const finish = text => {
            checking = false;
            if (btn) {
                btn.disabled = false;
                btn.textContent = oldText || '检查更新';
            }
            setUpdateText(text);
        };

        if (typeof fetch !== 'function') {
            finish('当前环境不支持页内检查，请点击「打开脚本地址」查看');
            return;
        }

        const sources = versionSources();
        const failed = [];
        let idx = 0;

        const next = () => {
            if (idx >= sources.length) {
                if (failed.length) console.warn(TAG, '检查更新：所有更新源均失败', failed);
                finish('检查失败：所有更新源都无法读取，请点击「打开脚本地址」或「备用地址」手动查看');
                return;
            }
            const src = sources[idx++];
            setUpdateText('正在检查更新（' + src.name + '）…');
            fetchRemoteVersion(src).then(remote => {
                if (cmpVersion(remote, VERSION) > 0) {
                    finish('发现新版本 v' + remote + '（当前 v' + VERSION + '），请点击「打开脚本地址」更新；打不开时用「备用地址」');
                } else {
                    finish('已是最新版本 v' + VERSION);
                }
            }, err => {
                failed.push(src.name + '：' + (err && err.message ? err.message : String(err)));
                next();
            });
        };

        next();
    }

    /* 更新检查交给 Tampermonkey：@updateURL 与 @downloadURL 均指向完整脚本，不在页面内自行抓版本 */
    function injectCSS() {
        if (document.getElementById('nkgu-style')) return;
        const st = document.createElement('style');
        st.id = 'nkgu-style';
        st.textContent = `
.nkgu-section { gap: 10px; }
.nkgu-section .setting-item { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.nkgu-section .setting-name { flex: 0 0 auto; }
.nkgu-section .setting-input { flex: 1 1 150px; min-width: 0; max-width: 320px; }
.nkgu-current { color: #74F9BC; font-weight: 600; font-variant-numeric: tabular-nums; }
.nkgu-link { color: #74F9BC; font-size: 12px; word-break: break-all; }
.nkgu-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.nkgu-btn { display: inline-flex; align-items: center; padding: 5px 10px; font-size: 12px; cursor: pointer; text-decoration: none; }
.nkgu-btn:disabled { opacity: .4; cursor: default; }
.nkgu-status, .nkgu-auto-status { font-size: 11px; opacity: .7; line-height: 1.5; min-height: 16px; }
.nkgu-hint { font-size: 11px; opacity: .55; line-height: 1.6; }
`;
        document.head.appendChild(st);
    }

    function buildSection() {
        const sec = document.createElement('div');
        sec.className = 'neon-section nkgu-section';
        sec.innerHTML = `
            <div class="section-title">检查更新</div>
            <div class="setting-item">
                <div class="setting-name">当前版本</div>
                <div class="setting-input nkgu-current">v${VERSION}</div>
            </div>
            <div class="setting-item">
                <div class="setting-name">更新方式</div>
                <div class="setting-input nkgu-hint">Tampermonkey 自动检查</div>
            </div>
            <div class="setting-item">
                <div class="setting-name">脚本地址</div>
                <div class="setting-input"><a class="nkgu-link" href="${UPDATE_URL}" target="_blank" rel="noopener">${UPDATE_URL}</a></div>
            </div>
            <div class="setting-item">
                <div class="setting-name">备用地址</div>
                <div class="setting-input"><a class="nkgu-link" href="${MIRROR_URL}" target="_blank" rel="noopener">${MIRROR_URL}</a></div>
            </div>
            <div class="nkgu-actions">
                <button class="btn nkgu-btn nkgu-check" type="button">检查更新</button>
                <a class="btn nkgu-btn" href="${UPDATE_URL}" target="_blank" rel="noopener">打开脚本地址</a>
                <a class="btn nkgu-btn" href="${MIRROR_URL}" target="_blank" rel="noopener">备用地址</a>
            </div>
            <div class="nkgu-status"></div>
            <div class="nkgu-hint">@updateURL 与 @downloadURL 均指向上面的完整脚本文件，更新检查由 Tampermonkey 按其设置自动完成。「检查更新」只读取远程版本号并提示，不会自动安装：依次尝试稳定地址、GitHub API、jsDelivr，前一个读不到会自动换下一个。部分网络会阻断 raw.githubusercontent.com，此时可用「备用地址」（jsDelivr，可能有约 12 小时缓存延迟）手动安装，或给 Tampermonkey 配置代理。也可在 Tampermonkey 控制台 → 已安装脚本 → 检查更新手动触发。更新后刷新游戏页生效。行情拉取由「行情拉取」栏目统一管理。</div>
        `;
        setUpdateText(state.updateText);
        const checkBtn = sec.querySelector('.nkgu-check');
        if (checkBtn) checkBtn.addEventListener('click', checkForUpdate);
        if (window.__NK_TOOL_COLLAPSE__) window.__NK_TOOL_COLLAPSE__.attach(sec, 'nkgu-section');
        return sec;
    }

    function injectInto(page) {
        if (!page || typeof page.querySelector !== 'function') return;
        const content = page.querySelector('.setting-content');
        if (!content) return;
        const existing = content.querySelector('.nkgu-section');
        if (existing) {
            if (window.__NK_TOOL_COLLAPSE__) window.__NK_TOOL_COLLAPSE__.attach(existing, 'nkgu-section');
            return;
        }
        const sec = buildSection();
        content.appendChild(sec);
        state.sec = sec;
        setUpdateText(state.updateText);
    }

    function wrapSetting() {
        if (typeof UI === 'undefined' || typeof UI.updateSettingPage !== 'function') return false;
        if (UI.updateSettingPage.__nkgu) return true;
        const orig = UI.updateSettingPage;
        const wrapped = function (type, page) {
            const result = orig.apply(this, arguments);
            try {
                if (type === 'other') injectInto(page);
            } catch (err) {
                console.warn(TAG, '注入检查更新栏目失败', err);
            }
            return result;
        };
        wrapped.__nkgu = true;
        UI.updateSettingPage = wrapped;
        return true;
    }

    function scanSetting() {
        const contents = document.querySelectorAll('.setting-page .setting-content');
        let target = null;
        contents.forEach(c => {
            if (c.querySelector('.redeem-code')) target = c;
        });
        if (!target) return false;
        injectInto(target);
        return true;
    }

    injectCSS();

    let attempts = 0;
    function boot() {
        const wrapped = wrapSetting();
        scanSetting();
        return wrapped;
    }

    if (!boot()) {
        const bootTimer = setInterval(() => {
            attempts++;
            if (boot() || attempts >= 120) {
                clearInterval(bootTimer);
            }
        }, BOOT_MS);
    }

    window.__NK_GUJI_UPDATE__ = {
        version: VERSION,
        scan: scanSetting,
        checkForUpdate: checkForUpdate,
        getStatus: () => ({ update: state.updateText })
    };

    console.log(TAG, 'v' + VERSION + ' 已加载（只读）');
})();
/* ==================== 模块 5：市场收购价显示 ==================== */
(function () {
    'use strict';

    const VERSION = '2.3.10';
    const TAG = '[市场收购价]';
    const BOOT_MS = 500;

    if (window.__NK_MARKET_PRICE__) {
        console.warn(TAG, '已经加载过，跳过这一次重复注入');
        return;
    }

    let rawMin = new Map();
    let attempts = 0;
    let observer = null;
    let observedRoot = null;

    function market() {
        return window.__NK_MARKET__ || null;
    }

    function game() {
        try {
            return (typeof UI !== 'undefined' && UI.game) ? UI.game : null;
        } catch (e) { return null; }
    }

    function fmtFull(n) {
        const v = Number(n);
        if (!isFinite(v)) return '0';
        return v.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
    }

    function fmtUnit(n) {
        const v = Number(n);
        if (!(v > 0) || !isFinite(v)) return '';
        try {
            if (typeof Utils !== 'undefined' && typeof Utils.formatNumber === 'function') {
                const unit = (typeof Utils.getNumberUnit === 'function') ? Utils.getNumberUnit() : false;
                return Utils.formatNumber(v, unit);
            }
        } catch (e) { /* 回退到下面 */ }
        if (v >= 100000000) return (v / 100000000).toFixed(1) + '亿';
        if (v >= 10000) return (v / 10000).toFixed(1) + '万';
        const rounded = Math.round(v * 100) / 100;
        return String(rounded);
    }

    /* 原始最低收购价：所有有求购量的等级中取最低 demand_price，不扣税 */
    function rebuildRaw() {
        rawMin = new Map();
        const g = game();
        if (!g || !g.marketCacheData || typeof g.marketCacheData.forEach !== 'function') {
            decorateMarket();
            return false;
        }

        g.marketCacheData.forEach((snapshot, key) => {
            const levels = snapshot && Array.isArray(snapshot.levels) ? snapshot.levels : [];
            let lowest = 0;
            for (let i = 0; i < levels.length; i++) {
                const level = levels[i] || {};
                const qty = Number(level.demand_qty);
                const price = Number(level.demand_price);
                if (!(qty > 0) || !(price > 0)) continue;
                if (!(lowest > 0) || price < lowest) lowest = price;
            }
            if (lowest > 0) rawMin.set(Number(key), lowest);
        });

        decorateMarket();
        return true;
    }

    function itemIdOf(el) {
        const st = el && el._itemTooltipState;
        if (st && st.itemDef && st.itemDef.id != null) return Number(st.itemDef.id);
        const paramId = st && st.param && st.param.item && st.param.item.id;
        return paramId == null ? null : Number(paramId);
    }

    function decorateMarket() {
        const grids = document.querySelectorAll('.marketplace-page .marketplace-grid');
        grids.forEach(grid => {
            grid.querySelectorAll('.marketplace-item').forEach(el => {
                const id = itemIdOf(el);
                const price = (id == null) ? 0 : (rawMin.get(id) || 0);
                let tag = el.querySelector('.nkm-buy-price');
                if (!(price > 0)) {
                    if (tag) tag.remove();
                    return;
                }
                if (!tag) {
                    tag = document.createElement('div');
                    el.appendChild(tag);
                }
                const text = fmtUnit(price);
                const title = '最低收购价：' + fmtFull(price) + ' 喵点（原始价，未扣 2% 税）';
                if (tag.className !== 'nkm-buy-price') tag.className = 'nkm-buy-price';
                if (tag.textContent !== text) tag.textContent = text;
                if (tag.title !== title) tag.title = title;
            });
        });
    }

    /* 市场图标晚插入时自动补标签；只观察当前市场根节点 */
    function watchMarket() {
        const root = document.querySelector('.marketplace-page') || document.body;
        if (observer && observedRoot === root) return;
        if (observer) observer.disconnect();
        observedRoot = root;
        let obsTimer = null;
        observer = new MutationObserver(() => {
            if (obsTimer) return;
            obsTimer = setTimeout(() => {
                obsTimer = null;
                if (document.querySelector('.marketplace-page')) decorateMarket();
            }, 100);
        });
        observer.observe(root, { childList: true, subtree: true });
    }

    function wrapUI(name) {
        if (typeof UI === 'undefined' || typeof UI[name] !== 'function') return false;
        if (UI[name].__nkm) return true;
        const orig = UI[name];
        const wrapped = function () {
            const result = orig.apply(this, arguments);
            try {
                watchMarket();
                decorateMarket();
            } catch (err) {
                console.warn(TAG, '装饰市场图标失败', err);
            }
            return result;
        };
        wrapped.__nkm = true;
        UI[name] = wrapped;
        return true;
    }

    function injectCSS() {
        if (document.getElementById('nkm-style')) return;
        const st = document.createElement('style');
        st.id = 'nkm-style';
        st.textContent = `
.marketplace-grid .marketplace-item { position: relative; }
.nkm-buy-price { position: absolute; left: 0; bottom: 0; z-index: 11; max-width: 44px; overflow: hidden; white-space: nowrap; padding: 1px 3px; box-sizing: border-box; border-radius: 0 5px 0 0; background: rgba(116, 249, 188, .58); color: #FFFFFF; font-size: 10px; line-height: 12px; font-weight: 700; font-variant-numeric: tabular-nums; text-shadow: unset; pointer-events: none; }
.small-icon .nkm-buy-price { max-width: 28px; padding: 1px 2px; font-size: 9px; line-height: 11px; border-radius: 0 3px 0 0; }
`;
        document.head.appendChild(st);
    }

    function boot() {
        const a = wrapUI('updateMarketplaceList');
        const b = wrapUI('showMarketplaceFavorites');
        const c = wrapUI('updatePage');
        const mk = market();
        if (mk && typeof mk.subscribe === 'function') mk.subscribe(rebuildRaw);
        rebuildRaw();
        watchMarket();
        decorateMarket();
        return a && b && c;
    }

    injectCSS();

    if (!boot()) {
        const bootTimer = setInterval(() => {
            attempts++;
            if (boot() || attempts >= 120) clearInterval(bootTimer);
        }, BOOT_MS);
    }

    window.__NK_MARKET_PRICE__ = {
        version: VERSION,
        rebuild: rebuildRaw,
        decorate: decorateMarket,
        getPrices: () => rawMin
    };

    console.log(TAG, 'v' + VERSION + ' 已加载（只读）');
})();
/* ==================== 模块 6：研究效率 ==================== */
(function () {
    'use strict';

    const VERSION = '2.3.10';
    const TAG = '[研究效率]';
    const KEY = 'nkr_span';
    const BOOT_MS = 500;
    const SPANS = [
        { v: 60, label: '1 分钟' },
        { v: 600, label: '10 分钟' },
        { v: 3600, label: '60 分钟' },
        { v: 36000, label: '10 小时' },
        { v: 86400, label: '1 天' }
    ];

    if (window.__NK_RESEARCH_EFFICIENCY__) {
        console.warn(TAG, '已经加载过，跳过这一次重复注入');
        return;
    }

    /* 仅建模用户列出的经典路径；数据来自 Data.items / Data.actions / Data.cookingRecipes */
    const PATHS = [
        { id: 'wool-white', group: '工艺研究报告', label: '白色猫毛 → 毛线团', category: 'craft', reportId: 9615, sourceItemId: 1001, craftActionId: 4001, craftItemId: 6001, gatherActionId: 1001, reportQty: 2 },
        { id: 'wool-blue', group: '工艺研究报告', label: '蓝色猫毛 → 蓝色毛线团', category: 'craft', reportId: 9615, sourceItemId: 1002, craftActionId: 4003, craftItemId: 6003, gatherActionId: 1002, reportQty: 2 },
        { id: 'wool-pink', group: '工艺研究报告', label: '粉色猫毛 → 粉色毛线团', category: 'craft', reportId: 9615, sourceItemId: 1003, craftActionId: 4005, craftItemId: 6005, gatherActionId: 1003, reportQty: 3 },
        { id: 'hair-white', group: '梳毛研究报告', label: '白色猫毛直接研究', category: 'direct', reportId: 9610, sourceItemId: 1001, gatherActionId: 1001, reportQty: 1 },
        { id: 'hair-blue', group: '梳毛研究报告', label: '蓝色猫毛直接研究', category: 'direct', reportId: 9610, sourceItemId: 1002, gatherActionId: 1002, reportQty: 2 },
        { id: 'hair-pink', group: '梳毛研究报告', label: '粉色猫毛直接研究', category: 'direct', reportId: 9610, sourceItemId: 1003, gatherActionId: 1003, reportQty: 3 },
        { id: 'cook-jelly', group: '烹饪研究报告', label: '瓷纹莓果冻', category: 'cook', reportId: 9616, sourceItemId: 4010, recipeId: 49, reportQty: 2 },
        { id: 'eco-honey', group: '织光草原调查笔记', label: '荧光蜜', category: 'collect', reportId: 9612, sourceItemId: 2011, gatherActionId: 2007, reportQty: 2 },
        { id: 'eco-crystal', group: '织光草原调查笔记', label: '晶冠原木', category: 'collect', reportId: 9612, sourceItemId: 2111, gatherActionId: 2010, reportQty: 3 },
        { id: 'tiya-greenberry', group: '提亚瓦特星调查笔记', label: '青树莓（青莓树）', category: 'collect', reportId: 9613, sourceItemId: 2021, gatherActionId: 2012, reportQty: 3 },
        { id: 'tiya-sea', group: '提亚瓦特星调查笔记', label: '水露花（塞壬海原）', category: 'collect', reportId: 9613, sourceItemId: 2022, gatherActionId: 2013, reportQty: 3 },
        { id: 'tiya-port', group: '提亚瓦特星调查笔记', label: '霓裳果（丽月港）', category: 'collect', reportId: 9613, sourceItemId: 2023, gatherActionId: 2014, reportQty: 3 },
        { id: 'cloud-lark', group: '云憩星调查笔记', label: '云雀蛋（云雀巢）', category: 'collect', reportId: 9614, sourceItemId: 2031, gatherActionId: 2017, reportQty: 4 }
    ];

    const state = { span: 60, sec: null, rows: [] };
    let documentSpanListener = false;

    function esc(text) {
        return String(text == null ? '' : text)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function num(value, fallback) {
        const n = Number(value);
        return isFinite(n) ? n : (Number(fallback) || 0);
    }

    function fmt(value, digits) {
        const n = Number(value);
        if (!isFinite(n)) return '0';
        const d = digits == null ? 2 : digits;
        return n.toLocaleString('zh-CN', { minimumFractionDigits: d, maximumFractionDigits: d });
    }

    function ceilCount(value) {
        const n = num(value, 0);
        return n > 0 ? Math.ceil(n) : 0;
    }

    function dataSrc() {
        try {
            return (typeof Data !== 'undefined' && Data && Data.items) ? Data : null;
        } catch (e) { return null; }
    }

    function itemDef(id) {
        const D = dataSrc();
        return D && D.items ? D.items[id] : null;
    }

    function actionDef(id) {
        const D = dataSrc();
        return D && D.actions ? D.actions[id] : null;
    }

    function recipeDef(id) {
        const D = dataSrc();
        return D && D.cookingRecipes ? D.cookingRecipes[id] : null;
    }

    function getGame() {
        try {
            if (typeof UI !== 'undefined' && UI.game) return UI.game;
        } catch (e) { /* 忽略 */ }
        try {
            if (typeof game !== 'undefined' && game) return game;
        } catch (e) { /* 忽略 */ }
        return null;
    }

    function getUI() {
        try {
            return (typeof UI !== 'undefined') ? UI : null;
        } catch (e) { return null; }
    }

    function call(obj, name, args, fallback) {
        try {
            if (obj && typeof obj[name] === 'function') {
                const value = obj[name].apply(obj, args || []);
                return (value === undefined || value === null) ? fallback : value;
            }
        } catch (e) { /* 回退 */ }
        return fallback;
    }

    function loadSpan() {
        let value = 60;
        try {
            if (typeof Utils !== 'undefined' && typeof Utils.getData === 'function') {
                value = Utils.getData(KEY, 60);
            } else {
                const raw = localStorage.getItem(KEY);
                value = raw == null ? 60 : JSON.parse(raw);
            }
        } catch (e) { /* 使用默认值 */ }
        value = Number(value);
        return SPANS.some(s => s.v === value) ? value : 60;
    }

    function saveSpan(value) {
        try {
            if (typeof Utils !== 'undefined' && typeof Utils.setData === 'function') {
                Utils.setData(KEY, value);
            } else {
                localStorage.setItem(KEY, String(value));
            }
        } catch (e) { /* 忽略 */ }
    }

    function facilityForAction(g, action) {
        const viaGame = num(call(g, 'getResearchFacilityIdForAction', [action], 0), 0);
        if (viaGame) return viaGame;
        const act = num(action && action.action, 0);
        if (act === 1) return 1;
        if (act === 6) return 11;
        if (act === 2) {
            const planet = num(action && action.planet, 0);
            return (planet >= 1 && planet <= 4) ? planet + 1 : 0;
        }
        return 0;
    }

    function efficiency(g, type, facility) {
        const value = num(call(g, 'getEfficiency', [type, facility], 1), 1);
        return value > 0 ? value : 1;
    }

    function actionTimeRate(u, action) {
        const act = num(action && action.action, 0);
        if (!u || typeof u.getActionLevelState !== 'function' || [1, 2, 6].indexOf(act) < 0) return 1;
        try {
            const value = num((u.getActionLevelState(action) || {}).timeRate, 1);
            return value > 0 ? value : 1;
        } catch (e) { return 1; }
    }

    function cookTimeRate(u, recipe) {
        if (!u || typeof u.getCookingLevelState !== 'function') return 1;
        try {
            const value = num((u.getCookingLevelState(recipe) || {}).timeRate, 1);
            return value > 0 ? value : 1;
        } catch (e) { return 1; }
    }

    function actionTimeSec(g, u, action) {
        if (!action) return 0;
        const base = num(action.time, 0) / 1000;
        if (!(base > 0)) return 0;
        return base / efficiency(g, num(action.type, 0), facilityForAction(g, action)) * actionTimeRate(u, action);
    }

    function cookTimeSec(g, u, recipe) {
        if (!recipe) return 0;
        const base = num(recipe.time, 0) / 1000;
        if (!(base > 0)) return 0;
        return base / efficiency(g, 9, 12) * cookTimeRate(u, recipe);
    }

    function researchTimeSec(g, def) {
        const over = num(call(g, 'getAlchemyOverLevelMultiplier', [num(def && def.grade, 1)], 1), 1);
        const divisor = efficiency(g, 10, 13) * (over > 0 ? over : 1);
        return divisor > 0 ? 8 / divisor : 8;
    }

    function researchSuccess(g, def) {
        const pct = num(call(g, 'alchemyGetSuccessRate', [num(def && def.grade, 1)], 100), 100);
        const rate = pct > 0 ? pct / 100 : 1;
        return Math.max(0.01, Math.min(1, rate));
    }

    function productMultiplier(g, facility, extraPct) {
        const pct = num(call(g, 'getResearchEffectPct', [facility, 'product'], 0), 0) + num(extraPct, 0);
        return (100 + Math.max(0, pct)) / 100;
    }

    function rewardMid(reward) {
        if (!reward) return 0;
        const hasNum = reward.num !== undefined && reward.num !== null;
        const min = num(hasNum ? reward.num : reward.min, 0);
        const max = num(hasNum ? reward.num : reward.max, min);
        return (min + max) / 2;
    }

    function findReward(list, itemId) {
        if (!Array.isArray(list)) return null;
        for (let i = 0; i < list.length; i++) {
            if (num(list[i] && list[i].itemId, 0) === num(itemId, 0)) return list[i];
        }
        return null;
    }

    function expectedActionYield(g, u, action, itemId) {
        if (!action) return 0;
        const reward = findReward(action.rewards, itemId);
        let base = rewardMid(reward);
        if (!(base > 0)) return 0;
        const act = num(action.action, 0);
        let extraPct = 0;
        if (act === 1 || act === 2) {
            extraPct = num(call(u, 'getRewardBonusEffect', ['collect'], 0), 0);
            base *= num(call(g, 'getOverLevelProductMultiplier', [action], 1), 1);
        }
        return base * productMultiplier(g, facilityForAction(g, action), extraPct);
    }

    function expectedRecipeYield(g, recipe, itemId) {
        if (!recipe) return 0;
        const base = rewardMid(findReward(recipe.rewards, itemId));
        if (!(base > 0)) return 0;
        return base * productMultiplier(g, 12, 0);
    }

    function researchItemId(path) {
        return path.category === 'craft' ? path.craftItemId : path.sourceItemId;
    }

    function reportQuantity(path) {
        const def = itemDef(researchItemId(path));
        const qty = num(def && def.research && def.research.quantity, 0);
        return qty > 0 ? qty : num(path.reportQty, 1);
    }

    function analyze(path, g, u) {
        const def = itemDef(researchItemId(path)) || {};
        const reportDef = itemDef(path.reportId) || {};
        const qty = reportQuantity(path);
        const success = researchSuccess(g, def);
        const researchCount = 1 / (qty * success);
        const researchSec = researchTimeSec(g, def);
        const steps = [];

        if (path.category === 'craft') {
            const craft = actionDef(path.craftActionId);
            const gather = actionDef(path.gatherActionId);
            const craftYield = expectedActionYield(g, u, craft, path.craftItemId);
            const craftCount = craftYield > 0 ? researchCount / craftYield : 0;
            let need = 3;
            const requirements = craft && Array.isArray(craft.requirements) ? craft.requirements : [];
            for (let i = 0; i < requirements.length; i++) {
                if (num(requirements[i] && requirements[i].itemId, 0) === num(path.sourceItemId, 0)) {
                    need = num(requirements[i].quantity, 3);
                    break;
                }
            }
            const gatherYield = expectedActionYield(g, u, gather, path.sourceItemId);
            const gatherCount = gatherYield > 0 ? craftCount * need / gatherYield : 0;
            steps.push({ label: (gather && gather.name) || '梳毛', kind: 'action', count: gatherCount, sec: actionTimeSec(g, u, gather) });
            steps.push({ label: (craft && craft.name) || '生产', kind: 'craft', count: craftCount, sec: actionTimeSec(g, u, craft) });
        } else if (path.category === 'cook') {
            const recipe = recipeDef(path.recipeId);
            const cookYield = expectedRecipeYield(g, recipe, path.sourceItemId);
            const cookCount = cookYield > 0 ? researchCount / cookYield : 0;
            steps.push({ label: (recipe && recipe.name) || '烹饪', kind: 'cook', count: cookCount, sec: cookTimeSec(g, u, recipe) });
        } else {
            const gather = actionDef(path.gatherActionId);
            const gatherYield = expectedActionYield(g, u, gather, path.sourceItemId);
            const gatherCount = gatherYield > 0 ? researchCount / gatherYield : 0;
            steps.push({ label: (gather && gather.name) || '采集', kind: 'action', count: gatherCount, sec: actionTimeSec(g, u, gather) });
        }

        steps.push({ label: '研究 ' + ((def && def.name) || path.sourceItemId), kind: 'research', count: researchCount, sec: researchSec });

        let secPerReport = 0;
        steps.forEach(s => { secPerReport += num(s.count, 0) * num(s.sec, 0); });

        return {
            path: path,
            reportName: (reportDef && reportDef.name) || ('报告 ' + path.reportId),
            reportQty: qty,
            success: success,
            steps: steps,
            secPerReport: secPerReport
        };
    }

    function injectCSS() {
        if (document.getElementById('nke-style')) return;
        const st = document.createElement('style');
        st.id = 'nke-style';
        st.textContent = `
.nke-section { gap: 10px; }
.nke-section .setting-item { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.nke-section .setting-name { flex: 0 0 auto; }
.nke-section .setting-input { flex: 0 1 160px; min-width: 0; }
.nke-span-select { width: 100%; min-width: 0; background: rgba(0, 0, 0, .35); border: 1px solid rgba(var(--r), var(--g), var(--b), .3); border-radius: 4px; color: inherit; padding: 5px 8px; font-size: 13px; font-family: inherit; outline: none; }
.nke-span-select:focus { border-color: #74F9BC; }
.nke-btn { padding: 5px 10px; font-size: 12px; cursor: pointer; }
.nke-table { border: 1px solid rgba(var(--r), var(--g), var(--b), .22); border-radius: 4px; overflow: hidden; }
.nke-head, .nke-row { display: grid; grid-template-columns: minmax(150px, 1.5fr) 76px 86px 96px minmax(180px, 1.4fr); gap: 8px; align-items: center; padding: 6px 8px; }
.nke-head { background: rgba(0, 0, 0, .28); font-size: 11px; opacity: .65; }
.nke-row { font-size: 12px; border-top: 1px solid rgba(var(--r), var(--g), var(--b), .14); }
.nke-row:nth-child(odd) { background: rgba(255, 255, 255, .025); }
.nke-path { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.nke-group { font-size: 10px; opacity: .55; }
.nke-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nke-num { font-variant-numeric: tabular-nums; }
.nke-rate { color: #74F9BC; font-weight: 600; font-variant-numeric: tabular-nums; }
.nke-steps { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
.nke-step { padding: 1px 5px; border-radius: 3px; background: rgba(116, 249, 188, .08); white-space: nowrap; }
.nke-step b { color: #74F9BC; font-variant-numeric: tabular-nums; }
.nke-steps i { font-style: normal; opacity: .4; }
.nke-status, .nke-hint { font-size: 11px; opacity: .62; line-height: 1.6; }
@media (max-width: 900px) {
    .nke-head { display: none; }
    .nke-row { grid-template-columns: 1fr; gap: 4px; }
}
`;
        document.head.appendChild(st);
    }

    function syncSelects() {
        if (!state.sec) return;
        const own = state.sec.querySelector('.nke-span-select');
        if (own && num(own.value, 0) !== state.span) own.value = String(state.span);
        const others = document.querySelectorAll('.nkr-span-select');
        for (let i = 0; i < others.length; i++) {
            if (num(others[i].value, 0) === state.span) continue;
            others[i].value = String(state.span);
            try {
                others[i].dispatchEvent(new Event('change', { bubbles: true }));
            } catch (e) { /* 老浏览器忽略 */ }
        }
    }

    function onSpanChange(event) {
        const target = event && event.target;
        if (!target || !target.matches || !target.matches('.nkr-span-select')) return;
        const value = num(target.value, 0);
        if (!SPANS.some(s => s.v === value) || value === state.span) return;
        state.span = value;
        if (state.sec) {
            const own = state.sec.querySelector('.nke-span-select');
            if (own) own.value = String(value);
        }
        render();
    }

    function setStatus(text) {
        if (!state.sec) return;
        const el = state.sec.querySelector('.nke-status');
        if (el) el.textContent = text;
    }

    function render() {
        const sec = state.sec;
        if (!sec) return;
        const g = getGame();
        const u = getUI();
        const rows = [];

        PATHS.forEach(path => {
            const result = analyze(path, g, u);
            const target = result.secPerReport > 0 ? Math.floor(state.span / result.secPerReport) : 0;
            const perMin = result.secPerReport > 0 ? 60 / result.secPerReport : 0;
            let total = 0;
            const stepHtml = result.steps.map(step => {
                const count = ceilCount(num(step.count, 0) * target);
                total += count * num(step.sec, 0);
                return '<span class="nke-step" title="期望 ' + fmt(step.count, 2) + ' 次"><b>' + fmt(count, 0) + '</b>×' + esc(step.label) + '</span>';
            }).join('<i>→</i>');
            rows.push(
                '<div class="nke-row">' +
                    '<div class="nke-path"><span class="nke-group">' + esc(result.reportName) + '</span><span class="nke-label">' + esc(path.label) + '</span></div>' +
                    '<div class="nke-num">' + fmt(target, 0) + ' 份</div>' +
                    '<div class="nke-num nke-rate">' + fmt(perMin, 2) + ' 份/分</div>' +
                    '<div class="nke-num">' + fmt(total, 1) + ' 秒</div>' +
                    '<div class="nke-steps">' + (stepHtml || '<span>—</span>') + '</div>' +
                '</div>'
            );
        });

        const host = sec.querySelector('.nke-table-host');
        if (host) {
            host.innerHTML =
                '<div class="nke-table">' +
                    '<div class="nke-head"><span>路径</span><span>目标份数</span><span>每分钟</span><span>串行耗时</span><span>步骤次数</span></div>' +
                    rows.join('') +
                '</div>';
        }
        state.rows = rows;
        setStatus(g
            ? '当前角色期望：随机产出取区间中点，计入产出/效率/越级/研究成功率；研究副产 9617 不计。只读，不执行游戏操作。'
            : '未读取到角色状态，已按基础数据计算；进入游戏并刷新页面后会读取当前角色期望。');
    }

    function buildSection() {
        const sec = document.createElement('div');
        sec.className = 'neon-section nke-section';
        sec.innerHTML = `
            <div class="section-title">研究效率</div>
            <div class="setting-item">
                <div class="setting-name">单位时间段</div>
                <div class="setting-input">
                    <select class="nke-span-select">
                        ${SPANS.map(s => '<option value="' + s.v + '">' + esc(s.label) + '</option>').join('')}
                    </select>
                </div>
                <button class="btn nke-btn nke-refresh" type="button">重新计算</button>
            </div>
            <div class="nke-status"></div>
            <div class="nke-table-host"></div>
            <div class="nke-hint">按当前角色期望估算经典路径：梳毛→毛线团→研究、猫毛直接研究、烹饪瓷纹莓果冻、采集物直接研究。时间段与「历史记录估值」共用 nkr_span；步骤耗时串行累计，次数为期望次数向上取整。随机产出按 min~max 中点，研究基础耗时 8 秒并计入当前研究成功率；不展开食材/原料的二次生产，不计入生产多倍批量，不计入研究副产 9617。</div>
        `;
        const sel = sec.querySelector('.nke-span-select');
        sel.value = String(state.span);
        sel.addEventListener('change', () => {
            const value = num(sel.value, 60);
            state.span = SPANS.some(s => s.v === value) ? value : 60;
            saveSpan(state.span);
            syncSelects();
            render();
        });
        const refresh = sec.querySelector('.nke-refresh');
        if (refresh) refresh.addEventListener('click', render);
        if (window.__NK_TOOL_COLLAPSE__) window.__NK_TOOL_COLLAPSE__.attach(sec, 'nke-section');
        return sec;
    }

    function injectInto(page) {
        if (!page || typeof page.querySelector !== 'function') return;
        const content = page.querySelector('.setting-content');
        if (!content) return;
        const existing = content.querySelector('.nke-section');
        if (existing) {
            if (window.__NK_TOOL_COLLAPSE__) window.__NK_TOOL_COLLAPSE__.attach(existing, 'nke-section');
            return;
        }
        const sec = buildSection();
        content.appendChild(sec);
        state.sec = sec;
        render();
    }

    function wrapUI() {
        if (typeof UI === 'undefined' || typeof UI.updateSettingPage !== 'function') return false;
        if (UI.updateSettingPage.__nke) return true;
        const orig = UI.updateSettingPage;
        const wrapped = function (type, page) {
            const result = orig.apply(this, arguments);
            try {
                if (type === 'other') injectInto(page);
            } catch (err) {
                console.warn(TAG, '注入研究效率面板失败', err);
            }
            return result;
        };
        wrapped.__nke = true;
        UI.updateSettingPage = wrapped;
        return true;
    }

    function scan() {
        if (!wrapUI()) return false;
        const contents = document.querySelectorAll('.setting-page .setting-content');
        let target = null;
        contents.forEach(c => {
            if (c.querySelector('.redeem-code')) target = c;
        });
        if (!target) return false;
        injectInto(target);
        if (state.sec === target.querySelector('.nke-section')) render();
        return true;
    }

    injectCSS();
    state.span = loadSpan();
    if (!documentSpanListener) {
        document.addEventListener('change', onSpanChange, true);
        documentSpanListener = true;
    }

    let attempts = 0;
    function boot() {
        if (scan()) {
            console.log(TAG, 'v' + VERSION + ' 面板已加载（只读）');
            return true;
        }
        return false;
    }

    if (!boot()) {
        const timer = setInterval(() => {
            attempts++;
            if (boot() || attempts >= 120) clearInterval(timer);
        }, BOOT_MS);
    }

    window.__NK_RESEARCH_EFFICIENCY__ = {
        version: VERSION,
        paths: PATHS.map(p => p.id),
        getSpan: () => state.span,
        analyze: id => {
            const path = PATHS.find(p => p.id === id);
            return path ? analyze(path, getGame(), getUI()) : null;
        },
        render: render
    };

    console.log(TAG, 'v' + VERSION + ' 已加载（只读）');
})();

/* ==================== 模块 7：物品详情单独拉取行情 ==================== */
(function () {
    'use strict';

    const VERSION = '2.3.10';
    const TAG = '[单物品行情]';
    const STYLE_ID = 'nkm-item-refresh-style';
    const BOOT_MS = 500;

    if (window.__NK_ITEM_MARKET_REFRESH__) return;

    function ensureStyle() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
.nkm-item-refresh-status {
    margin: 6px 8px 2px;
    font-size: 12px;
    line-height: 1.4;
    opacity: .82;
    white-space: pre-line;
}
.nkm-item-refresh-status.is-error { color: #ff9f9f; opacity: 1; }
.nkm-item-refresh-status.is-ok { color: #8fe7a8; opacity: 1; }
.nkm-item-refresh-btn.is-busy { opacity: .6; pointer-events: none; }
`;
        document.head.appendChild(style);
    }

    function formatSnapshot(itemId, snapshot) {
        if (!snapshot) return '未获取到行情数据。';
        const levels = Array.isArray(snapshot.levels) ? snapshot.levels : [];
        const l0 = levels.find(l => Number(l && l.enhancement) === 0) || levels[0] || null;
        if (!l0) return '该物品暂无可用行情。';
        const parts = [];
        const sell = Number(l0.sell_price);
        const sellQty = Number(l0.sell_qty);
        const demand = Number(l0.demand_price);
        const demandQty = Number(l0.demand_qty);
        if (sell > 0 && sellQty > 0) parts.push('左一(最低出售)：' + sell + ' ×' + sellQty);
        else parts.push('左一(最低出售)：无挂单');
        if (demand > 0 && demandQty > 0) parts.push('右一(最高求购)：' + demand + ' ×' + demandQty);
        else parts.push('右一(最高求购)：无收购');
        const ts = Number(snapshot.updated_at);
        if (ts > 0) parts.push('更新时间：' + new Date(ts * 1000).toLocaleTimeString());
        return parts.join('\n');
    }

    function install() {
        if (typeof UI === 'undefined' || typeof UI.showItemMenu !== 'function') return false;
        if (UI.showItemMenu.__nkmItemRefresh) return true;
        ensureStyle();

        const orig = UI.showItemMenu;
        const wrapped = function (slotElement, param) {
            const destroy = orig.apply(this, arguments);
            try {
                const menu = this.itemMenu;
                const itemDef = param && param.itemDef;
                if (!menu || !itemDef || !itemDef.id) return destroy;
                const buttonList = menu.querySelector('.item-menu-button-list');
                if (!buttonList || buttonList.querySelector('.nkm-item-refresh-btn')) return destroy;
                // 只对可交易物品显示；没有市场价值的物品也允许查看，但优先按 trade 判断
                if (!itemDef.trade) return destroy;

                const status = document.createElement('div');
                status.className = 'nkm-item-refresh-status';
                status.textContent = '可单独拉取该物品最新行情（仅此物品）。';
                menu.appendChild(status);

                const btn = document.createElement('div');
                btn.className = 'item-menu-button nkm-item-refresh-btn';
                btn.innerHTML = `
                    <div class="item-menu-icon">
                        <div class="menu-icon menu-icon-1"></div>
                    </div>
                    <div class="item-menu-button-name">拉取行情</div>
                `;
                buttonList.appendChild(btn);

                btn.addEventListener('click', async (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const mk = window.__NK_MARKET__;
                    if (!mk || typeof mk.refreshItem !== 'function') {
                        status.textContent = '行情模块未就绪。';
                        status.className = 'nkm-item-refresh-status is-error';
                        return;
                    }
                    if (btn.classList.contains('is-busy')) return;
                    btn.classList.add('is-busy');
                    status.textContent = '正在拉取该物品行情…';
                    status.className = 'nkm-item-refresh-status';
                    try {
                        const res = await mk.refreshItem(itemDef.id);
                        if (res && res.ok) {
                            status.textContent = formatSnapshot(itemDef.id, res.snapshot);
                            status.className = 'nkm-item-refresh-status is-ok';
                        } else {
                            const reason = res && res.reason;
                            status.textContent = reason === 'socket'
                                ? '游戏连接未就绪，未发送请求。'
                                : reason === 'no_game'
                                    ? '游戏接口未就绪。'
                                    : '拉取失败，请稍后重试。';
                            status.className = 'nkm-item-refresh-status is-error';
                        }
                    } catch (err) {
                        console.warn(TAG, '拉取失败', err);
                        status.textContent = '拉取失败：' + (err && err.message ? err.message : err);
                        status.className = 'nkm-item-refresh-status is-error';
                    } finally {
                        btn.classList.remove('is-busy');
                    }
                });

                // 菜单打开后内容变高，重新定位
                try { if (typeof destroy === 'function') {} } catch (e) {}
                // 触发一次位置重算：复用 UI 内部逻辑不易，这里轻量修正
                setTimeout(() => {
                    const zoom = parseFloat(document.body.style.zoom) || 1;
                    const slotRect = slotElement && slotElement.getBoundingClientRect ? slotElement.getBoundingClientRect() : null;
                    if (!slotRect || !menu.isConnected) return;
                    const menuRect = menu.getBoundingClientRect();
                    const margin = 4;
                    let left = slotRect.left + (slotRect.width - menuRect.width) / 2;
                    let top = slotRect.bottom + margin;
                    if (left + menuRect.width > window.innerWidth - margin) left = window.innerWidth - menuRect.width - margin;
                    if (left < margin) left = margin;
                    if (top + menuRect.height > window.innerHeight - margin) {
                        top = slotRect.top - menuRect.height >= margin ? slotRect.top - menuRect.height - margin : margin;
                    }
                    menu.style.transform = `translate(${(left / zoom).toFixed(0)}px,${(top / zoom).toFixed(0)}px)`;
                }, 0);
            } catch (err) {
                console.warn(TAG, '注入物品菜单失败', err);
            }
            return destroy;
        };
        wrapped.__nkmItemRefresh = true;
        UI.showItemMenu = wrapped;
        return true;
    }

    function boot() {
        let n = 0;
        const timer = setInterval(() => {
            n++;
            const ok = install();
            if (ok || n >= 120) clearInterval(timer);
        }, BOOT_MS);
        install();
    }

    window.__NK_ITEM_MARKET_REFRESH__ = { version: VERSION, install: install };
    boot();
    console.log(TAG, 'v' + VERSION + ' 已加载（只读）');
})();


/* ==================== 模块 8：行情拉取 ==================== */
(function () {
    'use strict';

    const VERSION = '2.3.10';
    const TAG = '[行情拉取]';
    const STYLE_ID = 'nkm-manage-style';
    const BOOT_MS = 500;
    const MAX_BOOT = 120;
    const TICK_MS = 30000;
    const MIN_MANUAL_GAP_MS = 30000;
    const BTN_FEEDBACK_MS = 10000;
    const LIST_LIMIT = 50;
    const AUTO_ON_KEY = 'nkm_auto_on';
    const AUTO_INTERVAL_KEY = 'nkm_auto_min';
    const INTERVALS = [
        { v: 0, label: '不自动拉取' },
        { v: 5, label: '5 分钟' },
        { v: 10, label: '10 分钟' },
        { v: 30, label: '30 分钟' },
        { v: 60, label: '60 分钟' }
    ];

    if (window.__NK_MARKET_MANAGER__) return;

    const state = {
        sec: null,
        autoOn: readAutoOn(),
        intervalMin: readInterval(),
        search: '',
        lastAutoAt: Date.now(),
        lastManualAt: 0,
        launched: false,
        waitingSocket: false,
        renderTimer: null,
        showAll: false,
        listDirty: false,
        btnMode: 'idle',
        btnUntil: 0
    };
    let socketWaiters = [];
    let socketTimer = null;

    function readAutoOn() {
        try {
            const v = localStorage.getItem(AUTO_ON_KEY);
            if (v === '1' || v === 'true') return true;
            return false;
        } catch (e) { return false; }
    }

    function readInterval() {
        let raw = null;
        try { raw = localStorage.getItem(AUTO_INTERVAL_KEY); } catch (e) { /* ignore */ }
        if (raw === null || raw === '') return 0;
        const v = Number(raw);
        return INTERVALS.some(x => x.v === v) ? v : 0;
    }

    function saveAutoOn(v) {
        state.autoOn = !!v;
        try { localStorage.setItem(AUTO_ON_KEY, state.autoOn ? '1' : '0'); } catch (e) { /* ignore */ }
        state.lastAutoAt = Date.now();
        updateStatus();
    }

    function saveInterval(v) {
        const n = Number(v);
        state.intervalMin = INTERVALS.some(x => x.v === n) ? n : 0;
        try { localStorage.setItem(AUTO_INTERVAL_KEY, String(state.intervalMin)); } catch (e) { /* ignore */ }
        state.lastAutoAt = Date.now();
        updateStatus();
    }

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[c]);
    }

    function fmtFull(n) {
        const v = Number(n);
        return (isFinite(v) && v > 0) ? v.toLocaleString('zh-CN', { maximumFractionDigits: 2 }) : '—';
    }

    function socketReady() {
        try {
            return !!(typeof MSG !== 'undefined' && MSG && MSG.ws && MSG.ws.readyState === 1);
        } catch (e) { return false; }
    }

    function updateStatus() {
        if (!state.sec || !state.sec.isConnected) return;
        const el = state.sec.querySelector('.nkm-manage-status');
        if (!el) return;
        const mk = window.__NK_MARKET__;
        const s = mk && typeof mk.status === 'function' ? mk.status() : null;
        const g = (typeof UI !== 'undefined' && UI.game) ? UI.game : null;
        const cacheSize = g && g.marketCacheData ? g.marketCacheData.size : 0;
        const askCount = mk && typeof mk.getAskPrices === 'function' ? mk.getAskPrices().size : 0;
        const bidCount = mk && typeof mk.getPrices === 'function' ? mk.getPrices().size : 0;
        const parts = ['缓存 ' + cacheSize + ' 件（左一有价 ' + askCount + ' / 右一有价 ' + bidCount + '）'];
        if (s && s.updatedAt) parts.push('更新于 ' + new Date(s.updatedAt).toLocaleTimeString());
        if (s && s.loading) parts.push('正在拉取全局行情…');
        else if (state.waitingSocket) parts.push('等待游戏连接就绪（未发送请求）');
        else if (s && s.error) parts.push('上次拉取失败，估值已回退出售价');
        parts.push('上线自动拉取：' + (state.autoOn ? '开启' : '关闭'));
        parts.push('定时全局拉取：' + (state.intervalMin > 0 ? '每 ' + state.intervalMin + ' 分钟' : '不自动拉取'));
        const text = parts.join(' · ');
        if (el.textContent !== text) el.textContent = text;
        const btn = state.sec.querySelector('.nkm-manage-pull');
        if (btn) {
            const now = Date.now();
            if (state.btnMode !== 'idle' && state.btnMode !== 'loading' && now >= state.btnUntil) {
                state.btnMode = 'idle';
                state.btnUntil = 0;
            }
            const loading = state.btnMode === 'loading' || !!(s && s.loading);
            const cooling = now - state.lastManualAt < MIN_MANUAL_GAP_MS;
            let label, title, disabled;
            if (loading) {
                label = '拉取中…';
                title = state.waitingSocket ? '等待游戏连接就绪（未发送请求）' : '正在拉取一次全局行情（只读）';
                disabled = true;
            } else if (state.btnMode === 'success') {
                label = '拉取成功';
                title = '全局行情已更新，10 秒后恢复「立即拉取」';
                disabled = true;
            } else if (state.btnMode === 'failed') {
                label = '拉取失败';
                title = '拉取失败或未返回行情，10 秒后恢复「立即拉取」；可再次点击重试';
                disabled = false;
            } else {
                label = '立即拉取';
                title = cooling ? '手动拉取间隔至少 30 秒' : '拉取一次全局行情（只读）';
                disabled = cooling;
            }
            if (btn.textContent !== label) btn.textContent = label;
            if (btn.disabled !== disabled) btn.disabled = disabled;
            if (btn.title !== title) btn.title = title;
        }
    }

    function waitForSocketOnce(cb) {
        if (socketReady()) { cb(); return; }
        if (typeof cb === 'function') socketWaiters.push(cb);
        if (socketTimer) return;
        state.waitingSocket = true;
        let ticks = 0;
        socketTimer = setInterval(() => {
            ticks++;
            if (socketReady()) {
                clearInterval(socketTimer);
                socketTimer = null;
                state.waitingSocket = false;
                const list = socketWaiters;
                socketWaiters = [];
                list.forEach(fn => { try { fn(); } catch (e) { console.warn(TAG, e); } });
            } else if (ticks >= 600) {
                clearInterval(socketTimer);
                socketTimer = null;
                socketWaiters = [];
                state.waitingSocket = false;
                updateStatus();
            }
        }, 500);
        updateStatus();
    }

    function setBtnFeedback(ok) {
        state.btnMode = ok ? 'success' : 'failed';
        state.btnUntil = Date.now() + BTN_FEEDBACK_MS;
        updateStatus();
    }

    function pullGlobal() {
        const mk = window.__NK_MARKET__;
        if (!mk || typeof mk.refresh !== 'function') {
            setBtnFeedback(false);
            return Promise.resolve(false);
        }
        state.waitingSocket = false;
        state.btnMode = 'loading';
        state.btnUntil = 0;
        updateStatus();
        return Promise.resolve(mk.refresh()).then(ok => {
            state.lastAutoAt = Date.now();
            const st = typeof mk.status === 'function' ? mk.status() : null;
            const g2 = (typeof UI !== 'undefined' && UI.game) ? UI.game : null;
            const success = !!ok && !!st && !st.error && !!(g2 && g2.marketCacheData && g2.marketCacheData.size);
            setBtnFeedback(success);
            scheduleRender();
            return success;
        }, err => {
            console.warn(TAG, '全局行情拉取失败', err);
            setBtnFeedback(false);
            return false;
        });
    }

    function manualPull() {
        const mk = window.__NK_MARKET__;
        if (!mk || typeof mk.refresh !== 'function') return;
        const s = typeof mk.status === 'function' ? mk.status() : null;
        if (s && s.loading) return;
        if (Date.now() - state.lastManualAt < MIN_MANUAL_GAP_MS) { updateStatus(); return; }
        state.lastManualAt = Date.now();
        state.lastAutoAt = Date.now();
        state.btnMode = 'loading';
        state.btnUntil = 0;
        if (!socketReady()) {
            state.waitingSocket = true;
            updateStatus();
            waitForSocketOnce(() => pullGlobal());
        } else {
            pullGlobal();
        }
    }

    /* 每次进入页面只按「上线自动拉取」执行一次；掉线重连不触发 */
    function launch() {
        if (state.launched) return;
        state.launched = true;
        state.lastAutoAt = Date.now();
        if (!state.autoOn) return;
        if (socketReady()) pullGlobal();
        else waitForSocketOnce(() => pullGlobal());
    }

    /* 定时全局拉取：按设定间隔检查，隐藏页与未就绪连接跳过 */
    setInterval(() => {
        if (!state.autoOn || state.intervalMin <= 0) return;
        if (document.hidden || !socketReady() || state.waitingSocket) return;
        const mk = window.__NK_MARKET__;
        if (mk && typeof mk.status === 'function' && mk.status().loading) return;
        if (Date.now() - state.lastAutoAt < state.intervalMin * 60000) return;
        state.lastAutoAt = Date.now();
        pullGlobal();
    }, TICK_MS);

    setInterval(() => { if (state.sec && state.sec.isConnected) updateStatus(); }, 1000);

    function getRows() {
        const g = (typeof UI !== 'undefined' && UI.game) ? UI.game : null;
        const mk = window.__NK_MARKET__;
        const askMap = mk && typeof mk.getAskPrices === 'function' ? mk.getAskPrices() : new Map();
        const bidMap = mk && typeof mk.getPrices === 'function' ? mk.getPrices() : new Map();
        const rows = [];
        if (g && g.marketCacheData && typeof g.marketCacheData.forEach === 'function') {
            g.marketCacheData.forEach((snap, key) => {
                const id = Number(key);
                const def = (typeof Data !== 'undefined' && Data.items) ? Data.items[id] : null;
                const name = (def && def.name) ? def.name : ('物品 ' + id);
                rows.push({
                    id: id,
                    name: name,
                    ask: Number(askMap.get(id)) || 0,
                    bid: Number(bidMap.get(id)) || 0,
                    ts: Number(snap && snap.updated_at) || 0
                });
            });
        }
        rows.sort((a, b) => a.id - b.id);
        return rows;
    }

    function renderList() {
        if (!state.sec || !state.sec.isConnected) return;
        const list = state.sec.querySelector('.nkm-manage-list');
        if (!list) return;
        /* 设置页隐藏时跳过整表渲染，等栏目显示后再补 */
        if (!state.sec.getClientRects().length) {
            state.listDirty = true;
            return;
        }
        state.listDirty = false;
        const q = state.search.trim().toLowerCase();
        const rows = getRows().filter(r => !q ||
            r.name.toLowerCase().indexOf(q) >= 0 ||
            String(r.id).indexOf(q) >= 0 ||
            fmtFull(r.ask).indexOf(q) >= 0 ||
            fmtFull(r.bid).indexOf(q) >= 0);
        let html = '<div class="nkm-manage-head"><span class="nkm-manage-name">物品（ID）</span>' +
            '<span class="nkm-manage-ask">左一（最低出售）</span>' +
            '<span class="nkm-manage-bid">右一（最高求购）</span></div>';
        if (!rows.length) {
            html += '<div class="nkm-manage-empty">' + (q ? '没有匹配的缓存物品' : '暂无行情缓存，可点击「立即拉取全局行情」') + '</div>';
        } else {
            const visible = (state.showAll || q) ? rows : rows.slice(0, LIST_LIMIT);
            visible.forEach(r => {
                html += '<div class="nkm-manage-row" title="ID ' + r.id +
                    (r.ts ? ' · 快照 ' + new Date(r.ts * 1000).toLocaleTimeString() : '') + '">' +
                    '<span class="nkm-manage-name">' + esc(r.name) + ' (' + r.id + ')</span>' +
                    '<span class="nkm-manage-ask">' + fmtFull(r.ask) + '</span>' +
                    '<span class="nkm-manage-bid">' + fmtFull(r.bid) + '</span></div>';
            });
            if (!state.showAll && !q && rows.length > LIST_LIMIT) {
                html += '<div class="nkm-manage-more">仅显示前 ' + LIST_LIMIT +
                    ' 件，共 ' + rows.length + ' 件 · <button type="button" class="nkm-manage-more-btn">显示全部</button></div>';
            }
        }
        list.innerHTML = html;
    }

    function scheduleRender() {
        if (state.renderTimer) return;
        state.renderTimer = setTimeout(() => {
            state.renderTimer = null;
            renderList();
            updateStatus();
        }, 150);
    }

    function onMarketChange(reason) {
        updateStatus();
        if (reason !== 'status') scheduleRender();
    }

    function injectCSS() {
        if (document.getElementById(STYLE_ID)) return;
        const st = document.createElement('style');
        st.id = STYLE_ID;
        st.textContent = `
.nkm-manage-section { gap: 8px; }
.nkm-manage-section .setting-item { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.nkm-manage-section .setting-name { flex: 0 0 auto; }
.nkm-manage-section .setting-input { flex: 1 1 150px; min-width: 0; max-width: 320px; }
.nkm-manage-section input { width: 100%; box-sizing: border-box; }
.nkm-manage-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.nkm-manage-pull { padding: 5px 10px; font-size: 12px; cursor: pointer; }
.nkm-manage-pull:disabled { opacity: .45; cursor: default; }
.nkm-manage-status, .nkm-manage-hint { font-size: 11px; opacity: .7; line-height: 1.5; }
.nkm-manage-list { max-height: 360px; overflow: auto; border-top: 1px solid rgba(116, 249, 188, .25); }
.nkm-manage-head, .nkm-manage-row { display: flex; align-items: center; gap: 6px; padding: 3px 4px; font-size: 12px; }
.nkm-manage-head { font-size: 11px; opacity: .65; border-bottom: 1px solid rgba(116, 249, 188, .35); }
.nkm-manage-row { border-bottom: 1px solid rgba(255, 255, 255, .06); }
.nkm-manage-name { flex: 1 1 auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nkm-manage-ask, .nkm-manage-bid { flex: 0 0 24%; text-align: right; font-variant-numeric: tabular-nums; }
.nkm-manage-ask { color: #74F9BC; }
.nkm-manage-bid { color: #ffd479; }
.nkm-manage-empty { padding: 10px 4px; font-size: 12px; opacity: .6; }
.nkm-manage-more { padding: 8px 4px; font-size: 11px; opacity: .7; text-align: center; }
.nkm-manage-more-btn { padding: 3px 10px; font-size: 11px; cursor: pointer; }
`;
        document.head.appendChild(st);
    }

    function buildSection() {
        const sec = document.createElement('div');
        sec.className = 'neon-section nkm-manage-section';
        sec.innerHTML = `
            <div class="section-title">行情拉取</div>
            <div class="setting-item">
                <div class="setting-name">上线自动拉取</div>
                <div class="setting-input">
                    <select class="nkm-manage-on">
                        <option value="0">关闭</option>
                        <option value="1">开启（每次进入页面拉取一次）</option>
                    </select>
                </div>
            </div>
            <div class="setting-item">
                <div class="setting-name">定时全局拉取</div>
                <div class="setting-input">
                    <select class="nkm-manage-interval">
                        ${INTERVALS.map(x => '<option value="' + x.v + '">' + x.label + '</option>').join('')}
                    </select>
                </div>
            </div>
            <div class="nkm-manage-actions">
                <button class="btn nkm-manage-pull" type="button">立即拉取</button>
            </div>
            <div class="nkm-manage-status"></div>
            <div class="setting-item">
                <input class="nkm-manage-search" type="text" placeholder="搜索缓存物品名称 / ID" autocomplete="off">
            </div>
            <div class="nkm-manage-list"></div>
            <div class="nkm-manage-hint">全局行情统一由本栏目管理，其他栏目只读取缓存、不再主动拉取。左一为市场售价（最低出售价原始价，不扣税），右一为市场销价（最高求购价原始价，不扣税）；无挂单或行情不可用时估值回退出售价。单物品详情的「拉取行情」仍可单独按需刷新。仅使用一次只读全局查询，WebSocket 未就绪时不发消息；掉线重连不触发拉取。</div>
        `;
        const onSel = sec.querySelector('.nkm-manage-on');
        onSel.value = state.autoOn ? '1' : '0';
        onSel.addEventListener('change', () => saveAutoOn(onSel.value === '1'));
        const intSel = sec.querySelector('.nkm-manage-interval');
        intSel.value = String(state.intervalMin);
        intSel.addEventListener('change', () => saveInterval(intSel.value));
        sec.querySelector('.nkm-manage-pull').addEventListener('click', manualPull);
        const search = sec.querySelector('.nkm-manage-search');
        search.addEventListener('input', () => {
            state.search = search.value.trim().toLowerCase();
            renderList();
        });
        const listEl = sec.querySelector('.nkm-manage-list');
        listEl.addEventListener('click', e => {
            if (e.target && e.target.classList.contains('nkm-manage-more-btn')) {
                state.showAll = true;
                renderList();
            }
        });
        if (window.__NK_TOOL_COLLAPSE__) window.__NK_TOOL_COLLAPSE__.attach(sec, 'nkm-manage-section');
        state.sec = sec;
        updateStatus();
        renderList();
        return sec;
    }

    function injectInto(page) {
        if (!page || typeof page.querySelector !== 'function') return;
        const content = page.querySelector('.setting-content');
        if (!content) return;
        if (content.querySelector('.nkm-manage-section')) {
            state.sec = content.querySelector('.nkm-manage-section');
            updateStatus();
            if (state.listDirty) scheduleRender();
            return;
        }
        content.appendChild(buildSection());
        updateStatus();
        renderList();
    }

    function wrapSetting() {
        if (typeof UI === 'undefined' || typeof UI.updateSettingPage !== 'function') return false;
        if (UI.updateSettingPage.__nkmManage) return true;
        const orig = UI.updateSettingPage;
        const wrapped = function () {
            const result = orig.apply(this, arguments);
            try {
                if (arguments[0] === 'other') injectInto(arguments[1]);
            } catch (err) {
                console.warn(TAG, '注入行情拉取栏目失败', err);
            }
            return result;
        };
        wrapped.__nkmManage = true;
        UI.updateSettingPage = wrapped;
        return true;
    }

    function scanSetting() {
        const contents = document.querySelectorAll('.setting-page .setting-content');
        let target = null;
        contents.forEach(c => { if (c.querySelector('.redeem-code')) target = c; });
        if (!target) return false;
        injectInto(target);
        return true;
    }

    injectCSS();
    const mk = window.__NK_MARKET__;
    if (mk && typeof mk.subscribe === 'function') mk.subscribe(onMarketChange);

    let attempts = 0;
    function boot() {
        const wrapped = wrapSetting();
        scanSetting();
        return wrapped;
    }
    if (!boot()) {
        const timer = setInterval(() => {
            attempts++;
            if (boot() || attempts >= MAX_BOOT) clearInterval(timer);
        }, BOOT_MS);
    }
    launch();

    window.__NK_MARKET_MANAGER__ = {
        version: VERSION,
        pull: () => pullGlobal(),
        scan: scanSetting,
        getSettings: () => ({ autoOn: state.autoOn, intervalMin: state.intervalMin })
    };
    console.log(TAG, 'v' + VERSION + ' 已加载（只读）');
})();

/* ==================== 合并入口 ==================== */
window.__NK_GUJI_GONGYI__ = {
    version: '2.3.10',
    collapse: window.__NK_TOOL_COLLAPSE__ || null,
    itemMarketRefresh: window.__NK_ITEM_MARKET_REFRESH__ || null,
    craft: window.__NK_CRAFTLIMIT__ || null,
    assets: window.__NK_ASSETS__ || null,
    record: window.__NK_RECORDVALUE__ || null,
    market: window.__NK_MARKET__ || null,
    update: window.__NK_GUJI_UPDATE__ || null,
    marketPrice: window.__NK_MARKET_PRICE__ || null,
    research: window.__NK_RESEARCH_EFFICIENCY__ || null,
    marketManager: window.__NK_MARKET_MANAGER__ || null
};