/* data.js — база продуктов, меню из файла на 2 недели, списки покупок */
(function (root) {
  'use strict';

  var FOOD_CATEGORIES = [
    { id: 'ready', name: 'Готовые блюда' },
    { id: 'meat', name: 'Мясо и рыба' },
    { id: 'grain', name: 'Крупы и гарниры' },
    { id: 'veg', name: 'Овощи' },
    { id: 'fruit', name: 'Фрукты' },
    { id: 'dairy', name: 'Молочное' },
    { id: 'egg', name: 'Яйца' },
    { id: 'bread', name: 'Хлеб и выпечка' },
    { id: 'sweet', name: 'Сладкое' },
    { id: 'drink', name: 'Напитки' },
    { id: 'fat', name: 'Масла и соусы' },
    { id: 'fast', name: 'Фастфуд' }
  ];

  /* k, p, f, u — на 100 г (ккал, белки, жиры, углеводы) */
  function F(id, name, cat, k, p, f, u, portions) {
    return { id: id, name: name, cat: cat, k: k, p: p, f: f, u: u, portions: portions || [{ label: '100 г', g: 100 }] };
  }

  var FOODS = [
    /* --- готовые блюда из меню --- */
    F('oatmeal_milk', 'Овсянка на молоке 2,5%', 'ready', 105, 4, 3.2, 15, [
      { label: '200 г', g: 200 }, { label: '250 г', g: 250 }
    ]),
    F('egg_boiled', 'Яйцо варёное', 'egg', 155, 12.7, 10.9, 0.7, [
      { label: '1 шт · 55 г', g: 55 }, { label: '2 шт · 110 г', g: 110 }
    ]),
    F('cottage_5', 'Творог 5%', 'dairy', 121, 17, 5, 3, [
      { label: '100 г', g: 100 }, { label: '180 г', g: 180 }, { label: '200 г', g: 200 }
    ]),
    F('sour_cream_15', 'Сметана 15%', 'dairy', 160, 2.6, 15, 3.6, [
      { label: '1 ст. л. · 20 г', g: 20 }, { label: '50 г', g: 50 }
    ]),
    F('soup_chicken', 'Куриный суп с картофелем', 'ready', 55, 3.5, 2, 5.5, [
      { label: 'Тарелка · 300 мл', g: 300 }, { label: 'Большая · 450 мл', g: 450 }
    ]),
    F('chicken_air', 'Курица из аэрогриля без кожи', 'ready', 185, 22, 11, 0, [
      { label: '100 г', g: 100 }, { label: '200 г', g: 200 }
    ]),
    F('buckwheat_boiled', 'Гречка отварная', 'grain', 110, 4.2, 1.2, 20, [
      { label: '120 г', g: 120 }, { label: '200 г', g: 200 }
    ]),
    F('broccoli', 'Брокколи на пару', 'veg', 35, 3, 0.4, 4, [
      { label: '100 г', g: 100 }, { label: '150 г', g: 150 }
    ]),
    F('pollock_baked', 'Минтай запечённый', 'ready', 85, 16, 1.5, 0.5, [
      { label: '140 г', g: 140 }, { label: '220 г', g: 220 }
    ]),
    F('rice_boiled', 'Рис отварной', 'grain', 130, 2.5, 0.5, 28, [
      { label: '130 г', g: 130 }, { label: '220 г', g: 220 }
    ]),
    F('salad_cabbage', 'Салат из капусты с морковью и маслом', 'veg', 60, 1.2, 4.5, 4.5, [
      { label: '150 г', g: 150 }
    ]),
    F('iceberg', 'Салат айсберг', 'veg', 14, 0.9, 0.1, 2.9, [
      { label: '50 г', g: 50 }, { label: '100 г', g: 100 }
    ]),
    F('iceberg_chicken_egg', 'Айсберг с курицей и яйцом', 'ready', 89, 10.5, 4.2, 1.7, [
      { label: '190 г', g: 190 }
    ]),
    F('iceberg_tuna', 'Айсберг с тунцом', 'ready', 59, 6.8, 2.4, 2, [
      { label: '200 г', g: 200 }
    ]),
    F('iceberg_egg_cheese', 'Айсберг с яйцом и сыром', 'ready', 69, 5, 4.2, 2.5, [
      { label: '190 г', g: 190 }
    ]),
    F('sandwich_tuna', 'Бутерброд с тунцом', 'ready', 150, 11, 6, 12, [
      { label: '145 г', g: 145 }
    ]),
    F('scrambled', 'Яичница-болтунья', 'ready', 165, 12, 12, 1.5, [
      { label: '200 г', g: 200 }, { label: '220 г · 4 яйца', g: 220 }
    ]),
    F('bread_wheat', 'Хлеб пшеничный', 'bread', 240, 7.5, 2.5, 47, [
      { label: '1 кусок · 30 г', g: 30 }, { label: '2 куска · 60 г', g: 60 }
    ]),
    F('cheese', 'Сыр полутвёрдый', 'dairy', 350, 24, 27, 0, [
      { label: '30 г', g: 30 }, { label: '50 г', g: 50 }
    ]),
    F('sauce_hot', 'Острый соус', 'fat', 40, 1, 0.5, 7, [
      { label: '1 ст. л. · 15 г', g: 15 }
    ]),
    F('chicken_leg_air', 'Окорочок из аэрогриля', 'ready', 190, 26, 10.5, 0, [
      { label: '200 г', g: 200 }
    ]),
    F('potato_air', 'Картофель дольками из аэрогриля', 'ready', 120, 2.5, 4, 18, [
      { label: '130 г', g: 130 }, { label: '230 г', g: 230 }, { label: '250 г', g: 250 }
    ]),
    F('mushrooms_fried', 'Шампиньоны жареные с луком', 'veg', 90, 3.5, 6, 3.5, [
      { label: '70 г', g: 70 }
    ]),
    F('pasta_flot', 'Макароны по-флотски', 'ready', 200, 10, 7, 24, [
      { label: '380 г', g: 380 }
    ]),
    F('liver_stew', 'Печень куриная тушёная', 'ready', 150, 20, 6, 5, [
      { label: '200 г', g: 200 }
    ]),
    F('casserole', 'Творожная запеканка', 'ready', 190, 12, 7, 21, [
      { label: '180 г', g: 180 }
    ]),
    F('syrniki', 'Сырники', 'ready', 210, 13, 8, 25, [
      { label: '180 г', g: 180 }
    ]),
    F('coffee_milk', 'Кофе с молоком', 'drink', 25, 1, 1.2, 3, [
      { label: 'Чашка · 250 мл', g: 250 }
    ]),
    F('shchi_chicken', 'Куриные щи', 'ready', 45, 3, 1.8, 4.5, [
      { label: 'Тарелка · 300 мл', g: 300 }, { label: 'Большая · 450 мл', g: 450 }
    ]),
    F('cutlet_chicken', 'Куриная котлета запечённая', 'ready', 180, 20, 8, 6, [
      { label: '1 шт · 60 г', g: 60 }, { label: '2 шт · 120 г', g: 120 }, { label: '3 шт · 200 г', g: 200 }
    ]),
    F('cauliflower', 'Цветная капуста на пару', 'veg', 30, 2.5, 0.3, 4, [
      { label: '100 г', g: 100 }
    ]),
    F('pollock_coat', 'Минтай под овощной шубкой', 'ready', 110, 13, 5, 3, [
      { label: '140 г', g: 140 }, { label: '220 г', g: 220 }
    ]),
    F('potato_boiled', 'Картофель отварной', 'grain', 85, 2, 0.3, 16, [
      { label: '130 г', g: 130 }, { label: '230 г', g: 230 }
    ]),
    F('pilaf', 'Плов куриный', 'ready', 165, 9, 5, 23, [
      { label: '200 г', g: 200 }, { label: '380 г', g: 380 }
    ]),
    F('kefir_25', 'Кефир 2,5%', 'dairy', 52, 2.8, 2.5, 4, [
      { label: 'Стакан · 250 мл', g: 250 }
    ]),
    F('hearts', 'Сердечки куриные запечённые', 'ready', 160, 16, 10, 1, [
      { label: '200 г', g: 200 }
    ]),
    F('omelet_cheese', 'Омлет с луком и сыром', 'ready', 175, 12, 13, 2, [
      { label: '270 г · 4 яйца', g: 270 }
    ]),

    /* --- продукты для свободного добавления --- */
    F('chicken_breast', 'Куриная грудка отварная', 'meat', 165, 31, 3.6, 0),
    F('chicken_thigh', 'Бедро куриное запечённое', 'meat', 209, 26, 11, 0),
    F('beef_boiled', 'Говядина отварная', 'meat', 200, 26, 10, 0),
    F('pork_fried', 'Свинина жареная', 'meat', 320, 20, 26, 0),
    F('pollock', 'Минтай', 'meat', 72, 16, 1, 0),
    F('tuna_can', 'Тунец в собственном соку', 'meat', 100, 20, 1, 0),
    F('salmon', 'Лосось', 'meat', 200, 20, 13, 0),
    F('oatmeal_water', 'Овсянка на воде', 'grain', 90, 3, 1.7, 15),
    F('pasta_boiled', 'Макароны отварные', 'grain', 130, 4.5, 1, 25),
    F('bread_black', 'Хлеб ржаной', 'bread', 210, 6.5, 1.3, 41),
    F('cucumber', 'Огурец', 'veg', 15, 0.8, 0.1, 2.5),
    F('tomato', 'Помидор', 'veg', 20, 1.1, 0.2, 3.8),
    F('cabbage', 'Капуста белокочанная', 'veg', 25, 1.3, 0.1, 4.7),
    F('carrot', 'Морковь', 'veg', 35, 1.3, 0.1, 7),
    F('onion', 'Лук репчатый', 'veg', 40, 1.4, 0.2, 8.2),
    F('apple', 'Яблоко', 'fruit', 52, 0.4, 0.4, 11.3),
    F('banana', 'Банан', 'fruit', 96, 1.5, 0.2, 21),
    F('orange', 'Апельсин', 'fruit', 47, 0.9, 0.1, 11.8),
    F('milk_25', 'Молоко 2,5%', 'dairy', 52, 2.8, 2.5, 4.8),
    F('yogurt', 'Йогурт натуральный', 'dairy', 60, 3.5, 2.5, 6),
    F('ryazhenka', 'Ряженка 2,5%', 'dairy', 54, 2.8, 2.5, 4.2),
    F('cottage_0', 'Творог обезжиренный', 'dairy', 80, 16, 0.5, 2),
    F('egg_white', 'Белок яичный', 'egg', 52, 11, 0.2, 0.7),
    F('sugar', 'Сахар', 'sweet', 400, 0, 0, 100),
    F('chocolate', 'Шоколад', 'sweet', 540, 5, 35, 52),
    F('cookie', 'Печенье', 'sweet', 450, 6, 20, 62),
    F('tea', 'Чай без сахара', 'drink', 1, 0, 0, 0.2),
    F('juice', 'Сок', 'drink', 45, 0.3, 0, 10.5),
    F('cola', 'Кола', 'drink', 42, 0, 0, 10.6),
    F('oil_veg', 'Масло растительное', 'fat', 900, 0, 100, 0, [
      { label: '1 ч. л. · 5 г', g: 5 }, { label: '1 ст. л. · 15 г', g: 15 }
    ]),
    F('mayo', 'Майонез', 'fat', 620, 3, 67, 2, [
      { label: '1 ст. л. · 15 г', g: 15 }
    ]),
    F('soy_sauce', 'Соевый соус', 'fat', 60, 6, 0, 8, [
      { label: '1 ст. л. · 15 г', g: 15 }
    ]),
    F('tomato_paste', 'Томатная паста', 'fat', 80, 3, 0.5, 15, [
      { label: '1 ст. л. · 20 г', g: 20 }
    ]),
    F('pizza', 'Пицца', 'fast', 270, 11, 10, 34),
    F('shawarma', 'Шаурма', 'fast', 215, 12, 10, 18),
    F('fries', 'Картофель фри', 'fast', 310, 4, 15, 38),
    F('burger', 'Бургер', 'fast', 295, 13, 14, 30)
  ];

  /* Меню: неделя → профиль → приём пищи → варианты (группы).
     Внутри группы блюда идут вместе, группы разделены словом «или». */
  var MENU = {
    w1: {
      title: 'Неделя 1',
      subtitle: 'Базовая',
      ks: {
        breakfast: [
          [{ f: 'oatmeal_milk', g: 200 }],
          [{ f: 'egg_boiled', g: 55 }],
          [{ f: 'cottage_5', g: 180 }, { f: 'sour_cream_15', g: 20 }]
        ],
        lunch: [
          [{ f: 'soup_chicken', g: 300 }, { f: 'chicken_air', g: 100 }, { f: 'buckwheat_boiled', g: 120 }, { f: 'broccoli', g: 100 }]
        ],
        snack: [
          [{ f: 'sandwich_tuna', g: 145 }],
          [{ f: 'cottage_5', g: 180 }]
        ],
        dinner: [
          [{ f: 'pollock_baked', g: 140 }, { f: 'rice_boiled', g: 130 }, { f: 'salad_cabbage', g: 150 }]
        ]
      },
      sa: {
        breakfast: [
          [{ f: 'scrambled', g: 220 }, { f: 'bread_wheat', g: 60 }, { f: 'cheese', g: 30 }, { f: 'salad_cabbage', g: 150 }, { f: 'sauce_hot', g: 15 }]
        ],
        lunch: [
          [{ f: 'soup_chicken', g: 450 }, { f: 'chicken_leg_air', g: 200 }, { f: 'potato_air', g: 250 }, { f: 'mushrooms_fried', g: 70 }]
        ],
        snack: [
          [{ f: 'egg_boiled', g: 55 }],
          [{ f: 'bread_wheat', g: 60 }]
        ],
        dinner: [
          [{ f: 'pasta_flot', g: 380 }, { f: 'salad_cabbage', g: 150 }, { f: 'sauce_hot', g: 15 }],
          [{ f: 'liver_stew', g: 200 }, { f: 'rice_boiled', g: 220 }, { f: 'salad_cabbage', g: 150 }, { f: 'sauce_hot', g: 15 }],
          [{ f: 'pollock_baked', g: 220 }, { f: 'rice_boiled', g: 220 }, { f: 'salad_cabbage', g: 150 }, { f: 'sauce_hot', g: 15 }]
        ]
      }
    },
    w2: {
      title: 'Неделя 2',
      subtitle: 'Чередование',
      ks: {
        breakfast: [
          [{ f: 'casserole', g: 180 }, { f: 'sour_cream_15', g: 20 }, { f: 'coffee_milk', g: 250 }],
          [{ f: 'syrniki', g: 180 }, { f: 'sour_cream_15', g: 20 }, { f: 'coffee_milk', g: 250 }]
        ],
        lunch: [
          [{ f: 'shchi_chicken', g: 300 }, { f: 'cutlet_chicken', g: 120 }, { f: 'buckwheat_boiled', g: 120 }, { f: 'broccoli', g: 100 }]
        ],
        snack: [
          [{ f: 'kefir_25', g: 250 }, { f: 'egg_boiled', g: 55 }],
          [{ f: 'sandwich_tuna', g: 145 }]
        ],
        dinner: [
          [{ f: 'pollock_coat', g: 140 }, { f: 'potato_boiled', g: 130 }, { f: 'salad_cabbage', g: 150 }],
          [{ f: 'pilaf', g: 200 }, { f: 'salad_cabbage', g: 150 }]
        ]
      },
      sa: {
        breakfast: [
          [{ f: 'omelet_cheese', g: 270 }, { f: 'bread_wheat', g: 60 }, { f: 'sauce_hot', g: 15 }]
        ],
        lunch: [
          [{ f: 'shchi_chicken', g: 450 }, { f: 'cutlet_chicken', g: 200 }, { f: 'pasta_boiled', g: 220 }, { f: 'mushrooms_fried', g: 70 }, { f: 'sauce_hot', g: 15 }]
        ],
        snack: [
          [{ f: 'egg_boiled', g: 55 }],
          [{ f: 'bread_wheat', g: 60 }]
        ],
        dinner: [
          [{ f: 'pilaf', g: 380 }, { f: 'salad_cabbage', g: 150 }, { f: 'sauce_hot', g: 15 }],
          [{ f: 'hearts', g: 200 }, { f: 'potato_boiled', g: 230 }, { f: 'salad_cabbage', g: 150 }, { f: 'sauce_hot', g: 15 }],
          [{ f: 'pollock_coat', g: 220 }, { f: 'potato_boiled', g: 230 }, { f: 'salad_cabbage', g: 150 }, { f: 'sauce_hot', g: 15 }]
        ]
      }
    }
  };

  /* Списки покупок из файла (цена «от» и «до», Лента / Магнит) */
  var SHOPPING = {
    w1: [
      { name: 'Курица целая (тушка охлаждённая)', qty: '2 шт. (~3,8 кг)', note: 'Грудка на фарш, окорочка в аэрогриль, остов на суп', from: 880, to: 950 },
      { name: 'Печень куриная охлаждённая', qty: '600 г', note: 'Тушёная с луком — только Саше (Чт–Вс)', from: 130, to: 165 },
      { name: 'Минтай свежемороженый (тушка б/г)', qty: '1,1 кг', note: 'Запекание с луком и морковью (Чт–Вс)', from: 260, to: 310 },
      { name: 'Тунец в собственном соку', qty: '2 банки', note: 'Бутерброды и перекусы Ксюше', from: 240, to: 280 },
      { name: 'Яйца куриные С1', qty: '30 шт.', note: 'Завтраки Саше и перекусы Ксюше', from: 230, to: 270 },
      { name: 'Творог 5% в брикетах', qty: '4 шт. × 180 г', note: 'Завтраки и вечерние перекусы', from: 240, to: 280 },
      { name: 'Молоко 2,5% + сметана 15%', qty: '1 л + 300 г', note: 'Овсянка, творог, запекание рыбы', from: 165, to: 195 },
      { name: 'Сыр полутвёрдый', qty: '200 г', note: 'Бутерброды на завтрак', from: 150, to: 180 },
      { name: 'Картофель весовой', qty: '3 кг', note: 'В суп и запекание дольками', from: 120, to: 155 },
      { name: 'Капуста белокочанная', qty: '1,2 кг', note: 'Свежие салаты к обеду и ужину', from: 50, to: 65 },
      { name: 'Салат айсберг', qty: '2 кочана (~700 г)', note: 'Айсберг-салаты вместо капустного', from: 170, to: 210 },
      { name: 'Огурцы', qty: '1 кг', note: 'Айсберг-салаты', from: 140, to: 180 },
      { name: 'Помидоры', qty: '700 г', note: 'Айсберг-салаты', from: 180, to: 230 },
      { name: 'Морковь + лук репчатый', qty: '1 кг + 1 кг', note: 'Суп, фарш, печень, рыба, салат', from: 70, to: 90 },
      { name: 'Брокколи замороженная', qty: '600 г', note: 'Гарнир на пару Ксюше', from: 140, to: 170 },
      { name: 'Шампиньоны свежие', qty: '400 г', note: 'Обжарка с луком Саше', from: 120, to: 150 },
      { name: 'Крупы: гречка, рис, геркулес', qty: '800 + 800 + 500 г', note: 'Гарниры и утренняя каша', from: 190, to: 230 },
      { name: 'Макароны твёрдых сортов + хлеб', qty: '450 г + 1 шт.', note: 'По-флотски и к супу', from: 105, to: 130 },
      { name: 'Томатная паста', qty: '1 банка', note: 'В фарш и тушёную печень', from: 65, to: 85 }
    ],
    w2: [      { name: 'Курица целая (тушка охлаждённая)', qty: '2 шт. (~3,8 кг)', note: 'Грудка на котлеты, бёдра на плов, остов на щи', from: 880, to: 950 },
      { name: 'Сердечки куриные охлаждённые', qty: '600 г', note: 'Шпажки в аэрогриле — только Саше', from: 150, to: 185 },
      { name: 'Минтай свежемороженый (тушка б/г)', qty: '1,1 кг', note: 'Под овощной и сырной шубкой (Чт–Вс)', from: 260, to: 310 },
      { name: 'Тунец в собственном соку', qty: '2 банки', note: 'Салат с яйцом или тосты Ксюше', from: 240, to: 280 },
      { name: 'Яйца куриные С1', qty: '30 шт.', note: 'Омлеты Саше, в фарш, перекусы', from: 230, to: 270 },
      { name: 'Творог 5% в брикетах', qty: '4 шт. × 180 г', note: 'Запеканка или сырники Ксюше', from: 240, to: 280 },
      { name: 'Ряженка или кефир 2,5% + сметана', qty: '900 мл + 300 г', note: 'Перекусы и заправка салатов', from: 165, to: 195 },
      { name: 'Сыр полутвёрдый', qty: '200 г', note: 'Запекание рыбы и утренние тосты', from: 150, to: 180 },
      { name: 'Картофель весовой', qty: '3 кг', note: 'В щи и отварной гарнир', from: 120, to: 155 },
      { name: 'Капуста белокочанная', qty: '1,5 кг', note: 'Густые щи и свежий салат', from: 60, to: 75 },
      { name: 'Салат айсберг', qty: '2 кочана (~700 г)', note: 'Айсберг-салаты вместо капустного', from: 170, to: 210 },
      { name: 'Огурцы', qty: '1 кг', note: 'Айсберг-салаты', from: 140, to: 180 },
      { name: 'Помидоры', qty: '700 г', note: 'Айсберг-салаты', from: 180, to: 230 },
      { name: 'Морковь + лук репчатый', qty: '1 кг + 1 кг', note: 'Плов, щи, фарш, сердечки, салат', from: 70, to: 90 },
      { name: 'Цветная капуста или брокколи', qty: '600 г', note: 'Овощной гарнир Ксюше', from: 140, to: 170 },
      { name: 'Шампиньоны свежие', qty: '400 г', note: 'Запечь или обжарить Саше', from: 120, to: 150 },
      { name: 'Макароны + гречка/рис', qty: 'по надобности', note: 'Если остались с 1-й недели — экономия ~150 ₽', from: 90, to: 130 },
      { name: 'Хлеб ржано-пшеничный или батон', qty: '1–2 шт.', note: 'Бутерброды и немного в фарш для сочности', from: 60, to: 85 },
      { name: 'Чеснок + соевый соус + специи', qty: '1 набор', note: 'Маринад для сердечек и аромат плова', from: 65, to: 95 }
    ]
  };

  /* Продукты, добавленные позже (айсберг-салаты): нужны, чтобы старые списки покупок дополнились сами. */
  var SHOP_ADDED = ['Салат айсберг', 'Огурцы', 'Помидоры'].map(function (name) {
    var found = SHOPPING.w1.filter(function (i) { return i.name === name; })[0];
    return found || null;
  }).filter(function (x) { return !!x; });

  var MEALS = [
    { id: 'breakfast', name: 'Завтрак', icon: '🌅', verb: 'завтракать' },
    { id: 'lunch', name: 'Обед', icon: '🍲', verb: 'обедать' },
    { id: 'snack', name: 'Перекус', icon: '🍎', verb: 'перекусить' },
    { id: 'dinner', name: 'Ужин', icon: '🌙', verb: 'ужинать' }
  ];

  var api = {
    FOOD_CATEGORIES: FOOD_CATEGORIES,
    FOODS: FOODS,
    MENU: MENU,
    SHOPPING: SHOPPING,
    SHOP_ADDED: SHOP_ADDED,
    MEALS: MEALS
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  Object.keys(api).forEach(function (key) { root[key] = api[key]; });
})(typeof globalThis !== 'undefined' ? globalThis : window);
