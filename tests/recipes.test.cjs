/* Проверка рецептов: каждое блюдо из меню должно уметь готовиться.
   Запуск: node tests/recipes.test.cjs */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const sandbox = { console };
vm.createContext(sandbox);
['data.js', 'recipes.js'].forEach((file) => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8');
  vm.runInContext(code, sandbox, { filename: file });
});

const { FOODS, MENU, RECIPES, COOK_PLAN } = sandbox;

let failed = 0;
function ok(name) { console.log(`  ok   ${name}`); }
function fail(name, extra) {
  console.log(` FAIL  ${name}${extra ? ': ' + extra : ''}`);
  failed++;
}

const menuIds = new Set();
Object.keys(MENU).forEach((week) => {
  ['ks', 'sa'].forEach((pid) => {
    Object.keys(MENU[week][pid]).forEach((meal) => {
      MENU[week][pid][meal].forEach((group) => {
        group.forEach((item) => menuIds.add(item.f));
      });
    });
  });
});

const foodIds = new Set(FOODS.map((f) => f.id));

// 1. Все блюда меню покрыты рецептами
const missing = [...menuIds].filter((id) => !RECIPES[id]);
missing.length ? fail('все блюда меню есть в рецептах', missing.join(', ')) : ok(`все блюда меню есть в рецептах (${menuIds.size})`);

// 2. Нет рецептов для продуктов, которых нет в базе
const ghosts = Object.keys(RECIPES).filter((id) => !foodIds.has(id));
ghosts.length ? fail('рецепты ссылаются на известные продукты', ghosts.join(', ')) : ok('рецепты ссылаются на известные продукты');

// 3. Проверка ингредиентов
let badIng = [];
Object.keys(RECIPES).forEach((id) => {
  const rec = RECIPES[id];
  if (rec.simple) return;
  if (!Array.isArray(rec.ing) || !rec.ing.length) {
    badIng.push(id + ' — нет ингредиентов');
    return;
  }
  rec.ing.forEach((ing) => {
    if (!ing.n) badIng.push(id + ' — ингредиент без названия');
    if (ing.taste) return;
    if (!(ing.g > 0 && ing.g <= 150)) badIng.push(id + ' / ' + ing.n + ' — г=' + ing.g);
    if (ing.piece !== undefined && !(ing.piece > 0)) badIng.push(id + ' / ' + ing.n + ' — piece');
    if (ing.spoon !== undefined && !(ing.spoon > 0)) badIng.push(id + ' / ' + ing.n + ' — spoon');
    if (ing.unit && ing.unit !== 'г' && ing.unit !== 'мл') badIng.push(id + ' / ' + ing.n + ' — unit=' + ing.unit);
  });
});
badIng.length ? fail('ингредиенты заполнены верно', badIng.slice(0, 6).join('; ')) : ok(`ингредиенты заполнены верно (${Object.keys(RECIPES).length} рецептов)`);

// 4. Салаты с айсбергом
const SALAD_IDS = ['iceberg_chicken_egg', 'iceberg_tuna', 'iceberg_egg_cheese'];
const badSalads = SALAD_IDS.filter((id) => {
  const rec = RECIPES[id];
  const food = FOODS.find((f) => f.id === id);
  if (!food || !rec || !rec.ing) return true;
  return !rec.ing.some((ing) => ing.n === 'Салат айсберг');
});
badSalads.length ? fail('салаты с айсбергом', badSalads.join(', ')) : ok('салаты с айсбергом (3)');

// 5. План готовки
['w1', 'w2'].forEach((week) => {
  const plan = COOK_PLAN[week];
  const goodPlan = Array.isArray(plan) && plan.length === 2 &&
    plan.every((s) => s.when && s.span && Array.isArray(s.items) && s.items.length);
  goodPlan ? ok(`план готовки ${week}`) : fail(`план готовки ${week}`);
});

// 6. Считаем пример: суп на двоих
const soup = RECIPES.soup_chicken;
const total = 750;
const chicken = soup.ing.find((i) => i.n.indexOf('Курица') === 0);
const chickenG = chicken.g * total / 100;
(chickenG > 90 && chickenG < 200)
  ? ok(`суп 750 мл → курица ${Math.round(chickenG)} г`)
  : fail('суп 750 мл → курица', chickenG.toFixed(1));

console.log(failed ? `\nПровалено: ${failed}` : '\nВсе проверки рецептов пройдены.');
process.exit(failed ? 1 : 0);
