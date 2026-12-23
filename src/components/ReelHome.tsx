import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Coffee,
  Copy,
  Heart,
  HelpCircle,
  LoaderCircle,
  Menu as MenuIcon,
  MessageCircle,
  Pause,
  Play,
  Send,
  Share2,
  ShoppingBag,
  Volume2,
  VolumeX,
  Wifi,
  X,
  UserRound,
} from 'lucide-react';
import { LifeCafeLogo } from './Logo';
import { BRAND_PROFILE } from '../data/cafeData';
import { useCafeOpenStatus } from '../useCafeOpenStatus';
import {
  ReelCommentSeed,
  ReelFeedItem,
} from '../data/reelData';
import {
  fetchLiveCoffeeDrinks,
  fetchLiveMenuItems,
  fetchLiveServiceCatalogues,
  fetchLiveStorageMedia,
  LiveServiceCatalogue,
  LiveStorageMedia,
  loadReelComments,
  submitContactMessage,
  submitFunctionBooking,
  submitReelComment,
} from '../firebase';
import type { CoffeeDrink, MenuItem } from '../types';
import type { CafeMediaItem } from '../types';

function resolveReelMedia(authored: CafeMediaItem[] | undefined, image: string | undefined, fallbackVideo: string | undefined, fallbackImage: string): CafeMediaItem[] {
  const curated = Array.isArray(authored) ? authored.filter((media) => media?.url && (media.type === 'image' || media.type === 'video')).slice(0, 12) : [];
  if (curated.length) return curated;
  const legacy: CafeMediaItem[] = [];
  if (fallbackVideo) legacy.push({ url: fallbackVideo, type: 'video' });
  const imageUrl = image || fallbackImage;
  if (imageUrl && !legacy.some((media) => media.url === imageUrl)) legacy.push({ url: imageUrl, type: 'image' });
  return legacy;
}

interface ReelHomeProps {
  mode?: 'home' | 'venue' | 'catering';
  onNavigate: (tab: string) => void;
  onAddToBasket: (
    item: { id: string; name: string; price: number; catalog?: 'menuItems' | 'coffeeDrinks' },
    quantity?: number,
    option?: string
  ) => void;
  basketCount: number;
  onOpenBasket: () => void;
  onOpenBooking: () => void;
  onOpenAccount: () => void;
}

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.8 14.07c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.94-4.36-.14-.19-1.18-1.57-1.18-3s.75-2.13 1.01-2.42c.27-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.15.07.15.12.32.02.51-.1.19-.15.32-.3.49-.15.17-.31.38-.44.51-.14.14-.29.3-.13.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.42.29.15.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.15.27.1 1.69.8 1.98.94.29.15.48.22.55.34.07.12.07.7-.17 1.38z" />
  </svg>
);

export const ReelHome: React.FC<ReelHomeProps> = ({
  mode = 'home',
  onNavigate,
  onAddToBasket,
  basketCount,
  onOpenBasket,
  onOpenBooking,
  onOpenAccount,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Record<string, HTMLElement | null>>({});
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const descRef = useRef<HTMLParagraphElement | null>(null);
  const suppressClickUntilRef = useRef<number>(0);
  const snapRestoreTimeoutRef = useRef<number | null>(null);

  const [liveServices, setLiveServices] = useState<LiveServiceCatalogue[]>([]);
  const [liveMenuItems, setLiveMenuItems] = useState<MenuItem[]>([]);
  const [liveDrinks, setLiveDrinks] = useState<CoffeeDrink[]>([]);
  const [orderItem, setOrderItem] = useState<ReelFeedItem | null>(null);
  const [orderSize, setOrderSize] = useState('');
  const [orderChoice, setOrderChoice] = useState('');
  const [orderGroupSelections, setOrderGroupSelections] = useState<Record<string, string[]>>({});
  const [storageMedia, setStorageMedia] = useState<LiveStorageMedia>({
    videos: [],
    images: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      fetchLiveServiceCatalogues(),
      fetchLiveMenuItems(),
      fetchLiveCoffeeDrinks(),
      fetchLiveStorageMedia(),
    ])
      .then(([services, menus, drinks, media]) => {
        if (!active) return;
        setLiveServices(services);
        setLiveMenuItems(menus);
        setLiveDrinks(drinks);
        setStorageMedia(media);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const findStorageVideo = (title: string): string | undefined => {
    const t = title.toLowerCase();
    const videos = storageMedia.videos;
    if (!videos.length) return undefined;
    if (t.includes('life breakfast')) {
      return videos.find((v) => v.name.toLowerCase().includes('life-breakfast'))?.url;
    }
    if (
      t.includes('dirty chai') &&
      !t.includes('iced')
    ) {
      return videos.find((v) => v.name.toLowerCase().includes('dirty-chai'))?.url;
    }
    if (
      t.includes('fellowship access') ||
      t.includes('barista coffee station')
    ) {
      return videos.find((v) => v.name.toLowerCase().includes('dirty-chai'))?.url;
    }
    if (
      t.includes('double up') ||
      t.includes('burger & loaded fries')
    ) {
      return videos.find((v) => v.name.toLowerCase().includes('double-up-burger'))?.url;
    }
    return undefined;
  };

  const findStorageImage = (title: string): string => {
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (!slug || !storageMedia.images.length) return '';
    return (
      storageMedia.images.find((img) => img.name.toLowerCase().includes(slug))?.url ||
      ''
    );
  };

  const feedItems = useMemo(() => {
    if (mode === 'venue') {
      return liveServices
        .filter((s) => s.serviceType === 'venue' || s.serviceType === 'events')
        .map((s): ReelFeedItem => {
          const videoUrl = findStorageVideo(s.title);
          const mediaItems = resolveReelMedia(s.mediaItems, s.imageUrl, videoUrl, findStorageImage(s.title));
          return {
            id: s.id,
            kind: 'venue',
            categoryLabel:
              s.serviceType === 'events'
                ? 'Venue · Community Event'
                : 'Venue · Bookable Space',
            title: s.title,
            description: s.description,
            price: s.price,
            priceUnit: s.priceUnit || 'custom hire',
            mediaType: mediaItems[0]?.type || (videoUrl ? 'video' : 'image'),
            videoUrl: mediaItems.find((media) => media.type === 'video')?.url || videoUrl,
            image: mediaItems.find((media) => media.type === 'image')?.url || s.imageUrl || findStorageImage(s.title),
            mediaItems,
            choices:
              s.highlights.length > 0
                ? s.highlights.slice(0, 4).map((h) => ({ label: h, priceDelta: 0 }))
                : undefined,
            initialLikes: 0,
            initialComments: [],
            orderLabel: 'Book Venue Space',
          };
        });
    }

    if (mode === 'catering') {
      return liveServices
        .filter((s) => s.serviceType === 'catering' || s.serviceType === 'coffee_bar')
        .map((s): ReelFeedItem => {
          const videoUrl = findStorageVideo(s.title);
          const mediaItems = resolveReelMedia(s.mediaItems, s.imageUrl, videoUrl, findStorageImage(s.title));
          return {
            id: s.id,
            kind: 'catering',
            categoryLabel:
              s.serviceType === 'coffee_bar'
                ? 'Catering · Espresso Bar'
                : 'Catering · Package',
            title: s.title,
            description: s.description,
            price: s.price,
            priceUnit: s.priceUnit || 'per person',
            mediaType: mediaItems[0]?.type || (videoUrl ? 'video' : 'image'),
            videoUrl: mediaItems.find((media) => media.type === 'video')?.url || videoUrl,
            image: mediaItems.find((media) => media.type === 'image')?.url || s.imageUrl || findStorageImage(s.title),
            mediaItems,
            choices:
              s.highlights.length > 0
                ? s.highlights.slice(0, 4).map((h) => ({ label: h, priceDelta: 0 }))
                : undefined,
            initialLikes: 0,
            initialComments: [],
                orderLabel: 'Order Catering Package',
          };
        });
    }

    const scoredDishes = liveMenuItems.map((item) => {
      const videoUrl = findStorageVideo(item.name);
      const mediaItems = resolveReelMedia(item.mediaItems, item.image, videoUrl, findStorageImage(item.name));
      const priority =
        (mediaItems.some((media) => media.type === 'video') ? 100 : 0) +
        (item.isSignature ? 20 : 0) +
        (item.isPopular ? 10 : 0);
      const reel: ReelFeedItem = {
        id: item.id,
        kind: 'dish',
        categoryLabel: item.category.replace(/_/g, ' '),
        title: item.name,
        description: item.description,
        price: item.price,
        mediaType: mediaItems[0]?.type || (videoUrl ? 'video' : 'image'),
        videoUrl: mediaItems.find((media) => media.type === 'video')?.url || videoUrl,
        image: mediaItems.find((media) => media.type === 'image')?.url || item.image || findStorageImage(item.name),
        mediaItems,
        sizes: item.sizes,
        stockQuantity: item.stockQuantity,
        choiceGroups: item.choiceGroups,
        choices:
          item.options && item.options.length > 0
            ? item.options.slice(0, 3).map((opt) => ({ label: opt, priceDelta: Number(opt.match(/\+\s*R\s*(\d+(?:\.\d+)?)/i)?.[1]) || 0 }))
            : undefined,
        initialLikes: 0,
        initialComments: [],
        orderLabel: 'Order Dish',
        targetTab: 'menu',
      };
      return { reel, priority };
    });

    const scoredDrinks = liveDrinks.map((drink) => {
      const videoUrl = findStorageVideo(drink.name);
      const mediaItems = resolveReelMedia(drink.mediaItems, drink.image, videoUrl, findStorageImage(drink.name));
      const priority =
        (mediaItems.some((media) => media.type === 'video') ? 100 : 0) + (drink.isSignature ? 25 : 5);
      const reel: ReelFeedItem = {
        id: drink.id,
        kind: 'drink',
        categoryLabel: drink.isSignature ? 'Signature Drink' : 'Coffee & Drinks',
        title: drink.name,
        description: drink.description,
        price: drink.price,
        mediaType: mediaItems[0]?.type || (videoUrl ? 'video' : 'image'),
        videoUrl: mediaItems.find((media) => media.type === 'video')?.url || videoUrl,
        image: mediaItems.find((media) => media.type === 'image')?.url || drink.image || findStorageImage(drink.name),
        mediaItems,
        sizes: drink.sizes,
        stockQuantity: drink.stockQuantity,
        choiceGroups: drink.choiceGroups,
        choices:
          drink.flavorNotes.length > 0
            ? drink.flavorNotes.slice(0, 3).map((note) => ({ label: note, priceDelta: 0 }))
            : undefined,
        initialLikes: 0,
        initialComments: [],
        orderLabel: 'Order Drink',
        targetTab: 'drinks',
      };
      return { reel, priority };
    });

    const featuredVenue = liveServices.find((s) => s.serviceType === 'venue');
    const featuredCatering = liveServices.find(
      (s) => s.serviceType === 'catering' || s.serviceType === 'coffee_bar'
    );

    const serviceHighlights: { reel: ReelFeedItem; priority: number }[] = [];
    if (featuredVenue) {
      const videoUrl = findStorageVideo(featuredVenue.title);
      const mediaItems = resolveReelMedia(featuredVenue.mediaItems, featuredVenue.imageUrl, videoUrl, findStorageImage(featuredVenue.title));
      serviceHighlights.push({
        priority: 2,
        reel: {
          id: `highlight-${featuredVenue.id}`,
          kind: 'venue',
          categoryLabel: 'Other Services · Venue',
          title: featuredVenue.title,
          description: featuredVenue.description,
          price: featuredVenue.price,
          priceUnit: featuredVenue.priceUnit || 'custom hire',
          mediaType: mediaItems[0]?.type || (videoUrl ? 'video' : 'image'),
          videoUrl: mediaItems.find((media) => media.type === 'video')?.url || videoUrl,
          image: mediaItems.find((media) => media.type === 'image')?.url || featuredVenue.imageUrl || findStorageImage(featuredVenue.title),
          mediaItems,
          choices:
            featuredVenue.highlights.length > 0
              ? featuredVenue.highlights.slice(0, 3).map((h) => ({ label: h, priceDelta: 0 }))
              : undefined,
          initialLikes: 0,
          initialComments: [],
          orderLabel: 'Explore Venue',
          targetTab: 'venue',
        },
      });
    }
    if (featuredCatering) {
      const videoUrl = findStorageVideo(featuredCatering.title);
      const mediaItems = resolveReelMedia(featuredCatering.mediaItems, featuredCatering.imageUrl, videoUrl, findStorageImage(featuredCatering.title));
      serviceHighlights.push({
        priority: 1,
        reel: {
          id: `highlight-${featuredCatering.id}`,
          kind: 'catering',
          categoryLabel: 'Other Services · Catering',
          title: featuredCatering.title,
          description: featuredCatering.description,
          price: featuredCatering.price,
          priceUnit: featuredCatering.priceUnit || 'per person',
          mediaType: mediaItems[0]?.type || (videoUrl ? 'video' : 'image'),
          videoUrl: mediaItems.find((media) => media.type === 'video')?.url || videoUrl,
          image: mediaItems.find((media) => media.type === 'image')?.url || featuredCatering.imageUrl || findStorageImage(featuredCatering.title),
          mediaItems,
          choices:
            featuredCatering.highlights.length > 0
              ? featuredCatering.highlights.slice(0, 3).map((h) => ({ label: h, priceDelta: 0 }))
              : undefined,
          initialLikes: 0,
          initialComments: [],
          orderLabel: 'Explore Catering',
          targetTab: 'catering',
        },
      });
    }

    return [...scoredDrinks, ...scoredDishes, ...serviceHighlights]
      .sort((a, b) => b.priority - a.priority)
      .map((entry) => entry.reel);
  }, [mode, liveServices, liveMenuItems, liveDrinks, storageMedia]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [wifiPopoverOpen, setWifiPopoverOpen] = useState(false);
  const cafeIsOpen = useCafeOpenStatus();
  const [wifiCopied, setWifiCopied] = useState(false);

  const [selectedChoiceIdx, setSelectedChoiceIdx] = useState<Record<string, number>>({});
  const [selectedSizeIdx, setSelectedSizeIdx] = useState<Record<string, number>>({});
  const [expandedDescIds, setExpandedDescIds] = useState<Record<string, boolean>>({});
  const [isDescTruncated, setIsDescTruncated] = useState(false);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('life_cafe_reel_likes');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [pausedMap, setPausedMap] = useState<Record<string, boolean>>({});
  const [isMuted, setIsMuted] = useState(true);
  const [videoErrorMap, setVideoErrorMap] = useState<Record<string, boolean>>({});
  const [imgErrorMap, setImgErrorMap] = useState<Record<string, boolean>>({});
  const [mediaIndexes, setMediaIndexes] = useState<Record<string, number>>({});

  const [shareToast, setShareToast] = useState<string | null>(null);
  const [orderedToast, setOrderedToast] = useState<{ title: string; price: number } | null>(null);

  const [commentItem, setCommentItem] = useState<ReelFeedItem | null>(null);
  const [commentsByReel, setCommentsByReel] = useState<Record<string, ReelCommentSeed[]>>({});
  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentText, setCommentText] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  const [askItem, setAskItem] = useState<ReelFeedItem | null>(null);
  const [askName, setAskName] = useState('');
  const [askEmail, setAskEmail] = useState('');
  const [askQuestion, setAskQuestion] = useState('');
  const [askSubmitting, setAskSubmitting] = useState(false);
  const [askSent, setAskSent] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);

  const [bookingItem, setBookingItem] = useState<ReelFeedItem | null>(null);
  const [bookingName, setBookingName] = useState('');
  const [bookingEmail, setBookingEmail] = useState('');
  const [bookingPhone, setBookingPhone] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [bookingTime, setBookingTime] = useState('10:00');
  const [bookingGuests, setBookingGuests] = useState(12);
  const [bookingNotes, setBookingNotes] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingSent, setBookingSent] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const activeItem = feedItems[activeIndex] || feedItems[0];
  const selectedReelSize = activeItem?.sizes?.[selectedSizeIdx[activeItem.id] ?? 0];
  const activeMediaItems = selectedReelSize?.imageUrl
    ? [{ url: selectedReelSize.imageUrl, type: 'image' as const }]
    : activeItem?.mediaItems?.length ? activeItem.mediaItems : activeItem ? resolveReelMedia(undefined, activeItem.image, activeItem.videoUrl, '') : [];
  const activeMediaIndex = activeItem ? Math.min(mediaIndexes[activeItem.id] || 0, Math.max(0, activeMediaItems.length - 1)) : 0;
  const activeMedia = activeMediaItems[activeMediaIndex];

  const primaryNavItems = [
    { id: 'home', label: 'Home' },
    { id: 'menu', label: 'Our Menu' },
    { id: 'drinks', label: 'Signature Drinks' },
    { id: 'about', label: 'About Us' },
    { id: 'contact', label: 'Contact' },
  ];

  const otherServicesItems = [
    { id: 'venue', label: 'Venue', subtitle: 'Private spaces, meetings & gatherings' },
    { id: 'catering', label: 'Catering', subtitle: 'Gourmet platters & barista coffee bar' },
  ];

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevHtmlHeight = html.style.height;
    const prevBodyHeight = body.style.height;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevBodyOverscroll = body.style.overscrollBehavior;
    const prevBodyBg = body.style.backgroundColor;

    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    html.style.height = '100%';
    body.style.height = '100%';
    html.style.overscrollBehavior = 'none';
    body.style.overscrollBehavior = 'none';
    body.style.backgroundColor = '#09090b';

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      html.style.height = prevHtmlHeight;
      body.style.height = prevBodyHeight;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      body.style.overscrollBehavior = prevBodyOverscroll;
      body.style.backgroundColor = prevBodyBg;
    };
  }, []);

  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;

    let startX = 0;
    let startY = 0;
    let lastY = 0;
    let startTime = 0;
    let startScrollTop = 0;
    let isVerticalSwipe = false;
    let isHorizontalChoiceScroll = false;
    let isHorizontalMediaSwipe = false;
    let startMediaItemId = '';

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const container = scrollRef.current;
      if (!container) return;

      if (snapRestoreTimeoutRef.current !== null) {
        window.clearTimeout(snapRestoreTimeoutRef.current);
        snapRestoreTimeoutRef.current = null;
      }

      const touch = e.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      lastY = touch.clientY;
      startTime = Date.now();
      startScrollTop = container.scrollTop;
      isVerticalSwipe = false;
      isHorizontalChoiceScroll = false;
      isHorizontalMediaSwipe = false;
      startMediaItemId = (e.target as HTMLElement | null)?.closest('[data-media-gallery]')?.getAttribute('data-media-gallery') || '';
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const container = scrollRef.current;
      if (!container) return;

      const touch = e.touches[0];
      const currentX = touch.clientX;
      const currentY = touch.clientY;
      const totalDx = Math.abs(currentX - startX);
      const totalDy = Math.abs(currentY - startY);
      const dy = lastY - currentY;
      lastY = currentY;

      const target = e.target as HTMLElement | null;
      const scrollableDesc = target?.closest('[data-scrollable-desc="true"]') as HTMLElement | null;
      if (scrollableDesc && scrollableDesc.scrollHeight > scrollableDesc.clientHeight + 1) {
        const canScrollDown =
          scrollableDesc.scrollTop + scrollableDesc.clientHeight < scrollableDesc.scrollHeight - 1;
        const canScrollUp = scrollableDesc.scrollTop > 1;
        if ((dy > 0 && canScrollDown) || (dy < 0 && canScrollUp)) {
          return;
        }
      }

      if (isHorizontalMediaSwipe) {
        if (e.cancelable) e.preventDefault();
        return;
      }

      if (isHorizontalChoiceScroll) return;

      if (!isVerticalSwipe) {
        if (totalDx > 8 && totalDx > totalDy) {
          if (target?.closest('[data-media-gallery]')) {
            isHorizontalMediaSwipe = true;
            if (e.cancelable) e.preventDefault();
            return;
          }
          const inChoices = Boolean(target?.closest('[data-horizontal-choices="true"]'));
          if (inChoices) {
            isHorizontalChoiceScroll = true;
            return;
          }
        }
        if (totalDy > 6 && totalDy >= totalDx) {
          isVerticalSwipe = true;
          container.style.scrollSnapType = 'none';
        } else {
          return;
        }
      }

      if (e.cancelable) {
        e.preventDefault();
      }
      container.scrollTop += dy;
    };

    const finishSwipe = (endX: number, endY: number) => {
      if (isHorizontalMediaSwipe && startMediaItemId) {
        const mediaCount = feedItems.find((item) => item.id === startMediaItemId)?.mediaItems?.length || 0;
        const swipeDelta = startX - endX;
        if (mediaCount > 1 && Math.abs(swipeDelta) > 28) {
          suppressClickUntilRef.current = Date.now() + 350;
          setMediaIndexes((current) => {
            const currentIndex = current[startMediaItemId] || 0;
            const direction = swipeDelta > 0 ? 1 : -1;
            return { ...current, [startMediaItemId]: (currentIndex + direction + mediaCount) % mediaCount };
          });
        }
        isHorizontalMediaSwipe = false;
        startMediaItemId = '';
        return;
      }
      const container = scrollRef.current;
      if (!container || !isVerticalSwipe) return;

      suppressClickUntilRef.current = Date.now() + 350;
      isVerticalSwipe = false;

      const slideHeight = container.clientHeight || 1;
      const startIndex = Math.round(startScrollTop / slideHeight);
      const swipeDelta = startY - endY;
      const dt = Math.max(1, Date.now() - startTime);
      const velocity = swipeDelta / dt;

      let targetIdx = Math.round(container.scrollTop / slideHeight);
      if (swipeDelta > 45 || velocity > 0.25) {
        targetIdx = Math.min(feedItems.length - 1, startIndex + 1);
      } else if (swipeDelta < -45 || velocity < -0.25) {
        targetIdx = Math.max(0, startIndex - 1);
      } else {
        targetIdx = Math.max(0, Math.min(feedItems.length - 1, startIndex));
      }

      container.scrollTo({
        top: targetIdx * slideHeight,
        behavior: 'smooth',
      });

      snapRestoreTimeoutRef.current = window.setTimeout(() => {
        if (scrollRef.current) {
          scrollRef.current.style.scrollSnapType = '';
        }
        snapRestoreTimeoutRef.current = null;
      }, 350);
    };

    const onTouchEnd = (e: TouchEvent) => {
      const endY = e.changedTouches[0]?.clientY ?? lastY;
      const endX = e.changedTouches[0]?.clientX ?? startX;
      finishSwipe(endX, endY);
    };

    const onTouchCancel = () => {
      finishSwipe(startX, lastY);
    };

    const onClickCapture = (e: MouseEvent) => {
      if (Date.now() < suppressClickUntilRef.current) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const onWheel = (e: WheelEvent) => {
      const container = scrollRef.current;
      if (!container) return;

      const target = e.target as HTMLElement | null;
      const scrollableDesc = target?.closest('[data-scrollable-desc="true"]') as HTMLElement | null;
      if (scrollableDesc && scrollableDesc.scrollHeight > scrollableDesc.clientHeight + 1) {
        const canScrollDown =
          scrollableDesc.scrollTop + scrollableDesc.clientHeight < scrollableDesc.scrollHeight - 1;
        const canScrollUp = scrollableDesc.scrollTop > 1;
        if ((e.deltaY > 0 && canScrollDown) || (e.deltaY < 0 && canScrollUp)) {
          return;
        }
      }

      if (Math.abs(e.deltaY) >= Math.abs(e.deltaX) && e.deltaY !== 0) {
        e.preventDefault();
        container.scrollTop += e.deltaY;
      }
    };

    overlay.addEventListener('touchstart', onTouchStart, { passive: true });
    overlay.addEventListener('touchmove', onTouchMove, { passive: false });
    overlay.addEventListener('touchend', onTouchEnd, { passive: true });
    overlay.addEventListener('touchcancel', onTouchCancel, { passive: true });
    overlay.addEventListener('click', onClickCapture, true);
    overlay.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      overlay.removeEventListener('touchstart', onTouchStart);
      overlay.removeEventListener('touchmove', onTouchMove);
      overlay.removeEventListener('touchend', onTouchEnd);
      overlay.removeEventListener('touchcancel', onTouchCancel);
      overlay.removeEventListener('click', onClickCapture, true);
      overlay.removeEventListener('wheel', onWheel);
      if (snapRestoreTimeoutRef.current !== null) {
        window.clearTimeout(snapRestoreTimeoutRef.current);
        snapRestoreTimeoutRef.current = null;
      }
    };
  }, [feedItems]);

  useEffect(() => {
    const track = scrollRef.current;
    if (!track) return;
    let startX = 0;
    let startY = 0;
    let galleryItemId = '';
    let horizontal = false;
    const onStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      const target = event.target as HTMLElement | null;
      galleryItemId = target?.closest('[data-media-gallery]')?.getAttribute('data-media-gallery') || '';
      if (!galleryItemId) return;
      startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
      horizontal = false;
    };
    const onMove = (event: TouchEvent) => {
      if (!galleryItemId || event.touches.length !== 1) return;
      const dx = event.touches[0].clientX - startX;
      const dy = event.touches[0].clientY - startY;
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) horizontal = true;
      if (horizontal && event.cancelable) event.preventDefault();
    };
    const onEnd = (event: TouchEvent) => {
      if (!galleryItemId || !horizontal) { galleryItemId = ''; horizontal = false; return; }
      const mediaCount = feedItems.find((item) => item.id === galleryItemId)?.mediaItems?.length || 0;
      const dx = startX - (event.changedTouches[0]?.clientX ?? startX);
      if (mediaCount > 1 && Math.abs(dx) > 28) {
        suppressClickUntilRef.current = Date.now() + 350;
        const itemId = galleryItemId;
        const direction = dx > 0 ? 1 : -1;
        setMediaIndexes((current) => ({ ...current, [itemId]: ((current[itemId] || 0) + direction + mediaCount) % mediaCount }));
      }
      galleryItemId = '';
      horizontal = false;
    };
    const onClickCapture = (event: MouseEvent) => {
      if (Date.now() < suppressClickUntilRef.current) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    track.addEventListener('touchstart', onStart, { passive: true });
    track.addEventListener('touchmove', onMove, { passive: false });
    track.addEventListener('touchend', onEnd, { passive: true });
    track.addEventListener('touchcancel', onEnd, { passive: true });
    track.addEventListener('click', onClickCapture, true);
    return () => {
      track.removeEventListener('touchstart', onStart);
      track.removeEventListener('touchmove', onMove);
      track.removeEventListener('touchend', onEnd);
      track.removeEventListener('touchcancel', onEnd);
      track.removeEventListener('click', onClickCapture, true);
    };
  }, [feedItems]);

  useEffect(() => {
    setActiveIndex(0);
    setMenuOpen(false);
    setWifiPopoverOpen(false);
    if (snapRestoreTimeoutRef.current !== null) {
      window.clearTimeout(snapRestoreTimeoutRef.current);
      snapRestoreTimeoutRef.current = null;
    }
    if (scrollRef.current) {
      scrollRef.current.style.scrollSnapType = '';
      scrollRef.current.scrollTo({ top: 0 });
    }
  }, [mode]);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number(entry.target.getAttribute('data-index'));
            if (!Number.isNaN(idx)) {
              setActiveIndex(idx);
            }
          }
        }
      },
      { root: container, threshold: 0.6 }
    );

    feedItems.forEach((item) => {
      const el = slideRefs.current[item.id];
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [feedItems]);

  useEffect(() => {
    feedItems.forEach((item, idx) => {
      const video = videoRefs.current[item.id];
      if (!video) return;
      if (idx === activeIndex && !pausedMap[item.id]) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }, [activeIndex, pausedMap, feedItems, mediaIndexes]);

  useEffect(() => {
    if (!activeItem) {
      setIsDescTruncated(false);
      return;
    }
    const checkTruncation = () => {
      const el = descRef.current;
      if (!el || expandedDescIds[activeItem.id]) return;
      setIsDescTruncated(el.scrollHeight > el.clientHeight + 1);
    };
    const frameId = requestAnimationFrame(checkTruncation);
    window.addEventListener('resize', checkTruncation);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', checkTruncation);
    };
  }, [activeItem?.id, activeItem?.description, expandedDescIds, mode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (menuOpen || commentItem || askItem || bookingItem || wifiPopoverOpen) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToIndex(Math.min(feedItems.length - 1, activeIndex + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToIndex(Math.max(0, activeIndex - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, menuOpen, commentItem, askItem, bookingItem, wifiPopoverOpen, feedItems.length]);

  useEffect(() => {
    const targetReelId = commentItem?.id || activeItem?.id;
    if (!targetReelId) return;
    let cancelled = false;
    loadReelComments(targetReelId)
      .then((remote) => {
        if (cancelled) return;
        setCommentsByReel((prev) => {
          const existing = prev[targetReelId] || [];
          const existingIds = new Set(existing.map((c) => c.id));
          const merged = [
            ...remote.filter((r) => !existingIds.has(r.id)),
            ...existing,
          ];
          return { ...prev, [targetReelId]: merged };
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [commentItem?.id, activeItem?.id]);

  const scrollToIndex = (index: number) => {
    const targetItem = feedItems[index];
    if (!targetItem) return;
    const el = slideRefs.current[targetItem.id];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const getComputedPrice = (item: ReelFeedItem) => {
    const idx = selectedChoiceIdx[item.id] ?? 0;
    const choice = item.choices?.[idx];
    const size = item.sizes?.[selectedSizeIdx[item.id] ?? 0];
    return item.price + (choice?.priceDelta || 0) + (size?.priceDelta || 0);
  };

  const getSelectedChoiceLabel = (item: ReelFeedItem) => {
    const idx = selectedChoiceIdx[item.id] ?? 0;
    return item.choices?.[idx]?.label;
  };

  const getWhatsAppHref = (item: ReelFeedItem) => {
    const price = getComputedPrice(item);
    const choice = getSelectedChoiceLabel(item);
    const details = choice ? ` (${choice})` : '';
    const priceText = price > 0 ? ` — R${price}${item.priceUnit ? ` ${item.priceUnit}` : ''}` : '';
    const msg = `Hi Life Café! I'd like to enquire / book: ${item.title}${details}${priceText}.`;
    const whatsappNumber = BRAND_PROFILE.whatsapp.replace(/[^0-9]/g, '');
    return whatsappNumber
      ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`
      : `mailto:${BRAND_PROFILE.email}?subject=${encodeURIComponent('Life Café enquiry')}&body=${encodeURIComponent(msg)}`;
  };

  const handleToggleLike = (id: string) => {
    setLikedIds((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem('life_cafe_reel_likes', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleShare = async (item: ReelFeedItem) => {
    const price = getComputedPrice(item);
    const shareText = `${item.title} (${price > 0 ? `R${price}${item.priceUnit ? ` ${item.priceUnit}` : ''}` : 'Custom'}) at Life Café — ${item.description}`;
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Life Café · ${item.title}`,
          text: shareText,
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      setShareToast('Link copied to clipboard');
    } catch {
      setShareToast('Ready to share: ' + item.title);
    }
    setTimeout(() => setShareToast(null), 2400);
  };

  const openBookingSheet = (item: ReelFeedItem) => {
    const choice = getSelectedChoiceLabel(item);
    setBookingItem(item);
    setBookingSent(false);
    setBookingError(null);
    setBookingNotes(choice ? `Selected option: ${choice}` : '');
  };

  const handleOrder = (item: ReelFeedItem) => {
    if (item.kind === 'venue' || item.kind === 'catering') {
      openBookingSheet(item);
      return;
    }
    setOrderItem(item);
    setOrderSize(item.sizes?.[selectedSizeIdx[item.id] ?? 0]?.label || '');
    setOrderChoice(getSelectedChoiceLabel(item) || '');
    setOrderGroupSelections({});
  };

  const handleToggleVideoPlay = (id: string) => {
    const video = videoRefs.current[id];
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
      setPausedMap((prev) => ({ ...prev, [id]: false }));
    } else {
      video.pause();
      setPausedMap((prev) => ({ ...prev, [id]: true }));
    }
  };

  const handleCopyWifiPass = async () => {
    try {
      await navigator.clipboard.writeText(BRAND_PROFILE.wifiPass);
      setWifiCopied(true);
      setTimeout(() => setWifiCopied(false), 2000);
    } catch {}
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentItem) return;
    const author = commentAuthor.trim();
    const text = commentText.trim();
    if (!author || !text) {
      setCommentError('Please enter your name and comment.');
      return;
    }

    setCommentError(null);
    setCommentSubmitting(true);
    const localId = `local-${Date.now()}`;

    try {
      const savedId = await submitReelComment({
        reelId: commentItem.id,
        author,
        text,
      });
      setCommentsByReel((prev) => ({
        ...prev,
        [commentItem.id]: [
          { id: savedId || localId, author, text, timeLabel: 'Just now' },
          ...(prev[commentItem.id] || []),
        ],
      }));
      setCommentText('');
    } catch {
      setCommentsByReel((prev) => ({
        ...prev,
        [commentItem.id]: [
          { id: localId, author, text, timeLabel: 'Just now' },
          ...(prev[commentItem.id] || []),
        ],
      }));
      setCommentText('');
    } finally {
      setCommentSubmitting(false);
    }
  };

  const handleAskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!askItem) return;
    setAskError(null);
    setAskSubmitting(true);
    try {
      await submitContactMessage({
        name: askName,
        email: askEmail,
        subject: `Café Question: ${askItem.title}`,
        message: askQuestion,
      });
      setAskSent(true);
    } catch (err) {
      setAskError(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Could not send your question right now. Please try again.'
      );
    } finally {
      setAskSubmitting(false);
    }
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingItem) return;
    setBookingError(null);
    setBookingSubmitting(true);
    try {
      const choice = getSelectedChoiceLabel(bookingItem);
      await submitFunctionBooking({
        name: bookingName,
        email: bookingEmail,
        phone: bookingPhone,
        date: bookingDate,
        time: bookingTime,
        guests: bookingGuests,
        eventType: bookingItem.kind === 'venue' ? `Venue: ${bookingItem.title}` : `Catering: ${bookingItem.title}`,
        notes: bookingNotes,
        selectedPlatters: [bookingItem.title, ...(choice ? [choice] : [])],
      });
      setBookingSent(true);
    } catch (err) {
      setBookingError(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Could not save your booking request right now. Please try again.'
      );
    } finally {
      setBookingSubmitting(false);
    }
  };

  const openAskSheet = (item: ReelFeedItem) => {
    setAskItem(item);
    setAskSent(false);
    setAskError(null);
    setAskQuestion(`Hi Life Café, I have a question about ${item.title}: `);
  };

  const handleNavJump = (tabId: string) => {
    setMenuOpen(false);
    setWifiPopoverOpen(false);
    onNavigate(tabId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="fixed inset-0 w-full h-full bg-zinc-950 text-white overflow-hidden overscroll-none select-none">
      {/* Ambient Desktop Backdrop */}
      {activeItem?.image && (
        <div
          className="hidden md:block absolute inset-0 bg-cover bg-center opacity-25 blur-3xl scale-110 transition-all duration-500 pointer-events-none"
          style={{ backgroundImage: `url(${activeItem.image})` }}
          aria-hidden="true"
        />
      )}
      <div
        className="hidden md:block absolute inset-0 bg-gradient-to-b from-black/70 via-black/50 to-black/80 pointer-events-none"
        aria-hidden="true"
      />

      {/* TOP BAR OVERLAY: Logo (Left) · Open Free WiFi Badge (Center) · Menu Icon (Right) */}
      <div className="fixed top-0 inset-x-0 z-40 flex items-center justify-between gap-2 px-3 sm:px-6 pt-3.5 sm:pt-4 pointer-events-none touch-none">
        {/* TOP-LEFT CORNER: Clean Unboxed Life Café Logo */}
        <button
          onClick={() => {
            if (mode !== 'home') {
              onNavigate('home');
            } else {
              scrollToIndex(0);
            }
          }}
          className="pointer-events-auto min-h-[44px] px-1 py-1 flex items-center justify-center transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-white rounded-lg shrink-0"
          aria-label="Life Café Home"
        >
          <LifeCafeLogo size="md" inverted className="h-8 sm:h-9 w-auto drop-shadow-md" />
        </button>

        <nav aria-label="Desktop site navigation" className="pointer-events-auto hidden xl:flex items-center gap-0.5 rounded-2xl border border-white/10 bg-black/40 p-1 backdrop-blur-md">
          {[['home', 'Home'], ['menu', 'Menu'], ['drinks', 'Drinks'], ['venue', 'Venue'], ['catering', 'Catering'], ['about', 'About'], ['contact', 'Contact']].map(([tab, label]) => <button key={tab} type="button" onClick={() => tab === 'home' ? handleNavJump('home') : handleNavJump(tab)} className={`rounded-xl px-2.5 py-2 text-[11px] font-semibold transition-colors ${(tab === mode || (tab === 'home' && mode === 'home')) ? 'bg-white/15 text-white' : 'text-zinc-200 hover:bg-white/10 hover:text-white'}`}>{label}</button>)}
        </nav>

        {/* TOP-CENTER: Open · Free WiFi Badge */}
        <button
          onClick={() => setWifiPopoverOpen((prev) => !prev)}
          className="pointer-events-auto hidden sm:flex min-h-[36px] px-3 py-1.5 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-md border border-white/15 text-[11px] sm:text-xs font-medium text-white items-center gap-1.5 shadow-md transition-colors whitespace-nowrap shrink-0"
          aria-expanded={wifiPopoverOpen}
          aria-label={`Café status: ${cafeIsOpen ? 'Open' : 'Closed'} with Free WiFi`}
        >
          <span className={`${cafeIsOpen ? 'text-emerald-400' : 'text-zinc-300'} font-bold`}>{cafeIsOpen ? 'Open' : 'Closed'}</span>
          <span className="text-white/40" aria-hidden="true">·</span>
          <Wifi className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>Free WiFi</span>
        </button>

        <div className="pointer-events-auto hidden xl:flex items-center gap-2">
          <button type="button" onClick={onOpenAccount} className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/15 bg-black/40 px-3 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/15"><UserRound className="h-4 w-4" />Account</button>
          <button type="button" onClick={onOpenBasket} className="relative inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-white px-3.5 text-xs font-extrabold text-black hover:bg-zinc-200"><ShoppingBag className="h-4 w-4" />Cart{basketCount > 0 ? ` (${basketCount})` : ''}</button>
        </div>

        {/* TOP-RIGHT CORNER: Clean Menu Icon */}
        <button
          onClick={() => {
            setWifiPopoverOpen(false);
            setMenuOpen(!menuOpen);
          }}
          className="pointer-events-auto xl:hidden relative min-h-[44px] min-w-[44px] p-2 rounded-full text-white hover:bg-white/15 transition-colors flex items-center justify-center focus-visible:outline-2 focus-visible:outline-white shrink-0"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {menuOpen ? (
            <X className="w-7 h-7 drop-shadow" />
          ) : (
            <MenuIcon className="w-7 h-7 drop-shadow" />
          )}
          {basketCount > 0 && !menuOpen && (
            <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-black text-[10px] font-bold tabular-nums flex items-center justify-center shadow">
              {basketCount}
            </span>
          )}
        </button>
      </div>

      {/* Frosted-Glass Wi-Fi & Opening Hours Popover */}
      {wifiPopoverOpen && (
        <div
          className="fixed inset-0 z-35 bg-black/30"
          onClick={() => setWifiPopoverOpen(false)}
        >
          <div
            className="fixed top-16 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-xs rounded-2xl bg-zinc-950/85 backdrop-blur-xl border border-white/15 p-4 text-white shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                <Wifi className="w-4 h-4" />
                <span>{cafeIsOpen ? 'Open Now' : 'Closed'} · Free Guest WiFi</span>
              </div>
              <button
                onClick={() => setWifiPopoverOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white"
                aria-label="Close WiFi info"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-zinc-300">
                <span>Network</span>
                <span className="font-mono text-white font-semibold">{BRAND_PROFILE.wifiName}</span>
              </div>
              <div className="flex items-center justify-between text-zinc-300">
                <span>Password</span>
                <button
                  onClick={handleCopyWifiPass}
                  className="inline-flex items-center gap-1.5 font-mono text-amber-400 hover:text-amber-300 font-semibold"
                >
                  <span>{BRAND_PROFILE.wifiPass}</span>
                  {wifiCopied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-white/10 text-[11px] text-zinc-300 space-y-0.5 font-mono">
              {BRAND_PROFILE.openingHours.map((item) => (
                <p key={item.day}>{item.day}: {item.hours}</p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main visual browsing area */}
      <div className="relative z-10 w-full h-full flex items-center justify-center">
        <div className="relative w-full h-full md:h-[94dvh] md:max-w-[480px] lg:w-[min(58vw,980px)] lg:max-w-none xl:w-[min(61vw,1120px)] xl:h-[88dvh] md:rounded-3xl md:border md:border-white/15 md:shadow-2xl overflow-hidden bg-black">
          {loading && feedItems.length === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-8 text-center bg-zinc-950">
              <LoaderCircle className="w-8 h-8 animate-spin text-amber-400" aria-label="Loading" role="status" />
            </div>
          ) : feedItems.length === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-8 text-center bg-zinc-950">
              <Coffee className="w-10 h-10 text-zinc-500" />
              <h2 className="font-serif text-xl font-bold text-white">
                No {mode === 'home' ? 'items' : `${mode} items`} published yet
              </h2>
              <p className="text-xs text-zinc-400 max-w-xs">
                Items published in the Life Café Staff Portal will appear here automatically.
              </p>
              {mode !== 'home' && (
                <button
                  onClick={() => handleNavJump('home')}
                  className="mt-2 px-4 py-2 rounded-xl bg-white text-black text-xs font-bold"
                >
                  Back to Home
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Scroll-Snap Media Track: ONLY Images & Videos Move on Swipe Up/Down */}
              <div
                ref={scrollRef}
                className="absolute inset-0 w-full h-full overflow-y-scroll overscroll-y-contain snap-y snap-mandatory no-scrollbar"
              >
                {feedItems.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  const mediaItems = item.mediaItems?.length ? item.mediaItems : resolveReelMedia(undefined, item.image, item.videoUrl, '');
                  const mediaIndex = Math.min(mediaIndexes[item.id] || 0, Math.max(0, mediaItems.length - 1));
                  const media = mediaItems[mediaIndex];
                  const mediaErrorKey = `${item.id}:${mediaIndex}`;
                  const isVideo = media?.type === 'video' && !videoErrorMap[mediaErrorKey];

                  return (
                    <article
                      key={item.id}
                      ref={(el) => {
                        slideRefs.current[item.id] = el;
                      }}
                      data-index={idx}
                      data-media-gallery={item.id}
                      className="relative w-full h-full snap-start snap-always shrink-0 overflow-hidden bg-zinc-900"
                    >
                      {isVideo ? (
                        <div
                          className="w-full h-full cursor-pointer"
                          onClick={() => handleToggleVideoPlay(item.id)}
                        >
                          <video
                            ref={(el) => {
                              videoRefs.current[item.id] = el;
                            }}
                            src={media.url}
                            poster={item.image || undefined}
                            playsInline
                            loop
                            muted={isMuted}
                            autoPlay={isActive}
                            onError={() =>
                              setVideoErrorMap((prev) => ({ ...prev, [mediaErrorKey]: true }))
                            }
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : !media?.url || media.type !== 'image' || imgErrorMap[mediaErrorKey] ? (
                        <div className="w-full h-full bg-gradient-to-br from-zinc-800 via-zinc-900 to-black flex flex-col items-center justify-center gap-3 p-8 text-center">
                          <Coffee className="w-12 h-12 text-zinc-400" />
                          <p className="font-serif text-xl text-zinc-200">{item.title}</p>
                        </div>
                      ) : (
                        <img
                          src={media.url}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setImgErrorMap((prev) => ({ ...prev, [mediaErrorKey]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      )}
                    </article>
                  );
                })}
              </div>

              {activeItem && activeMediaItems.length > 1 && (
                <div data-media-gallery={activeItem.id} className="absolute top-[4.6rem] left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/20 bg-black/55 px-2 py-1.5 shadow-lg backdrop-blur-md" aria-label="Item media gallery">
                  <button type="button" onClick={() => setMediaIndexes((current) => ({ ...current, [activeItem.id]: (activeMediaIndex - 1 + activeMediaItems.length) % activeMediaItems.length }))} aria-label="Previous picture or video" className="grid h-8 w-8 place-items-center rounded-full text-white hover:bg-white/20"><ChevronUp className="h-4 w-4 -rotate-90" /></button>
                  <span className="min-w-[3.2rem] text-center font-mono text-xs font-bold text-white">{activeMediaIndex + 1} / {activeMediaItems.length}</span>
                  <button type="button" onClick={() => setMediaIndexes((current) => ({ ...current, [activeItem.id]: (activeMediaIndex + 1) % activeMediaItems.length }))} aria-label="Next picture or video" className="grid h-8 w-8 place-items-center rounded-full text-white hover:bg-white/20"><ChevronUp className="h-4 w-4 rotate-90" /></button>
                </div>
              )}

              {/* Stationary Top & Bottom Contrast Scrims */}
              <div
                className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/70 via-black/25 to-transparent pointer-events-none z-10"
                aria-hidden="true"
              />
              <div
                className="absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-black/95 via-black/65 to-transparent pointer-events-none z-10"
                aria-hidden="true"
              />

              {/* Stationary Video Playback / Mute Controls */}
              {activeItem &&
                activeMedia?.type === 'video' &&
                activeMedia.url &&
                !videoErrorMap[`${activeItem.id}:${activeMediaIndex}`] && (
                  <div className="absolute top-16 right-4 z-20 flex items-center gap-2">
                    <button
                      onClick={() => handleToggleVideoPlay(activeItem.id)}
                      className="min-h-[40px] min-w-[40px] p-2 rounded-full bg-black/45 hover:bg-black/70 backdrop-blur-md text-white flex items-center justify-center transition-colors"
                      aria-label={pausedMap[activeItem.id] ? 'Play video' : 'Pause video'}
                    >
                      {pausedMap[activeItem.id] ? (
                        <Play className="w-4 h-4 fill-white" />
                      ) : (
                        <Pause className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => setIsMuted((m) => !m)}
                      className="min-h-[40px] min-w-[40px] p-2 rounded-full bg-black/45 hover:bg-black/70 backdrop-blur-md text-white flex items-center justify-center transition-colors"
                      aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                    >
                      {isMuted ? (
                        <VolumeX className="w-4 h-4" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                )}

              {/* Stationary Bottom UI Layer (Left Info Stack + Right Vertical Icon Rail + Footer Links) */}
              {activeItem && (() => {
                const computedPrice = getComputedPrice(activeItem);
                const isLiked = !!likedIds[activeItem.id];
                const likeCount = activeItem.initialLikes + (isLiked ? 1 : 0);
                const commentCount = (commentsByReel[activeItem.id] || []).length;

                return (
                  <div
                    ref={overlayRef}
                    className="absolute inset-x-0 bottom-0 z-20 px-4 sm:px-5 pb-4 pt-6 flex flex-col gap-3 pointer-events-none"
                  >
                <div className="flex items-end justify-between gap-3">
                  {/* Bottom-Left Column: Category, Name, Price, Description, Choices, CTA */}
                  <div className="flex-1 min-w-0 space-y-2 pointer-events-auto">
                    <div className="space-y-2 touch-none">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400">
                        <span>{activeItem.categoryLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-zinc-300">
                          {activeIndex + 1} / {feedItems.length}
                        </span>
                      </div>

                      <h1 className="font-serif text-2xl sm:text-[28px] font-bold text-white leading-tight [text-wrap:balance]">
                        {activeItem.title}
                      </h1>

                      <div className="flex items-baseline gap-1.5">
                        <span className="font-mono text-lg sm:text-xl font-bold text-amber-400 tabular-nums">
                          {computedPrice > 0 ? `R${computedPrice}` : 'Custom Quote'}
                        </span>
                        {activeItem.priceUnit && (
                          <span className="text-xs text-zinc-300 font-sans">
                            {activeItem.priceUnit}
                          </span>
                        )}
                      </div>
                    </div>

                    {(() => {
                      const isExpanded = !!expandedDescIds[activeItem.id];
                      const canToggle = isDescTruncated || isExpanded;
                      return (
                        <button
                          type="button"
                          disabled={!canToggle}
                          aria-expanded={canToggle ? isExpanded : undefined}
                          onClick={() => {
                            if (!canToggle) return;
                            setExpandedDescIds((prev) => ({
                              ...prev,
                              [activeItem.id]: !prev[activeItem.id],
                            }));
                          }}
                          className={`w-full text-left block transition-all ${
                            isExpanded ? 'touch-pan-y' : 'touch-none'
                          } ${canToggle ? 'cursor-pointer' : 'cursor-default'}`}
                        >
                          <p
                            ref={descRef}
                            data-scrollable-desc={isExpanded ? 'true' : undefined}
                            className={`text-xs sm:text-sm text-zinc-200 leading-relaxed font-sans drop-shadow-sm ${
                              isExpanded ? 'max-h-36 overflow-y-auto no-scrollbar' : 'line-clamp-2'
                            }`}
                          >
                            {activeItem.description}
                          </p>
                          {canToggle && (
                            <span className="inline-block mt-0.5 text-[11px] font-semibold text-amber-400">
                              {isExpanded ? 'less' : '... more'}
                            </span>
                          )}
                        </button>
                      );
                    })()}

                    {activeItem.choices && activeItem.choices.length > 0 && (
                      <div
                        data-horizontal-choices="true"
                        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5 touch-pan-x"
                        role="group"
                        aria-label="Options"
                      >
                        {activeItem.choices.map((choice, cIdx) => {
                          const activeChoice =
                            (selectedChoiceIdx[activeItem.id] ?? 0) === cIdx;
                          return (
                            <button
                              key={choice.label}
                              onClick={() =>
                                setSelectedChoiceIdx((prev) => ({
                                  ...prev,
                                  [activeItem.id]: cIdx,
                                }))
                              }
                              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors border touch-pan-x ${
                                activeChoice
                                  ? 'bg-white text-black border-white'
                                  : 'bg-black/45 text-zinc-200 border-white/25 hover:bg-black/70'
                              }`}
                            >
                              {choice.label}
                              {choice.priceDelta > 0
                                ? ` +R${choice.priceDelta}`
                                : ''}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {activeItem.sizes && activeItem.sizes.length > 0 && (
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5 touch-pan-x" role="group" aria-label="Meal sizes">
                        {activeItem.sizes.map((size, index) => <button key={size.label} onClick={() => setSelectedSizeIdx((prev) => ({ ...prev, [activeItem.id]: index }))} className={`min-h-[34px] shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${((selectedSizeIdx[activeItem.id] ?? 0) === index) ? 'border-white bg-white text-black' : 'border-white/25 bg-black/45 text-zinc-200'}`}>{size.label}{size.priceDelta > 0 ? ` +R${size.priceDelta}` : ''}</button>)}
                      </div>
                    )}

                    <div className="pt-1 touch-none">
                      <button
                        onClick={() => handleOrder(activeItem)}
                        disabled={activeItem.stockQuantity === 0}
                        className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.98] disabled:opacity-60"
                      >
                        {activeItem.kind === 'venue' ? (
                          <Calendar className="w-4 h-4 shrink-0" />
                        ) : (
                          <ShoppingBag className="w-4 h-4 shrink-0" />
                        )}
                        <span className="whitespace-nowrap">
                        {activeItem.stockQuantity === 0 ? 'Sold out today' : activeItem.orderLabel}
                          {computedPrice > 0 && !(mode === 'home' && activeItem.targetTab)
                            ? ` · R${computedPrice}`
                            : ''}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Right Vertical Action Rail: Like, Share, Comment, Ask, WhatsApp */}
                  <div className="shrink-0 flex flex-col items-center gap-2.5 pb-1 pointer-events-auto touch-none">
                    <button
                      onClick={() => handleToggleLike(activeItem.id)}
                      className="min-h-[44px] min-w-[44px] flex flex-col items-center justify-center gap-0.5 text-white hover:scale-105 transition-transform"
                      aria-label={`Like ${activeItem.title}`}
                      aria-pressed={isLiked}
                    >
                      <Heart
                        className={`w-6 h-6 drop-shadow ${
                          isLiked ? 'fill-amber-400 text-amber-400' : 'text-white'
                        }`}
                      />
                      <span className="text-[11px] font-mono tabular-nums text-white drop-shadow">
                        {likeCount}
                      </span>
                    </button>

                    <button
                      onClick={() => handleShare(activeItem)}
                      className="min-h-[44px] min-w-[44px] flex flex-col items-center justify-center gap-0.5 text-white hover:scale-105 transition-transform"
                      aria-label={`Share ${activeItem.title}`}
                    >
                      <Share2 className="w-6 h-6 drop-shadow" />
                      <span className="text-[11px] font-sans text-zinc-200 drop-shadow">
                        Share
                      </span>
                    </button>

                    <button
                      onClick={() => {
                        setCommentItem(activeItem);
                        setCommentError(null);
                      }}
                      className="min-h-[44px] min-w-[44px] flex flex-col items-center justify-center gap-0.5 text-white hover:scale-105 transition-transform"
                      aria-label={`Comment on ${activeItem.title}`}
                    >
                      <MessageCircle className="w-6 h-6 drop-shadow" />
                      <span className="text-[11px] font-mono tabular-nums text-white drop-shadow">
                        {commentCount}
                      </span>
                    </button>

                    <button
                      onClick={() => openAskSheet(activeItem)}
                      className="min-h-[44px] min-w-[44px] flex flex-col items-center justify-center gap-0.5 text-white hover:scale-105 transition-transform"
                      aria-label={`Ask about ${activeItem.title}`}
                    >
                      <HelpCircle className="w-6 h-6 drop-shadow" />
                      <span className="text-[11px] font-sans text-zinc-200 drop-shadow">
                        Ask
                      </span>
                    </button>

                    <a
                      href={getWhatsAppHref(activeItem)}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-[44px] min-w-[44px] flex flex-col items-center justify-center gap-0.5 text-white hover:text-emerald-400 hover:scale-105 transition-all"
                      aria-label={`WhatsApp Life Café about ${activeItem.title}`}
                    >
                      <WhatsAppIcon className="w-6 h-6 drop-shadow" />
                      <span className="text-[10px] font-sans text-zinc-200 drop-shadow">
                        WhatsApp
                      </span>
                    </a>
                  </div>
                </div>

                {/* Subtle bottom navigation links */}
                <div className="flex items-center justify-center gap-3 text-xs text-zinc-300 pt-0.5 pointer-events-auto touch-none">
                  {mode !== 'home' && (
                    <>
                      <button
                        onClick={() => handleNavJump('home')}
                        className="hover:text-white transition-colors"
                      >
                        Home
                      </button>
                      <span aria-hidden="true">·</span>
                    </>
                  )}
                  <button
                    onClick={() => handleNavJump('about')}
                    className="hover:text-white transition-colors"
                  >
                    About
                  </button>
                  <span aria-hidden="true">·</span>
                  {mode === 'venue' && (
                    <>
                      <button
                        onClick={() => handleNavJump('catering')}
                        className="hover:text-white transition-colors"
                      >
                        Catering
                      </button>
                      <span aria-hidden="true">·</span>
                    </>
                  )}
                  {mode === 'catering' && (
                    <>
                      <button
                        onClick={() => handleNavJump('venue')}
                        className="hover:text-white transition-colors"
                      >
                        Venue
                      </button>
                      <span aria-hidden="true">·</span>
                    </>
                  )}
                  <button
                    onClick={() => handleNavJump('menu')}
                    className="hover:text-white transition-colors"
                  >
                    Full Menu
                  </button>
                </div>
              </div>
            );
          })()}
            </>
          )}
        </div>

        {/* Desktop Up / Down Reel Controls */}
        <div className="hidden md:flex flex-col items-center gap-3 ml-5">
          <button
            onClick={() => scrollToIndex(Math.max(0, activeIndex - 1))}
            disabled={feedItems.length === 0 || activeIndex === 0}
            className="min-h-[44px] min-w-[44px] p-2.5 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 border border-white/15 text-white flex items-center justify-center transition-colors"
            aria-label="Previous item"
          >
            <ChevronUp className="w-5 h-5" />
          </button>

          <div className="flex flex-col items-center gap-2 py-2">
            {feedItems.map((item, idx) => (
              <button
                key={item.id}
                onClick={() => scrollToIndex(idx)}
                className={`w-2 rounded-full transition-all ${
                  idx === activeIndex
                    ? 'h-6 bg-white'
                    : 'h-2 bg-white/35 hover:bg-white/60'
                }`}
                aria-label={`Jump to ${item.title}`}
              />
            ))}
          </div>

          <button
            onClick={() =>
              scrollToIndex(Math.min(feedItems.length - 1, activeIndex + 1))
            }
            disabled={feedItems.length === 0 || activeIndex >= feedItems.length - 1}
            className="min-h-[44px] min-w-[44px] p-2.5 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 border border-white/15 text-white flex items-center justify-center transition-colors"
            aria-label="Next item"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Share Toast */}
      {shareToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-white text-black text-xs font-bold shadow-xl flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>{shareToast}</span>
        </div>
      )}

      {/* Order Added Toast */}
      {orderedToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-white text-black text-xs font-bold shadow-2xl flex items-center gap-3">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="whitespace-nowrap">
            Added {orderedToast.title} (R{orderedToast.price})
          </span>
          <button
            onClick={() => {
              setOrderedToast(null);
              onOpenBasket();
            }}
            className="px-2.5 py-1 rounded-lg bg-black text-white text-[11px] font-bold whitespace-nowrap"
          >
            View List ({basketCount})
          </button>
        </div>
      )}

      {/* Modern Transparent Frosted-Glass Menu Overlay */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/55 backdrop-blur-2xl flex flex-col justify-center items-center p-4 sm:p-6 pt-16"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="w-full max-w-md mx-auto rounded-3xl bg-white/10 backdrop-blur-xl border border-white/15 shadow-2xl p-6 sm:p-7 text-white max-h-[82dvh] overflow-y-auto no-scrollbar space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <p className="text-[11px] font-mono text-zinc-300 uppercase tracking-[0.2em] font-semibold">
                Explore Life Café
              </p>
              <span className="text-[11px] font-mono text-amber-400">Witbank</span>
            </div>

            <nav className="flex flex-col space-y-1.5" aria-label="Main navigation">
              {primaryNavItems.map((nav) => {
                const isActive = mode === nav.id;
                return (
                  <button
                    key={nav.id}
                    onClick={() => handleNavJump(nav.id)}
                    className={`w-full flex items-center justify-between px-4 py-2.5 rounded-2xl text-left transition-all ${
                      isActive
                        ? 'bg-white/15 border border-white/20 text-white font-bold'
                        : 'text-zinc-200 hover:bg-white/10 hover:text-white border border-transparent'
                    }`}
                  >
                    <span className="font-serif text-xl sm:text-2xl tracking-tight">
                      {nav.label}
                    </span>
                    {isActive && (
                      <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="pt-4 border-t border-white/15 space-y-2.5">
              <p className="px-1 text-[11px] font-mono text-amber-400 uppercase tracking-[0.2em] font-semibold">
                Other Services
              </p>
              <div className="flex flex-col space-y-2">
                {otherServicesItems.map((service) => {
                  const isActive = mode === service.id;
                  return (
                    <button
                      key={service.id}
                      onClick={() => handleNavJump(service.id)}
                      className={`w-full px-4 py-3 rounded-2xl text-left transition-all flex items-center justify-between gap-3 border ${
                        isActive
                          ? 'bg-white/15 border-white/25 text-white'
                          : 'bg-white/8 hover:bg-white/15 border-white/10 text-zinc-100'
                      }`}
                    >
                      <div>
                        <p className="font-serif text-lg sm:text-xl text-white leading-tight">
                          {service.label}
                        </p>
                        <p className="text-[11px] text-zinc-300 mt-0.5">
                          {service.subtitle}
                        </p>
                      </div>
                      {isActive && (
                        <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-white/15 flex flex-col items-center gap-3">
              <button
                onClick={() => { setMenuOpen(false); onOpenAccount(); }}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-2xl border border-white/20 bg-white/10 hover:bg-white/20 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <UserRound className="w-4 h-4" /> Account &amp; orders
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onOpenBasket();
                }}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-2xl bg-white hover:bg-zinc-200 text-black text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                View Cart ({basketCount})
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onOpenBooking();
                }}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-2xl border border-white/20 bg-white/10 hover:bg-white/20 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <Calendar className="w-4 h-4" />
                Reserve a Table
              </button>
              <p className="text-[11px] text-zinc-300 font-mono text-center">
                {BRAND_PROFILE.phone} · {BRAND_PROFILE.location}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Venue / Catering Booking Sheet */}
      {bookingItem && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center"
          onClick={() => setBookingItem(null)}
        >
          <div
            className="w-full max-w-md bg-white text-zinc-900 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 max-h-[88dvh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-zinc-300 rounded-full mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
              <div>
                <h3 className="font-serif text-lg font-bold text-zinc-900">
                  {bookingItem.kind === 'venue' ? 'Book Venue' : 'Order Catering'}
                </h3>
                <p className="text-xs text-zinc-600 font-medium">
                  {bookingItem.title}
                  {getComputedPrice(bookingItem) > 0
                    ? ` · R${getComputedPrice(bookingItem)} ${bookingItem.priceUnit || ''}`
                    : ''}
                </p>
              </div>
              <button
                onClick={() => setBookingItem(null)}
                className="min-h-[40px] min-w-[40px] p-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 flex items-center justify-center"
                aria-label="Close booking form"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {bookingSent ? (
              <div className="py-8 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6" />
                </div>
                <h4 className="text-base font-bold text-zinc-900">{bookingItem.kind === 'venue' ? 'Booking Request Received!' : 'Catering Order Received!'}</h4>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Thank you, {bookingName}. Our hospitality manager will confirm availability for {bookingDate} at {bookingTime} shortly.
                </p>
                <button
                  onClick={() => setBookingItem(null)}
                  className="px-5 py-2.5 rounded-xl bg-black text-white text-xs font-bold"
                >
                  Back
                </button>
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit} className="pt-4 space-y-3">
                <input
                  type="text"
                  required
                  placeholder="Your Full Name *"
                  value={bookingName}
                  onChange={(e) => setBookingName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-xs text-zinc-900 focus:outline-none focus:border-zinc-900"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="email"
                    required
                    placeholder="Email Address *"
                    value={bookingEmail}
                    onChange={(e) => setBookingEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-xs text-zinc-900 focus:outline-none focus:border-zinc-900"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Phone / WhatsApp *"
                    value={bookingPhone}
                    onChange={(e) => setBookingPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-xs text-zinc-900 focus:outline-none focus:border-zinc-900"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                      Preferred Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-100 border border-zinc-200 text-xs text-zinc-900 focus:outline-none focus:border-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                      Start Time
                    </label>
                    <input
                      type="time"
                      value={bookingTime}
                      onChange={(e) => setBookingTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-100 border border-zinc-200 text-xs text-zinc-900 focus:outline-none focus:border-zinc-900"
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-bold text-zinc-700 mb-1">
                    <span>Estimated Guests</span>
                    <span className="font-mono tabular-nums">{bookingGuests} guests</span>
                  </div>
                  <input
                    type="range"
                    min="2"
                    max="60"
                    value={bookingGuests}
                    onChange={(e) => setBookingGuests(parseInt(e.target.value, 10))}
                    className="w-full accent-black"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Dietary needs, seating layout, or coffee notes..."
                  value={bookingNotes}
                  onChange={(e) => setBookingNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-xs text-zinc-900 focus:outline-none focus:border-zinc-900"
                />
                {bookingError && (
                  <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                    {bookingError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={bookingSubmitting}
                  className="w-full min-h-[44px] py-3 rounded-xl bg-black text-white text-xs font-bold hover:bg-zinc-800 disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  {bookingSubmitting ? 'Submitting...' : bookingItem.kind === 'venue' ? 'Request Venue Booking' : 'Place Catering Order'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Comment Bottom Sheet */}
      {commentItem && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center"
          onClick={() => setCommentItem(null)}
        >
          <div
            className="w-full max-w-md bg-white text-zinc-900 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 max-h-[80dvh] flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-zinc-300 rounded-full mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
              <div>
                <h3 className="font-serif text-lg font-bold text-zinc-900">
                  Comments · {commentItem.title}
                </h3>
                <p className="text-xs text-zinc-500">
                  {(commentsByReel[commentItem.id] || []).length} comment(s)
                </p>
              </div>
              <button
                onClick={() => setCommentItem(null)}
                className="min-h-[40px] min-w-[40px] p-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 flex items-center justify-center"
                aria-label="Close comments"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {(commentsByReel[commentItem.id] || []).map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-zinc-900">{c.author}</span>
                    <span className="text-zinc-500">{c.timeLabel}</span>
                  </div>
                  <p className="text-xs text-zinc-700 leading-relaxed">{c.text}</p>
                </div>
              ))}
            </div>

            <form
              onSubmit={handlePostComment}
              className="pt-3 border-t border-zinc-200 space-y-2"
            >
              <input
                type="text"
                required
                placeholder="Your name *"
                value={commentAuthor}
                onChange={(e) => setCommentAuthor(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-100 border border-zinc-200 text-xs text-zinc-900 focus:outline-none focus:border-zinc-900"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="Write a comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl bg-zinc-100 border border-zinc-200 text-xs text-zinc-900 focus:outline-none focus:border-zinc-900"
                />
                <button
                  type="submit"
                  disabled={commentSubmitting}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-black text-white text-xs font-bold hover:bg-zinc-800 disabled:opacity-60 flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  Post
                </button>
              </div>
              {commentError && (
                <p className="text-xs text-red-600">{commentError}</p>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Ask Life Café Bottom Sheet */}
      {askItem && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center"
          onClick={() => setAskItem(null)}
        >
          <div
            className="w-full max-w-md bg-white text-zinc-900 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-zinc-300 rounded-full mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
              <div>
                <h3 className="font-serif text-lg font-bold text-zinc-900">
                  Ask About {askItem.title}
                </h3>
                <p className="text-xs text-zinc-500">
                  Questions go straight to our Life Café team
                </p>
              </div>
              <button
                onClick={() => setAskItem(null)}
                className="min-h-[40px] min-w-[40px] p-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 flex items-center justify-center"
                aria-label="Close question form"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {askSent ? (
              <div className="py-8 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6" />
                </div>
                <h4 className="text-base font-bold text-zinc-900">Question Sent!</h4>
                <p className="text-xs text-zinc-600">
                  Thank you, {askName}. Our team will get back to you at {askEmail}.
                </p>
                <button
                  onClick={() => setAskItem(null)}
                  className="px-5 py-2.5 rounded-xl bg-black text-white text-xs font-bold"
                >
                  Back
                </button>
              </div>
            ) : (
              <form onSubmit={handleAskSubmit} className="pt-4 space-y-3">
                <input
                  type="text"
                  required
                  placeholder="Your Name *"
                  value={askName}
                  onChange={(e) => setAskName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-xs text-zinc-900 focus:outline-none focus:border-zinc-900"
                />
                <input
                  type="email"
                  required
                  placeholder="Your Email *"
                  value={askEmail}
                  onChange={(e) => setAskEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-xs text-zinc-900 focus:outline-none focus:border-zinc-900"
                />
                <textarea
                  rows={3}
                  required
                  placeholder="Ask about ingredients, allergens, group bookings..."
                  value={askQuestion}
                  onChange={(e) => setAskQuestion(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-xs text-zinc-900 focus:outline-none focus:border-zinc-900"
                />
                {askError && (
                  <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                    {askError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={askSubmitting}
                  className="w-full min-h-[44px] py-3 rounded-xl bg-black text-white text-xs font-bold hover:bg-zinc-800 disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  {askSubmitting ? 'Sending...' : 'Send Question'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {orderItem && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={() => setOrderItem(null)}>
          <section className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 text-zinc-900 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-xs font-bold uppercase tracking-wider text-zinc-500">Your selection</p><h2 className="text-xl font-black">{orderItem.title}</h2></div>
              <button aria-label="Close order details" onClick={() => setOrderItem(null)} className="rounded-full bg-zinc-100 p-2"><X className="h-5 w-5" /></button>
            </div>
            {(orderItem.sizes?.find((size) => size.label === orderSize)?.imageUrl || orderItem.image) && <img src={orderItem.sizes?.find((size) => size.label === orderSize)?.imageUrl || orderItem.image} alt={orderItem.title} className="mt-4 h-48 w-full rounded-xl object-cover" />}
            <p className="mt-2 text-sm text-zinc-600">{orderItem.description}</p>
            {orderItem.sizes?.length ? <div className="mt-5 space-y-2"><h3 className="text-xs font-bold uppercase tracking-wide">Choose size</h3>{orderItem.sizes.map((size) => <button key={size.label} onClick={() => setOrderSize(size.label)} className={`w-full rounded-xl border p-3 text-left ${orderSize === size.label ? 'border-black bg-zinc-100' : 'border-zinc-200'}`}><span className="flex justify-between text-sm font-bold"><span>{size.label}</span><span>R{orderItem.price + size.priceDelta}</span></span>{size.description && <span className="mt-1 block text-xs text-zinc-600">{size.description}</span>}</button>)}</div> : null}
            {orderItem.choices?.length ? <div className="mt-5"><h3 className="mb-2 text-xs font-bold uppercase tracking-wide">Sauce, flavour or preference</h3><div className="flex flex-wrap gap-2">{orderItem.choices.map((choice) => <button key={choice.label} onClick={() => setOrderChoice(orderChoice === choice.label ? '' : choice.label)} className={`rounded-full border px-3 py-2 text-xs font-semibold ${orderChoice === choice.label ? 'border-black bg-black text-white' : 'border-zinc-300'}`}>{choice.label}</button>)}</div></div> : null}
            {orderItem.choiceGroups?.map((group) => { const selected = orderGroupSelections[group.name] || []; const missing = Math.max(0, group.minSelections - selected.length); return <div key={group.name} className="mt-5"><h3 className="mb-2 text-xs font-bold uppercase">{group.name} · choose {group.minSelections}–{group.maxSelections}</h3><div className="flex flex-wrap gap-2">{group.options.map((option) => { const active = selected.includes(option.label); return <button key={option.label} onClick={() => setOrderGroupSelections((prev) => { const current = prev[group.name] || []; if (current.includes(option.label)) return { ...prev, [group.name]: current.filter((label) => label !== option.label) }; if (current.length >= group.maxSelections) return prev; return { ...prev, [group.name]: [...current, option.label] }; })} className={`rounded-full border px-3 py-2 text-xs font-semibold ${active ? 'border-black bg-black text-white' : 'border-zinc-300'}`}>{option.label}{option.priceDelta ? ` +R${option.priceDelta}` : ''}</button>; })}</div>{missing > 0 && <p className="mt-1 text-[11px] text-amber-700">Choose {missing} more.</p>}</div>; })}
            <div className="mt-5 flex items-center justify-between border-t border-zinc-200 pt-4"><span className="text-lg font-black">R{orderItem.price + (orderItem.sizes?.find((size) => size.label === orderSize)?.priceDelta || 0) + (orderItem.choices?.find((choice) => choice.label === orderChoice)?.priceDelta || 0) + (orderItem.choiceGroups || []).reduce((sum, group) => sum + (orderGroupSelections[group.name] || []).reduce((groupSum, label) => groupSum + (group.options.find((option) => option.label === label)?.priceDelta || 0), 0), 0)}</span><button disabled={orderItem.stockQuantity === 0 || (orderItem.choiceGroups || []).some((group) => (orderGroupSelections[group.name] || []).length < group.minSelections)} onClick={() => { const size = orderItem.sizes?.find((entry) => entry.label === orderSize); const groups = (orderItem.choiceGroups || []).filter((group) => (orderGroupSelections[group.name] || []).length).map((group) => `Group: ${group.name}=${orderGroupSelections[group.name].join(', ')}`); const notes = [size ? `Size: ${size.label}` : '', orderChoice ? `Option: ${orderChoice}` : '', ...groups].filter(Boolean).join(' · '); const price = orderItem.price + (size?.priceDelta || 0) + (orderItem.choices?.find((choice) => choice.label === orderChoice)?.priceDelta || 0) + (orderItem.choiceGroups || []).reduce((sum, group) => sum + (orderGroupSelections[group.name] || []).reduce((groupSum, label) => groupSum + (group.options.find((option) => option.label === label)?.priceDelta || 0), 0), 0); onAddToBasket({ id: orderItem.id, name: orderItem.title, price, catalog: orderItem.kind === 'drink' ? 'coffeeDrinks' : 'menuItems' }, 1, notes || undefined); setOrderedToast({ title: orderItem.title, price }); setOrderItem(null); setTimeout(() => setOrderedToast(null), 3500); }} className="flex items-center gap-2 rounded-xl bg-black px-5 py-3 text-sm font-bold text-white disabled:opacity-50"><ShoppingBag className="h-4 w-4" /> {orderItem.stockQuantity === 0 ? 'Sold out today' : 'Add to Cart'}</button></div>
          </section>
        </div>
      )}
    </div>
  );
};
