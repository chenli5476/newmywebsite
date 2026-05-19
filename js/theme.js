/* ========================================
   theme.js — 7 色天光插值系统
   ======================================== */

(function () {
  'use strict';

  /* ---- 7 个关键时刻的颜色配置 ---- */
  var TIME_COLORS = [
    { hour: 4.5,  bg: '#0B0E14', text: '#C8D6E5', secondary: '#5A6B7F', accent: '#3A4A60', sundial: '#5A7A9A', border: '#2A3040', cardBg: '#1A1E28', phase: '蓝夜' },
    { hour: 6,    bg: '#4A5568', text: '#E2E8F0', secondary: '#A0AEC0', accent: '#718096', sundial: '#8BA0B8', border: '#6A7588', cardBg: '#3A4558', phase: '破晓' },
    { hour: 8,    bg: '#E8D5C4', text: '#2D1B0E', secondary: '#8B7355', accent: '#6B4F3A', sundial: '#C4A060', border: '#C8B5A4', cardBg: '#D8C5B4', phase: '晨光' },
    { hour: 12,   bg: '#FFF8F0', text: '#1A1A1A', secondary: '#6B6B6B', accent: '#9B8A7A', sundial: '#E8B830', border: '#E0D8D0', cardBg: '#F0E8E0', phase: '正午' },
    { hour: 17,   bg: '#D4A574', text: '#2D1B0E', secondary: '#8B6914', accent: '#A0522D', sundial: '#E87830', border: '#B48554', cardBg: '#C49564', phase: '暮光' },
    { hour: 19.5, bg: '#6B3A5B', text: '#F0D9E0', secondary: '#C4A0AC', accent: '#D4A0B0', sundial: '#D08090', border: '#8B5A7B', cardBg: '#5B2A4B', phase: '晚霞' },
    { hour: 22,   bg: '#0F1117', text: '#D0D5E0', secondary: '#606880', accent: '#4A5068', sundial: '#6A7890', border: '#2F3140', cardBg: '#1A1C24', phase: '深夜' }
  ];

  var CSS_KEYS = ['bg', 'text', 'secondary', 'accent', 'sundial', 'border', 'cardBg'];
  var CSS_VAR_NAMES = {
    bg: '--bg',
    text: '--text',
    secondary: '--text-secondary',
    accent: '--accent',
    sundial: '--sundial',
    border: '--border-color',
    cardBg: '--card-bg'
  };

  /* ---- 状态 ---- */
  var currentMode = 'auto';
  var currentHour = 0;
  var currentPhase = '深夜';

  var rafId = null;
  var root = document.documentElement;

  /* ---- 工具函数：hex ↔ rgb ---- */
  function hexToRgb(hex) {
    hex = hex.replace('#', '');
    if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    return {
      r: parseInt(hex.substring(0, 2), 16),
      g: parseInt(hex.substring(2, 4), 16),
      b: parseInt(hex.substring(4, 6), 16)
    };
  }

  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(function (c) {
      return Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, '0');
    }).join('');
  }

  /* ---- 两色线性插值 ---- */
  function interpolateColor(hex1, hex2, t) {
    var c1 = hexToRgb(hex1);
    var c2 = hexToRgb(hex2);
    return rgbToHex(
      c1.r + (c2.r - c1.r) * t,
      c1.g + (c2.g - c1.g) * t,
      c1.b + (c2.b - c1.b) * t
    );
  }

  /* ---- 获取当前时刻的天光相位名 ---- */
  function getPhaseAtHour(hour) {
    hour = Math.max(0, Math.min(24, hour));
    var name = TIME_COLORS[0].phase;
    for (var i = TIME_COLORS.length - 1; i >= 0; i--) {
      if (hour >= TIME_COLORS[i].hour) {
        name = TIME_COLORS[i].phase;
        break;
      }
    }
    /* 0:00–4:30 属于前一天的深夜 */
    if (hour < TIME_COLORS[0].hour) {
      name = TIME_COLORS[TIME_COLORS.length - 1].phase;
    }
    return name;
  }

  /* ---- 根据 hour 获取所有颜色（含首尾 wraparound）---- */
  function getColorsAtHour(hour) {
    hour = Math.max(0, Math.min(24, hour));

    var lower, upper;

    if (hour < TIME_COLORS[0].hour) {
      /* 0:00–4:30 → 跨越午夜：从 22:00 深夜 到 4:30 蓝夜 */
      lower = {};
      for (var k = 0; k < CSS_KEYS.length; k++) {
        var key = CSS_KEYS[k];
        lower[key] = TIME_COLORS[TIME_COLORS.length - 1][key];
      }
      lower.hour = TIME_COLORS[TIME_COLORS.length - 1].hour - 24; /* -2 */
      upper = TIME_COLORS[0]; /* 4.5 */
    } else {
      /* 正常范围：4:30–24:00 */
      var found = false;
      for (var i = 0; i < TIME_COLORS.length - 1; i++) {
        if (hour >= TIME_COLORS[i].hour && hour <= TIME_COLORS[i + 1].hour) {
          lower = TIME_COLORS[i];
          upper = TIME_COLORS[i + 1];
          found = true;
          break;
        }
      }
      if (!found) {
        /* 22:00 之后：从 22:00 深夜 到 次日 4:30 蓝夜 */
        lower = TIME_COLORS[TIME_COLORS.length - 1]; /* 22 */
        upper = {};
        for (var j = 0; j < CSS_KEYS.length; j++) {
          var k2 = CSS_KEYS[j];
          upper[k2] = TIME_COLORS[0][k2];
        }
        upper.hour = TIME_COLORS[0].hour + 24; /* 28.5 */
      }
    }

    var range = upper.hour - lower.hour;
    var t = range === 0 ? 0 : (hour - lower.hour) / range;

    var result = {};
    for (var m = 0; m < CSS_KEYS.length; m++) {
      var k3 = CSS_KEYS[m];
      result[k3] = interpolateColor(lower[k3], upper[k3], t);
    }
    return result;
  }

  /* ---- 将颜色写入 CSS 变量 ---- */
  function applyColors(colors) {
    console.log('[theme] applyColors called, hour=' + currentHour + ' phase=' + currentPhase);
    for (var i = 0; i < CSS_KEYS.length; i++) {
      var key = CSS_KEYS[i];
      var varName = CSS_VAR_NAMES[key];
      var value = colors[key];
      root.style.setProperty(varName, value);
      if (key === 'sundial' || key === 'secondary') {
        console.log('[theme]   ' + varName + ' = ' + value);
      }
    }
  }

  /* ---- 从滚动位置计算当前小时 ---- */
  function getHourFromScroll() {
    var scrollY = window.scrollY || window.pageYOffset;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (docHeight <= 0) return 0;
    return (scrollY / docHeight) * 24;
  }

  /* ---- 核心：更新颜色 ---- */
  function updateColors() {
    var hour;

    if (currentMode === 'light') {
      hour = 12;
    } else if (currentMode === 'dark') {
      hour = 22;
    } else {
      hour = getHourFromScroll();
    }

    currentHour = hour;
    currentPhase = getPhaseAtHour(hour);
    applyColors(getColorsAtHour(hour));

    /* 通知 sundial.js */
    console.log('[theme] dispatching theme-updated: mode=' + currentMode + ' hour=' + currentHour + ' phase=' + currentPhase);
    window.dispatchEvent(new CustomEvent('theme-updated', {
      detail: { mode: currentMode, currentHour: currentHour, phaseName: currentPhase }
    }));
  }

  /* ---- 切换模式 ---- */
  function setMode(mode) {
    if (mode !== 'light' && mode !== 'dark' && mode !== 'auto') return;
    currentMode = mode;
    try {
      localStorage.setItem('theme-mode', mode);
    } catch (e) { /* storage unavailable */ }
    updateColors();
  }

  /* ---- scroll 监听（rAF 防抖）---- */
  window.addEventListener('scroll', function () {
    if (currentMode !== 'auto') return;
    if (rafId) return;
    rafId = requestAnimationFrame(function () {
      rafId = null;
      updateColors();
    });
  }, { passive: true });

  /* ---- resize 重新计算 ---- */
  window.addEventListener('resize', function () {
    if (currentMode === 'auto') {
      updateColors();
    }
  });

  /* ---- 初始化 ---- */
  function init() {
    console.log('[theme] init() called, readyState=' + document.readyState);

    try {
      var saved = localStorage.getItem('theme-mode');
      if (saved === 'light' || saved === 'dark' || saved === 'auto') {
        currentMode = saved;
        console.log('[theme] restored mode from localStorage: ' + saved);
      }
    } catch (e) { /* use default */ }

    updateColors();

    /* 暴露 API 给 sundial.js */
    window.__theme = {
      getMode: function () { return currentMode; },
      getHour: function () { return currentHour; },
      getPhase: function () { return currentPhase; },
      setMode: setMode
    };
    console.log('[theme] __theme API exposed, mode=' + currentMode + ' hour=' + currentHour);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
