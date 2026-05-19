/* ========================================
   sundial.js — 导航栏日晷控件
   ======================================== */

(function () {
  'use strict';

  var MODE_LABELS = { auto: '跟随滚动', light: '固定日间', dark: '固定夜间' };
  var MODE_CYCLE = ['auto', 'light', 'dark'];
  var currentMode = 'auto';
  var currentHour = 0;
  var currentPhase = '深夜';

  /* ---- 构建 DOM ---- */
  var container = document.getElementById('sundial-container');
  console.log('[sundial] container element:', container);
  if (!container) {
    console.error('[sundial] ERROR: #sundial-container not found in DOM!');
    return;
  }

  container.className = 'sundial';

  var labelLeft = document.createElement('span');
  labelLeft.className = 'sundial-label sundial-label--left';
  labelLeft.textContent = '晨';

  var track = document.createElement('div');
  track.className = 'sundial-track';

  var sun = document.createElement('div');
  sun.className = 'sundial-sun';

  var labelRight = document.createElement('span');
  labelRight.className = 'sundial-label sundial-label--right';
  labelRight.textContent = '夜';

  var tooltip = document.createElement('span');
  tooltip.className = 'sundial-tooltip';

  track.appendChild(sun);
  container.appendChild(labelLeft);
  container.appendChild(track);
  container.appendChild(labelRight);
  container.appendChild(tooltip);

  console.log('[sundial] DOM created: track=' + track.offsetWidth + 'x' + track.offsetHeight + ' sun=' + sun.offsetWidth + 'x' + sun.offsetHeight);

  /* ---- 格式化时刻 ---- */
  function formatTime(hour) {
    var h = Math.floor(hour);
    var m = Math.round((hour - h) * 60);
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  }

  /* ---- 更新太阳位置 ---- */
  function updateSun(hour) {
    var pct = (hour / 24) * 100;
    sun.style.left = pct + '%';
    console.log('[sundial] updateSun: hour=' + hour + ' left=' + pct.toFixed(1) + '%');
  }

  /* ---- 更新 tooltip ---- */
  function updateTooltip(mode, hour, phase) {
    if (mode === 'auto') {
      tooltip.textContent = MODE_LABELS[mode] + ' · ' + phase + ' ' + formatTime(hour);
    } else {
      tooltip.textContent = MODE_LABELS[mode] + ' · ' + phase;
    }
  }

  /* ---- 刷新 ---- */
  function refresh(mode, hour, phase) {
    console.log('[sundial] refresh: mode=' + mode + ' hour=' + hour + ' phase=' + phase);
    currentMode = mode;
    currentHour = hour;
    currentPhase = phase;
    updateSun(hour);
    updateTooltip(mode, hour, phase);
  }

  /* ---- 点击切换模式 ---- */
  container.addEventListener('click', function () {
    console.log('[sundial] click! currentMode=' + currentMode);
    var idx = MODE_CYCLE.indexOf(currentMode);
    var next = MODE_CYCLE[(idx + 1) % MODE_CYCLE.length];
    console.log('[sundial] switching to: ' + next);
    if (window.__theme && window.__theme.setMode) {
      window.__theme.setMode(next);
      console.log('[sundial] setMode(' + next + ') called');
    } else {
      console.error('[sundial] ERROR: window.__theme.setMode not available! __theme=' + typeof window.__theme);
    }
  });

  /* ---- 监听 theme 更新 ---- */
  window.addEventListener('theme-updated', function (e) {
    console.log('[sundial] theme-updated event received: mode=' + e.detail.mode + ' hour=' + e.detail.currentHour + ' phase=' + e.detail.phaseName);
    refresh(e.detail.mode, e.detail.currentHour, e.detail.phaseName);
  });

  /* ---- 初始化 ---- */
  function init() {
    console.log('[sundial] init() called, readyState=' + document.readyState + ' __theme=' + typeof window.__theme);
    if (window.__theme) {
      console.log('[sundial] __theme found, calling refresh: mode=' + window.__theme.getMode() + ' hour=' + window.__theme.getHour() + ' phase=' + window.__theme.getPhase());
      refresh(window.__theme.getMode(), window.__theme.getHour(), window.__theme.getPhase());
    } else {
      console.warn('[sundial] WARNING: window.__theme not available yet, will wait for theme-updated event');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
