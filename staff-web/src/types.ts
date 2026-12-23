export type StaffTab =
  | 'menus'
  | 'drinks'
  | 'catering'
  | 'home'
  | 'venues'
  | 'people'
  | 'profile'
  | 'notifications'
  | 'tables';

export interface CafeTableRecord {
  id: string;
  name: string;
  capacity: number;
  status: 'open' | 'occupied';
  isActive: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type MenuCategory =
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

export interface MenuItemRecord {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  description: string;
  imageUrl: string;
  mediaItems: CafeMediaItem[];
  isPopular: boolean;
  isSignature: boolean;
  isVegetarian: boolean;
  isSpicy: boolean;
  isAvailable: boolean;
  tags: string[];
  options: string[];
  sizes: ProductSize[];
  stockQuantity: number | null;
  choiceGroups: ProductChoiceGroup[];
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CoffeeDrinkRecord {
  id: string;
  name: string;
  price: number;
  description: string;
  imageUrl: string;
  mediaItems: CafeMediaItem[];
  caffeineLevel: 'high' | 'medium' | 'decaf';
  temp: 'hot' | 'iced' | 'both';
  isSignature: boolean;
  isAvailable: boolean;
  flavorNotes: string[];
  sizes: ProductSize[];
  stockQuantity: number | null;
  choiceGroups: ProductChoiceGroup[];
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ServiceType = 'catering' | 'venue' | 'coffee_bar' | 'events';

export interface ServiceCatalogueRecord {
  id: string;
  title: string;
  serviceType: ServiceType;
  price: number;
  priceUnit: string;
  serves: string;
  description: string;
  imageUrl: string;
  mediaItems: CafeMediaItem[];
  highlights: string[];
  isActive: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MenuOrderRecord {
  id: string;
  queueNumber?: string;
  customerName: string;
  phone: string;
  notes: string;
  items: {
    id: string;
    name: string;
    price: number;
    quantity: number;
    specialNotes?: string;
    sizeLabel?: string;
  }[];
  estimatedTotal: number;
  email?: string;
  paymentStatus?: 'pending' | 'paid' | 'not_recorded' | 'refund_pending' | 'paid_refund_review' | string;
  fulfillment?: 'pickup' | 'dine-in' | 'delivery';
  deliveryAddress?: string;
  arrivalDate?: string;
  arrivalTime?: string;
  source?: 'website' | 'whatsapp' | string;
  cancellationRequested?: boolean;
  assignedChefId?: string;
  assignedChefName?: string;
  status: 'pending' | 'placed' | 'preparing' | 'prepared' | 'ready' | 'served' | 'completed' | 'confirmed' | 'cancelled';
  createdAt?: unknown;
}

export interface FunctionBookingRecord {
  id: string;
  collectionPath?: 'functionBookings' | 'cateringOrders';
  name: string;
  email: string;
  phone: string;
  eventDate: string;
  eventTime: string;
  guests: number;
  eventType: string;
  notes: string;
  selectedPlatters: string[];
  source?: 'website' | 'whatsapp' | string;
  assignedWaiterId?: string | null;
  assignedWaiterName?: string;
  assignmentStatus?: 'assigned' | 'unassigned' | string;
  status: 'pending' | 'confirmed' | 'cancelled';
  createdAt?: unknown;
}

export interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'unread' | 'read' | 'replied';
  createdAt?: unknown;
}

export interface EventRsvpRecord {
  id: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  attendeeName: string;
  createdAt?: unknown;
}

export interface StaffAccountRecord {
  id: string;
  email: string;
  displayName: string;
  role: 'owner' | 'admin';
  createdAt?: unknown;
}

export interface StaffAccessRequestRecord {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: unknown;
}

export type StaffRole = 'waiter' | 'barista' | 'chef' | 'manager' | 'host';

export interface StaffMemberRecord {
  id: string;
  name: string;
  role: StaffRole;
  phone: string;
  email: string;
  shift: string;
  isActive: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
