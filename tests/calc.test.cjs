/* Проверки расчётов. Запуск: node tests/calc.test.cjs */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const sandbox = { console };
vm.createContext(sandbox);
['data.js', 'calc.js'].forEach((file) => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8');
  vm.runInContext(code, sandbox, { filename: file });
});

const { FOODS, MENU } = sandbox;
const CALC = sandbox.CALC;

let failed = 0;
function check(name, actual, expected, eps) {
  const ok = Math.abs(actual - expected) <= (eps || 0.05);
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}: ${actual}${ok ? '' : ' ≠ ' + expected}`);
  if (!ok) failed++;
}
function truthy(name, value) {
  const ok = Boolean(value);
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}`);
  if (!ok) failed++;
}

const cottage = FOODS.find((f) => f.id === 'cottage_5');
check('творог 5%: 180 г → ккал', CALC.macrosOf(cottage, 180).k, 217.8, 0.1);
check('творог 5%: 180 г → белки', CALC.macrosOf(cottage, 180).p, 30.6, 0.1);
check('творог 5%: 0 г → ккал', CALC.macrosOf(cottage, 0).k, 0, 0.001);

const sum = CALC.sumMacros([{ k: 100, p: 10, f: 5, u: 8 }, { k: 50, p: 2, f: 1, u: 4 }]);
check('сумма двух записей: ккал', sum.k, 150);
check('сумма двух записей: белки', sum.p, 12);

check('процент 750 от 1500', CALC.percent(750, 1500), 50);
check('процент 0', CALC.percent(0, 1500), 0);
check('процент при нулевой норме', CALC.percent(500, 0), 0);

function everyMenuItem(fn) {
  return Object.keys(MENU).every((week) =>
    ['ks', 'sa'].every((pid) =>
      Object.keys(MENU[week][pid]).every((meal) =>
        (MENU[week][pid][meal] || []).every((group) =>
          group.every((item) => fn(item.f))))));
}

truthy('все продукты из меню есть в базе', everyMenuItem((id) =>
  FOODS.some((food) => food.id === id)));

const norms = { ks: 1500, sa: 2325 };
Object.keys(MENU).forEach((week) => {
  ['ks', 'sa'].forEach((pid) => {
    const total = CALC.menuDayMacros(MENU[week], pid, []).k;
    const ratio = total / norms[pid];
    const ok = ratio > 0.8 && ratio < 1.25;
    console.log(`${ok ? '  ok  ' : ' FAIL '} ${week}/${pid}: ${Math.round(total)} ккал (${Math.round(ratio * 100)}% нормы)`);
    if (!ok) failed++;
  });
});

console.log(failed ? `\nПровалено: ${failed}` : '\nВсе проверки пройдены.');
process.exit(failed ? 1 : 0);
