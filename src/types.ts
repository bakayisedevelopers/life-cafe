export type CategoryType = 
  | 'all'
  | 'breakfast'
  | 'lunch'
  | 'tramezzini'
  | 'burgers'
  | 'french_toast_omelette'
  | 'snacks_sides';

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
  tags?: string[];
  options?: string[];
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
  flavorNotes: string[];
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

export interface GalleryItem {
  id: string;
  title: string;
  category: 'coffee' | 'food' | 'vibe' | 'community';
  image: string;
  caption: string;
}

export interface CateringOption {
  id: string;
  name: string;
  serves: string;
  pricePerPerson: number;
  description: string;
  popularItems: string[];
}

export interface InquiryBasketItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  specialNotes?: string;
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
