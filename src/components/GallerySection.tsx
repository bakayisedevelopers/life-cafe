import React, { useEffect, useMemo, useState } from 'react';
import { Image as ImageIcon, X, Eye } from 'lucide-react';
import { GalleryItem } from '../types';
import { ZebraHeaderBorder } from './ZebraBorder';
import {
  fetchLiveCoffeeDrinks,
  fetchLiveMenuItems,
  fetchLiveServiceCatalogues,
  fetchLiveStorageMedia,
} from '../firebase';

function formatStorageTitle(filename: string): string {
  const withoutExt = filename.replace(/\.[a-z0-9]+$/i, '');
  const parts = withoutExt
    .replace(/^(drink|menu|reel-reel|reel)-/i, '')
    .replace(/-[a-z0-9]{5,8}$/i, '')
    .split('-')
    .filter(Boolean);
  return parts
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ') || 'Life Café Highlight';
}

export const GallerySection: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<'all' | 'coffee' | 'food' | 'vibe' | 'community'>('all');
  const [selectedImage, setSelectedImage] = useState<GalleryItem | null>(null);
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      fetchLiveCoffeeDrinks(),
      fetchLiveMenuItems(),
      fetchLiveServiceCatalogues(),
      fetchLiveStorageMedia(),
    ])
      .then(([drinks, menus, services, media]) => {
        if (!active) return;
        const collected: GalleryItem[] = [];
        const seenUrls = new Set<string>();

        const pushUnique = (item: GalleryItem) => {
          const url = item.image.trim();
          if (!url || seenUrls.has(url)) return;
          seenUrls.add(url);
          collected.push(item);
        };

        drinks.forEach((d) => {
          if (d.image) {
            pushUnique({
              id: `gal-drink-${d.id}`,
              title: d.name,
              category: 'coffee',
              image: d.image,
              caption: d.description,
            });
          }
        });

        services.forEach((s) => {
          if (s.imageUrl) {
            const category: GalleryItem['category'] =
              s.serviceType === 'events'
                ? 'community'
                : s.serviceType === 'venue'
                ? 'vibe'
                : s.serviceType === 'coffee_bar'
                ? 'coffee'
                : 'food';
            pushUnique({
              id: `gal-svc-${s.id}`,
              title: s.title,
              category,
              image: s.imageUrl,
              caption: s.description,
            });
          }
        });

        menus.forEach((m) => {
          if (m.image) {
            pushUnique({
              id: `gal-menu-${m.id}`,
              title: m.name,
              category: 'food',
              image: m.image,
              caption: m.description,
            });
          }
        });

        media.images.forEach((file, idx) => {
          const lower = file.name.toLowerCase();
          const category: GalleryItem['category'] = lower.includes('venue')
            ? 'vibe'
            : lower.includes('catering')
            ? 'community'
            : lower.includes('drink') ||
              lower.includes('espresso') ||
              lower.includes('flat-white') ||
              lower.includes('chai')
            ? 'coffee'
            : 'food';
          pushUnique({
            id: `gal-storage-${idx}-${file.name}`,
            title: formatStorageTitle(file.name),
            category,
            image: file.url,
            caption: 'Freshly captured at Life Café',
          });
        });

        setGalleryItems(collected);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredGallery = useMemo(() => {
    return galleryItems.filter((item) => {
      if (activeCategory === 'all') return true;
      return item.category === activeCategory;
    });
  }, [galleryItems, activeCategory]);

  return (
    <section className="py-10 bg-zinc-50 text-zinc-900 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header with Zebra Frame */}
        <div className="relative rounded-2xl bg-white border border-zinc-200 p-6 sm:p-10 mb-10 shadow-sm overflow-hidden">
          <ZebraHeaderBorder height="16px" className="rounded-t-lg mb-6" />

          <div className="max-w-3xl space-y-4">
            <span className="text-zinc-900 font-mono text-xs uppercase tracking-widest font-black flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-zinc-900" />
              VISUAL EXPERIENCE
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl font-extrabold text-zinc-900">
              Life Café Gallery
            </h1>
            <p className="text-zinc-600 text-sm sm:text-base leading-relaxed font-sans">
              Take a peek at our handcrafted cappuccinos, signature breakfast dishes, warm acoustic wooden interior, and vibrant community moments.
            </p>
          </div>

          <ZebraHeaderBorder height="16px" className="rounded-b-lg mt-6" />
        </div>

        {/* Gallery Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8">
          {[
            { id: 'all', label: 'All Photos' },
            { id: 'coffee', label: 'Specialty Coffee ☕' },
            { id: 'food', label: 'Wholesome Food 🥐' },
            { id: 'vibe', label: 'Café Interior & Vibe 🌿' },
            { id: 'community', label: 'Community 🖤' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveCategory(tab.id as typeof activeCategory)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
                activeCategory === tab.id
                  ? 'bg-black text-white shadow-xs font-black'
                  : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 border border-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Photo Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-64 rounded-2xl bg-white border border-zinc-200 animate-pulse"
              />
            ))}
          </div>
        ) : filteredGallery.length === 0 ? (
          <div className="p-12 rounded-2xl bg-white border border-zinc-200 text-center mb-12">
            <ImageIcon className="w-10 h-10 text-zinc-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-zinc-900">No photos in this category yet</h3>
            <p className="text-xs text-zinc-600 mt-1">
              Select another filter or add photos to menu items, drinks, and services in the staff portal.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {filteredGallery.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedImage(item)}
                className="group relative h-64 rounded-2xl overflow-hidden bg-zinc-100 border border-zinc-200 hover:border-zinc-400 cursor-pointer shadow-sm transition-all hover:-translate-y-1"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-80 group-hover:opacity-90 transition-opacity" />

                <div className="absolute bottom-4 left-4 right-4 text-left">
                  <span className="text-[10px] font-mono text-zinc-300 uppercase font-bold block mb-1">
                    {item.category}
                  </span>
                  <h3 className="text-base font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-zinc-200 line-clamp-1 font-sans">{item.caption}</p>
                </div>

                <div className="absolute top-3 right-3 p-2 rounded-full bg-black/70 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                  <Eye className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

      {/* Lightbox Modal */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setSelectedImage(null)}
        >
          <div
            className="relative max-w-3xl w-full rounded-2xl bg-white border border-zinc-200 overflow-hidden shadow-2xl text-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            <ZebraHeaderBorder height="10px" />

            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-4 right-4 z-10 p-2 rounded-full bg-black/80 text-white hover:bg-black"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="max-h-[70vh] bg-black flex items-center justify-center">
              <img
                src={selectedImage.image}
                alt={selectedImage.title}
                className="max-h-[70vh] w-auto object-contain"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="p-6">
              <span className="text-xs font-mono text-zinc-900 uppercase font-black">
                {selectedImage.category}
              </span>
              <h3 className="text-xl font-bold text-zinc-900 mt-1">{selectedImage.title}</h3>
              <p className="text-xs text-zinc-600 mt-2 font-sans">{selectedImage.caption}</p>
            </div>

            <ZebraHeaderBorder height="10px" />
          </div>
        </div>
      )}

    </section>
  );
};
