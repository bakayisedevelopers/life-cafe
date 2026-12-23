import type { CafeMediaItem } from '../types';
import lifeBreakfastImg from '../assets/images/reel_life_breakfast_1796505828843.jpg';
import chickenQuesadillaImg from '../assets/images/reel_chicken_quesadilla_1796505829960.jpg';
import gourmetBurgerImg from '../assets/images/reel_gourmet_burger_1796505830176.jpg';
import cateringPlatterImg from '../assets/images/reel_catering_platter_1796505830495.jpg';
import cateringMorningImg from '../assets/images/catering_morning_platter_1796508921929.jpg';
import venueMainAtriumImg from '../assets/images/venue_main_atrium_1796508920569.jpg';
import venueWoodCornerImg from '../assets/images/venue_wood_corner_1796508921303.jpg';
import venueOutdoorPatioImg from '../assets/images/venue_outdoor_patio_1796508921076.jpg';
import icedEspressoImg from '../assets/images/reel_iced_espresso_1796508286020.jpg';
import artisanFlatWhiteImg from '../assets/images/reel_artisan_flatwhite_1796508286686.jpg';
import signatureDirtyChaiImg from '../assets/images/signature_dirty_chai_1785517600656.jpg';
import lifeCafeHeroImg from '../assets/images/life_cafe_hero_1785517584856.jpg';

import lifeBreakfastVideo from '../assets/videos/life_breakfast_reel.mp4';
import dirtyChaiVideo from '../assets/videos/dirty_chai_reel.mp4';
import gourmetBurgerVideo from '../assets/videos/gourmet_burger_reel.mp4';

export interface ReelChoiceOption {
  label: string;
  priceDelta: number;
}

export interface ReelCommentSeed {
  id: string;
  author: string;
  text: string;
  timeLabel: string;
}

export interface ReelFeedItem {
  id: string;
  kind: 'dish' | 'drink' | 'venue' | 'catering';
  categoryLabel: string;
  title: string;
  description: string;
  price: number;
  priceUnit?: string;
  mediaType: 'video' | 'image';
  videoUrl?: string;
  image: string;
  mediaItems?: CafeMediaItem[];
  choices?: ReelChoiceOption[];
  sizes?: import('../types').ProductSize[];
  stockQuantity?: number | null;
  choiceGroups?: import('../types').ProductChoiceGroup[];
  initialLikes: number;
  initialComments: ReelCommentSeed[];
  orderLabel: string;
  targetTab?: string;
}

export const REEL_FEED_ITEMS: ReelFeedItem[] = [
  {
    id: 'reel-life-breakfast',
    kind: 'dish',
    categoryLabel: 'All-Day Breakfast',
    title: 'Life Breakfast',
    description:
      '2 farm eggs, 2 rashers of crispy bacon, 2 mini cheese grillers, blistered vine tomato, and thick toasted signature homemade bread.',
    price: 89,
    mediaType: 'video',
    videoUrl: lifeBreakfastVideo,
    image: lifeBreakfastImg,
    choices: [
      { label: 'Classic Plate', priceDelta: 0 },
      { label: 'Add Avocado', priceDelta: 15 },
      { label: 'Extra Bacon', priceDelta: 12 },
    ],
    initialLikes: 148,
    initialComments: [
      {
        id: 'seed-1',
        author: 'Thabo M.',
        text: 'The homemade toast makes this the best breakfast in Pretoria.',
        timeLabel: '2d ago',
      },
      {
        id: 'seed-2',
        author: 'Carla V.',
        text: 'Ordered with avo on Sunday morning—worth every cent.',
        timeLabel: '5h ago',
      },
    ],
    orderLabel: 'Order Dish',
  },
  {
    id: 'reel-dirty-chai',
    kind: 'drink',
    categoryLabel: 'Signature Drinks',
    title: 'Signature Dirty Chai Latte',
    description:
      'Authentic spiced masala chai infused with a double shot of 100% Arabica espresso and silky micro-foamed milk dusted with cinnamon.',
    price: 45,
    mediaType: 'video',
    videoUrl: dirtyChaiVideo,
    image: signatureDirtyChaiImg,
    choices: [
      { label: 'Full Cream', priceDelta: 0 },
      { label: 'Oat Milk', priceDelta: 12 },
      { label: 'Almond Milk', priceDelta: 12 },
      { label: 'Iced Over Ice', priceDelta: 3 },
    ],
    initialLikes: 214,
    initialComments: [
      {
        id: 'seed-3',
        author: 'Leanne K.',
        text: 'Oat milk Dirty Chai is my daily ritual before meetings.',
        timeLabel: '1d ago',
      },
    ],
    orderLabel: 'Order Drink',
  },
  {
    id: 'reel-iced-caramel-espresso',
    kind: 'drink',
    categoryLabel: 'Iced Coffee & Cold Brews',
    title: 'Iced Caramel Espresso',
    description:
      'Double shot 100% Arabica espresso shaken over crystal ice with chilled milk and drizzled artisan caramel syrup.',
    price: 46,
    mediaType: 'image',
    image: icedEspressoImg,
    choices: [
      { label: 'Full Cream', priceDelta: 0 },
      { label: 'Oat Milk', priceDelta: 12 },
      { label: 'Extra Espresso Shot', priceDelta: 10 },
    ],
    initialLikes: 162,
    initialComments: [
      {
        id: 'seed-8',
        author: 'Amahle Z.',
        text: 'Crisp, smooth caramel finish—perfect for warm Pretoria afternoons.',
        timeLabel: '1d ago',
      },
    ],
    orderLabel: 'Order Drink',
  },
  {
    id: 'reel-chicken-quesadilla',
    kind: 'dish',
    categoryLabel: 'Lunch & Mains',
    title: 'Chicken Quesadilla',
    description:
      'Toasted flour tortilla loaded with sizzling spiced chicken strips, bell peppers, onions, two melted cheeses, Life sauce, and fresh salsa.',
    price: 129,
    mediaType: 'image',
    image: chickenQuesadillaImg,
    choices: [
      { label: 'Standard', priceDelta: 0 },
      { label: 'Add Fries (120g)', priceDelta: 18 },
      { label: 'Extra Cheese', priceDelta: 12 },
    ],
    initialLikes: 96,
    initialComments: [
      {
        id: 'seed-4',
        author: 'Daniel R.',
        text: 'Crispy outside and generous filling—easily feeds two for lunch.',
        timeLabel: '3d ago',
      },
    ],
    orderLabel: 'Order Dish',
  },
  {
    id: 'reel-artisan-flat-white',
    kind: 'drink',
    categoryLabel: 'Signature Drinks',
    title: 'Artisan Flat White',
    description:
      'Double ristretto shot integrated with micro-textured velvety milk for a strong, silky-smooth coffee experience.',
    price: 38,
    mediaType: 'image',
    image: artisanFlatWhiteImg,
    choices: [
      { label: 'Regular Milk', priceDelta: 0 },
      { label: 'Oat Milk', priceDelta: 12 },
      { label: 'Almond Milk', priceDelta: 12 },
    ],
    initialLikes: 118,
    initialComments: [
      {
        id: 'seed-9',
        author: 'Hendrik P.',
        text: 'Velvety micro-foam every single time. Proper double ristretto pull.',
        timeLabel: '3d ago',
      },
    ],
    orderLabel: 'Order Drink',
  },
  {
    id: 'reel-double-up-burger',
    kind: 'dish',
    categoryLabel: 'Gourmet Burgers',
    title: 'Double Up Stack Burger',
    description:
      'Two stacked patties, two fried eggs, two bacon rashers, double aged cheddar, crisp greens, and 120g hand-cut golden fries.',
    price: 149,
    mediaType: 'video',
    videoUrl: gourmetBurgerVideo,
    image: gourmetBurgerImg,
    choices: [
      { label: 'Double Beef', priceDelta: 0 },
      { label: 'Double Chicken', priceDelta: 0 },
      { label: 'Add Jalapeños', priceDelta: 8 },
    ],
    initialLikes: 173,
    initialComments: [
      {
        id: 'seed-5',
        author: 'Kagiso N.',
        text: 'Proper double stack. The house sauce ties it all together.',
        timeLabel: '4d ago',
      },
    ],
    orderLabel: 'Order Dish',
  },
  {
    id: 'reel-life-cappuccino',
    kind: 'drink',
    categoryLabel: 'Barista Classics',
    title: 'Life Cappuccino',
    description:
      'Precision-pulled 100% Arabica espresso crowned with velvety micro-textured steamed milk and custom latte art in our signature ceramic cup.',
    price: 38,
    mediaType: 'image',
    image: lifeCafeHeroImg,
    choices: [
      { label: 'Regular Cup', priceDelta: 0 },
      { label: 'Double Shot', priceDelta: 10 },
      { label: 'Oat Milk', priceDelta: 12 },
    ],
    initialLikes: 129,
    initialComments: [
      {
        id: 'seed-7',
        author: 'Pieter S.',
        text: 'Always balanced, never bitter. Great spot to work with free Wi-Fi.',
        timeLabel: '2d ago',
      },
    ],
    orderLabel: 'Order Drink',
  },
  {
    id: 'reel-venue-preview',
    kind: 'venue',
    categoryLabel: 'Other Services · Venue',
    title: 'Main Atrium & Private Spaces',
    description:
      'Host up to 60 guests in our acoustic wood-slat atrium, cozy corner lounge, or sunlit patio with free high-speed Wi-Fi and barista service.',
    price: 0,
    priceUnit: 'custom hire',
    mediaType: 'image',
    image: venueMainAtriumImg,
    choices: [
      { label: 'Up to 60 Guests', priceDelta: 0 },
      { label: 'Free High-Speed Wi-Fi', priceDelta: 0 },
    ],
    initialLikes: 112,
    initialComments: [
      {
        id: 'seed-10',
        author: 'Nomsa D.',
        text: 'Hosted our leadership morning in the atrium—warm atmosphere and seamless coffee.',
        timeLabel: '4d ago',
      },
    ],
    orderLabel: 'Explore Venue',
    targetTab: 'venue',
  },
  {
    id: 'reel-catering-board',
    kind: 'catering',
    categoryLabel: 'Other Services · Catering',
    title: 'Business & Networking Lunch Board',
    description:
      'Gourmet catering platters featuring Bacon, Avo & Feta tramezzinis, grilled chicken wraps, fresh fruit, and barista coffee service for your group.',
    price: 135,
    priceUnit: 'per person',
    mediaType: 'image',
    image: cateringPlatterImg,
    choices: [
      { label: '10 Guests Board', priceDelta: 0 },
      { label: 'Add Coffee Bar (+R65/pp)', priceDelta: 65 },
    ],
    initialLikes: 84,
    initialComments: [
      {
        id: 'seed-6',
        author: 'Nomsa D.',
        text: 'Booked the atrium seating and lunch boards for 24 colleagues—seamless!',
        timeLabel: '1w ago',
      },
    ],
    orderLabel: 'Explore Catering',
    targetTab: 'catering',
  },
];

export const VENUE_REEL_ITEMS: ReelFeedItem[] = [
  {
    id: 'venue-main-atrium',
    kind: 'venue',
    categoryLabel: 'Venue · Main Space',
    title: 'Main Café Atrium',
    description:
      'Acoustic timber-slat architecture with long oak tables for up to 60 guests, dedicated power points, and free high-speed guest Wi-Fi.',
    price: 1500,
    priceUnit: 'half-day venue hire',
    mediaType: 'image',
    image: venueMainAtriumImg,
    choices: [
      { label: 'Half-Day (4 hrs)', priceDelta: 0 },
      { label: 'Full-Day (8 hrs)', priceDelta: 1000 },
      { label: 'Add Barista Welcome', priceDelta: 650 },
    ],
    initialLikes: 134,
    initialComments: [
      {
        id: 'vseed-1',
        author: 'Tshepo L.',
        text: 'Our Tuesday entrepreneurs morning runs smoothly here every week.',
        timeLabel: '2d ago',
      },
    ],
    orderLabel: 'Book Main Atrium',
  },
  {
    id: 'venue-wood-corner',
    kind: 'venue',
    categoryLabel: 'Venue · Intimate Nook',
    title: 'Cozy Wood Corner Lounge',
    description:
      'Plush leather seating and dark oak tables tucked beside warm sconce lighting for 6 to 14 guests—ideal for client meetings and small groups.',
    price: 650,
    priceUnit: '2-hour reservation',
    mediaType: 'image',
    image: venueWoodCornerImg,
    choices: [
      { label: '2 Hours', priceDelta: 0 },
      { label: 'Half-Day (4 hrs)', priceDelta: 450 },
      { label: 'Add Filter Coffee Jug', priceDelta: 180 },
    ],
    initialLikes: 109,
    initialComments: [
      {
        id: 'vseed-2',
        author: 'Marelize B.',
        text: 'Quiet, private, and great espresso within arm’s reach.',
        timeLabel: '3d ago',
      },
    ],
    orderLabel: 'Reserve Wood Corner',
  },
  {
    id: 'venue-outdoor-patio',
    kind: 'venue',
    categoryLabel: 'Venue · Courtyard',
    title: 'Life Café Patio & Courtyard',
    description:
      'Open-air timber pergola courtyard framed by olive trees and zebra tile accents—seats 15 to 35 guests for celebrations and weekend socials.',
    price: 1200,
    priceUnit: 'half-day patio hire',
    mediaType: 'image',
    image: venueOutdoorPatioImg,
    choices: [
      { label: 'Morning Slot', priceDelta: 0 },
      { label: 'Afternoon Slot', priceDelta: 0 },
      { label: 'Full Courtyard', priceDelta: 800 },
    ],
    initialLikes: 141,
    initialComments: [
      {
        id: 'vseed-3',
        author: 'Kabelo M.',
        text: 'Booked the courtyard for a milestone brunch—the sunlight is unreal.',
        timeLabel: '5d ago',
      },
    ],
    orderLabel: 'Book Courtyard Patio',
  },
  {
    id: 'venue-hospitality-experience',
    kind: 'venue',
    categoryLabel: 'Venue · Hosted Hospitality',
    title: 'All-Day Café & Fellowship Access',
    description:
      'Reserve dedicated group tables with live barista service from our espresso bar, complimentary Wi-Fi, and custom meal pre-orders.',
    price: 450,
    priceUnit: 'table setup deposit',
    mediaType: 'video',
    videoUrl: dirtyChaiVideo,
    image: signatureDirtyChaiImg,
    choices: [
      { label: '8–12 Guests', priceDelta: 0 },
      { label: '15–25 Guests', priceDelta: 300 },
    ],
    initialLikes: 98,
    initialComments: [
      {
        id: 'vseed-4',
        author: 'Ruan V.',
        text: 'Pre-ordered Dirty Chais for our whole team arrival—zero wait time.',
        timeLabel: '1w ago',
      },
    ],
    orderLabel: 'Reserve Group Space',
  },
];

export const CATERING_REEL_ITEMS: ReelFeedItem[] = [
  {
    id: 'catering-morning-platter',
    kind: 'catering',
    categoryLabel: 'Catering · Breakfast Spread',
    title: 'Morning Fellowship & Breakfast Platter',
    description:
      'Selection of mini breakfast quesadillas, sunrise avo toasties, mini bacon breakfast buns, buttery croissants, and fresh seasonal fruit skewers.',
    price: 110,
    priceUnit: 'per person',
    mediaType: 'image',
    image: cateringMorningImg,
    choices: [
      { label: 'Min 8 Guests', priceDelta: 0 },
      { label: 'Add Fresh Juices', priceDelta: 25 },
      { label: 'Add Filter Coffee', priceDelta: 30 },
    ],
    initialLikes: 156,
    initialComments: [
      {
        id: 'cseed-1',
        author: 'Zanele K.',
        text: 'Ordered for our 9am board meeting—everyone raved about the avo toasties.',
        timeLabel: '2d ago',
      },
    ],
    orderLabel: 'Book Breakfast Platter',
  },
  {
    id: 'catering-business-lunch',
    kind: 'catering',
    categoryLabel: 'Catering · Lunch Boards',
    title: 'Business & Networking Lunch Board',
    description:
      'Assorted artisan tramezzinis (Bacon Avo Feta & Chicken Mayo), grilled chicken wraps, spicy beef skewers, loaded fries, and mini brownies.',
    price: 135,
    priceUnit: 'per person',
    mediaType: 'image',
    image: cateringPlatterImg,
    choices: [
      { label: '10–15 Guests', priceDelta: 0 },
      { label: '20+ Guests', priceDelta: 0 },
      { label: 'Add Coffee Bar', priceDelta: 65 },
    ],
    initialLikes: 142,
    initialComments: [
      {
        id: 'cseed-2',
        author: 'Nomsa D.',
        text: 'Generous portions and crisp tramezzinis even an hour into the workshop.',
        timeLabel: '4d ago',
      },
    ],
    orderLabel: 'Book Lunch Board',
  },
  {
    id: 'catering-barista-station',
    kind: 'catering',
    categoryLabel: 'Catering · Live Espresso Bar',
    title: 'Mobile Barista Coffee Station',
    description:
      'Dedicated Life Café barista serving unlimited Signature Dirty Chais, cappuccinos with latte art, flat whites, iced coffees, and artisan teas.',
    price: 65,
    priceUnit: 'per person',
    mediaType: 'video',
    videoUrl: dirtyChaiVideo,
    image: signatureDirtyChaiImg,
    choices: [
      { label: '20+ Guests', priceDelta: 0 },
      { label: 'Include Oat & Almond Milk', priceDelta: 15 },
    ],
    initialLikes: 189,
    initialComments: [
      {
        id: 'cseed-3',
        author: 'Johan W.',
        text: 'Having a live Dirty Chai barista at our conference was the highlight of the day.',
        timeLabel: '5d ago',
      },
    ],
    orderLabel: 'Book Barista Station',
  },
  {
    id: 'catering-feast-burgers',
    kind: 'catering',
    categoryLabel: 'Catering · Celebration Feast',
    title: 'Gourmet Burger & Loaded Fries Feast',
    description:
      'Crowd-pleasing platter spread of mini gourmet beef & chicken cheese burgers, sizzling chicken strips, and loaded Social Snack fries.',
    price: 145,
    priceUnit: 'per person',
    mediaType: 'video',
    videoUrl: gourmetBurgerVideo,
    image: gourmetBurgerImg,
    choices: [
      { label: 'Beef & Chicken Mix', priceDelta: 0 },
      { label: 'Halal Chicken Only', priceDelta: 0 },
      { label: 'Add Soft Drinks', priceDelta: 25 },
    ],
    initialLikes: 164,
    initialComments: [
      {
        id: 'cseed-4',
        author: 'Sipho N.',
        text: 'Ordered for our team year-end lunch—hot, stacked, and zero leftovers.',
        timeLabel: '1w ago',
      },
    ],
    orderLabel: 'Book Celebration Feast',
  },
];
