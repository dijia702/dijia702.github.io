/* 交互只增强已经可读的静态内容。 */
(() => {
  'use strict';
  const zh = document.documentElement.lang.startsWith('zh');
  const header = document.querySelector('.site-header');
  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#main-nav');
  if (header && menu && nav) {
    header.classList.add('enhanced');
    menu.hidden = false;
    const close = () => { menu.setAttribute('aria-expanded', 'false'); nav.classList.remove('is-open'); };
    menu.addEventListener('click', () => {
      const open = menu.getAttribute('aria-expanded') !== 'true';
      menu.setAttribute('aria-expanded', String(open)); nav.classList.toggle('is-open', open);
    });
    nav.addEventListener('click', event => { if (event.target.closest('a')) close(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { close(); menu.focus(); } });
    matchMedia('(min-width:761px)').addEventListener('change', close);
  }
  document.querySelectorAll('[data-language]').forEach(link => {
    link.addEventListener('click', () => { const url = new URL(link.href); url.hash = location.hash; link.href = url.href; });
  });
  const filters = document.querySelector('.filters');
  if (filters) {
    filters.hidden = false;
    filters.addEventListener('click', event => {
      const button = event.target.closest('[data-filter]'); if (!button) return;
      filters.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      let count = 0;
      document.querySelectorAll('.index-item').forEach(item => {
        const show = button.dataset.filter === 'all' || item.dataset.category === button.dataset.filter;
        item.hidden = !show; if (show) count++;
      });
      document.querySelector('.filter-status').textContent = zh ? `显示 ${count} 个项目` : `${count} projects shown`;
    });
  }
  document.querySelectorAll('.method-lab').forEach(lab => {
    const controls = lab.querySelector('.signal-controls'); controls.hidden = false;
    controls.addEventListener('click', event => {
      const button = event.target.closest('[data-signal-select]'); if (!button) return;
      lab.dataset.signal = button.dataset.signalSelect;
      controls.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      const names = zh ? {all:'观测序列与平滑趋势示意',trend:'平滑趋势示意',residual:'残差序列示意'} : {all:'Illustrative observed series and smooth trend',trend:'Illustrative smooth trend',residual:'Illustrative residual series'};
      lab.querySelector('svg').setAttribute('aria-label',names[lab.dataset.signal]);
    });
  });
  document.querySelectorAll('.ai-flow').forEach(flow => {
    const controls = flow.querySelector('.flow-controls'); controls.hidden = false;
    const panels = flow.querySelectorAll('.flow-step');
    panels.forEach((panel, i) => { panel.hidden = i !== 0; panel.setAttribute('aria-live','polite'); });
    controls.addEventListener('click', event => {
      const button = event.target.closest('[data-step]'); if (!button) return;
      controls.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      panels.forEach(panel => { panel.hidden = panel.dataset.panel !== button.dataset.step; });
    });
  });
  const dialog = document.querySelector('.image-dialog');
  if (dialog && typeof dialog.showModal === 'function') {
    let opener = null;
    const close = () => dialog.close();
    document.querySelectorAll('[data-preview]').forEach(link => {
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault(); opener = link;
        const label = link.querySelector('img')?.alt || link.querySelector('strong')?.textContent || link.textContent.trim();
        dialog.querySelector('#preview-title').textContent = label;
        const image = dialog.querySelector('img'); image.src = link.href; image.alt = label;
        dialog.querySelector('[data-original]').href = link.href;
        dialog.showModal(); document.body.style.overflow = 'hidden';
      });
    });
    dialog.querySelector('[data-close]').addEventListener('click', close);
    dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) close(); } });
    dialog.addEventListener('close', () => { document.body.style.overflow = ''; opener?.focus(); });
  }
  document.querySelectorAll('[data-diff-explorer]').forEach(exp => {
    const state = { t1: true, slippage: true, holdout: false };
    const toggles = exp.querySelectorAll('[data-diff-toggle]');
    const retEl = exp.querySelector('[data-diff-metric="ret"]');
    const ddEl = exp.querySelector('[data-diff-metric="dd"]');
    const turnEl = exp.querySelector('[data-diff-metric="turn"]');
    const sharpeEl = exp.querySelector('[data-diff-metric="sharpe"]');
    const deltaEl = exp.querySelector('[data-diff-delta]');
    const reasonEl = exp.querySelector('[data-diff-reason]');
    const gateEl = exp.querySelector('[data-diff-gate]');
    const rulesPill = exp.querySelector('[data-tuple="rules"]');
    const costPill = exp.querySelector('[data-tuple="cost"]');
    const gatePill = exp.querySelector('[data-tuple="gate"]');

    const render = () => {
      toggles.forEach(btn => btn.setAttribute('aria-pressed', String(Boolean(state[btn.dataset.diffToggle]))));
      let ret = 18.4, dd = -6.8, turn = 22.6, sharpe = 1.82;
      if (state.t1) { ret -= 3.8; dd -= 2.4; turn -= 6.2; sharpe -= 0.36; }
      if (state.slippage) { ret -= 3.4; dd -= 2.2; turn -= 2.2; sharpe -= 0.32; }
      if (state.holdout) { ret -= 4.1; dd -= 3.1; turn -= 1.4; sharpe -= 0.41; }

      retEl.textContent = `${ret >= 0 ? '+' : ''}${ret.toFixed(1)}%`;
      ddEl.textContent = `${dd.toFixed(1)}%`;
      turnEl.textContent = `${turn.toFixed(1)}%`;
      sharpeEl.textContent = sharpe.toFixed(2);

      const dRet = ret - 18.4;
      const dSharpe = sharpe - 1.82;
      deltaEl.textContent = zh
        ? `收益差：${dRet >= 0 ? '+' : ''}${dRet.toFixed(1)}% · 夏普差：${dSharpe >= 0 ? '+' : ''}${dSharpe.toFixed(2)}`
        : `Δ Return: ${dRet >= 0 ? '+' : ''}${dRet.toFixed(1)}% · Δ Sharpe: ${dSharpe >= 0 ? '+' : ''}${dSharpe.toFixed(2)}`;

      rulesPill.className = `diff-pill ${state.t1 ? 'changed' : 'unchanged'}`;
      rulesPill.textContent = state.t1
        ? (zh ? '[Market Rules] 已变 · 启用 T+1' : '[Market Rules] Changed · T+1 Active')
        : (zh ? '[Market Rules] 未变 · T+0 理想' : '[Market Rules] Unchanged · T+0');

      costPill.className = `diff-pill ${state.slippage ? 'changed' : 'unchanged'}`;
      costPill.textContent = state.slippage
        ? (zh ? '[Cost Model] 已变 · 15 bps' : '[Cost Model] Changed · 15 bps')
        : (zh ? '[Cost Model] 未变 · 0 bps' : '[Cost Model] Unchanged · 0 bps');

      if (state.holdout) {
        gatePill.className = 'diff-pill blocked';
        gatePill.textContent = zh ? '[Split Gate] 拦截 · Holdout 越界' : '[Split Gate] Blocked · Holdout';
        gateEl.className = 'diff-conflict-banner warn';
        gateEl.textContent = zh
          ? 'Task IR 门控：已拦截 · 检测到 Holdout 窗口与训练集状态重叠，禁止自动继承。'
          : 'Task IR Gate: BLOCKED · Holdout window & completed/pending overlap detected; auto-inheritance aborted.';
      } else {
        gatePill.className = 'diff-pill unchanged';
        gatePill.textContent = zh ? '[Split Gate] 训练集 · 通过' : '[Split Gate] Train Segment · Pass';
        gateEl.className = 'diff-conflict-banner ok';
        gateEl.textContent = zh
          ? 'Task IR 门控：通过 · 未检测到 Holdout 越界或状态冲突。'
          : 'Task IR Gate: PASS · No holdout or completed/pending overlap detected.';
      }

      const parts = [];
      if (state.t1) parts.push(zh ? 'T+1 可卖约束' : 'T+1 sellable_shares lock');
      if (state.slippage) parts.push(zh ? '15 bps 双边摩擦' : '15 bps bilateral friction');
      if (state.holdout) parts.push(zh ? '2026 H2 Holdout 窗口' : '2026 H2 holdout split');
      if (!parts.length) {
        reasonEl.textContent = zh
          ? 'Run B 与 Run A 假设完全一致（Factor AST、数据哈希与市场规则均未变化）。'
          : 'Run B matches Run A identically across Factor AST, Data Hash, and Market Rules.';
      } else {
        reasonEl.textContent = zh
          ? `在 Factor AST 与数据哈希不变的前提下，${parts.join(' + ')} 共同导致了收益与夏普变化。`
          : `${parts.join(' + ')} drove the divergence while Factor AST and Data Hash stayed identical.`;
      }
    };

    exp.addEventListener('click', event => {
      const tBtn = event.target.closest('[data-diff-toggle]');
      if (tBtn) {
        const k = tBtn.dataset.diffToggle;
        state[k] = !state[k];
        render();
        return;
      }
      const pBtn = event.target.closest('[data-diff-preset]');
      if (pBtn) {
        if (pBtn.dataset.diffPreset === 'realistic') {
          state.t1 = true; state.slippage = true; state.holdout = false;
        } else {
          state.t1 = true; state.slippage = true; state.holdout = true;
        }
        render();
      }
    });
    render();
  });
})();
