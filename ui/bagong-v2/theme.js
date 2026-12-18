/* 日夜切换（主控维护，所有页面共用，只读）。在 <head> 里第一个引入，避免闪一下。
   优先级：网址参数 theme=day|night|auto > 用户上次手动选的 > 自动（北京时间 6 点到 18 点是日间）。 */
(function () {
  var KEY = 'bagong-theme';

  function auto() {
    var hour = 12;
    try {
      hour = Number(
        new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Shanghai' }).format(new Date())
      );
    } catch (e) {
      hour = new Date().getHours();
    }
    return hour >= 6 && hour < 18 ? 'day' : 'night';
  }

  function fromUrl() {
    var m = /[?&]theme=(day|night|auto)(?:&|$)/.exec(location.search);
    return m ? m[1] : null;
  }

  function stored() {
    try {
      var v = localStorage.getItem(KEY);
      return v === 'day' || v === 'night' || v === 'auto' ? v : null;
    } catch (e) {
      return null;
    }
  }

  var urlMode = fromUrl();
  var mode = urlMode || stored() || 'auto';

  function resolve(m) {
    return m === 'day' || m === 'night' ? m : auto();
  }

  function apply() {
    var theme = resolve(mode);
    var root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-theme-mode', mode);
    try {
      document.dispatchEvent(new CustomEvent('bagong:theme', { detail: { theme: theme, mode: mode } }));
    } catch (e) {}
  }

  window.BagongTheme = {
    /** 返回 { theme: 'day' | 'night', mode: 'day' | 'night' | 'auto' } */
    get: function () {
      return { theme: resolve(mode), mode: mode };
    },
    /** 设成 'day'、'night' 或 'auto'。网址里带了 theme 参数时不记到本机，免得画廊里的几个框互相影响。 */
    set: function (m) {
      mode = m === 'day' || m === 'night' ? m : 'auto';
      if (!urlMode) {
        try {
          localStorage.setItem(KEY, mode);
        } catch (e) {}
      }
      apply();
    },
    /** 日夜对调，给顶栏的切换按钮用 */
    toggle: function () {
      this.set(resolve(mode) === 'day' ? 'night' : 'day');
    },
  };

  apply();
})();
