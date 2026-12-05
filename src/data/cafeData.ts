import { CafeValue, TeamMember, CommunityEvent, GalleryItem } from '../types';
import lifeCafeHeroImg from '../assets/images/life_cafe_hero_1785517584856.jpg';
import signatureDirtyChaiImg from '../assets/images/signature_dirty_chai_1785517600656.jpg';

export const BRAND_PROFILE = {
  name: 'Life Café',
  legalName: 'New Life Ministries T/A Life Café',
  tagline: 'Where Great Coffee Meets Genuine Community',
  secondaryTagline: 'Fresh food. Specialty coffee. Meaningful connection. Come in. Slow down. Stay awhile. There\'s always a seat waiting for you.',
  motto: 'We believe hospitality is ministry.',
  location: 'New Life Church Campus, Main Atrium',
  address: '1 Life Way, Community Drive, New Life Church',
  phone: '+27 (0) 11 987 6543',
  whatsapp: '+27 (0) 82 123 4567',
  email: 'info@lifecafe.co.za',
  wifiName: 'LifeCafe_Guest_Free',
  wifiPass: 'EveryoneBelongs2026',
  openingHours: [
    { day: 'Monday - Friday', hours: '07:00 AM - 05:00 PM', isOpenToday: true },
    { day: 'Saturday', hours: '08:00 AM - 04:00 PM', isOpenToday: true },
    { day: 'Sunday', hours: '08:00 AM - 02:00 PM (Fellowship Lounge)', isOpenToday: true }
  ],
  story: `Life Café was established to create a place where hospitality becomes ministry. It has grown into a vibrant gathering place serving both the church and wider community while remaining true to its purpose of serving with excellence. Nestled within the heart of New Life Church, Life Café is a welcoming community space where exceptional coffee, wholesome food, genuine connection, and faith naturally come together.`,
  mission: 'To create meaningful spaces where people experience genuine hospitality, quality food and coffee, authentic community, and the love of Christ through everyday moments.',
  vision: 'To become the preferred community café where people gather to connect, collaborate, recharge, and experience life-giving hospitality.',
  heart: `Life Café exists to build community. We believe some of life's greatest conversations happen around a table. Whether celebrating milestones, having business meetings, mentoring young people, reconnecting with old friends, or simply enjoying a great cup of coffee, we want every guest to leave feeling better than when they arrived.`
};

export const VALUES: CafeValue[] = [
  {
    title: 'Excellence',
    description: 'Serving specialty coffee and wholesome homemade meals crafted with care and highest quality standards.',
    iconName: 'Award'
  },
  {
    title: 'Genuine Hospitality',
    description: 'Every cup served, every meal prepared, and every conversation shared is an opportunity to make people feel seen, valued, and welcomed.',
    iconName: 'HeartHandshake'
  },
  {
    title: 'Integrity & Honour',
    description: 'Doing what is right in all things, respecting every guest, team member, and partner with authentic grace.',
    iconName: 'ShieldCheck'
  },
  {
    title: 'Servant Leadership',
    description: 'Leading through humble service, putting community needs first and creating an atmosphere where everyone belongs.',
    iconName: 'Users'
  },
  {
    title: 'Authentic Relationships',
    description: 'Creating space for genuine conversations, mentoring, business collaboration, and deep friendship.',
    iconName: 'MessageCircle'
  },
  {
    title: 'Everyone Feels Welcome',
    description: 'Faith that is warm and present, never pressured. A safe, peaceful haven for all walks of life.',
    iconName: 'Sparkles'
  }
];

export const WHO_WE_SERVE = [
  { title: 'Families', description: 'Kid-friendly meals, spacious seating, and warm smiles.' },
  { title: 'Professionals', description: 'Business-friendly workspace with free high-speed Wi-Fi & quiet power nooks.' },
  { title: 'Entrepreneurs', description: 'Inspiring hub for client meetings, brainstorming, and networking.' },
  { title: 'Students', description: 'Peaceful study tables, great specialty coffee, and budget-friendly meals.' },
  { title: 'Church Community', description: 'Central fellowship lounge before and after services or mid-week groups.' },
  { title: 'Visitors & Friends', description: 'A cozy haven to slow down, catch up, and savor genuine connection.' }
];

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'sam-thabo',
    name: 'Samuel Thabo',
    role: 'Head Barista & Coffee Director',
    bio: 'Passionate about extraction ratios and crafting our signature Dirty Chai. Sam has been serving smiles at Life Café for over 4 years.',
    favoriteDrink: 'Signature Dirty Chai',
    image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=600'
  },
  {
    id: 'grace-m',
    name: 'Grace Mokoena',
    role: 'Head Chef & Kitchen Manager',
    bio: 'Creator of our signature homemade bread recipe and famous chicken liver spicy sauce. Grace believes good food brings souls together.',
    favoriteDrink: 'Avo & Feta Toastie + Flat White',
    image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=600'
  },
  {
    id: 'david-k',
    name: 'David Naidoo',
    role: 'Hospitality & Community Manager',
    bio: 'Ensuring every visitor feels like family from the moment they step through our doors. David oversees functions and group bookings.',
    favoriteDrink: 'Life Cappuccino',
    image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=600'
  }
];

export const COMMUNITY_EVENTS: CommunityEvent[] = [
  {
    id: 'business-networking-breakfast',
    title: 'Entrepreneurs & Business Networking Morning',
    date: 'Every Tuesday',
    time: '07:30 AM - 09:00 AM',
    category: 'Networking',
    description: 'Connect with local business owners, freelancers, and entrepreneurs over freshly brewed coffee and breakfast platters.',
    location: 'Main Cafe Atrium & Wi-Fi Lounge',
    image: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'small-group-coffee-catchup',
    title: 'Mid-Week Fellowship & Small Group Lounge',
    date: 'Wednesdays',
    time: '10:00 AM - 12:00 PM',
    category: 'Fellowship',
    description: 'A relaxed mid-week space for Bible study groups, moms, seniors, and friends to share life and encourage one another.',
    location: 'Cozy Wood Corner',
    image: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'youth-mentorship-coffee',
    title: 'Youth & Student Coffee Jam',
    date: 'Fridays',
    time: '03:00 PM - 05:00 PM',
    category: 'Youth',
    description: 'Discounted study fuel for high school & university students! Free extra espresso shot with student ID.',
    location: 'Life Café Patio',
    image: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'sunday-fellowship-lounge',
    title: 'Sunday Service Coffee & Connection',
    date: 'Sundays',
    time: '08:00 AM - 02:00 PM',
    category: 'Social',
    description: 'Join us before and after New Life Church services for post-sermon discussions, cappuccinos, and family breakfast buns.',
    location: 'Entire Life Café & Courtyard',
    image: 'https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&q=80&w=800'
  }
];

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'gallery-1',
    title: 'Artisan Latte Art',
    category: 'coffee',
    image: lifeCafeHeroImg,
    caption: 'Our Cappuccino served in signature white ceramic with custom latte art.'
  },
  {
    id: 'gallery-2',
    title: 'Signature Dirty Chai',
    category: 'coffee',
    image: signatureDirtyChaiImg,
    caption: 'A delicious combination of authentic chai spices, espresso, and steamed milk.'
  },
  {
    id: 'gallery-3',
    title: 'Fresh Breakfast Quesadilla',
    category: 'food',
    image: 'https://images.unsplash.com/photo-1618040996337-56904b7850b9?auto=format&fit=crop&q=80&w=800',
    caption: 'Golden grilled breakfast quesadilla packed with scrambled eggs and cheese.'
  },
  {
    id: 'gallery-4',
    title: 'Warm Wooden Acoustic Interior',
    category: 'vibe',
    image: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&q=80&w=800',
    caption: 'Dark charcoal walls paired with acoustic wood slatting and warm greenery.'
  },
  {
    id: 'gallery-5',
    title: 'Sunrise Avo Toastie',
    category: 'food',
    image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&q=80&w=800',
    caption: 'Our signature homemade bread toasted with spiced avo and fried egg.'
  },
  {
    id: 'gallery-6',
    title: 'Community Gathering at Life Café',
    category: 'community',
    image: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&q=80&w=800',
    caption: 'Friends and local entrepreneurs connecting around a table.'
  }
];
