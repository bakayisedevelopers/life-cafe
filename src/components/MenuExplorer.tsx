import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  Sparkles, 
  Plus, 
  Check, 
  Flame, 
  Leaf, 
  Star, 
  Info, 
  X,
  ChevronRight,
  ShoppingBag,
  Utensils
} from 'lucide-react';
import { MenuItem, CategoryType } from '../types';
import { ZebraHeaderBorder } from './ZebraBorder';
import { LifeCafeLogo } from './Logo';
import { fetchLiveMenuItems } from '../firebase';

interface MenuExplorerProps {
  onAddToBasket: (item: MenuItem, quantity?: number, options?: string) => void;
}

export const MenuExplorer: React.FC<MenuExplorerProps> = ({ onAddToBasket }) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSpicyOnly, setFilterSpicyOnly] = useState(false);
  const [filterVegOnly, setFilterVegOnly] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [addedItemIds, setAddedItemIds] = useState<Record<string, boolean>>({});
  const [modalOption, setModalOption] = useState<string>('');
  const [modalSize, setModalSize] = useState<string>('');
  const [modalGroupSelections, setModalGroupSelections] = useState<Record<string, string[]>>({});
  const [liveItems, setLiveItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchLiveMenuItems()
      .then((items) => {
        if (active) {
          setLiveItems(items);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const allMenuItems = liveItems;

  const categories: { id: CategoryType; label: string; icon?: string }[] = [
    { id: 'all', label: 'Full Menu' },
    { id: 'breakfast', label: 'All Day Breakfast' },
    { id: 'french_toast_omelette', label: 'French Toast & Omelette' },
    { id: 'lunch', label: 'Lunch & Wraps' },
    { id: 'tramezzini', label: 'Tramezzini' },
    { id: 'burgers', label: 'Burgers' },
    { id: 'snacks_sides', label: 'Salads, Fries & Snacks' },
  ];

  const filteredItems = useMemo(() => {
    return allMenuItems.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      if (filterSpicyOnly && !item.isSpicy) {
        return false;
      }
      if (filterVegOnly && !item.isVegetarian) {
        return false;
      }
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        const matchesName = item.name.toLowerCase().includes(query);
        const matchesDesc = item.description.toLowerCase().includes(query);
        const matchesTags = item.tags?.some(t => t.toLowerCase().includes(query));
        return matchesName || matchesDesc || matchesTags;
      }
      return true;
    });
  }, [allMenuItems, selectedCategory, searchQuery, filterSpicyOnly, filterVegOnly]);

  const handleAdd = (item: MenuItem, option?: string) => {
    const size = item.sizes?.find((entry) => entry.label === modalSize);
    const groups = (item.choiceGroups || []).map((group) => ({ group, selected: modalGroupSelections[group.name] || [] })).filter(({ selected }) => selected.length);
    const notes = [size ? `Size: ${size.label}` : '', option ? `Option: ${option}` : '', ...groups.map(({ group, selected }) => `Group: ${group.name}=${selected.join(', ')}`)].filter(Boolean).join(' · ');
    const optionDelta = Number(option?.match(/\+\s*R\s*(\d+(?:\.\d+)?)/i)?.[1]) || 0;
    const groupDelta = groups.reduce((sum, { group, selected }) => sum + selected.reduce((total, label) => total + (group.options.find((entry) => entry.label === label)?.priceDelta || 0), 0), 0);
    onAddToBasket({ ...item, price: item.price + (size?.priceDelta || 0) + optionDelta + groupDelta }, 1, notes || undefined);
    setAddedItemIds(prev => ({ ...prev, [item.id]: true }));
    setTimeout(() => {
      setAddedItemIds(prev => ({ ...prev, [item.id]: false }));
    }, 1500);
  };

  return (
    <section className="py-10 bg-zinc-50 text-zinc-900 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Menu Section Header with Signature Zebra Border Frame */}
        <div className="relative rounded-2xl bg-white border border-zinc-200 p-6 sm:p-8 mb-8 overflow-hidden shadow-sm">
          <ZebraHeaderBorder height="16px" className="rounded-t-lg mb-4" />

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-2xl bg-white border border-zinc-200 shadow-2xs hidden sm:flex shrink-0">
                <LifeCafeLogo size="lg" className="h-12 w-auto" />
              </div>
              <div>
                <span className="text-zinc-900 font-mono text-xs uppercase tracking-widest font-black flex items-center gap-1.5">
                  <Utensils className="w-4 h-4 text-zinc-900" />
                  OFFICIAL CAFÉ MENU & PRICING
                </span>
                <h1 className="font-serif text-3xl sm:text-5xl font-extrabold text-zinc-900 mt-1">
                  Life Café Menu
                </h1>
                <p className="text-zinc-600 text-sm sm:text-base mt-2 max-w-2xl font-sans">
                  Freshly prepared meals served on our signature homemade bread, gourmet tramezzinis, sizzling wraps, and loaded social snacks.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-zinc-100 border border-zinc-200 text-right shrink-0">
              <span className="text-xs text-zinc-900 font-mono uppercase font-black block">SERVICE HOURS</span>
              <p className="text-sm font-extrabold text-zinc-900">Kitchen Open Daily</p>
              <p className="text-xs text-zinc-600">All Day Breakfast served continuously</p>
            </div>
          </div>

          <ZebraHeaderBorder height="16px" className="rounded-b-lg mt-6" />
        </div>

        {/* Search & Filters Control Bar */}
        <div className="sticky top-16 z-30 bg-white/95 backdrop-blur-md py-4 mb-8 border-b border-zinc-200 shadow-xs">
          
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            {/* Search Input */}
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                type="text"
                placeholder="Search breakfast, burger, avo, quesadilla..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-zinc-900 text-sm placeholder-zinc-500 focus:outline-none focus:border-zinc-900 transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-black text-xs font-bold"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Filter Toggle Pills */}
            <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
              <button
                onClick={() => setFilterSpicyOnly(!filterSpicyOnly)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  filterSpicyOnly 
                    ? 'bg-black text-white font-extrabold' 
                    : 'bg-zinc-100 text-zinc-700 border border-zinc-200 hover:text-black'
                }`}
              >
                <Flame className="w-3.5 h-3.5 text-zinc-900" />
                Spicy
              </button>

              <button
                onClick={() => setFilterVegOnly(!filterVegOnly)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  filterVegOnly 
                    ? 'bg-black text-white font-extrabold' 
                    : 'bg-zinc-100 text-zinc-700 border border-zinc-200 hover:text-black'
                }`}
              >
                <Leaf className="w-3.5 h-3.5 text-emerald-600" />
                Vegetarian
              </button>

              {(filterSpicyOnly || filterVegOnly || searchQuery) && (
                <button
                  onClick={() => {
                    setFilterSpicyOnly(false);
                    setFilterVegOnly(false);
                    setSearchQuery('');
                  }}
                  className="text-xs text-zinc-900 hover:underline px-2 py-1 font-bold"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>

          {/* Horizontal Touch Scrollable Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pt-4 no-scrollbar">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-black text-white shadow-md scale-105 font-extrabold'
                      : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 hover:text-black border border-zinc-200'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

        </div>

        {/* Menu Items Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-80 rounded-2xl bg-white border border-zinc-200 animate-pulse"
              />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="text-center py-16 p-8 rounded-2xl bg-white border border-zinc-200 max-w-lg mx-auto shadow-sm">
            <Utensils className="w-12 h-12 text-zinc-400 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-zinc-900">No menu items found</h3>
            <p className="text-sm text-zinc-600 mt-1 font-sans">
              Try adjusting your search query or removing filters.
            </p>
            <button
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
                setFilterSpicyOnly(false);
                setFilterVegOnly(false);
              }}
              className="mt-4 px-4 py-2 rounded-xl bg-black text-white font-extrabold text-xs"
            >
              Show Full Menu
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => {
              const isAdded = !!addedItemIds[item.id];
              const soldOut = item.stockQuantity === 0;
              return (
                <div
                  key={item.id}
                  className="group relative rounded-2xl bg-white border border-zinc-200 hover:border-zinc-400 transition-all duration-300 flex flex-col justify-between overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-1"
                >
                  {/* Card Zebra Top Accent */}
                  <ZebraHeaderBorder height="10px" />

                  {/* Thumbnail Image if available */}
                  {item.image && (
                    <div 
                      className="relative h-44 w-full overflow-hidden bg-zinc-100 cursor-pointer"
                      onClick={() => {
                        setSelectedItem(item);
                        setModalOption('');
                        setModalSize(item.sizes?.[0]?.label || '');
                        setModalGroupSelections({});
                      }}
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80" />

                      {/* Item Badges */}
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                        {item.isSignature && (
                          <span className="px-2 py-0.5 rounded-full bg-black text-white font-black text-[10px] uppercase shadow-md flex items-center gap-1 border border-zinc-700">
                            <Star className="w-3 h-3 fill-white text-white" />
                            House Signature
                          </span>
                        )}
                        {item.isPopular && !item.isSignature && (
                          <span className="px-2 py-0.5 rounded-full bg-black text-white font-extrabold text-[10px] uppercase shadow-md border border-zinc-700">
                            Best Seller
                          </span>
                        )}
                        {item.isSpicy && (
                          <span className="px-2 py-0.5 rounded-full bg-white text-zinc-900 font-extrabold text-[10px] uppercase border border-zinc-300 flex items-center gap-1 shadow-md">
                            <Flame className="w-3 h-3 text-zinc-900" />
                            Spicy
                          </span>
                        )}
                        {item.isVegetarian && (
                          <span className="px-2 py-0.5 rounded-full bg-white text-zinc-900 font-extrabold text-[10px] uppercase border border-zinc-300 flex items-center gap-1 shadow-md">
                            <Leaf className="w-3 h-3 text-emerald-600" />
                            Veg
                          </span>
                        )}
                      </div>

                      {/* Price Badge */}
                      <div className="absolute bottom-3 right-3 px-3 py-1 rounded-xl bg-black/90 border border-zinc-700 text-white font-black text-base shadow-lg">
                        R{item.price}
                      </div>
                    </div>
                  )}

                  {/* Card Content Body */}
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      {!item.image && (
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-mono text-zinc-900 uppercase font-black">
                            {item.category.replace('_', ' ')}
                          </span>
                          <span className="text-lg font-black text-zinc-900">
                            R{item.price}
                          </span>
                        </div>
                      )}

                      <h3 
                        onClick={() => {
                          setSelectedItem(item);
                          setModalOption('');
                          setModalSize(item.sizes?.[0]?.label || '');
                          setModalGroupSelections({});
                        }}
                        className="text-lg font-bold text-zinc-900 group-hover:text-black transition-colors cursor-pointer flex items-center gap-1"
                      >
                        {item.name}
                      </h3>

                      <p className="text-xs text-zinc-600 mt-2 line-clamp-3 leading-relaxed font-sans">
                        {item.description}
                      </p>
                      {typeof item.stockQuantity === 'number' && item.stockQuantity > 0 && <p className="mt-2 text-[11px] font-bold text-amber-800">{item.stockQuantity} available today</p>}

                      {item.tags && item.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-3">
                          {item.tags.map((tag, i) => (
                            <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-200 font-mono">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Bottom Action bar */}
                    <div className="pt-4 mt-4 border-t border-zinc-100 flex items-center justify-between">
                      <button
                        onClick={() => {
                          setSelectedItem(item);
                          setModalOption('');
                          setModalSize(item.sizes?.[0]?.label || '');
                          setModalGroupSelections({});
                        }}
                        className="text-xs text-zinc-500 hover:text-black font-semibold flex items-center gap-1"
                      >
                        <Info className="w-3.5 h-3.5" />
                        Details & Options
                      </button>

                      <button
                        onClick={() => { setSelectedItem(item); setModalOption(''); setModalSize(item.sizes?.[0]?.label || ''); }}
                        disabled={isAdded || soldOut}
                        className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 shadow-xs ${
                          isAdded
                            ? 'bg-emerald-600 text-white'
                            : soldOut ? 'bg-zinc-300 text-zinc-600' : 'bg-black text-white hover:bg-zinc-800'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Added
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            {soldOut ? 'Sold out today' : 'Add to Cart'}
                          </>
                        )}
                      </button>
                    </div>

                  </div>

                  {/* Card Zebra Bottom Accent */}
                  <ZebraHeaderBorder height="8px" />
                </div>
              );
            })}
          </div>
        )}

      </div>

      {/* Item Detail & Customization Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-lg rounded-2xl bg-white border border-zinc-200 shadow-2xl overflow-hidden">
            <ZebraHeaderBorder height="12px" />

            <button
              onClick={() => setSelectedItem(null)}
              className="absolute top-4 right-4 z-10 p-2 rounded-full bg-black/80 text-white hover:bg-black"
            >
              <X className="w-5 h-5" />
            </button>

            {selectedItem.image && (
              <div className="relative h-52 w-full">
                <img
                  src={selectedItem.sizes?.find((size) => size.label === modalSize)?.imageUrl || selectedItem.image}
                  alt={selectedItem.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent" />
              </div>
            )}

            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-mono text-zinc-900 uppercase font-bold">
                    {selectedItem.category.replace('_', ' ')}
                  </span>
                  <h2 className="text-xl font-bold text-zinc-900">{selectedItem.name}</h2>
                </div>
                <span className="text-xl font-black text-white bg-black px-3 py-1 rounded-xl shadow-sm">
                  R{selectedItem.price}
                </span>
              </div>

              <p className="text-sm text-zinc-600 leading-relaxed font-sans">
                {selectedItem.description}
              </p>

              {selectedItem.sizes && selectedItem.sizes.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-zinc-100">
                  <label className="text-xs font-bold text-zinc-900 uppercase font-mono">Choose your size</label>
                  <div className="space-y-2">
                    {selectedItem.sizes.map((size) => (
                      <button key={size.label} onClick={() => setModalSize(size.label)} className={`w-full rounded-xl border p-3 text-left ${modalSize === size.label ? 'border-black bg-zinc-100' : 'border-zinc-200'}`}>
                        <span className="flex justify-between gap-2 text-sm font-bold"><span>{size.label}</span><span>R{selectedItem.price + size.priceDelta}</span></span>
                        {size.description && <span className="mt-1 block text-xs font-normal text-zinc-600">{size.description}</span>}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {selectedItem.choiceGroups?.map((group) => {
                const selected = modalGroupSelections[group.name] || [];
                const missing = Math.max(0, group.minSelections - selected.length);
                return <div key={group.name} className="space-y-2 pt-2 border-t border-zinc-100"><label className="text-xs font-bold uppercase text-zinc-900">{group.name}{group.minSelections ? ` · choose ${group.minSelections}–${group.maxSelections}` : ` · up to ${group.maxSelections}`}</label><div className="flex flex-wrap gap-2">{group.options.map((choice) => { const active = selected.includes(choice.label); return <button key={choice.label} onClick={() => setModalGroupSelections((prev) => { const current = prev[group.name] || []; if (current.includes(choice.label)) return { ...prev, [group.name]: current.filter((label) => label !== choice.label) }; if (current.length >= group.maxSelections) return prev; return { ...prev, [group.name]: [...current, choice.label] }; })} className={`rounded-full border px-3 py-2 text-xs font-semibold ${active ? 'border-black bg-black text-white' : 'border-zinc-300'}`}>{choice.label}{choice.priceDelta ? ` +R${choice.priceDelta}` : ''}</button>; })}</div>{missing > 0 && <p className="text-[11px] text-amber-700">Choose {missing} more.</p>}</div>;
              })}

              {selectedItem.options && selectedItem.options.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-zinc-100">
                  <label className="text-xs font-bold text-zinc-900 uppercase font-mono">
                    Select Option / Add-on:
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {selectedItem.options.map((opt, i) => (
                      <button
                        key={i}
                        onClick={() => setModalOption(opt)}
                        className={`p-2.5 rounded-xl text-xs font-bold text-left transition-all border ${
                          modalOption === opt
                            ? 'bg-black text-white border-black'
                            : 'bg-zinc-100 text-zinc-800 border-zinc-200 hover:bg-zinc-200'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-zinc-100">
                <button
                  onClick={() => setSelectedItem(null)}
                  className="px-4 py-2 rounded-xl bg-zinc-100 text-zinc-700 text-xs font-medium hover:bg-zinc-200"
                >
                  Close
                </button>

                <button
                  onClick={() => {
                    handleAdd(selectedItem, modalOption);
                    setSelectedItem(null);
                  }}
                  disabled={selectedItem.stockQuantity === 0 || (selectedItem.choiceGroups || []).some((group) => (modalGroupSelections[group.name] || []).length < group.minSelections)}
                  className="px-5 py-2.5 rounded-xl bg-black text-white font-extrabold text-xs hover:bg-zinc-800 disabled:opacity-50 flex items-center gap-1.5 shadow-md"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Add to Cart
                </button>
              </div>

            </div>

            <ZebraHeaderBorder height="12px" />
          </div>
        </div>
      )}

    </section>
  );
};
