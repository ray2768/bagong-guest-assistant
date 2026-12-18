/* 对照画廊：场景清单、开关、手机框和电脑框、核对点。
   状态记在网址 # 后面，例如 #scene=handoff&lang=en&theme=night&view=both&pane=desk */
(function () {
  'use strict';

  /* ---------- 文字和数据（照 BRIEF 第 6 节） ---------- */
  var GROUPS = [
    {
      name: '住客页',
      page: 'guest',
      scenes: [
        { id: 'home', name: '首页', checks: '打开就能问，不用登录；六个快捷问题；「转前台」常驻在底栏；页脚写明演示版和不要发证件；右上角切中英文、切日夜' },
        { id: 'checkin', name: '问入住退房', checks: '回答给出具体时间；下面标「公开信息」和来源' },
        { id: 'wifi', name: '问 Wi-Fi', checks: '回答具体；下面标「示例须知，待酒店确认」' },
        { id: 'history', name: '问楼的故事', checks: '每句史实有编号；下面列出处，能点开原文' },
        { id: 'disputed', name: '问哪年开工', checks: '照实讲两种说法，各有出处，不下结论' },
        { id: 'unknown', name: '问资料里没有的', checks: '直说没有，不编；主动提出转前台' },
        { id: 'idcard', name: '住客发来证件号', checks: '号码当场隐去；提示不保存；引导到前台办理；助手不索要证件' },
        { id: 'handoff', name: '转前台', checks: '一键发起；房号选填；前台工作台马上收到；前台写中文、英文住客看到英文并能看原文；前台结束后回到助手；前台回复后状态卡变成「前台已接手」，结束后变成「已结束」' },
        { id: 'urgent', name: '紧急情况', checks: '按情况先给对应的电话（急病 120、着火 119、有危险 110），另外两个列在下面；加急通知前台；不给医疗建议' },
      ],
    },
    {
      name: '前台工作台',
      page: 'desk',
      scenes: [
        { id: 'desk-login', name: '前台登录', checks: '员工编号加密码登录；哪一项没填，下面有提示；登录后顶栏显示工号，可以退出；页面上没有任何证件信息的输入框' },
        { id: 'desk-queue', name: '转接队列', checks: '加急排最前；房号、语言、摘要、等待时间一眼能看到' },
        { id: 'desk-chat', name: '处理一单', checks: '有中文摘要；英文原文带中文翻译；快捷回复；译文预览；结束服务' },
      ],
    },
  ];

  var SWITCHES = [
    { key: 'lang', name: '语言', options: [['zh', '中'], ['en', 'EN']] },
    { key: 'theme', name: '日夜', options: [['day', '日'], ['night', '夜'], ['auto', '自动']] },
    { key: 'view', name: '显示', options: [['both', '并排'], ['phone', '只看手机'], ['desk', '只看电脑']] },
  ];

  var PANE_OPTIONS = [['desk', '前台工作台'], ['guest', '电脑版住客页']];
  var LINKED = { handoff: true, urgent: true }; // 手机住客页 + 电脑前台页真的互通
  var DEFAULTS = { scene: 'home', lang: 'zh', theme: 'auto', view: 'both', pane: 'desk' };

  var SCENES = {};
  GROUPS.forEach(function (g) {
    g.scenes.forEach(function (s) {
      s.page = g.page;
      SCENES[s.id] = s;
    });
  });

  /* ---------- 状态：网址 # ---------- */
  var state = readHash();
  var checked = {}; // 只存在页面内存里：{ 场景: { 序号: true } }

  function readHash() {
    var p = new URLSearchParams(location.hash.replace(/^#/, ''));
    var s = {};
    Object.keys(DEFAULTS).forEach(function (k) {
      s[k] = p.get(k) || DEFAULTS[k];
    });
    if (!SCENES[s.scene]) s.scene = DEFAULTS.scene;
    SWITCHES.forEach(function (sw) {
      var ok = sw.options.some(function (o) {
        return o[0] === s[sw.key];
      });
      if (!ok) s[sw.key] = DEFAULTS[sw.key];
    });
    if (s.pane !== 'guest') s.pane = 'desk';
    return s;
  }

  function writeHash() {
    var p = new URLSearchParams();
    Object.keys(DEFAULTS).forEach(function (k) {
      p.set(k, state[k]);
    });
    history.replaceState(null, '', '#' + p.toString());
  }

  function set(key, value) {
    if (state[key] === value) return;
    state[key] = value;
    writeHash();
    render();
  }

  /* ---------- 框里的网址（BRIEF 3.1） ---------- */
  function guestUrl(scene, solo) {
    return 'guest.html?scene=' + encodeURIComponent(scene) + '&lang=' + state.lang + '&theme=' + state.theme + '&solo=' + solo;
  }

  function deskUrl(scene) {
    return 'desk.html?scene=' + encodeURIComponent(scene) + '&theme=' + state.theme;
  }

  function frameUrls() {
    var sc = SCENES[state.scene];
    if (sc.page === 'desk') {
      var d = deskUrl(sc.id);
      return { phone: d, desk: d };
    }
    if (LINKED[sc.id]) {
      var deskIsDesk = state.pane === 'desk' && state.view !== 'phone';
      if (deskIsDesk) {
        return { phone: guestUrl(sc.id, 0), desk: deskUrl('desk-queue'), linked: true };
      }
      return { phone: guestUrl(sc.id, 1), desk: guestUrl(sc.id, 1) };
    }
    var g = guestUrl(sc.id, 1);
    return { phone: g, desk: g };
  }

  /* ---------- 页面还没做好时的占位 ---------- */
  var exists = {}; // 'guest.html' -> true/false
  var pollTimer = null;

  function fileOf(url) {
    return url.split('?')[0];
  }

  function check(file) {
    return fetch(file, { method: 'HEAD', cache: 'no-store' })
      .then(function (r) {
        return r.ok;
      })
      .catch(function () {
        return false;
      });
  }

  function refreshExists() {
    return Promise.all(
      ['guest.html', 'desk.html'].map(function (f) {
        return check(f).then(function (ok) {
          exists[f] = ok;
        });
      })
    );
  }

  function schedulePoll() {
    clearTimeout(pollTimer);
    if (exists['guest.html'] && exists['desk.html']) return;
    pollTimer = setTimeout(function () {
      var before = JSON.stringify(exists);
      refreshExists().then(function () {
        if (JSON.stringify(exists) !== before) loadFrames(true);
        schedulePoll();
      });
    }, 4000);
  }

  /* ---------- 装框 ---------- */
  var slots = {
    phone: { el: document.getElementById('phone-slot'), url: null },
    desk: { el: document.getElementById('desk-slot'), url: null },
  };

  function placeholder(slot, url) {
    slot.el.innerHTML = '';
    var box = document.createElement('div');
    box.className = 'g-todo';
    box.innerHTML = '<strong>还没做好</strong><span></span><span>做好后这里会自动出现</span>';
    box.querySelector('span').textContent = fileOf(url) + ' 正在制作中';
    slot.el.appendChild(box);
  }

  function setFrame(name, url, force, onload) {
    var slot = slots[name];
    if (!force && slot.url === url) {
      if (onload) onload();
      return;
    }
    slot.url = url;
    if (!exists[fileOf(url)]) {
      placeholder(slot, url);
      if (onload) onload();
      return;
    }
    slot.el.innerHTML = '';
    var f = document.createElement('iframe');
    f.title = name === 'phone' ? '手机框' : '电脑框';
    if (onload) {
      var done = false;
      var once = function () {
        if (done) return;
        done = true;
        onload();
      };
      f.addEventListener('load', once);
      setTimeout(once, 2500);
    }
    f.src = url;
    slot.el.appendChild(f);
  }

  function loadFrames(force) {
    var u = frameUrls();
    var showPhone = state.view !== 'desk';
    var showDesk = state.view !== 'phone';

    document.getElementById('phone-open').href = u.phone;
    document.getElementById('desk-open').href = u.desk;
    document.getElementById('desk-url').textContent = '127.0.0.1:4132/' + u.desk;

    if (!showPhone) clearSlot('phone');
    if (!showDesk) clearSlot('desk');

    if (u.linked && showPhone && showDesk) {
      // 先让前台页开始收消息，再装住客页，免得住客页一打开就发的 handoff 丢掉
      var phoneChanged = force || slots.phone.url !== u.phone;
      var deskChanged = force || slots.desk.url !== u.desk;
      if (phoneChanged || deskChanged) {
        clearSlot('phone');
        setFrame('desk', u.desk, true, function () {
          var now = frameUrls();
          if (now.linked && now.phone === u.phone && slots.desk.url === u.desk) setFrame('phone', u.phone, true);
        });
      }
      return;
    }
    if (showDesk) setFrame('desk', u.desk, force);
    if (showPhone) setFrame('phone', u.phone, force);
  }

  function clearSlot(name) {
    slots[name].url = null;
    slots[name].el.innerHTML = '';
  }

  /* ---------- 缩放：电脑框按 1280 × 800 渲染，等比缩小 ---------- */
  var PHONE = { w: 410, h: 864 };
  var DESK = { w: 1282, h: 831 };
  var stage = document.getElementById('stage');

  function fit() {
    var cs = getComputedStyle(stage);
    var gap = parseFloat(cs.columnGap) || 20;
    var w = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var h = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 28; // 28 = 框上方的说明行
    var sp = 0;
    var sd = 0;
    if (state.view === 'phone') {
      sp = Math.min(1, h / PHONE.h, w / PHONE.w);
    } else if (state.view === 'desk') {
      sd = Math.min(1, h / DESK.h, w / DESK.w);
    } else {
      sp = Math.min(1, h / PHONE.h);
      sd = Math.min(h / DESK.h, (w - PHONE.w * sp - gap) / DESK.w);
      if (sd < 0.3) {
        // 太窄时两个一起缩
        var k = w / (PHONE.w * sp + DESK.w * 0.3 + gap);
        sp *= k;
        sd = 0.3 * k;
      }
    }
    scaleBox('phone', PHONE, sp);
    scaleBox('desk', DESK, sd);
  }

  function scaleBox(name, size, s) {
    var box = document.getElementById(name + '-box');
    var shell = document.getElementById(name + '-shell');
    s = Math.max(0.1, s);
    box.style.width = Math.floor(size.w * s) + 'px';
    box.style.height = Math.floor(size.h * s) + 'px';
    shell.style.transform = 'scale(' + s + ')';
  }

  /* ---------- 渲染界面 ---------- */
  function buildSwitches() {
    var host = document.getElementById('switches');
    SWITCHES.forEach(function (sw) {
      var wrap = document.createElement('div');
      wrap.className = 'g-switch';
      var label = document.createElement('span');
      label.className = 'g-switch-name';
      label.textContent = sw.name;
      wrap.appendChild(label);
      wrap.appendChild(segment(sw.key, sw.options, sw.name));
      host.appendChild(wrap);
    });
    var pane = document.getElementById('desk-pane');
    pane.appendChild(segment('pane', PANE_OPTIONS, '电脑框装什么'));
  }

  function segment(key, options, aria) {
    var seg = document.createElement('div');
    seg.className = 'g-seg';
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', aria);
    options.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = o[1];
      b.dataset.key = key;
      b.dataset.value = o[0];
      b.addEventListener('click', function () {
        set(key, o[0]);
      });
      seg.appendChild(b);
    });
    return seg;
  }

  function buildScenes() {
    var host = document.getElementById('scene-list');
    GROUPS.forEach(function (g) {
      var title = document.createElement('div');
      title.className = 'g-group-name';
      title.textContent = g.name;
      host.appendChild(title);
      var ul = document.createElement('ul');
      ul.className = 'g-group';
      g.scenes.forEach(function (s) {
        var li = document.createElement('li');
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'g-scene';
        b.dataset.scene = s.id;
        b.innerHTML = '<span></span><code></code>';
        b.firstChild.textContent = s.name;
        b.lastChild.textContent = s.id;
        b.addEventListener('click', function () {
          set('scene', s.id);
        });
        li.appendChild(b);
        ul.appendChild(li);
      });
      host.appendChild(ul);
    });
  }

  function renderChecks() {
    var sc = SCENES[state.scene];
    var items = sc.checks.split('；');
    var mine = checked[sc.id] || (checked[sc.id] = {});
    var list = document.getElementById('check-list');
    list.innerHTML = '';
    items.forEach(function (text, i) {
      var li = document.createElement('li');
      var label = document.createElement('label');
      var box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = !!mine[i];
      box.addEventListener('change', function () {
        mine[i] = box.checked;
        countChecks(items.length, mine);
      });
      var span = document.createElement('span');
      span.textContent = text;
      label.appendChild(box);
      label.appendChild(span);
      li.appendChild(label);
      list.appendChild(li);
    });
    document.getElementById('check-title').textContent = '核对点 · ' + sc.name;
    countChecks(items.length, mine);
  }

  function countChecks(total, mine) {
    var n = Object.keys(mine).filter(function (k) {
      return mine[k];
    }).length;
    document.getElementById('check-count').textContent = '已核对 ' + n + ' / ' + total;
  }

  function render() {
    var sc = SCENES[state.scene];

    document.querySelectorAll('.g-scene').forEach(function (b) {
      b.setAttribute('aria-current', b.dataset.scene === state.scene ? 'true' : 'false');
    });
    document.querySelectorAll('.g-seg button').forEach(function (b) {
      b.setAttribute('aria-pressed', state[b.dataset.key] === b.dataset.value ? 'true' : 'false');
    });

    document.getElementById('dev-phone').hidden = state.view === 'desk';
    document.getElementById('dev-desk').hidden = state.view === 'phone';

    var linkedScene = !!LINKED[sc.id];
    document.getElementById('desk-pane').hidden = !linkedScene || state.view === 'phone';
    var deskIsDesk = sc.page === 'desk' || (linkedScene && state.pane === 'desk');
    document.getElementById('phone-title').textContent =
      (sc.page === 'desk' ? '前台工作台' : '住客页') + ' · 手机 390 × 844';
    document.getElementById('desk-title').textContent =
      (deskIsDesk ? '前台工作台' : '住客页') + ' · 电脑 1280 × 800';

    document.getElementById('open-guest').href = guestUrl(sc.page === 'guest' ? sc.id : 'home', 1);
    document.getElementById('open-desk').href = deskUrl(sc.page === 'desk' ? sc.id : 'desk-queue');

    renderChecks();
    fit();
    loadFrames(false);
  }

  /* ---------- 启动 ---------- */
  buildSwitches();
  buildScenes();
  writeHash();

  document.getElementById('reload').addEventListener('click', function () {
    refreshExists().then(function () {
      loadFrames(true);
      schedulePoll();
    });
  });

  window.addEventListener('hashchange', function () {
    state = readHash();
    render();
  });

  if (window.ResizeObserver) {
    new ResizeObserver(fit).observe(stage);
  } else {
    window.addEventListener('resize', fit);
  }

  refreshExists().then(function () {
    render();
    schedulePoll();
  });
})();
