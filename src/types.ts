export type CategoryType = 
  | 'all'
  | 'breakfast'
  | 'lunch'
  | 'tramezzini'
  | 'burgers'
  | 'french_toast_omelette'
  | 'snacks_sides';

export interface CafeMediaItem {
  url: string;
  type: 'image' | 'video';
}

export interface ProductSize {
  label: string;
  priceDelta: number;
  description: string;
  imageUrl?: string;
}

export interface ProductChoiceGroup {
  name: string;
  minSelections: number;
  maxSelections: number;
  options: { label: string; priceDelta: number }[];
}

export interface MenuItem {
  id: string;
  name: string;
  category: CategoryType;
  price: number; // in South African Rand (R)
  description: string;
  isPopular?: boolean;
  isSignature?: boolean;
  isVegetarian?: boolean;
  isSpicy?: boolean;
  image?: string;
  mediaItems?: CafeMediaItem[];
  tags?: string[];
  options?: string[];
  sizes?: ProductSize[];
  stockQuantity?: number | null;
  choiceGroups?: ProductChoiceGroup[];
}

export interface CoffeeDrink {
  id: string;
  name: string;
  price: number;
  description: string;
  isSignature?: boolean;
  caffeineLevel: 'high' | 'medium' | 'decaf';
  temp: 'hot' | 'iced' | 'both';
  image?: string;
  mediaItems?: CafeMediaItem[];
  flavorNotes: string[];
  sizes?: ProductSize[];
  stockQuantity?: number | null;
  choiceGroups?: ProductChoiceGroup[];
}

export interface CafeValue {
  title: string;
  description: string;
  iconName: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  favoriteDrink: string;
  image: string;
}

export interface CommunityEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  category: 'Networking' | 'Fellowship' | 'Workshop' | 'Social' | 'Youth';
  description: string;
  location: string;
  image: string;
}

export interface CateringOption {
  id: string;
  name: string;
  serves: string;
  pricePerPerson: number;
  description: string;
  popularItems: string[];
}

export interface OrderBasketItem {
  id: string;
  basketKey?: string;
  name: string;
  price: number;
  quantity: number;
  catalog?: 'menuItems' | 'coffeeDrinks';
  specialNotes?: string;
  sizeLabel?: string;
}

export interface BookingFormData {
  name: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  guests: number;
  eventType: 'Meeting' | 'Birthday' | 'Small Group' | 'Corporate Catering' | 'Other';
  notes: string;
}
