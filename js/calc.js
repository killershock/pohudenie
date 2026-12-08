/* calc.js — расчёт калорий и БЖУ. Чистые функции, без браузера. */
(function (root) {
  'use strict';

  function round1(n) {
    return Math.round((Number(n) || 0) * 10) / 10;
  }

  function zero() {
    return { k: 0, p: 0, f: 0, u: 0 };
  }

  function foodById(id, customFoods) {
    var list = (root.FOODS || []).concat(customFoods || []);
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function macrosOf(food, grams) {
    if (!food) return zero();
    var k = (Number(grams) || 0) / 100;
    return {
      k: round1(food.k * k),
      p: round1(food.p * k),
      f: round1(food.f * k),
      u: round1(food.u * k)
    };
  }

  function sumMacros(list) {
    var total = zero();
    (list || []).forEach(function (m) {
      total.k = round1(total.k + (m.k || 0));
      total.p = round1(total.p + (m.p || 0));
      total.f = round1(total.f + (m.f || 0));
      total.u = round1(total.u + (m.u || 0));
    });
    return total;
  }

  function entryMacros(entry, customFoods) {
    return macrosOf(foodById(entry.foodId, customFoods), entry.grams);
  }

  function entriesMacros(entries, customFoods) {
    return sumMacros((entries || []).map(function (entry) {
      return entryMacros(entry, customFoods);
    }));
  }

  function menuGroupMacros(group, customFoods) {
    return sumMacros((group || []).map(function (item) {
      return macrosOf(foodById(item.f, customFoods), item.g);
    }));
  }

  function menuMealMacros(groups, customFoods) {
    return menuGroupMacros((groups || [])[0] || [], customFoods);
  }

  /* День: { breakfast: [], lunch: [], dinner: [], snack: [] } */
  function dayMacros(day, customFoods) {
    var all = [];
    Object.keys(day || {}).forEach(function (meal) {
      all = all.concat(day[meal] || []);
    });
    return entriesMacros(all, customFoods);
  }

  /* Итог меню за день по первым вариантам */
  function menuDayMacros(weekMenu, profileId, customFoods) {
    var meals = (weekMenu && weekMenu[profileId]) || {};
    var total = zero();
    Object.keys(meals).forEach(function (meal) {
      var m = menuMealMacros(meals[meal], customFoods);
      total.k = round1(total.k + m.k);
      total.p = round1(total.p + m.p);
      total.f = round1(total.f + m.f);
      total.u = round1(total.u + m.u);
    });
    return total;
  }

  /* Сколько процентов нормы (0..100+) */
  function percent(value, norm) {
    if (!norm) return 0;
    return Math.round((Number(value) || 0) / norm * 100);
  }

  var api = {
    round1: round1,
    zero: zero,
    foodById: foodById,
    macrosOf: macrosOf,
    sumMacros: sumMacros,
    entryMacros: entryMacros,
    entriesMacros: entriesMacros,
    menuGroupMacros: menuGroupMacros,
    menuMealMacros: menuMealMacros,
    dayMacros: dayMacros,
    menuDayMacros: menuDayMacros,
    percent: percent
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  Object.keys(api).forEach(function (key) { root['CALC_' + key.toUpperCase()] = api[key]; });
  root.CALC = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
