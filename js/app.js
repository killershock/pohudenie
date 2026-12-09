/* app.js — интерфейс приложения «Дневник калорий» */
(function () {
  'use strict';

  var S = window.STORE;
  var C = window.CALC;
  var MEALS = window.MEALS;
  var MENU = window.MENU;
  var RECIPES = window.RECIPES || {};
  var COOK_PLAN = window.COOK_PLAN || {};

  var SALAD_CHOICES = [
    { id: 'salad_cabbage', g: 150, short: 'Капустный' },
    { id: 'iceberg_chicken_egg', g: 190, short: 'С курицей и яйцом' },
    { id: 'iceberg_tuna', g: 200, short: 'С тунцом' },
    { id: 'iceberg_egg_cheese', g: 190, short: 'С яйцом и сыром' }
  ];

  function saladChoice() {
    var id = S.state().ui.saladChoice;
    for (var i = 0; i < SALAD_CHOICES.length; i++) {
      if (SALAD_CHOICES[i].id === id) return SALAD_CHOICES[i];
    }
    return SALAD_CHOICES[0];
  }

  function saladChoiceFor(pid) {
    var ch = saladChoice();
    if (ch.id === 'iceberg_egg_cheese' && pid === 'sa') return SALAD_CHOICES[0];
    return ch;
  }

  function swapSalad(items, pid) {
    var ch = saladChoiceFor(pid);
    return (items || []).map(function (item) {
      if (item.f === 'salad_cabbage') return { f: ch.id, g: ch.g };
      return item;
    });
  }

  function menuDayWithSalad(week, pid) {
    var st = S.state();
    var meals = (MENU[week] || {})[pid] || {};
    var total = C.zero();
    MEALS.forEach(function (m) {
      var groups = meals[m.id] || [];
      if (!groups.length) return;
      var macros = C.menuGroupMacros(swapSalad(groups[0], pid), st.customFoods);
      total.k += macros.k;
      total.p += macros.p;
      total.f += macros.f;
      total.u += macros.u;
    });
    return total;
  }

  var $ = function (sel, el) { return (el || document).querySelector(sel); };
  var $$ = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };

  var addState = { meal: 'lunch', mode: 'list', query: '', cat: 'all', foodId: null, grams: 100, cart: [] };
  var deferredPrompt = null;
  var toastTimer = null;
  var started = false;

  /* ---------- мелкие помощники ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function attr(s) { return esc(s); }

  function num(n) { return Number(n || 0).toLocaleString('ru-RU'); }

  function kcal(n) { return Math.round(Number(n) || 0); }

  function gramsText(g) {
    var v = Number(g) || 0;
    return String(Math.round(v * 10) / 10).replace('.', ',') + ' г';
  }

  function mealById(id) {
    for (var i = 0; i < MEALS.length; i++) if (MEALS[i].id === id) return MEALS[i];
    return MEALS[0];
  }

  function mealName(id) { return mealById(id).name; }

  function timeToMin(t) {
    var p = String(t || '00:00').split(':');
    return (Number(p[0]) || 0) * 60 + (Number(p[1]) || 0);
  }

  function todayLabel() {
    var d = new Date();
    var s = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function shortDate(key) {
    try {
      return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(S.parseKey(key));
    } catch (e) { return key; }
  }

  function toast(text) {
    var el = $('#toast');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  function download(filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
  }

  function defaultMeal() {
    var st = S.state();
    var now = new Date();
    var mins = now.getHours() * 60 + now.getMinutes();
    var current = 'breakfast';
    MEALS.forEach(function (m) {
      if (mins >= timeToMin(st.times[m.id])) current = m.id;
    });
    return current;
  }

  /* ---------- запуск ---------- */
  function start() {
    if (started) return;
    started = true;
    S.state();
    bindEvents();
    registerSW();
    render();
    if (!S.state().device) askDevice();
  }

  function registerSW() {
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      navigator.serviceWorker.register('sw.js').catch(function () {});
      var refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (refreshing) return;
        refreshing = true;
        window.location.reload();
      });
    }
  }

  function render() {
    renderProfiles();
    renderToday();
    renderMenu();
    renderCooking();
    renderShop();
    renderWeight();
    renderStats();
    showScreen(S.state().ui.screen || 'today');
    $('#dateLabel').textContent = todayLabel();
  }

  function showScreen(name) {
    $$('.screen').forEach(function (el) { el.classList.toggle('active', el.dataset.screen === name); });
    $$('.tab').forEach(function (el) { el.classList.toggle('active', el.dataset.screen === name); });
    S.setUI({ screen: name });
  }

  function renderProfiles() {
    var st = S.state();
    $('#profileSwitch').innerHTML = ['ks', 'sa'].map(function (id) {
      var p = st.profiles[id];
      return '<button type="button" class="prof-chip' + (id === st.active ? ' active' : '') + '" data-prof="' + id + '">' +
        '<span class="emoji">' + p.emoji + '</span>' + esc(p.name) + '</button>';
    }).join('');
  }

  /* ---------- экран «Сегодня» ---------- */
  function renderToday() {
    var st = S.state();
    var pid = st.active;
    var prof = st.profiles[pid];
    var day = S.getDay(null, pid, false);
    var totals = C.dayMacros(day, st.customFoods);
    var pct = C.percent(totals.k, prof.norm.k);
    var left = Math.round(prof.norm.k - totals.k);
    var over = left < 0;

    var html = '';

    var rem = activeReminder();
    if (rem) {
      var remLeft = Math.round(prof.norm.k - totals.k);
      var remGroups = (((window.MENU[st.ui.menuWeek || 'w1'] || {})[pid] || {})[rem] || []);
      var remGroup = swapSalad(remGroups[0] || [], pid);
      var remDishes = remGroup.map(function (i) {
        var f = C.foodById(i.f, st.customFoods);
        return (f ? f.name : i.f) + ' ' + gramsText(i.g);
      });
      var remKcal = remGroup.reduce(function (s, i) {
        var f = C.foodById(i.f, st.customFoods);
        return s + (f ? f.k * i.g / 100 : 0);
      }, 0);
      html += '<div class="reminder">' +
        '<div class="reminder-ico">⏰</div>' +
        '<div style="flex:1;min-width:0">' +
        '<div class="reminder-title">Пора ' + (mealById(rem).verb || mealName(rem).toLowerCase()) + ' · ' + esc(st.times[rem]) + '</div>' +
        '<div class="reminder-dishes">' +
        (remDishes.length
          ? '<b>' + esc((window.MENU[st.ui.menuWeek || 'w1'] || {}).title || 'Меню') + ':</b> ' + esc(remDishes.join(', '))
          : 'Блюда ещё не выбраны — открой список.') +
        '</div>' +
        '<div class="reminder-sub">' +
        (remDishes.length ? '≈ ' + num(kcal(remKcal)) + ' ккал · ' : '') +
        (remLeft > 0 ? 'осталось ' + num(remLeft) + ' ккал на день' : 'норма на день уже закрыта') +
        '</div>' +
        '<div class="reminder-actions">' +
        '<button type="button" class="btn btn-sm btn-primary" data-rem-add="' + rem + '">' +
        (remDishes.length
          ? 'Добавить ' + mealName(rem).toLowerCase() + ' · ' + num(kcal(remKcal)) + ' ккал'
          : 'Выбрать еду') +
        '</button>' +
        '<button type="button" class="btn btn-sm btn-ghost" data-rem-later="' + rem + '">Позже</button>' +
        '</div></div></div>';
    }

    html += '<div class="card hero">' +
      '<div class="hero-top">' +
      '<div><div class="hero-label">Съедено</div>' +
      '<div class="hero-nums"><div class="hero-num">' + num(kcal(totals.k)) + '</div>' +
      '<div class="hero-norm">из ' + num(prof.norm.k) + ' ккал</div></div></div>' +
      '<div class="hero-left' + (over ? ' over' : '') + '"><b>' + num(Math.abs(left)) + '</b><span>' + (over ? 'перебор' : 'осталось') + '</span></div>' +
      '</div>' +
      '<div class="progress"><div class="progress-bar' + (over ? ' over' : '') + '" style="width:' + Math.min(pct, 100) + '%"></div></div>' +
      '<div class="macros">' +
      macroRow('Белки', 'p', totals.p, prof.norm.p) +
      macroRow('Жиры', 'f', totals.f, prof.norm.f) +
      macroRow('Углеводы', 'u', totals.u, prof.norm.u) +
      '</div></div>';

    MEALS.forEach(function (m) {
      var entries = day[m.id] || [];
      var mealTotals = C.entriesMacros(entries, st.customFoods);
      html += '<div class="card meal">' +
        '<div class="meal-head"><span class="meal-ico">' + m.icon + '</span>' +
        '<span class="meal-name">' + m.name + '</span>' +
        '<span class="meal-time">· ' + esc(st.times[m.id]) + '</span>' +
        '<span class="meal-kcal' + (entries.length ? '' : ' zero') + '">' + (entries.length ? num(kcal(mealTotals.k)) + ' ккал' : '—') + '</span></div>';

      if (entries.length) {
        html += entries.map(function (entry) {
          var food = C.foodById(entry.foodId, st.customFoods);
          var m2 = C.entryMacros(entry, st.customFoods);
          return '<div class="meal-item">' +
            '<div class="mi-name">' + esc(food ? food.name : 'Продукт') + '</div>' +
            '<div class="mi-grams">' + gramsText(entry.grams) + '</div>' +
            '<div class="mi-kcal">' + num(kcal(m2.k)) + ' ккал</div>' +
            '<button type="button" class="mi-del" data-del-entry="' + entry.id + '" data-meal="' + m.id + '" aria-label="Удалить">✕</button>' +
            '</div>';
        }).join('');
      } else {
        html += '<div class="empty">Пока пусто</div>';
      }

      html += '<div class="meal-actions">' +
        '<button type="button" class="meal-add" data-add-meal="' + m.id + '">+ Добавить еду</button>' +
        (yesterdayCount(m.id, pid) ? '<button type="button" class="meal-add" data-repeat-meal="' + m.id + '">↺ Как вчера (' + yesterdayCount(m.id, pid) + ')</button>' : '') +
        '</div></div>';
    });

    if (!dayHasFood(day)) {
      html += '<p class="tiny muted center" style="margin:14px 6px">Подсказка: на экране «Меню» блюда добавляются в один тап — с твоими граммовками из файла.</p>';
    }

    $('#screen-today').innerHTML = html;
  }

  function dayHasFood(day) {
    return Object.keys(day || {}).some(function (k) { return (day[k] || []).length > 0; });
  }

  function yesterdayKey() {
    var d = new Date();
    d.setDate(d.getDate() - 1);
    return S.dateKey(d);
  }

  function yesterdayEntries(meal, profileId) {
    return S.getDay(yesterdayKey(), profileId, false)[meal] || [];
  }

  function yesterdayCount(meal, profileId) {
    return yesterdayEntries(meal, profileId).length;
  }

  function repeatYesterday(meal) {
    var list = yesterdayEntries(meal, S.state().active);
    if (!list.length) { toast('Вчера здесь было пусто'); return; }
    S.addEntries(meal, list.map(function (e) { return { foodId: e.foodId, grams: e.grams }; }));
    toast('Добавлено как вчера: ' + list.length + ' поз.');
    render();
  }

  function macroRow(name, cls, value, norm) {
    var p = C.percent(value, norm);
    return '<div><div class="macro-head"><b>' + name + '</b>' +
      '<span>' + num(Math.round(value)) + ' / ' + num(norm) + ' г</span></div>' +
      '<div class="macro-bar"><div class="macro-fill ' + cls + '" style="width:' + Math.min(p, 100) + '%"></div></div></div>';
  }

  function activeReminder() {
    var st = S.state();
    if (st.ui.snooze && st.ui.snooze.until > Date.now() && st.ui.snooze.meal) {
      var snoozed = st.ui.snooze.meal;
    } else {
      snoozed = null;
    }
    var day = S.getDay(null, st.active, false);
    var now = new Date();
    var mins = now.getHours() * 60 + now.getMinutes();
    var candidate = null;
    MEALS.forEach(function (m) {
      var t = timeToMin(st.times[m.id]);
      if (mins >= t && mins - t <= 180 && (day[m.id] || []).length === 0) {
        if (!candidate || t > timeToMin(st.times[candidate])) candidate = m.id;
      }
    });
    if (candidate && candidate === snoozed) return null;
    return candidate;
  }

  /* ---------- экран «Меню» ---------- */
  function currentWeek() {
    return S.state().ui.menuWeek || 'w1';
  }

  function renderMenu() {
    var st = S.state();
    var pid = st.active;
    var week = currentWeek();
    var data = MENU[week];
    var total = menuDayWithSalad(week, pid);

    var html = '<div class="segment" data-menu-seg>' +
      Object.keys(MENU).map(function (id) {
        return '<button type="button" class="' + (id === week ? 'active' : '') + '" data-menu-week="' + id + '">' +
          MENU[id].title + ' · ' + MENU[id].subtitle + '</button>';
      }).join('') + '</div>';

    var chosen = saladChoice();
    var chosenMacros = C.macrosOf(C.foodById(chosen.id, st.customFoods), chosen.g);
    html += '<div class="card salad-pick">' +
      '<div class="salad-pick-head"><b>Салат к меню</b>' +
      '<span class="tiny muted">' + gramsText(chosen.g) + ' · ' + num(kcal(chosenMacros.k)) + ' ккал</span></div>' +
      '<div class="chips">' + SALAD_CHOICES.map(function (s) {
        return '<button type="button" class="chip' + (s.id === chosen.id ? ' active' : '') + '" data-salad="' + s.id + '">' +
          esc(s.short) + '</button>';
      }).join('') + '</div>' +
      '<div class="tiny muted" style="margin-top:6px">Где в меню стоит капустный салат, добавится выбранный.</div>' +
      (chosen.id === 'iceberg_egg_cheese'
        ? '<div class="tiny muted" style="margin-top:4px">С сыром и йогуртом — молочный: Саше не подходит, у него останется капустный.</div>'
        : '') +
      '</div>';

    html += '<div class="menu-note"><span>Порции · ' + esc(st.profiles[pid].name) + '</span>' +
      '<b>≈ ' + num(kcal(total.k)) + ' ккал за день</b></div>';

    var norm = st.profiles[pid].norm.k;
    var diff = Math.round(total.k - norm);
    if (Math.abs(diff) > norm * 0.1) {
      html += '<div class="menu-alert">' +
        (diff > 0
          ? 'По расчёту день выходит на <b>' + num(Math.abs(diff)) + ' ккал больше</b> нормы (' + num(norm) + '). Можно чуть уменьшить гарнир или порцию мяса.'
          : 'По расчёту день выходит на <b>' + num(Math.abs(diff)) + ' ккал меньше</b> нормы (' + num(norm) + '). Это нормально — остаток можно добрать фруктом или добавкой.') +
        '</div>';
    }

    var meals = data[pid] || {};
    MEALS.forEach(function (m) {
      var groups = meals[m.id] || [];
      if (!groups.length) return;
      var mealKcal = C.menuMealMacros(groups, st.customFoods);
      html += '<div class="card menu-meal">' +
        '<div class="menu-meal-head"><span class="meal-ico">' + m.icon + '</span>' +
        '<span class="meal-name">' + m.name + '</span>' +
        '<span class="meal-kcal">' + num(kcal(mealKcal.k)) + ' ккал</span></div>';

      groups.forEach(function (group, gi) {
        var shown = swapSalad(group, pid);
        var gk = C.menuGroupMacros(shown, st.customFoods);
        var items = shown.map(function (item) {
          var food = C.foodById(item.f, st.customFoods);
          return esc(food ? food.name : 'Продукт') + ' — ' + gramsText(item.g);
        }).join(', ');
        html += '<div class="menu-group">' +
          '<div class="menu-group-items">' + (gi > 0 ? '<span class="alt-word">или </span>' : '') + items + '</div>' +
          '<div class="menu-group-foot">' +
          '<span class="menu-group-kcal">' + num(kcal(gk.k)) + ' ккал</span>' +
          '<span class="spacer"></span>' +
          '<button type="button" class="btn btn-sm btn-primary" data-add-group="' + m.id + ':' + gi + '">Добавить</button>' +
          '</div></div>';
      });

      html += '</div>';
    });

    html += '<button type="button" class="btn btn-block btn-ghost" data-add-day="' + week + '">Добавить весь день целиком</button>';
    html += '<p class="tiny muted" style="margin:10px 6px 0">Калории посчитаны по составу блюд и могут отличаться от реальных на 10–15%. Своё блюдо можно добавить на экране «Сегодня» → «Добавить».</p>';

    $('#screen-menu').innerHTML = html;
  }

  /* ---------- экран «Готовка» ---------- */
  function cookModel(week) {
    var st = S.state();
    var per = { ks: {}, sa: {} };
    var inFirst = {};
    var inAny = {};
    var mealsOf = {};

    ['ks', 'sa'].forEach(function (pid) {
      var data = (MENU[week] || {})[pid] || {};
      MEALS.forEach(function (m) {
        var groups = data[m.id] || [];
        var best = {};
        groups.forEach(function (group, gi) {
          group.forEach(function (raw) {
            var item = swapSalad([raw], pid)[0];
            inAny[item.f] = true;
            if (gi === 0) inFirst[item.f] = true;
            best[item.f] = Math.max(best[item.f] || 0, item.g);
            if (!mealsOf[item.f]) mealsOf[item.f] = [];
            if (mealsOf[item.f].indexOf(m.id) === -1) mealsOf[item.f].push(m.id);
          });
        });
        Object.keys(best).forEach(function (id) {
          per[pid][id] = (per[pid][id] || 0) + best[id];
        });
      });
    });

    var mealOrder = {};
    MEALS.forEach(function (m, i) { mealOrder[m.id] = i; });
    var lastOrder = MEALS.length;

    return Object.keys(inAny).map(function (id) {
      var food = C.foodById(id, st.customFoods) || { id: id, name: id };
      var rec = RECIPES[id];
      var ks = per.ks[id] || 0;
      var sa = per.sa[id] || 0;
      var meals = mealsOf[id] || [];
      return {
        id: id,
        name: food.name,
        ks: ks,
        sa: sa,
        total: ks + sa,
        kind: ks && sa ? 'common' : ks ? 'ks' : 'sa',
        variant: !inFirst[id],
        simple: !rec || !!rec.simple,
        unit: (rec && rec.unit) || 'г',
        order: meals.length ? Math.min.apply(null, meals.map(function (m) { return mealOrder[m]; })) : lastOrder
      };
    }).sort(function (a, b) {
      if (a.order !== b.order) return a.order - b.order;
      if (a.simple !== b.simple) return a.simple ? 1 : -1;
      return a.name.localeCompare(b.name, 'ru');
    });
  }

  function fmtCookAmount(value, unit) {
    var v = Number(value) || 0;
    if (unit === 'мл') {
      var ml = v >= 100 ? Math.round(v / 50) * 50 : Math.round(v / 10) * 10;
      return num(Math.max(10, ml)) + ' мл';
    }
    var g = v >= 100 ? Math.round(v / 10) * 10 : v >= 20 ? Math.round(v / 5) * 5 : Math.round(v);
    return num(Math.max(1, g)) + ' г';
  }

  function pluralWord(n, forms) {
    var x = Math.abs(Number(n) || 0);
    var whole = Math.floor(x);
    if (x - whole > 0.001) return forms[1];
    var mod100 = whole % 100;
    var mod10 = whole % 10;
    if (mod100 >= 11 && mod100 <= 14) return forms[2];
    if (mod10 === 1) return forms[0];
    if (mod10 >= 2 && mod10 <= 4) return forms[1];
    return forms[2];
  }

  function pieceWord(obj, n) {
    var base = obj.pname || 'шт';
    var forms = obj.pforms || [base, base, base];
    return pluralWord(n, forms);
  }

  function cookIngLine(ing, totalGrams) {
    if (ing.taste) return { name: ing.n, qty: 'по вкусу' };
    var amount = ing.g * totalGrams / 100;
    var unit = ing.unit || 'г';
    var main = '';

    if (ing.piece && amount / ing.piece >= 0.35) {
      var pcs = amount / ing.piece;
      pcs = pcs >= 2 ? Math.round(pcs) : Math.round(pcs * 2) / 2;
      if (pcs < 0.5) pcs = 0.5;
      main = num(pcs) + ' ' + pieceWord(ing, pcs);
    } else if (ing.spoon && amount / ing.spoon >= 0.4) {
      var sp = amount / ing.spoon;
      sp = sp >= 2 ? Math.round(sp) : Math.round(sp * 2) / 2;
      if (sp < 0.5) sp = 0.5;
      main = num(sp) + ' ' + (ing.sname || 'ст. л.');
    }

    if (!main) return { name: ing.n, qty: fmtCookAmount(amount, unit) };
    return { name: ing.n, qty: main + ' <small>(' + fmtCookAmount(amount, unit) + ')</small>' };
  }

  function cookCheckbox(id, week) {
    var done = S.isCooked(week + ':' + id);
    return '<label class="cook-check"><input type="checkbox" data-cook-toggle="' + attr(id) + '"' +
      (done ? ' checked' : '') + '><span>готово</span></label>';
  }

  function cookCard(d, st, week, days) {
    var rec = RECIPES[d.id] || {};
    var unit = d.unit;
    var total = d.total * days;
    var done = S.isCooked(week + ':' + d.id);

    var portions = [];
    if (d.ks) portions.push(esc(st.profiles.ks.name) + ' ' + num(d.ks) + ' ' + unit);
    if (d.sa) portions.push(esc(st.profiles.sa.name) + ' ' + num(d.sa) + ' ' + unit);

    var html = '<div class="card cook-card' + (done ? ' done' : '') + '">' +
      '<div class="cook-card-head">' +
      '<div class="cook-card-title">' + esc(d.name) +
      (d.variant ? ' <span class="badge badge-soft">вариант</span>' : '') +
      (d.option ? ' <span class="badge badge-soft">на выбор</span>' : '') + '</div>' +
      cookCheckbox(d.id, week) +
      '</div>' +
      '<div class="cook-portions">' + portions.join(' + ') +
      (days > 1 ? ' · за ' + days + ' дня' : '') +
      ' → <b>' + num(total) + ' ' + unit + '</b></div>';

    if (rec.ing) {
      html += '<ul class="cook-ing">' + rec.ing.map(function (ing) {
        var line = cookIngLine(ing, total);
        return '<li><span>' + esc(line.name) + '</span><b>' + line.qty + '</b></li>';
      }).join('') + '</ul>';
    }

    if (rec.piece && total / rec.piece >= 1.4) {
      var pieces = Math.round(total / rec.piece);
      html += '<div class="cook-piece">≈ ' + pieces + ' ' +
        pieceWord(rec, pieces) + ' по ' + num(rec.piece) + ' г</div>';
    }
    if (rec.note) html += '<div class="cook-note">' + esc(rec.note) + '</div>';

    return html + '</div>';
  }

  function cookSimpleRow(d, days) {
    var rec = RECIPES[d.id] || {};
    var total = d.total * days;
    var extra = '';
    if (rec.piece && total / rec.piece >= 1) {
      var pieces = Math.round(total / rec.piece);
      extra = ' · ' + pieces + ' ' + pieceWord(rec, pieces);
    }
    return '<div class="cook-simple-row"><span>' + esc(d.name) + '</span><b>' +
      num(Math.round(total)) + ' ' + d.unit + extra + '</b></div>';
  }

  function renderCooking() {
    var box = $('#screen-cook');
    if (!box) return;

    var st = S.state();
    var week = currentWeek();
    var filter = st.ui.cookFilter || 'all';
    var days = Number(st.ui.cookDays) || 1;
    var list = cookModel(week);
    var plan = COOK_PLAN[week] || [];

    var html = '<div class="segment">' +
      Object.keys(MENU).map(function (id) {
        return '<button type="button" class="' + (id === week ? 'active' : '') + '" data-cook-week="' + id + '">' +
          MENU[id].title + '</button>';
      }).join('') + '</div>';

    html += '<div class="chips cook-filters">' +
      '<button type="button" class="chip' + (filter === 'all' ? ' active' : '') + '" data-cook-filter="all">Все</button>' +
      '<button type="button" class="chip' + (filter === 'common' ? ' active' : '') + '" data-cook-filter="common">Общие</button>' +
      '<button type="button" class="chip' + (filter === 'ks' ? ' active' : '') + '" data-cook-filter="ks">' + esc(st.profiles.ks.name) + '</button>' +
      '<button type="button" class="chip' + (filter === 'sa' ? ' active' : '') + '" data-cook-filter="sa">' + esc(st.profiles.sa.name) + '</button>' +
      '</div>';

    if (plan.length) {
      html += '<details class="card cook-plan">' +
        '<summary>План готовки на неделю · 2 захода по ~1,5 часа</summary>' +
        plan.map(function (s) {
          return '<div class="cook-session">' +
            '<div class="cook-session-head"><b>' + esc(s.when) + '</b><span>' + esc(s.span) + '</span></div>' +
            '<ul>' + s.items.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
            '</div>';
        }).join('') +
        '</details>';
    }

    html += '<div class="cook-toolbar">' +
      '<div class="cook-title">Блюда</div>' +
      '<span class="spacer"></span>' +
      '<div class="segment segment-mini">' +
      '<button type="button" class="' + (days === 1 ? 'active' : '') + '" data-cook-days="1">на 1 день</button>' +
      '<button type="button" class="' + (days === 3 ? 'active' : '') + '" data-cook-days="3">на 3 дня</button>' +
      '</div></div>';

    var groups = [
      { id: 'common', title: 'Общие блюда', sub: 'готовим сразу на двоих' },
      { id: 'ks', title: 'Только ' + st.profiles.ks.name, sub: 'отдельно' },
      { id: 'sa', title: 'Только ' + st.profiles.sa.name, sub: 'отдельно' }
    ];

    var shown = 0;
    groups.forEach(function (g) {
      if (filter !== 'all' && filter !== g.id) return;
      var items = list.filter(function (d) { return d.kind === g.id; });
      if (!items.length) return;
      shown += items.length;

      html += '<div class="cook-group-head"><b>' + esc(g.title) + '</b><span>' + esc(g.sub) + '</span></div>';

      items.filter(function (d) { return !d.simple; }).forEach(function (d) {
        html += cookCard(d, st, week, days);
      });

      var simple = items.filter(function (d) { return d.simple; });
      if (simple.length) {
        html += '<div class="card cook-simple">' +
          '<div class="cook-simple-title">Без готовки</div>' +
          simple.map(function (d) { return cookSimpleRow(d, days); }).join('') +
          '</div>';
      }
    });

    var present = {};
    list.forEach(function (d) { present[d.id] = true; });

    var visibleOptions = SALAD_CHOICES.filter(function (s) {
      if (present[s.id]) return false;
      var both = s.id !== 'iceberg_egg_cheese';
      if (filter === 'sa' && !both) return false;
      if (filter === 'common' && !both) return false;
      return true;
    }).map(function (s) {
      var food = C.foodById(s.id, st.customFoods) || { id: s.id, name: s.id };
      var both = s.id !== 'iceberg_egg_cheese';
      return {
        id: s.id,
        name: food.name,
        ks: s.g,
        sa: both ? s.g : 0,
        total: both ? s.g * 2 : s.g,
        kind: both ? 'common' : 'ks',
        unit: 'г',
        simple: false,
        variant: false,
        option: true
      };
    });

    if (visibleOptions.length) {
      html += '<div class="cook-group-head"><b>Салаты на выбор</b><span>если захочешь другой</span></div>';
      visibleOptions.forEach(function (d) {
        html += cookCard(d, st, week, days);
      });
      html += '<p class="tiny muted" style="margin:4px 6px 0">Какой салат стоит в меню, переключается на экране «Меню» → «Салат к меню».</p>';
    }

    if (!shown && !visibleOptions.length) {
      html += '<div class="empty" style="padding:20px 10px">Здесь пока пусто. Переключи неделю или фильтр.</div>';
    }

    if (shown || visibleOptions.length) {
      html += '<button type="button" class="btn btn-block btn-ghost" data-cook-clear="1">Снять все галочки</button>';
      html += '<p class="tiny muted" style="margin:12px 6px 0">Количества — ориентир по-домашнему, на ' +
        (days === 1 ? 'один день' : 'три дня') + '. Соль и специи — по вкусу.</p>';
    }

    box.innerHTML = html;
  }

  /* ---------- экран «Купить» ---------- */
  function renderShop() {
    var st = S.state();
    var week = st.ui.shopWeek || 'w1';
    var list = st.shop[week] || [];
    var done = list.filter(function (i) { return i.done; }).length;
    var from = list.reduce(function (a, i) { return a + (Number(i.from) || 0); }, 0);
    var to = list.reduce(function (a, i) { return a + (Number(i.to) || 0); }, 0);
    var doneFrom = list.filter(function (i) { return i.done; }).reduce(function (a, i) { return a + (Number(i.from) || 0); }, 0);
    var doneTo = list.filter(function (i) { return i.done; }).reduce(function (a, i) { return a + (Number(i.to) || 0); }, 0);

    var html = '<div class="segment">' +
      '<button type="button" class="' + (week === 'w1' ? 'active' : '') + '" data-shop-week="w1">Неделя 1</button>' +
      '<button type="button" class="' + (week === 'w2' ? 'active' : '') + '" data-shop-week="w2">Неделя 2</button>' +
      '</div>';

    html += '<div class="card">' +
      '<div class="shop-head"><div><b>Закупка</b> <span class="muted tiny">· ' + list.length + ' поз.</span></div>' +
      '<div class="shop-progress">куплено <b>' + done + '</b> из ' + list.length + '</div></div>';

    if (!list.length) {
      html += '<div class="empty" style="padding:14px 0">Список пуст. Добавь продукты кнопкой ниже.</div>';
    } else {
      html += list.map(function (item) {
        var price = '';
        if (item.from || item.to) {
          price = (item.from && item.to && item.from !== item.to)
            ? num(item.from) + '–' + num(item.to) + ' ₽'
            : num(item.from || item.to) + ' ₽';
        }
        return '<div class="shop-item' + (item.done ? ' done' : '') + '">' +
          '<button type="button" class="shop-check" data-shop-toggle="' + item.id + '" aria-label="Куплено">' + (item.done ? '✓' : '') + '</button>' +
          '<div class="shop-info">' +
          '<div class="shop-name">' + esc(item.name) + '</div>' +
          '<div class="shop-meta">' + esc(item.qty) + '</div>' +
          (item.note ? '<div class="shop-note">' + esc(item.note) + '</div>' : '') +
          '</div>' +
          '<div class="shop-price">' + price + '</div>' +
          '<button type="button" class="shop-del" data-shop-del="' + item.id + '" aria-label="Удалить">✕</button>' +
          '</div>';
      }).join('');
    }

    if (list.length) {
      html += '<div class="shop-total"><span>Итого примерно' +
        (done ? '<br><span class="tiny muted">отмечено: ' + num(doneFrom) + '–' + num(doneTo) + ' ₽</span>' : '') +
        '</span><b>' + num(from) + '–' + num(to) + ' ₽</b></div>';
    }

    html += '<div class="btn-row" style="margin-top:12px">' +
      '<button type="button" class="btn btn-sm btn-primary" data-shop-add="1">+ Продукт</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-shop-clear-done="1">Убрать отмеченное</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-shop-uncheck="1">Снять галочки</button>' +
      '</div></div>';

    html += '<p class="tiny muted" style="margin:12px 6px 0">Цены — ориентир из файла (Лента / Магнит, Самара). ' +
      '<button type="button" class="link-btn" data-shop-restore="' + week + '">Вернуть список из файла</button></p>';

    $('#screen-shop').innerHTML = html;
  }

  /* ---------- экран «Вес» ---------- */
  function renderWeight() {
    var st = S.state();
    var pid = st.active;
    var prof = st.profiles[pid];
    var list = S.weightList(pid).slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var last = list[list.length - 1] || null;
    var start = prof.start;
    var goal = prof.goal;
    var current = last ? last.kg : (start || 0);
    var delta = start ? current - start : 0;
    var left = goal ? current - goal : 0;

    var sub;
    if (!current) {
      sub = 'Пока нет данных · задай цель в настройках ⚙';
    } else {
      sub = (delta === 0 ? 'Это начальный вес' :
        '<span class="weight-delta ' + (delta < 0 ? 'down' : 'up') + '">' + (delta < 0 ? '−' : '+') + String(Math.abs(Math.round(delta * 10) / 10)).replace('.', ',') + ' кг</span> с начала') +
        (goal ? ' · цель ' + String(goal).replace('.', ',') + ' кг' : '');
    }

    var html = '<div class="card weight-hero">' +
      '<div class="weight-num">' + (current ? String(current).replace('.', ',') : '—') + '<span>кг</span></div>' +
      '<div class="weight-sub">' + sub + '</div>' +
      (last ? '' : '<div class="tiny muted" style="margin-top:8px">Запиши первый вес — он станет точкой отсчёта.</div>') +
      '<form class="wform" id="weightForm">' +
      '<input id="weightInput" inputmode="decimal" placeholder="Вес, кг" value="' + (last ? String(last.kg).replace('.', ',') : '') + '">' +
      '<button type="submit" class="btn btn-primary">Записать</button>' +
      '</form></div>';

    html += '<div class="card">' +
      '<div class="row"><b>График</b><span class="spacer"></span><span class="tiny muted">' +
      (last ? 'последняя запись ' + shortDate(last.date) : 'нет данных') + '</span></div>' +
      chartSVG(list) +
      '</div>';

    if (!goal) {
      html += '<div class="card"><b>Цель не задана</b><div class="tiny muted" style="margin-top:4px">' +
        'Впиши желаемый вес в настройках ⚙ — покажу, сколько осталось.</div></div>';
    } else if (left > 0) {
      var passed = start - current;
      var need = start - goal;
      var pct = need > 0 ? Math.max(0, Math.min(100, Math.round(passed / need * 100))) : 0;
      html += '<div class="card"><div class="row" style="justify-content:space-between"><span class="tiny muted">До цели</span><b>' +
        String(Math.round(left * 10) / 10).replace('.', ',') + ' кг</b></div>' +
        '<div class="progress" style="margin:10px 0 4px"><div class="progress-bar" style="width:' + pct + '%"></div></div>' +
        '<div class="tiny muted">Пройдено ' + pct + '% пути</div></div>';
    } else {
      html += '<div class="card"><b>Цель достигнута 🎉</b><div class="tiny muted" style="margin-top:4px">Можно поставить новую в настройках.</div></div>';
    }

    if (list.length) {
      html += '<div class="card"><div class="section-title" style="margin-top:0">Записи</div><div class="wlist">' +
        list.slice().reverse().slice(0, 12).map(function (item, i, arr) {
          var prev = list[list.length - 2 - i] || null;
          var diff = prev ? item.kg - prev.kg : 0;
          return '<div class="wrow"><div class="wrow-date">' + shortDate(item.date) + '</div>' +
            '<div class="wrow-kg">' + String(item.kg).replace('.', ',') + ' кг</div>' +
            '<div class="wrow-diff ' + (diff < 0 ? 'down' : diff > 0 ? 'up' : '') + '">' +
            (diff ? (diff < 0 ? '−' : '+') + String(Math.abs(Math.round(diff * 10) / 10)).replace('.', ',') : '') + '</div>' +
            '<button type="button" class="shop-del" data-weight-del="' + item.id + '" aria-label="Удалить">✕</button></div>';
        }).join('') + '</div></div>';
    }

    $('#screen-weight').innerHTML = html;

    var form = $('#weightForm');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var value = $('#weightInput').value;
        if (S.addWeight(value)) {
          toast('Вес записан');
          renderWeight();
          renderStats();
        } else {
          toast('Введи вес числом, например 52,4');
        }
      });
    }
  }

  function chartSVG(list) {
    var points = list.slice(-30);
    if (!points.length) return '<div class="chart-empty">Пока нет записей веса</div>';

    var W = 320, H = 150, P = 26;
    var vals = points.map(function (p) { return Number(p.kg); });
    var min = Math.min.apply(null, vals);
    var max = Math.max.apply(null, vals);
    if (min === max) { min -= 1; max += 1; }
    var pad = (max - min) * 0.18;
    min -= pad;
    max += pad;

    function x(i) {
      if (points.length === 1) return P + (W - 2 * P) / 2;
      return P + i * (W - 2 * P) / (points.length - 1);
    }
    function y(v) { return H - P - (v - min) / (max - min) * (H - 2 * P); }

    var line = points.map(function (p, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.kg).toFixed(1); }).join(' ');
    var area = line + ' L' + x(points.length - 1).toFixed(1) + ' ' + (H - P) + ' L' + x(0).toFixed(1) + ' ' + (H - P) + ' Z';

    var grid = [0, 0.5, 1].map(function (t) {
      var gy = P + t * (H - 2 * P);
      return '<line class="grid" x1="' + P + '" y1="' + gy + '" x2="' + (W - P) + '" y2="' + gy + '"/>';
    }).join('');

    var dots = points.map(function (p, i) {
      return '<circle class="dot" cx="' + x(i).toFixed(1) + '" cy="' + y(p.kg).toFixed(1) + '" r="' + (i === points.length - 1 ? 3.6 : 2.4) + '"/>';
    }).join('');

    var topLabel = (Math.round(max * 10) / 10).toFixed(1).replace('.', ',');
    var botLabel = (Math.round(min * 10) / 10).toFixed(1).replace('.', ',');

    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="График веса">' +
      grid +
      '<text class="lbl" x="2" y="' + (P + 4) + '">' + topLabel + '</text>' +
      '<text class="lbl" x="2" y="' + (H - P + 4) + '">' + botLabel + '</text>' +
      '<path class="area" d="' + area + '"/>' +
      '<path class="line" d="' + line + '"/>' +
      dots +
      '<text class="lbl" x="' + P + '" y="' + (H - 6) + '">' + shortDate(points[0].date) + '</text>' +
      (points.length > 1 ? '<text class="lbl" x="' + (W - P) + '" y="' + (H - 6) + '" text-anchor="end">' + shortDate(points[points.length - 1].date) + '</text>' : '') +
      '</svg>';
  }

  /* ---------- экран «Итоги» ---------- */
  function renderStats() {
    var st = S.state();
    var pid = st.active;
    var prof = st.profiles[pid];
    var range = st.ui.statsRange || 'week';
    var days = range === 'week' ? 7 : 30;
    var keys = lastDays(days);

    var rows = keys.map(function (key) {
      var day = S.getDay(key, pid, false);
      var m = C.dayMacros(day, st.customFoods);
      return { key: key, k: m.k, has: m.k > 0 };
    });

    var withData = rows.filter(function (r) { return r.has; });
    var avg = withData.length ? withData.reduce(function (a, r) { return a + r.k; }, 0) / withData.length : 0;
    var inNorm = rows.filter(function (r) { return r.k >= prof.norm.k * 0.9 && r.k <= prof.norm.k * 1.1; }).length;
    var over = rows.filter(function (r) { return r.k > prof.norm.k * 1.1; }).length;
    var best = null;
    withData.forEach(function (r) {
      var d = Math.abs(r.k - prof.norm.k);
      if (!best || d < best.d) best = { key: r.key, k: r.k, d: d };
    });

    var html = '<div class="segment">' +
      '<button type="button" class="' + (range === 'week' ? 'active' : '') + '" data-stats-range="week">7 дней</button>' +
      '<button type="button" class="' + (range === 'month' ? 'active' : '') + '" data-stats-range="month">30 дней</button>' +
      '</div>';

    html += '<div class="card">' +
      '<div class="stats-grid">' +
      statBox(num(kcal(avg)), 'ккал в среднем', 'средний день') +
      statBox(inNorm + '<small> из ' + rows.filter(function (r) { return r.has; }).length + '</small>', 'дней в норме', '±10% от ' + num(prof.norm.k)) +
      statBox(over, 'дней с перебором', 'выше нормы') +
      statBox(best ? num(kcal(best.k)) : '—', 'лучший день', best ? shortDate(best.key) : 'пока нет') +
      '</div>' +
      '<div class="days-dots">' + rows.map(function (r) {
        var cls = 'empty';
        if (r.has) {
          if (r.k > prof.norm.k * 1.1) cls = 'over';
          else if (r.k < prof.norm.k * 0.9) cls = 'under';
          else cls = 'ok';
        }
        var d = S.parseKey(r.key);
        return '<div class="day-dot ' + cls + '" title="' + shortDate(r.key) + '">' + d.getDate() + '</div>';
      }).join('') + '</div>' +
      '<div class="tiny muted" style="margin-top:8px">Зелёный — в норме, красный — перебор, синий — недобор, серый — нет записей.</div>' +
      '</div>';

    html += '<div class="card">' +
      '<div class="section-title" style="margin-top:0">Скачать</div>' +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-sm btn-ghost" data-export-food="1">Таблица еды (CSV)</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-export-weight="1">Вес (CSV)</button>' +
      '</div><div class="tiny muted" style="margin-top:8px">Файл открывается в Excel. Данные остаются в телефоне.</div></div>';

    html += '<p class="tiny muted" style="margin:14px 6px 0">Данные хранятся только на этом телефоне и никуда не отправляются.</p>';

    $('#screen-stats').innerHTML = html;
  }

  function statBox(big, label, sub) {
    return '<div class="stat"><div class="stat-num">' + big + '</div>' +
      '<div class="stat-label">' + label + '</div>' +
      '<div class="tiny muted" style="margin-top:2px">' + sub + '</div></div>';
  }

  function lastDays(n) {
    var out = [];
    var now = new Date();
    for (var i = n - 1; i >= 0; i--) {
      out.push(S.dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)));
    }
    return out;
  }

  /* ---------- лист ---------- */
  function openSheet(title) {
    $('#sheetTitle').textContent = title || '';
    $('#sheet').classList.add('open');
    $('#sheet').setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    document.body.classList.add('sheet-open');
    $('#sheetFoot').hidden = true;
    $('#sheetFoot').innerHTML = '';
  }

  function closeSheet() {
    var added = 0;
    if (addState.cart && addState.cart.length) {
      added = cartCommit();
    }
    addState.cart = [];
    $('#sheet').classList.remove('open');
    $('#sheet').setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    document.body.classList.remove('sheet-open');
    $('#sheetBack').hidden = true;
    $('#sheetFoot').hidden = true;
    $('#sheetFoot').innerHTML = '';
    if (added) {
      toast('Добавлено: ' + added + ' поз. в ' + mealName(addState.meal).toLowerCase());
      render();
    }
  }

  function openAdd(meal) {
    addState = { meal: meal || defaultMeal(), mode: 'list', query: '', cat: 'all', foodId: null, grams: 100, cart: [] };
    openSheet('Добавить в ' + mealName(addState.meal).toLowerCase());
    $('#sheetBack').hidden = true;
    renderAddSheet();
  }

  function renderAddSheet() {
    if (addState.mode === 'picker') { renderPicker(); return; }
    if (addState.mode === 'custom') { renderCustomFood(); return; }

    $('#sheetTitle').textContent = 'Добавить в ' + mealName(addState.meal).toLowerCase();
    $('#sheetBack').hidden = true;

    $('#sheetBody').innerHTML =
      '<div class="chips" id="mealChips">' + MEALS.map(function (m) {
        return '<button type="button" class="chip' + (m.id === addState.meal ? ' active' : '') + '" data-sheet-meal="' + m.id + '">' + m.icon + ' ' + m.name + '</button>';
      }).join('') + '</div>' +
      '<div class="search"><span>🔍</span><input id="foodSearch" placeholder="Найти продукт: творог, борщ…" value="' + attr(addState.query) + '" autocomplete="off"></div>' +
      '<div class="chips" id="catChips">' +
      '<button type="button" class="chip' + (addState.cat === 'all' ? ' active' : '') + '" data-cat="all">Все</button>' +
      window.FOOD_CATEGORIES.map(function (c) {
        return '<button type="button" class="chip' + (addState.cat === c.id ? ' active' : '') + '" data-cat="' + c.id + '">' + c.name + '</button>';
      }).join('') + '</div>' +
      '<div id="foodList"></div>' +
      '<button type="button" class="btn btn-block btn-ghost" id="btnCustomFood" style="margin-top:10px">+ Своё блюдо</button>';

    $('#foodSearch').addEventListener('input', function (e) {
      addState.query = e.target.value;
      renderFoodList();
    });
    $('#btnCustomFood').addEventListener('click', function () {
      addState.mode = 'custom';
      renderAddSheet();
    });
    renderFoodList();
  }

  function allFoods() {
    return window.FOODS.concat(S.state().customFoods || []);
  }

  /* --- набор продуктов: можно добавить сразу несколько --- */
  function cartItem(foodId) {
    for (var i = 0; i < addState.cart.length; i++) {
      if (addState.cart[i].foodId === foodId) return addState.cart[i];
    }
    return null;
  }

  function cartSet(foodId, grams) {
    var item = cartItem(foodId);
    if (item) item.grams = grams;
    else addState.cart.push({ foodId: foodId, grams: grams });
    renderCart();
  }

  function cartRemove(foodId) {
    addState.cart = addState.cart.filter(function (i) { return i.foodId !== foodId; });
    renderCart();
  }

  function cartTotals() {
    var st = S.state();
    return addState.cart.reduce(function (acc, item) {
      var f = C.foodById(item.foodId, st.customFoods);
      if (!f) return acc;
      var m = C.macrosOf(f, item.grams);
      acc.k += m.k; acc.p += m.p; acc.f += m.f; acc.u += m.u;
      return acc;
    }, { k: 0, p: 0, f: 0, u: 0 });
  }

  function cartCommit() {
    if (!addState.cart.length) return 0;
    var list = addState.cart.map(function (i) { return { foodId: i.foodId, grams: i.grams }; });
    S.addEntries(addState.meal, list);
    var n = list.length;
    addState.cart = [];
    return n;
  }

  function renderCart() {
    var foot = $('#sheetFoot');
    if (!foot) return;

    if (addState.mode !== 'list' || !addState.cart.length) {
      foot.hidden = true;
      foot.innerHTML = '';
      return;
    }

    var t = cartTotals();
    foot.hidden = false;
    foot.innerHTML =
      '<div class="cart-sum">' +
      '<div><b>' + addState.cart.length + ' поз.</b><span> · ' + num(kcal(t.k)) + ' ккал</span></div>' +
      '<div class="cart-macros">Б ' + ruNum(t.p) + ' · Ж ' + ruNum(t.f) + ' · У ' + ruNum(t.u) + '</div>' +
      '</div>' +
      '<button type="button" class="btn btn-primary" id="btnCartCommit">Добавить всё</button>';

    $('#btnCartCommit').addEventListener('click', function () {
      closeSheet();
    });
  }

  function foodRow(f) {
    var inCart = cartItem(f.id);
    return '<button type="button" class="food' + (inCart ? ' in-cart' : '') + '" data-food="' + attr(f.id) + '">' +
      '<span class="food-name">' + (inCart ? '<span class="food-check">✓</span> ' : '') + esc(f.name) + (f.custom ? ' <span class="badge">своё</span>' : '') +
      (inCart ? ' <small>' + gramsText(inCart.grams) + ' в наборе</small>' : '') +
      '</span>' +
      '<span class="food-k">' + num(f.k) + ' <small>ккал / 100 г</small></span>' +
      '</button>';
  }

  function frequentFoods(limit) {
    var st = S.state();
    var counts = {};
    Object.keys(st.days).forEach(function (key) {
      var day = st.days[key] && st.days[key][st.active];
      if (!day) return;
      MEALS.forEach(function (m) {
        (day[m.id] || []).forEach(function (entry) {
          counts[entry.foodId] = (counts[entry.foodId] || 0) + 1;
        });
      });
    });
    return Object.keys(counts)
      .sort(function (a, b) { return counts[b] - counts[a]; })
      .slice(0, limit || 6)
      .map(function (id) { return C.foodById(id, st.customFoods); })
      .filter(Boolean);
  }

  function renderFoodList() {
    var box = $('#foodList');
    if (!box) return;
    var q = addState.query.trim().toLowerCase();
    var list = allFoods().filter(function (f) {
      if (addState.cat !== 'all' && f.cat !== addState.cat) return false;
      if (q && f.name.toLowerCase().indexOf(q) === -1) return false;
      return true;
    }).sort(function (a, b) { return a.name.localeCompare(b.name, 'ru'); });

    var html = '';

    if (!q && addState.cat === 'all') {
      var frequent = frequentFoods(6);
      if (frequent.length) {
        html += '<div class="section-title" style="margin-top:4px">Мои частые</div>' +
          frequent.map(foodRow).join('');
      }
    }

    if (!list.length) {
      html += '<div class="empty">Ничего не нашлось. Можно добавить своё блюдо кнопкой ниже.</div>';
    } else {
      html += (html ? '<div class="section-title">Все продукты</div>' : '') + list.map(foodRow).join('');
    }

    box.innerHTML = html;
    renderCart();
  }

  function renderPicker() {
    var st = S.state();
    var food = C.foodById(addState.foodId, st.customFoods);
    if (!food) { renderAddSheet(); return; }

    var grams = Number(addState.grams) || (food.portions && food.portions[0] ? food.portions[0].g : 100);
    addState.grams = grams;
    var inCart = cartItem(food.id);

    $('#sheetTitle').textContent = 'Порция';
    $('#sheetBack').hidden = false;

    $('#sheetBody').innerHTML =
      '<div class="picker-name">' + esc(food.name) + '</div>' +
      '<div class="picker-sub">' + num(food.k) + ' ккал · Б ' + ruNum(food.p) + ' · Ж ' + ruNum(food.f) + ' · У ' + ruNum(food.u) + ' на 100 г</div>' +
      '<div class="grams-row">' +
      '<div class="stepper"><button type="button" data-step="-10">−</button>' +
      '<input id="gramsInput" inputmode="decimal" value="' + grams + '">' +
      '<button type="button" data-step="10">+</button></div>' +
      '<span class="grams-unit">грамм</span></div>' +
      '<div class="portion-chips">' + (food.portions || []).map(function (p) {
        return '<button type="button" class="chip' + (Number(p.g) === Number(grams) ? ' active' : '') + '" data-portion="' + p.g + '">' + esc(p.label) + '</button>';
      }).join('') + '</div>' +
      '<div class="preview-kcal"><div><span>будет добавлено</span><br><b id="prevKcal">' + num(Math.round(food.k * grams / 100)) + '</b> ккал</div>' +
      '<div class="preview-macros" id="prevMacros">' + macroText(food, grams) + '</div></div>' +
      '<button type="button" class="btn btn-primary btn-block" id="btnAddFood">' + (inCart ? 'Обновить порцию' : 'Добавить в набор') + '</button>' +
      '<p class="tiny muted" style="text-align:center;margin:8px 0 0">Можно выбрать ещё несколько — всё попадёт в дневник, когда нажмёшь «Добавить всё» или закроешь окно.</p>' +
      (inCart ? '<button type="button" class="btn btn-block btn-ghost" id="btnCartRemove" style="margin-top:8px">Убрать из набора</button>' : '') +
      '<button type="button" class="btn btn-block btn-ghost" id="btnShopAddFood" style="margin-top:8px">+ В список покупок</button>';

    var input = $('#gramsInput');
    input.addEventListener('input', function () {
      addState.grams = Number(String(input.value).replace(',', '.')) || 0;
      updatePreview(food);
      $$('.portion-chips .chip').forEach(function (c) {
        c.classList.toggle('active', Number(c.dataset.portion) === Number(addState.grams));
      });
    });

    $('#btnAddFood').addEventListener('click', function () {
      var g = Number(String(input.value).replace(',', '.')) || 0;
      if (g <= 0) { toast('Укажи вес порции'); return; }
      cartSet(food.id, g);
      addState.mode = 'list';
      renderAddSheet();
      toast('В наборе: ' + food.name);
    });

    if ($('#btnCartRemove')) {
      $('#btnCartRemove').addEventListener('click', function () {
        cartRemove(food.id);
        addState.mode = 'list';
        renderAddSheet();
        toast('Убрано из набора');
      });
    }

    $('#btnShopAddFood').addEventListener('click', function () {
      S.addShopItem(food.name);
      toast('«' + food.name + '» — в списке покупок');
    });
  }

  function macroText(food, grams) {
    var m = C.macrosOf(food, grams);
    return 'Б ' + ruNum(m.p) + ' · Ж ' + ruNum(m.f) + ' · У ' + ruNum(m.u);
  }

  function ruNum(v) {
    var n = Math.round((Number(v) || 0) * 10) / 10;
    return String(n).replace('.', ',');
  }

  function updatePreview(food) {
    var g = Number(addState.grams) || 0;
    var pk = $('#prevKcal');
    var pm = $('#prevMacros');
    if (pk) pk.textContent = num(Math.round(food.k * g / 100));
    if (pm) pm.textContent = macroText(food, g);
  }

  function renderCustomFood() {
    $('#sheetTitle').textContent = 'Своё блюдо';
    $('#sheetBack').hidden = false;
    $('#sheetBody').innerHTML =
      '<div class="field"><label>Название</label><input id="cfName" placeholder="Например: мамин пирог" autocomplete="off"></div>' +
      '<div class="field-row">' +
      '<div class="field"><label>Порция, г</label><input id="cfGrams" inputmode="decimal" value="100"></div>' +
      '<div class="field"><label>Ккал в порции</label><input id="cfK" inputmode="decimal" placeholder="0"></div>' +
      '</div>' +
      '<div class="field-row-4">' +
      '<div class="field"><label>Белки</label><input id="cfP" inputmode="decimal" placeholder="0"></div>' +
      '<div class="field"><label>Жиры</label><input id="cfF" inputmode="decimal" placeholder="0"></div>' +
      '<div class="field"><label>Углеводы</label><input id="cfU" inputmode="decimal" placeholder="0"></div>' +
      '</div>' +
      '<p class="tiny muted">БЖУ можно не заполнять — тогда будут нули. Калории потом можно поправить, создав блюдо заново.</p>' +
      '<button type="button" class="btn btn-primary btn-block" id="cfSave">Сохранить и добавить</button>';

    $('#cfSave').addEventListener('click', function () {
      var name = $('#cfName').value.trim();
      var g = Number(String($('#cfGrams').value).replace(',', '.')) || 100;
      if (!name) { toast('Напиши название блюда'); return; }
      var k = Number(String($('#cfK').value).replace(',', '.')) || 0;
      var p = Number(String($('#cfP').value).replace(',', '.')) || 0;
      var f = Number(String($('#cfF').value).replace(',', '.')) || 0;
      var u = Number(String($('#cfU').value).replace(',', '.')) || 0;
      var food = S.addCustomFood({
        name: name,
        k: k * 100 / g,
        p: p * 100 / g,
        f: f * 100 / g,
        u: u * 100 / g
      });
      if (!food) { toast('Не получилось сохранить'); return; }
      S.addFood(addState.meal, food.id, g);
      toast('Добавлено: ' + food.name);
      closeSheet();
      render();
    });
  }

  /* ---------- настройки ---------- */
  function openSettings() {
    var st = S.state();
    var pid = st.active;
    var p = st.profiles[pid];

    openSheet('Настройки');
    $('#sheetBack').hidden = true;

    $('#sheetBody').innerHTML =
      '<div class="segment" id="settingsProfiles">' +
      ['ks', 'sa'].map(function (id) {
        return '<button type="button" class="' + (id === pid ? 'active' : '') + '" data-settings-profile="' + id + '">' + st.profiles[id].emoji + ' ' + esc(st.profiles[id].name) + '</button>';
      }).join('') + '</div>' +

      '<div class="field-row">' +
      '<div class="field"><label>Имя</label><input id="s_name" value="' + attr(p.name) + '"></div>' +
      '<div class="field"><label>Рост, см</label><input id="s_height" inputmode="numeric" placeholder="см" value="' + attr(p.height || '') + '"></div>' +
      '</div>' +

      '<div class="field-row">' +
      '<div class="field"><label>Начальный вес, кг</label><input id="s_start" inputmode="decimal" placeholder="кг" value="' + attr(p.start ? String(p.start).replace('.', ',') : '') + '"></div>' +
      '<div class="field"><label>Цель, кг</label><input id="s_goal" inputmode="decimal" placeholder="кг" value="' + attr(p.goal ? String(p.goal).replace('.', ',') : '') + '"></div>' +
      '</div>' +

      '<div class="divider"></div>' +
      '<div class="field"><label>Норма калорий в день</label><input id="s_k" inputmode="numeric" value="' + attr(p.norm.k) + '"></div>' +
      '<div class="field-row-4">' +
      '<div class="field"><label>Белки, г</label><input id="s_p" inputmode="numeric" value="' + attr(p.norm.p) + '"></div>' +
      '<div class="field"><label>Жиры, г</label><input id="s_f" inputmode="numeric" value="' + attr(p.norm.f) + '"></div>' +
      '<div class="field"><label>Углеводы, г</label><input id="s_u" inputmode="numeric" value="' + attr(p.norm.u) + '"></div>' +
      '</div>' +

      '<div class="divider"></div>' +
      '<div class="field-row-4">' +
      timeField('breakfast', 'Завтрак', st.times.breakfast) +
      timeField('lunch', 'Обед', st.times.lunch) +
      timeField('snack', 'Перекус', st.times.snack) +
      timeField('dinner', 'Ужин', st.times.dinner) +
      '</div>' +

      '<div class="field"><label>Этот телефон</label>' +
      '<select id="s_device">' +
      ['ks', 'sa'].map(function (id) {
        return '<option value="' + id + '"' + (st.device === id ? ' selected' : '') + '>' + esc(st.profiles[id].name) + '</option>';
      }).join('') +
      '</select></div>' +

      '<button type="button" class="btn btn-primary btn-block" id="btnSaveSettings">Сохранить настройки</button>' +

      '<div class="divider"></div>' +
      '<div class="section-title" style="margin-top:0">Напоминания</div>' +
      '<p class="tiny muted">Приложение не может будить телефон, когда оно закрыто. Зато может один раз положить напоминания в календарь телефона — и он будет напоминать сам.</p>' +
      '<button type="button" class="btn btn-block btn-ghost" id="btnIcs">Добавить напоминания в календарь</button>' +

      '<div class="divider"></div>' +
      '<div class="section-title" style="margin-top:0">Данные</div>' +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-sm btn-ghost" id="btnBackup">Сохранить копию</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" id="btnRestore">Восстановить из файла</button>' +
      '</div>' +
      '<p class="tiny muted" style="margin-top:8px">Копия — файл на телефоне. Через неё можно перенести записи на другой телефон.</p>' +
      '<button type="button" class="btn btn-block btn-danger" id="btnReset" style="margin-top:14px">Удалить все данные</button>' +
      '<p class="tiny muted" style="margin-top:12px">Калории в приложении — расчётные. Это не медицинский совет: норму и рацион лучше обсудить с врачом или диетологом.</p>';

    bindSettings();
  }

  function timeField(id, label, value) {
    return '<div class="field"><label>' + label + '</label><input id="t_' + id + '" type="time" value="' + attr(value) + '"></div>';
  }

  function bindSettings() {
    var st = S.state();

    $$('[data-settings-profile]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.setActive(btn.dataset.settingsProfile);
        openSettings();
        render();
      });
    });

    $('#btnSaveSettings').addEventListener('click', function () {
      var pid = st.active;
      S.setProfile(pid, {
        name: $('#s_name').value,
        height: $('#s_height').value,
        start: $('#s_start').value,
        goal: $('#s_goal').value,
        norm: {
          k: $('#s_k').value,
          p: $('#s_p').value,
          f: $('#s_f').value,
          u: $('#s_u').value
        }
      });
      S.setTimes({
        breakfast: $('#t_breakfast').value || '08:00',
        lunch: $('#t_lunch').value || '13:00',
        snack: $('#t_snack').value || '16:00',
        dinner: $('#t_dinner').value || '19:00'
      });
      st.device = $('#s_device').value;
      st.active = st.device;
      S.save();
      toast('Настройки сохранены');
      closeSheet();
      render();
    });

    $('#btnIcs').addEventListener('click', function () {
      downloadIcs();
      toast('Файл с напоминаниями скачан');
    });

    $('#btnBackup').addEventListener('click', function () {
      var name = 'dnevnik-kaloriy-kopiya-' + S.todayKey() + '.json';
      download(name, S.exportJSON(), 'application/json;charset=utf-8');
      toast('Копия сохранена');
    });

    $('#btnRestore').addEventListener('click', function () {
      var input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,application/json';
      input.addEventListener('change', function () {
        var file = input.files && input.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          if (S.importJSON(String(reader.result))) {
            toast('Данные восстановлены');
            closeSheet();
            render();
          } else {
            toast('Это не файл копии');
          }
        };
        reader.readAsText(file);
      });
      input.click();
    });

    $('#btnReset').addEventListener('click', function () {
      if (!window.confirm('Удалить все записи, вес и настройки? Вернуть будет нельзя.')) return;
      S.resetAll();
      closeSheet();
      render();
      askDevice();
    });
  }

  /* ---------- напоминания в календарь ---------- */
  function icsDate(date, time) {
    var p = String(time || '00:00').split(':');
    var d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), Number(p[0]) || 0, Number(p[1]) || 0);
    function two(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + two(d.getMonth() + 1) + two(d.getDate()) + 'T' + two(d.getHours()) + two(d.getMinutes()) + '00';
  }

  function icsStamp() {
    var d = new Date();
    function two(n) { return (n < 10 ? '0' : '') + n; }
    return d.getUTCFullYear() + two(d.getUTCMonth() + 1) + two(d.getUTCDate()) + 'T' +
      two(d.getUTCHours()) + two(d.getUTCMinutes()) + two(d.getUTCSeconds()) + 'Z';
  }

  function downloadIcs() {
    var st = S.state();
    var now = new Date();
    var lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Dnevnik kaloriy//RU',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:Еда — дневник калорий'
    ];

    var order = MEALS.slice().sort(function (a, b) { return timeToMin(st.times[a.id]) - timeToMin(st.times[b.id]); });

    order.forEach(function (m, idx) {
      var time = st.times[m.id];
      var start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      var mins = now.getHours() * 60 + now.getMinutes();
      if (mins >= timeToMin(time)) start.setDate(start.getDate() + 1);

      lines.push(
        'BEGIN:VEVENT',
        'UID:dnevnik-' + idx + '-' + S.todayKey() + '@local',
        'DTSTAMP:' + icsStamp(),
        'DTSTART:' + icsDate(start, time),
        'DURATION:PT15M',
        'RRULE:FREQ=DAILY',
        'SUMMARY:' + icsEsc(m.name + ' — дневник калорий'),
        'DESCRIPTION:' + icsEsc('Пора ' + (m.verb || 'есть') + '. Открой приложение и отметь еду.'),
        'BEGIN:VALARM',
        'TRIGGER:PT0M',
        'ACTION:DISPLAY',
        'DESCRIPTION:' + icsEsc(m.name + ' — дневник калорий'),
        'END:VALARM',
        'END:VEVENT'
      );
    });

    lines.push('END:VCALENDAR');
    download('napominaniya-edu.ics', lines.join('\r\n'), 'text/calendar;charset=utf-8');
  }

  function icsEsc(s) {
    return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  }

  /* ---------- CSV ---------- */
  function csvCell(v) {
    var s = String(v == null ? '' : v);
    if (/[;"\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function exportFoodCsv() {
    var st = S.state();
    var pid = st.active;
    var keys = Object.keys(st.days).sort();
    var rows = [['Дата', 'Приём', 'Продукт', 'Граммы', 'Ккал', 'Белки', 'Жиры', 'Углеводы']];
    var count = 0;

    keys.forEach(function (key) {
      var day = S.getDay(key, pid, false);
      MEALS.forEach(function (m) {
        (day[m.id] || []).forEach(function (entry) {
          var food = C.foodById(entry.foodId, st.customFoods);
          var mm = C.entryMacros(entry, st.customFoods);
          rows.push([key, m.name, food ? food.name : 'Продукт', entry.grams, kcal(mm.k), mm.p, mm.f, mm.u]);
          count++;
        });
      });
    });

    if (!count) { toast('Пока нет записей еды'); return; }
    var csv = '\uFEFF' + rows.map(function (r) { return r.map(csvCell).join(';'); }).join('\r\n');
    download('dnevnik-edu-' + S.todayKey() + '.csv', csv, 'text/csv;charset=utf-8');
    toast('Таблица еды сохранена');
  }

  function exportWeightCsv() {
    var list = S.weightList();
    if (!list.length) { toast('Пока нет записей веса'); return; }
    var rows = [['Дата', 'Вес']].concat(list.map(function (w) { return [w.date, w.kg]; }));
    var csv = '\uFEFF' + rows.map(function (r) { return r.map(csvCell).join(';'); }).join('\r\n');
    download('ves-' + S.todayKey() + '.csv', csv, 'text/csv;charset=utf-8');
    toast('Таблица веса сохранена');
  }

  /* ---------- добавление из меню ---------- */
  function addMenuGroup(meal, gi) {
    var st = S.state();
    var groups = (MENU[st.ui.menuWeek || 'w1'][st.active] || {})[meal] || [];
    var group = groups[gi];
    if (!group) return;
    var items = swapSalad(group, st.active).map(function (item) { return { foodId: item.f, grams: item.g }; });
    var added = S.addEntries(meal, items);
    toast('Добавлено в ' + mealName(meal).toLowerCase() + ': ' + added + ' поз.');
    renderToday();
  }

  function addMenuDay() {
    var st = S.state();
    var week = MENU[st.ui.menuWeek || 'w1'];
    var meals = week[st.active] || {};
    var total = 0;
    MEALS.forEach(function (m) {
      var groups = meals[m.id] || [];
      if (!groups[0]) return;
      total += S.addEntries(m.id, swapSalad(groups[0], st.active).map(function (i) { return { foodId: i.f, grams: i.g }; }));
    });
    toast('Добавлен весь день: ' + total + ' поз.');
    renderToday();
  }

  /* ---------- первый запуск ---------- */
  function askDevice() {
    var st = S.state();
    openSheet('Кто этот телефон?');
    $('#sheetBody').innerHTML =
      '<p class="muted" style="margin-top:0">Выбери, чей это телефон. Так приложение сразу будет открывать нужный дневник — переключиться можно в любой момент вверху.</p>' +
      ['ks', 'sa'].map(function (id) {
        var p = st.profiles[id];
        return '<button type="button" class="btn btn-block btn-ghost" data-device="' + id + '" style="margin-bottom:10px;padding:16px;font-size:16px">' +
          p.emoji + ' ' + esc(p.name) + '</button>';
      }).join('') +
      '<p class="tiny muted">Норма калорий уже стоит из твоего файла — поправить можно в настройках.</p>';
    $('#sheetBack').hidden = true;
  }

  function installInfo() {
    openSheet('Установить на телефон');
    var ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
    $('#sheetBody').innerHTML = ios
      ? '<p>В Safari нажми <b>«Поделиться»</b> (квадрат со стрелкой) → <b>«На экран Домой»</b> → «Добавить». Приложение появится на главном экране и будет работать без интернета.</p><p class="tiny muted">Если открыто в другом браузере — скопируй адрес и открой в Safari.</p>'
      : '<p>В Chrome нажми <b>⋮</b> (три точки) → <b>«Установить приложение»</b> или «Добавить на главный экран». После этого приложение будет работать без интернета.</p><p class="tiny muted">На компьютере: иконка установки в адресной строке справа.</p>';
  }

  /* ---------- события ---------- */
  function bindEvents() {
    document.addEventListener('click', function (e) {
      var el;

      if ((el = e.target.closest('[data-close-sheet]'))) { closeSheet(); return; }

      if ((el = e.target.closest('.tab'))) { showScreen(el.dataset.screen); return; }
      if ((el = e.target.closest('[data-prof]'))) { S.setActive(el.dataset.prof); render(); return; }
      if ((el = e.target.closest('[data-add-meal]'))) { openAdd(el.dataset.addMeal); return; }
      if ((el = e.target.closest('[data-repeat-meal]'))) { repeatYesterday(el.dataset.repeatMeal); return; }
      if ((el = e.target.closest('[data-del-entry]'))) {
        S.removeEntry(el.dataset.meal, el.dataset.delEntry);
        render();
        return;
      }
      if ((el = e.target.closest('[data-rem-add]'))) {
        var remMeal = el.dataset.remAdd;
        var groups = (MENU[S.state().ui.menuWeek || 'w1'][S.state().active] || {})[remMeal] || [];
        if (groups[0]) {
          var remItems = swapSalad(groups[0], S.state().active).map(function (i) { return { foodId: i.f, grams: i.g }; });
          S.addEntries(remMeal, remItems);
          toast('Добавлено в ' + mealName(remMeal).toLowerCase() + ': ' + remItems.length + ' поз.');
          render();
        } else {
          openAdd(remMeal);
        }
        return;
      }
      if ((el = e.target.closest('[data-rem-later]'))) {
        S.setUI({ snooze: { meal: el.dataset.remLater, until: Date.now() + 2 * 60 * 60 * 1000 } });
        renderToday();
        return;
      }

      if ((el = e.target.closest('[data-menu-week]'))) {
        S.setUI({ menuWeek: el.dataset.menuWeek });
        renderMenu();
        renderCooking();
        return;
      }
      if ((el = e.target.closest('[data-cook-week]'))) {
        S.setUI({ menuWeek: el.dataset.cookWeek });
        renderMenu();
        renderCooking();
        return;
      }
      if ((el = e.target.closest('[data-cook-filter]'))) {
        S.setUI({ cookFilter: el.dataset.cookFilter });
        renderCooking();
        return;
      }
      if ((el = e.target.closest('[data-cook-days]'))) {
        S.setUI({ cookDays: Number(el.dataset.cookDays) || 1 });
        renderCooking();
        return;
      }
      if ((el = e.target.closest('[data-cook-toggle]'))) {
        S.setCooked(currentWeek() + ':' + el.dataset.cookToggle, el.checked);
        var cookCardEl = el.closest('.cook-card');
        if (cookCardEl) cookCardEl.classList.toggle('done', el.checked);
        return;
      }
      if ((el = e.target.closest('[data-cook-clear]'))) {
        S.clearCooked(currentWeek());
        renderCooking();
        toast('Галочки сняты');
        return;
      }
      if ((el = e.target.closest('[data-salad]'))) {
        S.setUI({ saladChoice: el.dataset.salad });
        renderMenu();
        renderCooking();
        var picked = SALAD_CHOICES.filter(function (s) { return s.id === el.dataset.salad; })[0];
        if (picked) toast('Салат: ' + picked.short.toLowerCase());
        return;
      }
      if ((el = e.target.closest('[data-add-group]'))) {
        var parts = el.dataset.addGroup.split(':');
        addMenuGroup(parts[0], Number(parts[1]));
        return;
      }
      if ((el = e.target.closest('[data-add-day]'))) { addMenuDay(); return; }

      if ((el = e.target.closest('[data-shop-week]'))) {
        S.setUI({ shopWeek: el.dataset.shopWeek });
        renderShop();
        return;
      }
      if ((el = e.target.closest('[data-shop-toggle]'))) { S.toggleShop(el.dataset.shopToggle); renderShop(); return; }
      if ((el = e.target.closest('[data-shop-del]'))) { S.removeShopItem(el.dataset.shopDel); renderShop(); return; }
      if ((el = e.target.closest('[data-shop-clear-done]'))) { S.clearDone(); renderShop(); return; }
      if ((el = e.target.closest('[data-shop-uncheck]'))) { S.uncheckAll(); renderShop(); return; }
      if ((el = e.target.closest('[data-shop-restore]'))) {
        if (window.confirm('Вернуть исходный список покупок? Все галочки и свои продукты в этом списке пропадут.')) {
          S.resetShopToFile(el.dataset.shopRestore);
          renderShop();
        }
        return;
      }
      if ((el = e.target.closest('[data-shop-add]'))) { openShopAdd(); return; }

      if ((el = e.target.closest('[data-weight-del]'))) {
        if (window.confirm('Удалить эту запись веса?')) {
          S.removeWeight(el.dataset.weightDel);
          renderWeight();
          renderStats();
        }
        return;
      }
      if ((el = e.target.closest('[data-stats-range]'))) { S.setUI({ statsRange: el.dataset.statsRange }); renderStats(); return; }
      if ((el = e.target.closest('[data-export-food]'))) { exportFoodCsv(); return; }
      if ((el = e.target.closest('[data-export-weight]'))) { exportWeightCsv(); return; }

      if ((el = e.target.closest('[data-device]'))) {
        var id = el.dataset.device;
        S.state().device = id;
        S.state().active = id;
        S.save();
        closeSheet();
        render();
        toast('Привет, ' + S.state().profiles[id].name + '!');
        return;
      }

      /* внутри листа */
      if ((el = e.target.closest('[data-sheet-meal]'))) {
        addState.meal = el.dataset.sheetMeal;
        $$('#mealChips .chip').forEach(function (c) { c.classList.toggle('active', c.dataset.sheetMeal === addState.meal); });
        $('#sheetTitle').textContent = 'Добавить в ' + mealName(addState.meal).toLowerCase();
        return;
      }
      if ((el = e.target.closest('[data-cat]'))) {
        addState.cat = el.dataset.cat;
        $$('#catChips .chip').forEach(function (c) { c.classList.toggle('active', c.dataset.cat === addState.cat); });
        renderFoodList();
        return;
      }
      if ((el = e.target.closest('[data-food]'))) {
        addState.mode = 'picker';
        addState.foodId = el.dataset.food;
        var f = C.foodById(addState.foodId, S.state().customFoods);
        addState.grams = f && f.portions && f.portions[0] ? f.portions[0].g : 100;
        renderPicker();
        return;
      }
      if ((el = e.target.closest('[data-step]'))) {
        var input = $('#gramsInput');
        if (!input) return;
        var step = Number(el.dataset.step) || 0;
        var val = Math.max(0, (Number(String(input.value).replace(',', '.')) || 0) + step);
        input.value = val;
        addState.grams = val;
        var food = C.foodById(addState.foodId, S.state().customFoods);
        if (food) updatePreview(food);
        $$('.portion-chips .chip').forEach(function (c) { c.classList.toggle('active', Number(c.dataset.portion) === val); });
        return;
      }
      if ((el = e.target.closest('[data-portion]'))) {
        var g = Number(el.dataset.portion);
        addState.grams = g;
        var gi = $('#gramsInput');
        if (gi) gi.value = g;
        var fd = C.foodById(addState.foodId, S.state().customFoods);
        if (fd) updatePreview(fd);
        $$('.portion-chips .chip').forEach(function (c) { c.classList.toggle('active', Number(c.dataset.portion) === g); });
        return;
      }
    });

    $('#sheetBack').addEventListener('click', function () {
      if (addState.mode === 'picker' || addState.mode === 'custom') {
        addState.mode = 'list';
        renderAddSheet();
      } else {
        closeSheet();
      }
    });

    $('#btnSettings').addEventListener('click', openSettings);
    $('#btnInstall').addEventListener('click', function () {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt = null;
      } else {
        installInfo();
      }
    });

    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredPrompt = e;
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeSheet();
    });
  }

  function openShopAdd() {
    openSheet('Добавить в список');
    $('#sheetBack').hidden = true;
    $('#sheetBody').innerHTML =
      '<div class="field"><label>Продукт</label><input id="shopNewName" placeholder="Например: кофе" autocomplete="off"></div>' +
      '<div class="field"><label>Количество</label><input id="shopNewQty" placeholder="1 уп." autocomplete="off"></div>' +
      '<button type="button" class="btn btn-primary btn-block" id="shopNewSave">Добавить</button>';
    $('#shopNewSave').addEventListener('click', function () {
      var name = $('#shopNewName').value.trim();
      if (!name) { toast('Напиши название продукта'); return; }
      S.addShopItem(name, $('#shopNewQty').value);
      closeSheet();
      renderShop();
      toast('Добавлено в список');
    });
  }

  document.addEventListener('DOMContentLoaded', start);
  if (document.readyState !== 'loading') start();
})();
