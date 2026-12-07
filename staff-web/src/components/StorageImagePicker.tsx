import React, { useEffect, useState } from 'react';
import { Check, Image as ImageIcon } from 'lucide-react';
import { listStorageImages, type StorageImageOption } from '../firebase';

interface StorageImagePickerProps {
  value: string;
  onChange: (url: string) => void;
}

export const StorageImagePicker: React.FC<StorageImagePickerProps> = ({
  value,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const [images, setImages] = useState<StorageImageOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || images.length > 0) return;
    let active = true;
    setLoading(true);
    listStorageImages()
      .then((res) => {
        if (active) setImages(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, images.length]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-bold text-zinc-800">
          Image URL (Firebase Storage)
        </label>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-zinc-700 hover:text-black underline"
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>{open ? 'Hide Storage Library' : 'Pick from Firebase Storage'}</span>
        </button>
      </div>

      <input
        type="url"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="https://firebasestorage.googleapis.com/..."
        className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs focus:outline-none focus:border-zinc-900"
      />

      {open && (
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 max-h-48 overflow-y-auto">
          {loading ? (
            <p className="text-[11px] text-zinc-500 font-mono py-4 text-center">
              Loading Firebase Storage photos...
            </p>
          ) : images.length === 0 ? (
            <p className="text-[11px] text-zinc-500 py-4 text-center">
              No images found in cafe-media/images.
            </p>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {images.map((img) => {
                const selected = value.trim() === img.url.trim();
                return (
                  <button
                    key={img.name}
                    type="button"
                    onClick={() => {
                      onChange(img.url);
                      setOpen(false);
                    }}
                    title={img.name}
                    className={`relative h-14 rounded-lg overflow-hidden border transition-all ${
                      selected
                        ? 'border-black ring-2 ring-black'
                        : 'border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={img.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    {selected && (
                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-black text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
