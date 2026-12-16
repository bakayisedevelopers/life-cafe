import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Image as ImageIcon, LoaderCircle, Plus, Trash2, Upload, Video } from 'lucide-react';
import { listStorageMediaOptions, uploadCafeMediaFiles, type StorageMediaOption } from '../firebase';
import type { CafeMediaItem } from '../types';

interface MediaGalleryPickerProps {
  value: CafeMediaItem[];
  onChange: (media: CafeMediaItem[]) => void;
}

const MAX_MEDIA = 12;

export const MediaGalleryPicker: React.FC<MediaGalleryPickerProps> = ({ value, onChange }) => {
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [library, setLibrary] = useState<StorageMediaOption[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkType, setLinkType] = useState<'image' | 'video'>('image');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!libraryOpen || library.length) return;
    let active = true;
    setLoadingLibrary(true);
    listStorageMediaOptions().then((items) => { if (active) setLibrary(items); })
      .catch(() => { if (active) setError('Could not load Firebase Storage media.'); })
      .finally(() => { if (active) setLoadingLibrary(false); });
    return () => { active = false; };
  }, [libraryOpen, library.length]);

  const addMedia = (items: CafeMediaItem[]) => {
    setError('');
    const next = [...value];
    for (const item of items) {
      if (next.some((entry) => entry.url === item.url)) continue;
      if (next.length >= MAX_MEDIA) { setError(`An item can have up to ${MAX_MEDIA} pictures or videos.`); break; }
      next.push(item);
    }
    onChange(next);
  };

  const removeMedia = (index: number) => onChange(value.filter((_, itemIndex) => itemIndex !== index));
  const moveMedia = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const uploadFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    if (value.length + files.length > MAX_MEDIA) { setError(`Select ${Math.max(0, MAX_MEDIA - value.length)} or fewer files to stay within the ${MAX_MEDIA}-media limit.`); return; }
    setUploading(true); setError('');
    try { addMedia((await uploadCafeMediaFiles(Array.from(files))).map(({ url, type }) => ({ url, type }))); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not upload those files.'); }
    finally { setUploading(false); if (inputRef.current) inputRef.current.value = ''; }
  };

  const addLink = (event: React.FormEvent) => {
    event.preventDefault();
    const url = linkUrl.trim();
    if (!/^https?:\/\//i.test(url)) { setError('Enter a link that starts with http:// or https://.'); return; }
    addMedia([{ url, type: linkType }]);
    if (!value.some((item) => item.url === url) && value.length < MAX_MEDIA) setLinkUrl('');
  };

  const toggleLibraryItem = (item: StorageMediaOption) => {
    const existing = value.findIndex((entry) => entry.url === item.url);
    if (existing >= 0) removeMedia(existing);
    else addMedia([{ url: item.url, type: item.type }]);
  };

  return (
    <section className="space-y-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-3.5" aria-label="Item pictures and videos">
      <div className="flex items-center justify-between gap-3">
        <div><h4 className="text-xs font-extrabold text-zinc-900">Pictures and videos</h4><p className="text-[11px] text-zinc-500">Add up to {MAX_MEDIA}; customers can swipe through them.</p></div>
        <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-zinc-700">{value.length} / {MAX_MEDIA}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <input ref={inputRef} type="file" accept="image/*,video/*" multiple className="sr-only" onChange={(event) => void uploadFiles(event.target.files)} />
        <button type="button" disabled={uploading || value.length >= MAX_MEDIA} onClick={() => inputRef.current?.click()} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-bold hover:border-zinc-500 disabled:opacity-50">
          {uploading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}{uploading ? 'Uploading…' : 'Manual upload'}
        </button>
        <button type="button" onClick={() => setLibraryOpen((open) => !open)} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-bold hover:border-zinc-500">
          <ImageIcon className="h-4 w-4" />{libraryOpen ? 'Hide Firebase library' : 'Pick from Firebase Storage'}
        </button>
      </div>

      <form onSubmit={addLink} className="grid grid-cols-[1fr_100px_auto] gap-2">
        <label className="sr-only" htmlFor="media-link-url">Picture or video link</label>
        <input id="media-link-url" type="url" value={linkUrl} onChange={(event) => setLinkUrl(event.target.value)} placeholder="Picture or video link (https://…)" className="min-w-0 rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-xs" />
        <label className="sr-only" htmlFor="media-link-type">Link type</label>
        <select id="media-link-type" value={linkType} onChange={(event) => setLinkType(event.target.value as 'image' | 'video')} className="rounded-xl border border-zinc-300 bg-white px-2 py-2 text-xs"><option value="image">Picture</option><option value="video">Video</option></select>
        <button type="submit" disabled={!linkUrl.trim() || value.length >= MAX_MEDIA} aria-label="Add media link" className="rounded-xl bg-zinc-900 px-3 text-white disabled:opacity-40"><Plus className="h-4 w-4" /></button>
      </form>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-2.5 py-2 text-[11px] text-red-700">{error}</p>}

      {libraryOpen && <div className="max-h-56 overflow-y-auto rounded-xl border border-zinc-200 bg-white p-2.5">
        {loadingLibrary ? <p className="py-6 text-center text-xs text-zinc-500">Loading Firebase pictures and videos…</p> : !library.length ? <p className="py-6 text-center text-xs text-zinc-500">No files found in cafe-media/images or cafe-media/videos.</p> : <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {library.map((item) => {
            const selected = value.some((entry) => entry.url === item.url);
            return <button key={item.url} type="button" onClick={() => toggleLibraryItem(item)} title={`${item.name}${item.type === 'video' ? ' · video' : ' · picture'}`} className={`relative aspect-square overflow-hidden rounded-lg border-2 bg-zinc-900 ${selected ? 'border-amber-400 ring-2 ring-amber-300' : 'border-zinc-200'}`}>
              {item.type === 'image' ? <img src={item.url} alt={item.name} className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-white"><Video className="h-7 w-7" /></div>}
              <span className="absolute inset-x-0 bottom-0 truncate bg-black/70 px-1 py-1 text-left text-[9px] text-white">{item.name}</span>
              {selected && <span className="absolute right-1 top-1 rounded-full bg-amber-400 p-1 text-black"><Check className="h-3 w-3" /></span>}
            </button>;
          })}
        </div>}
      </div>}

      {!!value.length && <ol className="space-y-2">
        {value.map((item, index) => <li key={`${item.url}-${index}`} className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white p-2">
          <div className="h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-zinc-900">{item.type === 'video' ? <div className="grid h-full place-items-center text-white"><Video className="h-5 w-5" /></div> : <img src={item.url} alt="" className="h-full w-full object-cover" />}</div>
          <div className="min-w-0 flex-1"><p className="truncate text-[11px] font-semibold text-zinc-800">{item.url}</p><p className="flex items-center gap-1 text-[10px] uppercase text-zinc-500">{item.type === 'video' ? <Video className="h-3 w-3" /> : <ImageIcon className="h-3 w-3" />}{item.type} · {index + 1} of {value.length}</p></div>
          <button type="button" disabled={index === 0} onClick={() => moveMedia(index, -1)} aria-label="Move media earlier" className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
          <button type="button" disabled={index === value.length - 1} onClick={() => moveMedia(index, 1)} aria-label="Move media later" className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
          <button type="button" onClick={() => removeMedia(index)} aria-label="Remove media" className="rounded-md p-1.5 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
        </li>)}
      </ol>}
    </section>
  );
};
