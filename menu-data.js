export const ADDONS_LIST = [
    { id: "alt-milk", name: "Альтернативное молоко", price: 70 },
    { id: "protein-milk", name: "Протеиновое молоко", price: 75, isNew: true },
    { id: "syrup", name: "Сироп", price: 35 },
    { id: "marshmallow", name: "Маршмеллоу", price: 25 }
];

export const MENU_ITEMS = [
    {
        id: "espresso",
        category: "Чёрный кофе",
        name: "Эспрессо",
        variants: [{ label: "Стандарт", price: 170 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Tazzina_di_caff%C3%A8_a_Ventimiglia.jpg/640px-Tazzina_di_caff%C3%A8_a_Ventimiglia.jpg"
    },
    {
        id: "americano",
        category: "Чёрный кофе",
        name: "Американо",
        variants: [{ label: "Стандарт", price: 170 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/Hokitika_Cheese_and_Deli%2C_Hokitika_%283526706594%29.jpg/640px-Hokitika_Cheese_and_Deli%2C_Hokitika_%283526706594%29.jpg"
    },
    {
        id: "filter-coffee",
        category: "Чёрный кофе",
        name: "Фильтр",
        variants: [
            { label: "250 мл", price: 200 },
            { label: "350 мл", price: 230 }
        ],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/A_small_cup_of_coffee.JPG/640px-A_small_cup_of_coffee.JPG"
    },
    {
        id: "v60",
        category: "Чёрный кофе",
        name: "V60",
        variants: [{ label: "Стандарт", price: 270 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/Latte_and_dark_coffee.jpg/640px-Latte_and_dark_coffee.jpg"
    },
    {
        id: "latte",
        category: "Кофе с молоком",
        name: "Латте",
        variants: [{ label: "Стандарт", price: 220 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/98/Latte_art_3.jpg/640px-Latte_art_3.jpg"
    },
    {
        id: "cappuccino",
        category: "Кофе с молоком",
        name: "Капучино",
        variants: [
            { label: "250 мл", price: 190 },
            { label: "350 мл", price: 220 }
        ],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Cappuccino_at_Sightglass_Coffee.jpg/640px-Cappuccino_at_Sightglass_Coffee.jpg"
    },
    {
        id: "flat-white",
        category: "Кофе с молоком",
        name: "Флэт Уайт",
        variants: [{ label: "Стандарт", price: 220 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c0/Flat_white_coffee_with_feather_pattern.jpg/640px-Flat_white_coffee_with_feather_pattern.jpg"
    },
    {
        id: "raf-classic",
        category: "Кофе с молоком",
        name: "Раф Классика",
        variants: [{ label: "Стандарт", price: 250 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d8/Caffe_Latte_at_Pulse_Cafe.jpg/640px-Caffe_Latte_at_Pulse_Cafe.jpg"
    },
    {
        id: "ice-latte",
        category: "Холодный кофе",
        name: "Айс Латте",
        variants: [{ label: "Стандарт", price: 220 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/Iced_Latte.jpg/640px-Iced_Latte.jpg"
    },
    {
        id: "ice-cappuccino",
        category: "Холодный кофе",
        name: "Айс Капучино",
        variants: [{ label: "Стандарт", price: 220 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/88/Iced_coffee_with_milk.jpg/640px-Iced_coffee_with_milk.jpg"
    },
    {
        id: "espresso-tonic",
        category: "Холодный кофе",
        name: "Эспрессо Тоник",
        variants: [{ label: "Стандарт", price: 230 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/41/Espresso_tonic.jpg/640px-Espresso_tonic.jpg"
    },
    {
        id: "pomegranate-tonic",
        category: "Холодный кофе",
        name: "Гранатовый Тоник",
        variants: [{ label: "Стандарт", price: 250 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/14/Pomegranate_juice.jpg/640px-Pomegranate_juice.jpg"
    },
    {
        id: "cola-tonic",
        category: "Холодный кофе",
        name: "Кола Тоник",
        variants: [{ label: "Стандарт", price: 250 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f6/15-09-26-RalfR-WLC-0098.jpg/640px-15-09-26-RalfR-WLC-0098.jpg"
    },
    {
        id: "bumble-juice",
        category: "Холодный кофе",
        name: "Бамбл Сок (апельсин, гранат, ананас)",
        variants: [{ label: "Стандарт", price: 230 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Orangejuice.jpg/640px-Orangejuice.jpg"
    },
    {
        id: "bumble-fresh",
        category: "Холодный кофе",
        name: "Бамбл Фреш (апельсин)",
        variants: [{ label: "Стандарт", price: 270 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Orange_juice_1.jpg/640px-Orange_juice_1.jpg"
    },
    {
        id: "ice-coffee-icecream",
        category: "Холодный кофе",
        name: "Айс Кофе с мороженым",
        variants: [{ label: "Стандарт", price: 270 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6b/Affogato_al_Caffe.jpg/640px-Affogato_al_Caffe.jpg"
    },
    {
        id: "ice-coffee-urbech",
        category: "Холодный кофе",
        name: "Айс Кофе с мороженым и урбечом",
        variants: [{ label: "Стандарт", price: 280 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6b/Affogato_al_Caffe.jpg/640px-Affogato_al_Caffe.jpg"
    },
    {
        id: "peach-latte",
        category: "Авторский кофе",
        name: "Персиковый Латте",
        variants: [{ label: "Стандарт", price: 250 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/98/Latte_art_3.jpg/640px-Latte_art_3.jpg"
    },
    {
        id: "raspberry-white-choc-latte",
        category: "Авторский кофе",
        name: "Латте Малина-Белый шоколад",
        variants: [{ label: "Стандарт", price: 250 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d8/Caffe_Latte_at_Pulse_Cafe.jpg/640px-Caffe_Latte_at_Pulse_Cafe.jpg"
    },
    {
        id: "pistachio-raf",
        category: "Авторский кофе",
        name: "Фисташковый Раф",
        variants: [{ label: "Стандарт", price: 270 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Cappuccino_at_Sightglass_Coffee.jpg/640px-Cappuccino_at_Sightglass_Coffee.jpg"
    },
    {
        id: "peanut-raf",
        category: "Авторский кофе",
        name: "Раф Арахис",
        variants: [{ label: "Стандарт", price: 270 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c0/Flat_white_coffee_with_feather_pattern.jpg/640px-Flat_white_coffee_with_feather_pattern.jpg"
    },
    {
        id: "halva-raf",
        category: "Авторский кофе",
        name: "Раф Халва",
        variants: [{ label: "Стандарт", price: 270 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/98/Latte_art_3.jpg/640px-Latte_art_3.jpg"
    },
    {
        id: "urbech-raf",
        category: "Авторский кофе",
        name: "Раф с урбечом",
        variants: [{ label: "Стандарт", price: 270 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d8/Caffe_Latte_at_Pulse_Cafe.jpg/640px-Caffe_Latte_at_Pulse_Cafe.jpg"
    },
    {
        id: "fresh-orange",
        category: "Фреши",
        name: "Апельсин",
        variants: [{ label: "Стандарт", price: 270 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Orange_juice_1.jpg/640px-Orange_juice_1.jpg"
    },
    {
        id: "fresh-grapefruit",
        category: "Фреши",
        name: "Грейпфрут",
        variants: [{ label: "Стандарт", price: 270 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5d/Grapefruit_juice.jpg/640px-Grapefruit_juice.jpg"
    },
    {
        id: "cocoa-classic",
        category: "Какао",
        name: "Классический какао",
        variants: [{ label: "Стандарт", price: 180 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Hot_chocolate_with_marshmallows.jpg/640px-Hot_chocolate_with_marshmallows.jpg"
    },
    {
        id: "cocoa-banana",
        category: "Какао",
        name: "Какао банан",
        variants: [{ label: "Стандарт", price: 210 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/Hot_chocolate.jpg/640px-Hot_chocolate.jpg"
    },
    {
        id: "cocoa-pistachio",
        category: "Какао",
        name: "Фисташковый какао",
        variants: [{ label: "Стандарт", price: 220 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Hot_chocolate_with_marshmallows.jpg/640px-Hot_chocolate_with_marshmallows.jpg"
    },
    {
        id: "matcha-classic",
        category: "Матча",
        name: "Классическая матча",
        variants: [{ label: "Стандарт", price: 220 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d9/Matcha_latte.jpg/640px-Matcha_latte.jpg"
    },
    {
        id: "matcha-bumble-peach",
        category: "Матча",
        name: "Матча Бамбл Персик",
        variants: [
            { label: "Сок", price: 230 },
            { label: "Фреш", price: 270 }
        ],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d9/Matcha_latte.jpg/640px-Matcha_latte.jpg"
    },
    {
        id: "milkshake-vanilla",
        category: "Молочные коктейли",
        name: "Ваниль",
        variants: [{ label: "Стандарт", price: 230 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/68/Strawberry_milk_shake_%28cropped%29.jpg/640px-Strawberry_milk_shake_%28cropped%29.jpg"
    },
    {
        id: "milkshake-bounty",
        category: "Молочные коктейли",
        name: "Баунти",
        variants: [{ label: "Стандарт", price: 250 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/Chocolate_milkshake.jpg/640px-Chocolate_milkshake.jpg"
    },
    {
        id: "milkshake-snickers",
        category: "Молочные коктейли",
        name: "Сникерс",
        variants: [{ label: "Стандарт", price: 250 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/Chocolate_milkshake.jpg/640px-Chocolate_milkshake.jpg"
    },
    {
        id: "lemonade-pineapple-basil",
        category: "Лимонады",
        name: "Ананас-Базилик",
        variants: [{ label: "Стандарт", price: 250 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/Lemonade_-_27683815544.jpg/640px-Lemonade_-_27683815544.jpg"
    },
    {
        id: "lemonade-kiwi-apple",
        category: "Лимонады",
        name: "Киви-Яблоко",
        variants: [{ label: "Стандарт", price: 250 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/Lemonade_-_27683815544.jpg/640px-Lemonade_-_27683815544.jpg"
    },
    {
        id: "lemonade-sorrel-orange",
        category: "Лимонады",
        name: "Щавель-Апельсин",
        isNew: true,
        variants: [{ label: "Стандарт", price: 270 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Orangejuice.jpg/640px-Orangejuice.jpg"
    },
    {
        id: "smoothie-apple-spinach",
        category: "Смузи",
        name: "Яблоко-Шпинат",
        variants: [
            { label: "300 мл", price: 230 },
            { label: "400 мл", price: 280 }
        ],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0c/Kiwi_smoothie.jpg/640px-Kiwi_smoothie.jpg"
    },
    {
        id: "smoothie-mango-spinach",
        category: "Смузи",
        name: "Манго-Шпинат",
        variants: [
            { label: "300 мл", price: 230 },
            { label: "400 мл", price: 280 }
        ],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Mango_smoothie.jpg/640px-Mango_smoothie.jpg"
    },
    {
        id: "smoothie-blueberry",
        category: "Смузи",
        name: "Черничный",
        variants: [
            { label: "300 мл", price: 230 },
            { label: "400 мл", price: 280 }
        ],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/Blueberry_smoothie.jpg/640px-Blueberry_smoothie.jpg"
    },
    {
        id: "smoothie-protein",
        category: "Смузи",
        name: "Протеиновый",
        variants: [
            { label: "300 мл", price: 230 },
            { label: "400 мл", price: 280 }
        ],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/Chocolate_milkshake.jpg/640px-Chocolate_milkshake.jpg"
    },
    {
        id: "tea-assam",
        category: "Чаи",
        name: "Ассам",
        variants: [{ label: "Чайник", price: 120 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/37/Nice_Cup_of_Tea.jpg/640px-Nice_Cup_of_Tea.jpg"
    },
    {
        id: "tea-sencha",
        category: "Чаи",
        name: "Сенча",
        variants: [{ label: "Чайник", price: 120 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5b/Green_tea_3_appearances.jpg/640px-Green_tea_3_appearances.jpg"
    },
    {
        id: "tea-buckwheat",
        category: "Чаи",
        name: "Гречишный",
        variants: [{ label: "Чайник", price: 130 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/37/Nice_Cup_of_Tea.jpg/640px-Nice_Cup_of_Tea.jpg"
    },
    {
        id: "tea-herbal",
        category: "Чаи",
        name: "Травяной",
        variants: [{ label: "Чайник", price: 130 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5b/Green_tea_3_appearances.jpg/640px-Green_tea_3_appearances.jpg"
    },
    {
        id: "tea-antigrippin",
        category: "Чаи",
        name: "Антигриппин",
        variants: [{ label: "Авторский", price: 240 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/Lemonade_-_27683815544.jpg/640px-Lemonade_-_27683815544.jpg"
    },
    {
        id: "tea-sea-buckthorn",
        category: "Чаи",
        name: "Облепиховый",
        variants: [{ label: "Авторский", price: 240 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Orangejuice.jpg/640px-Orangejuice.jpg"
    },
    {
        id: "tea-warm-evening",
        category: "Чаи",
        name: "Тёплый вечер",
        variants: [{ label: "Авторский", price: 240 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/37/Nice_Cup_of_Tea.jpg/640px-Nice_Cup_of_Tea.jpg"
    },
    {
        id: "tea-mulled-wine",
        category: "Чаи",
        name: "Глинтвейн",
        isNew: true,
        variants: [{ label: "Авторский", price: 260 }],
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/Gl%C3%BChwein.jpg/640px-Gl%C3%BChwein.jpg"
    }
];
