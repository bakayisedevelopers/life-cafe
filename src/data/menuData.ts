import { MenuItem, CoffeeDrink, CateringOption } from '../types';
import signatureDirtyChaiImg from '../assets/images/signature_dirty_chai_1785517600656.jpg';
import lifeCafeHeroImg from '../assets/images/life_cafe_hero_1785517584856.jpg';

export const MENU_ITEMS: MenuItem[] = [
  // ALL DAY BREAKFAST
  {
    id: 'life-breakfast',
    name: 'Life Breakfast',
    category: 'breakfast',
    price: 89,
    description: '2 eggs, 2 rashers of bacon, 2 mini cheese grillers, grilled tomato & a slice of toast (made with our signature homemade bread)',
    isPopular: true,
    isSignature: true,
    image: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?auto=format&fit=crop&q=80&w=800',
    tags: ['Hearty', 'Signature Bread', 'Best Seller']
  },
  {
    id: 'breakfast-quesadilla',
    name: 'Breakfast Quesadilla',
    category: 'breakfast',
    price: 95,
    description: '2 scrambled eggs, 2 cheese & bacon bits, peppers, and a dash of Life sauce served warm in a grilled tortilla wrap',
    isPopular: true,
    image: 'https://images.unsplash.com/photo-1618040996337-56904b7850b9?auto=format&fit=crop&q=80&w=800',
    tags: ['Cheesy', 'Life Sauce']
  },
  {
    id: 'breakfast-bun',
    name: 'Breakfast Bun',
    category: 'breakfast',
    price: 45,
    description: 'Egg, bacon rasher, cheddar cheese & Life sauce in a freshly baked soft breakfast bun',
    isPopular: true,
    image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&q=80&w=800',
    tags: ['Quick Bite', 'Handheld']
  },
  {
    id: 'patty-sandwich',
    name: 'Patty Sandwich',
    category: 'breakfast',
    price: 79,
    description: '2 beef or chicken patties, 2 bacon rashers, fried egg, lettuce, tomato and onion on toasted signature bread (option to add avo +R15)',
    image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&q=80&w=800',
    options: ['Beef Patties', 'Chicken Patties', 'Add Avocado (+R15)']
  },
  {
    id: 'chicken-livers-toast',
    name: 'Chicken Livers on Toast',
    category: 'breakfast',
    price: 79,
    description: '250g tender chicken livers cooked in our signature spicy sauce, served with a thick toasted slice of our signature homemade bread',
    isSpicy: true,
    isSignature: true,
    image: 'https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&q=80&w=800',
    tags: ['Spicy', 'House Special']
  },
  {
    id: 'sunrise-avo-toastie',
    name: 'Sunrise Avo Toastie',
    category: 'breakfast',
    price: 55,
    description: 'A toasted slice of our signature homemade bread served with spiced avocado mash and a perfectly fried egg',
    isVegetarian: true,
    isPopular: true,
    image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&q=80&w=800',
    tags: ['Fresh', 'Vegetarian', 'Healthy']
  },
  {
    id: 'avo-feta-delight',
    name: 'Avo & Feta Delight',
    category: 'breakfast',
    price: 69,
    description: 'Avocado, creamy feta, cherry tomatoes, cracked black pepper and drizzled extra virgin olive oil on a slice of signature homemade bread',
    isVegetarian: true,
    image: 'https://images.unsplash.com/photo-1588137378633-dea1336ce1e2?auto=format&fit=crop&q=80&w=800',
    tags: ['Vegetarian', 'Fresh Herbs']
  },
  {
    id: 'open-scramble',
    name: 'Open Scramble',
    category: 'breakfast',
    price: 52,
    description: 'Soft scrambled eggs, melted mozzarella, roasted cherry tomatoes resting on a slice of our signature homemade bread',
    isVegetarian: true,
    image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&q=80&w=800'
  },

  // FRENCH TOAST & OMELETTE
  {
    id: 'french-toast-plain',
    name: 'French Toast (Plain)',
    category: 'french_toast_omelette',
    price: 30,
    description: 'Golden grilled egg-dipped homemade bread served warm',
    isVegetarian: true,
    image: 'https://images.unsplash.com/photo-1484723091739-30a097e8f929?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'french-toast-cinnamon',
    name: 'French Toast (Cinnamon & Sugar)',
    category: 'french_toast_omelette',
    price: 39,
    description: 'Dusted with fragrant cinnamon sugar and served with butter',
    isVegetarian: true,
    isPopular: true,
    image: 'https://images.unsplash.com/photo-1484723091739-30a097e8f929?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'french-toast-bacon-syrup',
    name: 'French Toast (Bacon & Syrup)',
    category: 'french_toast_omelette',
    price: 49,
    description: 'Topped with crispy bacon rashers and drizzled with sweet maple syrup',
    isPopular: true,
    image: 'https://images.unsplash.com/photo-1484723091739-30a097e8f929?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'omelette-plain',
    name: 'Build Your Omelette (Base)',
    category: 'french_toast_omelette',
    price: 30,
    description: 'Fluffy 3-egg omelette served with a toasted slice of our signature homemade bread. Add custom fillings!',
    isVegetarian: true,
    options: ['Cheese (+R12)', 'Mushroom (+R18)', 'Avocado (+R15)', 'Ham (+R8)', 'Bacon (+R12)', 'Cheese Griller (+R8)', 'Peppers (+R10)'],
    image: 'https://images.unsplash.com/photo-1510693206972-df098062cb71?auto=format&fit=crop&q=80&w=800'
  },

  // LUNCH & MAINS (Quesadillas & Wraps)
  {
    id: 'chicken-quesadilla',
    name: 'Chicken Quesadilla',
    category: 'lunch',
    price: 129,
    description: 'Toasted tortilla wrap filled with sizzling chicken strips, bell peppers, onions, 2 melted cheeses and Life sauce. Served with salsa.',
    isPopular: true,
    isSignature: true,
    image: 'https://images.unsplash.com/photo-1599974579688-8dbdd335c77f?auto=format&fit=crop&q=80&w=800',
    tags: ['Cheesy', 'Sizzling Chicken', 'Staff Favorite']
  },
  {
    id: 'chicken-wrap',
    name: 'Chicken Wrap',
    category: 'lunch',
    price: 95,
    description: 'Sizzling grilled chicken strips wrapped in a flour tortilla with crisp lettuce, fresh cucumber, red onion and tangy Life sauce',
    isPopular: true,
    image: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'chicken-strips-fries',
    name: 'Chicken Strips & Fries',
    category: 'lunch',
    price: 75,
    description: '4 golden crispy tender chicken strips, served with 120g of seasoned golden fries and Life dipping sauce',
    image: 'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'spicy-beef-strips',
    name: 'Spicy Beef Strips',
    category: 'lunch',
    price: 119,
    description: '125g tender beef strips flash-cooked in our signature spicy house sauce, served with toasted tramezzini bread',
    isSpicy: true,
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=800',
    tags: ['Spicy Beef', 'Tramezzini Toast']
  },

  // TRAMEZZINI & BURGERS
  {
    id: 'bacon-avo-feta-tramezzini',
    name: 'Bacon, Avo & Feta Tramezzini',
    category: 'tramezzini',
    price: 149,
    description: 'Traditional Italian toasted flatbread stuffed with crispy bacon, sliced avocado, creamy feta and melted mozzarella. Served with 120g chips.',
    isPopular: true,
    isSignature: true,
    image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&q=80&w=800',
    tags: ['Gourmet', 'Served with Chips']
  },
  {
    id: 'chicken-mayo-tramezzini',
    name: 'Chicken Mayo Tramezzini',
    category: 'tramezzini',
    price: 109,
    description: 'Shredded poached chicken breast in seasoned herb mayonnaise and melted cheese inside a toasted tramezzini. Served with 120g chips.',
    image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&q=80&w=800',
    tags: ['Classic', 'Served with Chips']
  },
  {
    id: 'beef-cheese-burger',
    name: 'Beef Cheese Burger',
    category: 'burgers',
    price: 89,
    description: 'Juicy 100% pure beef patty topped with melted cheddar, crisp lettuce, tomato, onion and Life sauce on a toasted bun. Served with 120g chips.',
    isPopular: true,
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'chicken-cheese-burger',
    name: 'Chicken Cheese Burger',
    category: 'burgers',
    price: 89,
    description: 'Tender flame-grilled chicken fillet topped with cheddar cheese, fresh salad greens and Life mayo. Served with 120g chips.',
    image: 'https://images.unsplash.com/photo-1615297928064-24977384d0da?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'double-up-stack-burger',
    name: 'Double Up Stack Burger',
    category: 'burgers',
    price: 149,
    description: 'Ultimate hunger buster! 2 beef or chicken patties, 2 fried eggs, 2 bacon rashers, 2 cheese slices, lettuce, tomato and onion served with 120g chips.',
    isPopular: true,
    isSignature: true,
    image: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&q=80&w=800',
    tags: ['Mega Stack', 'Feast']
  },

  // SNACKS, SALADS & SIDES
  {
    id: 'chicken-salad',
    name: 'Chicken Salad',
    category: 'snacks_sides',
    price: 89,
    description: 'Tender grilled chicken breast served over crisp lettuce, ripe tomatoes, cucumber, onion, Kalamata olives, and creamy feta cheese',
    isPopular: true,
    image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&q=80&w=800',
    tags: ['Low Carb', 'Fresh Salad']
  },
  {
    id: 'regular-fries',
    name: 'Regular Fries (300g)',
    category: 'snacks_sides',
    price: 30,
    description: '300g portion of golden crispy hand-cut chips dusted with house seasoning',
    isVegetarian: true,
    image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'social-snack',
    name: 'Social Snack Basket',
    category: 'snacks_sides',
    price: 65,
    description: 'Crispy fries loaded with melted cheddar, crispy bacon bits, sliced jalapenos and a rich drizzle of signature Life sauce. Perfect for sharing!',
    isPopular: true,
    isSignature: true,
    isSpicy: true,
    image: 'https://images.unsplash.com/photo-1585109649139-366815a0d713?auto=format&fit=crop&q=80&w=800',
    tags: ['Loaded Fries', 'Sharing Plate']
  }
];

export const COFFEE_DRINKS: CoffeeDrink[] = [
  {
    id: 'dirty-chai',
    name: 'Signature Dirty Chai Latte',
    price: 45,
    description: 'Our pride and joy! Spiced authentic Chai infused with a rich double shot of specialty espresso and velvety micro-foamed milk.',
    isSignature: true,
    caffeineLevel: 'high',
    temp: 'both',
    image: signatureDirtyChaiImg,
    flavorNotes: ['Cinnamon', 'Cardamom', 'Rich Espresso', 'Silky Vanilla']
  },
  {
    id: 'cappuccino-superpower',
    name: 'Life Cappuccino',
    price: 38,
    description: 'Expertly pulled espresso shot topped with equal parts steamed milk and dense, creamy foam, finished with cocoa dusting or latte art.',
    isSignature: true,
    caffeineLevel: 'medium',
    temp: 'hot',
    image: lifeCafeHeroImg,
    flavorNotes: ['Dark Chocolate', 'Toasted Hazelnut', 'Smooth Crema']
  },
  {
    id: 'flat-white',
    name: 'Artisan Flat White',
    price: 38,
    description: 'Double ristretto shot integrated with micro-textured velvety milk for a strong, silky smooth coffee experience.',
    caffeineLevel: 'high',
    temp: 'hot',
    image: 'https://images.unsplash.com/photo-1577968897966-3d4325b36b61?auto=format&fit=crop&q=80&w=800',
    flavorNotes: ['Full-Bodied', 'Butterscotch', 'Caramel']
  },
  {
    id: 'espresso-single-double',
    name: 'Single / Double Espresso',
    price: 25,
    description: 'Pure 100% Arabica roast extracted to perfection with a thick golden crema layer.',
    caffeineLevel: 'high',
    temp: 'hot',
    image: 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?auto=format&fit=crop&q=80&w=800',
    flavorNotes: ['Intense', 'Fruity Acidity', 'Cocoa Finish']
  },
  {
    id: 'iced-caramel-latte',
    name: 'Iced Caramel Espresso',
    price: 46,
    description: 'Double shot espresso shaken over ice with cold milk and drizzled artisan caramel syrup.',
    caffeineLevel: 'medium',
    temp: 'iced',
    image: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&q=80&w=800',
    flavorNotes: ['Refreshing', 'Caramel Sweetness', 'Chilled Milk']
  },
  {
    id: 'iced-dirty-chai',
    name: 'Iced Dirty Chai Special',
    price: 48,
    description: 'Cold brewed chai concentrate, chilled whole or almond milk, fresh espresso shot served over ice cubes with cinnamon dusting.',
    isSignature: true,
    caffeineLevel: 'high',
    temp: 'iced',
    image: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&q=80&w=800',
    flavorNotes: ['Chilled Spices', 'Espresso Punch', 'Sweet Milk']
  },
  {
    id: 'hot-chocolate-gourmet',
    name: 'Gourmet Hot Chocolate',
    price: 40,
    description: 'Rich dark Belgian cocoa melted into creamy hot milk, topped with mini marshmallows and chocolate curls.',
    caffeineLevel: 'decaf',
    temp: 'hot',
    image: 'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?auto=format&fit=crop&q=80&w=800',
    flavorNotes: ['Decadent Dark Cocoa', 'Marshmallow Melt']
  }
];

export const CATERING_PACKAGES: CateringOption[] = [
  {
    id: 'morning-breakfast-platter',
    name: 'Morning Fellowship & Breakfast Platter',
    serves: '8 - 10 people',
    pricePerPerson: 110,
    description: 'Selection of mini breakfast quesadillas, sunrise avo toasties, mini bacon buns, and fresh fruit skewers.',
    popularItems: ['Mini Breakfast Quesadillas', 'Sunrise Avo Toasties', 'Bacon & Cheese Buns', 'Fresh Juices']
  },
  {
    id: 'business-networking-lunch',
    name: 'Business & Networking Lunch Board',
    serves: '10 - 15 people',
    pricePerPerson: 135,
    description: 'Assorted artisan tramezzinis (Bacon Avo Feta, Chicken Mayo), chicken wraps, spicy beef skewers, and regular fries.',
    popularItems: ['Assorted Tramezzinis', 'Chicken Wraps', 'Loaded Social Fries', 'Mini Brownies']
  },
  {
    id: 'coffee-bar-experience',
    name: 'Mobile Barista Coffee Station',
    serves: '20+ people',
    pricePerPerson: 65,
    description: 'Dedicated barista service serving unlimited signature Dirty Chais, cappuccinos, flat whites, and herbal teas for your function.',
    popularItems: ['Signature Dirty Chai', 'Cappuccinos with Latte Art', 'Iced Coffees', 'Artisan Teas']
  }
];
