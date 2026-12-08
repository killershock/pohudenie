/* Проверка данных меню: все ли продукты есть в базе и сколько выходит ккал/БЖУ.
   Запуск: node tests/menu-check.cjs */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const sandbox = { console };
vm.createContext(sandbox);
['data.js', 'calc.js'].forEach((file) => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8');
  vm.runInContext(code, sandbox, { filename: file });
});

const { FOODS, MENU, MEALS } = sandbox;
const CALC = sandbox.CALC;

const ids = new Set(FOODS.map((f) => f.id));
let missing = 0;

const norms = {
  ks: { k: 1500, p: 90, f: 50, u: 170 },
  sa: { k: 2325, p: 148, f: 78, u: 265 },
};
const names = { ks: 'Ксюша', sa: 'Саша' };

Object.keys(MENU).forEach((week) => {
  ['ks', 'sa'].forEach((pid) => {
    const meals = MENU[week][pid] || {};
    const total = CALC.menuDayMacros(MENU[week], pid, []);
    console.log(`\n${MENU[week].title} · ${names[pid]}`);
    MEALS.forEach((meal) => {
      const groups = meals[meal.id] || [];
      const first = CALC.menuMealMacros(groups, []);
      console.log(`  ${meal.name.padEnd(9)} ${String(Math.round(first.k)).padStart(5)} ккал   Б ${first.p}  Ж ${first.f}  У ${first.u}`);
      groups.forEach((group) => group.forEach((item) => {
        if (!ids.has(item.f)) { missing++; console.log(`    !! нет продукта: ${item.f}`); }
      }));
    });
    const n = norms[pid];
    console.log(`  ИТОГО     ${String(Math.round(total.k)).padStart(5)} ккал   Б ${total.p}  Ж ${total.f}  У ${total.u}`);
    console.log(`  норма     ${String(n.k).padStart(5)} ккал   Б ${n.p}  Ж ${n.f}  У ${n.u}`);
    console.log(`  разница   ${Math.round(total.k - n.k)} ккал (${Math.round(total.k / n.k * 100)}%)`);
  });
});

console.log(missing ? `\nОШИБКА: отсутствует продуктов — ${missing}` : '\nВсе продукты меню есть в базе.');
process.exit(missing ? 1 : 0);
