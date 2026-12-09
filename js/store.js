/* store.js — данные приложения: хранение, дни, вес, покупки */
(function (root) {
  'use strict';

  var KEY = 'dnevnik-kaloriy-v1';
  var S = null;

  function uid() {
    return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  }

  function pad(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function dateKey(d) {
    var date = d || new Date();
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  function todayKey() {
    return dateKey(new Date());
  }

  function parseKey(key) {
    var p = String(key).split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  function emptyMeals() {
    return { breakfast: [], lunch: [], snack: [], dinner: [] };
  }

  function defaultProfiles() {
    return {
      ks: {
        name: 'Ксюша',
        emoji: '👩',
        height: 0,
        start: 0,
        goal: 0,
        norm: { k: 1500, p: 90, f: 50, u: 170 }
      },
      sa: {
        name: 'Саша',
        emoji: '👨',
        height: 0,
        start: 0,
        goal: 0,
        norm: { k: 2325, p: 148, f: 78, u: 265 }
      }
    };
  }

  function shopItem(raw) {
    return {
      id: uid(),
      name: raw.name,
      qty: raw.qty || '',
      note: raw.note || '',
      from: Number(raw.from) || 0,
      to: Number(raw.to) || 0,
      done: false
    };
  }

  function seedShop() {
    var shop = { w1: [], w2: [] };
    Object.keys(root.SHOPPING || {}).forEach(function (week) {
      shop[week] = (root.SHOPPING[week] || []).map(shopItem);
    });
    return shop;
  }

  function defaults() {
    return {
      v: 1,
      device: null,
      active: 'ks',
      profiles: defaultProfiles(),
      days: {},
      weights: { ks: [], sa: [] },
      cooked: {},
      shop: seedShop(),
      shopSeeded: true,
      shopVersion: 2,
      customFoods: [],
      times: { breakfast: '08:00', lunch: '13:00', snack: '16:00', dinner: '19:00' },
      ui: {
        screen: 'today',
        menuWeek: 'w1',
        shopWeek: 'w1',
        statsRange: 'week',
        weekMode: 'manual',
        week: 'w1',
        snooze: null
      }
    };
  }

  function normalize(saved) {
    var base = defaults();
    if (!saved || typeof saved !== 'object') return base;

    var state = Object.assign({}, base, saved);
    state.profiles = state.profiles || base.profiles;
    ['ks', 'sa'].forEach(function (id) {
      var p = state.profiles[id] || {};
      state.profiles[id] = Object.assign({}, base.profiles[id], p);
      state.profiles[id].norm = Object.assign({}, base.profiles[id].norm, p.norm || {});
    });
    state.times = Object.assign({}, base.times, saved.times || {});
    state.ui = Object.assign({}, base.ui, saved.ui || {});
    state.days = state.days || {};
    state.weights = state.weights || { ks: [], sa: [] };
    state.cooked = state.cooked || {};
    state.customFoods = state.customFoods || [];
    if (!state.shop) {
      state.shop = base.shop;
      state.shopSeeded = true;
    }
    if (state.shopSeeded !== true && state.shopSeeded !== false) state.shopSeeded = true;

    if (saved.shopVersion === undefined) {
      (root.SHOP_ADDED || []).forEach(function (item) {
        ['w1', 'w2'].forEach(function (w) {
          var list = state.shop[w] || (state.shop[w] = []);
          var exists = list.some(function (x) { return x.name === item.name; });
          if (!exists) list.push(shopItem(item));
        });
      });
    }
    state.shopVersion = 2;
    return state;
  }

  function load() {
    if (S) return S;
    try {
      var raw = localStorage.getItem(KEY);
      S = normalize(raw ? JSON.parse(raw) : null);
    } catch (e) {
      S = defaults();
    }
    return S;
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
      return true;
    } catch (e) {
      return false;
    }
  }

  function state() {
    return load();
  }

  function profile(id) {
    return state().profiles[id || state().active];
  }

  function activeId() {
    return state().active;
  }

  function setActive(id) {
    if (!state().profiles[id]) return;
    state().active = id;
    save();
  }

  function getDay(key, profileId, create) {
    var st = state();
    var k = key || todayKey();
    var pid = profileId || st.active;
    if (!st.days[k]) {
      if (!create) return emptyMeals();
      st.days[k] = { ks: emptyMeals(), sa: emptyMeals() };
    }
    if (!st.days[k][pid]) {
      if (!create) return emptyMeals();
      st.days[k][pid] = emptyMeals();
    }
    return st.days[k][pid];
  }

  function mealEntries(meal, key, profileId) {
    return getDay(key, profileId, false)[meal] || [];
  }

  function addEntries(meal, items, key, profileId) {
    var day = getDay(key, profileId, true);
    var added = 0;
    (items || []).forEach(function (item) {
      if (!item || !item.foodId) return;
      day[meal].push({
        id: uid(),
        foodId: item.foodId,
        grams: Number(item.grams) || 0,
        at: Date.now()
      });
      added++;
    });
    save();
    return added;
  }

  function addFood(meal, foodId, grams, key, profileId) {
    return addEntries(meal, [{ foodId: foodId, grams: grams }], key, profileId);
  }

  function removeEntry(meal, entryId, key, profileId) {
    var day = getDay(key, profileId, false);
    var list = day[meal] || [];
    var idx = -1;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === entryId) { idx = i; break; }
    }
    if (idx >= 0) {
      list.splice(idx, 1);
      save();
      return true;
    }
    return false;
  }

  function clearDay(key, profileId) {
    var st = state();
    var k = key || todayKey();
    var pid = profileId || st.active;
    if (st.days[k]) {
      st.days[k][pid] = emptyMeals();
      save();
    }
  }

  /* --- вес --- */
  function weightList(profileId) {
    return state().weights[profileId || state().active] || [];
  }

  function addWeight(kg, date, profileId) {
    var st = state();
    var pid = profileId || st.active;
    var value = Number(String(kg).replace(',', '.'));
    if (!value || value < 20 || value > 400) return false;
    var key = date || todayKey();
    var list = st.weights[pid] || (st.weights[pid] = []);
    for (var i = 0; i < list.length; i++) {
      if (list[i].date === key) {
        list[i].kg = value;
        save();
        return true;
      }
    }
    list.push({ id: uid(), date: key, kg: value });
    list.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    if (!st.profiles[pid].start) st.profiles[pid].start = list[0].kg;
    save();
    return true;
  }

  function removeWeight(id, profileId) {
    var st = state();
    var pid = profileId || st.active;
    var list = st.weights[pid] || [];
    var idx = -1;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) { idx = i; break; }
    }
    if (idx >= 0) { list.splice(idx, 1); save(); return true; }
    return false;
  }

  function lastWeight(profileId) {
    var list = weightList(profileId).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    return list[0] || null;
  }

  /* --- покупки --- */
  function shopList(week) {
    var st = state();
    return st.shop[week || st.ui.shopWeek] || [];
  }

  function toggleShop(id, week) {
    var list = shopList(week);
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) { list[i].done = !list[i].done; save(); return; }
    }
  }

  function addShopItem(name, qty, week) {
    var st = state();
    var w = week || st.ui.shopWeek;
    var text = String(name || '').trim();
    if (!text) return false;
    st.shop[w].push({
      id: uid(), name: text, qty: String(qty || '').trim(), note: '', from: 0, to: 0, done: false, custom: true
    });
    save();
    return true;
  }

  function removeShopItem(id, week) {
    var st = state();
    var w = week || st.ui.shopWeek;
    st.shop[w] = st.shop[w].filter(function (item) { return item.id !== id; });
    save();
  }

  function clearDone(week) {
    var st = state();
    var w = week || st.ui.shopWeek;
    st.shop[w] = st.shop[w].filter(function (item) { return !item.done; });
    save();
  }

  function uncheckAll(week) {
    shopList(week).forEach(function (item) { item.done = false; });
    save();
  }

  function clearShop(week) {
    var st = state();
    var w = week || st.ui.shopWeek;
    st.shop[w] = [];
    save();
  }

  function resetShopToFile(week) {
    var st = state();
    var w = week || st.ui.shopWeek;
    if (root.SHOPPING && root.SHOPPING[w]) {
      st.shop[w] = root.SHOPPING[w].map(shopItem);
      save();
    }
  }

  /* --- свои продукты --- */
  function addCustomFood(data) {
    var st = state();
    var food = {
      id: 'custom-' + uid(),
      name: String(data.name || '').trim(),
      cat: 'other',
      k: Number(String(data.k).replace(',', '.')) || 0,
      p: Number(String(data.p).replace(',', '.')) || 0,
      f: Number(String(data.f).replace(',', '.')) || 0,
      u: Number(String(data.u).replace(',', '.')) || 0,
      portions: [{ label: '100 г', g: 100 }],
      custom: true
    };
    if (!food.name) return null;
    st.customFoods.push(food);
    save();
    return food;
  }

  /* --- настройки --- */
  function setTimes(times) {
    var st = state();
    st.times = Object.assign({}, st.times, times || {});
    save();
  }

  function setProfile(id, patch) {
    var st = state();
    var p = st.profiles[id];
    if (!p) return;
    if (patch.name) p.name = String(patch.name).trim() || p.name;
    if (patch.goal !== undefined) p.goal = Number(String(patch.goal).replace(',', '.')) || p.goal;
    if (patch.start !== undefined) p.start = Number(String(patch.start).replace(',', '.')) || p.start;
    if (patch.height !== undefined) p.height = Number(String(patch.height).replace(',', '.')) || p.height;
    if (patch.norm) {
      ['k', 'p', 'f', 'u'].forEach(function (key) {
        if (patch.norm[key] !== undefined) {
          p.norm[key] = Number(String(patch.norm[key]).replace(',', '.')) || 0;
        }
      });
    }
    save();
  }

  function setUI(patch) {
    var st = state();
    st.ui = Object.assign({}, st.ui, patch || {});
    save();
  }

  /* --- готовка --- */
  function isCooked(key) {
    return !!state().cooked[key];
  }

  function setCooked(key, value) {
    var st = state();
    st.cooked = st.cooked || {};
    if (value) st.cooked[key] = true;
    else delete st.cooked[key];
    save();
  }

  function clearCooked(week) {
    var st = state();
    Object.keys(st.cooked || {}).forEach(function (key) {
      if (key.indexOf(week + ':') === 0) delete st.cooked[key];
    });
    save();
  }

  /* --- резервные копии --- */
  function exportJSON() {
    return JSON.stringify(state(), null, 2);
  }

  function importJSON(text) {
    try {
      var parsed = JSON.parse(text);
      if (!parsed || !parsed.profiles) return false;
      S = normalize(parsed);
      save();
      return true;
    } catch (e) {
      return false;
    }
  }

  function resetAll() {
    S = defaults();
    save();
  }

  var api = {
    KEY: KEY,
    state: state,
    save: save,
    defaults: defaults,
    uid: uid,
    dateKey: dateKey,
    todayKey: todayKey,
    parseKey: parseKey,
    profile: profile,
    activeId: activeId,
    setActive: setActive,
    getDay: getDay,
    mealEntries: mealEntries,
    addEntries: addEntries,
    addFood: addFood,
    removeEntry: removeEntry,
    clearDay: clearDay,
    weightList: weightList,
    addWeight: addWeight,
    removeWeight: removeWeight,
    lastWeight: lastWeight,
    shopList: shopList,
    toggleShop: toggleShop,
    addShopItem: addShopItem,
    removeShopItem: removeShopItem,
    clearDone: clearDone,
    uncheckAll: uncheckAll,
    clearShop: clearShop,
    resetShopToFile: resetShopToFile,
    addCustomFood: addCustomFood,
    isCooked: isCooked,
    setCooked: setCooked,
    clearCooked: clearCooked,
    setTimes: setTimes,
    setProfile: setProfile,
    setUI: setUI,
    exportJSON: exportJSON,
    importJSON: importJSON,
    resetAll: resetAll
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.STORE = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
