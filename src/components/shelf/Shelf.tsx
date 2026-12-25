import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Check, ExternalLink, FileCode2, FileText, Image, Link2, Pencil, Plus, Presentation, Trash2, UploadCloud } from 'lucide-react';
import { useKabmeet } from '../../context/KabmeetContext';
import { readCsrfToken } from '../../lib/csrf';
import { FILE_TYPES, MAX_FILE_MB, fileExtension, sizeLabel, type ShelfItem, type ShelfResponse } from '../../shared/shelf';
import { Button, Dialog, EmptyState, IconButton, SearchField, Tabs } from '../ui';

const ICONS: Record<string, typeof FileText> = { Slides: Presentation, Picture: Image, Code: FileCode2, Book: BookOpen, Link: Link2 };
const OTHER_GROUP = 'More';

const kindOf = (item: ShelfItem) => (item.kind === 'link' ? 'Link' : (FILE_TYPES[fileExtension(item.fileName ?? '')]?.label ?? 'File'));

/** Sends one file and reports how much has gone out, which fetch cannot do. */
function upload(url: string, file: File, onProgress: (part: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    const csrf = readCsrfToken();
    if (csrf) xhr.setRequestHeader('X-CSRF-Token', csrf);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onerror = () => reject(new Error('The connection was lost. Try again.'));
    xhr.onload = () => {
      if (xhr.status < 300) return resolve();
      let message = 'The file could not be saved.';
      try {
        message = (JSON.parse(xhr.responseText) as { message?: string }).message ?? message;
      } catch {
        // keep the general message
      }
      reject(new Error(message));
    };
    xhr.send(file);
  });
}

/** Books, slides, notes and links of a class or a club. `api` is the address of the shelf. */
export function Shelf({ api, emptyText }: { api: string; emptyText: string }) {
  const { apiFetch, pushToast } = useKabmeet();
  const [items, setItems] = useState<ShelfItem[] | null>(null);
  const [canAdd, setCanAdd] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<ShelfItem | 'new' | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch<ShelfResponse>(api);
      setItems(res.items);
      setCanAdd(res.canAdd);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The shelf could not be opened.');
    }
  }, [api, apiFetch]);
  useEffect(() => {
    void load();
  }, [load]);

  const groups = useMemo(() => {
    const wanted = search.trim().toLowerCase();
    const byGroup = new Map<string, ShelfItem[]>();
    for (const item of items ?? []) {
      if (wanted && !`${item.title} ${item.group} ${item.fileName ?? ''}`.toLowerCase().includes(wanted)) continue;
      const group = item.group || OTHER_GROUP;
      byGroup.set(group, [...(byGroup.get(group) ?? []), item]);
    }
    // "Week 10" comes after "Week 9", and the things without a group come last.
    return [...byGroup].sort(([a], [b]) =>
      a === OTHER_GROUP ? 1 : b === OTHER_GROUP ? -1 : a.localeCompare(b, undefined, { numeric: true }),
    );
  }, [items, search]);

  const remove = async (item: ShelfItem) => {
    if (!window.confirm(`Take "${item.title}" off the shelf? Nobody can open it after that.`)) return;
    try {
      await apiFetch(`${api}/${item.id}`, { method: 'DELETE' });
      setItems((list) => list?.filter((i) => i.id !== item.id) ?? null);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'It could not be removed.', 'error');
    }
  };

  if (error) {
    return (
      <EmptyState title="The shelf did not open" action={<Button size="sm" variant="outline" onClick={load}>Try again</Button>}>
        {error}
      </EmptyState>
    );
  }
  if (!items) return <div className="kab-shimmer h-40 rounded-xl" role="status" aria-label="Opening the shelf" />;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {(canAdd || items.length > 6) && (
        <div className="flex items-center gap-2">
          {items.length > 6 && (
            <SearchField className="flex-1" label="Search the shelf" value={search} onChange={setSearch} placeholder="Title, week or file" />
          )}
          {canAdd && (
            <Button size="sm" icon={Plus} className="ml-auto" onClick={() => setForm('new')}>
              Add
            </Button>
          )}
        </div>
      )}

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">
        {items.length === 0 && (
          <EmptyState sticker="slides-please" title="The shelf is empty">
            {emptyText}
          </EmptyState>
        )}
        {items.length > 0 && groups.length === 0 && <p className="py-8 text-center text-sm text-muted">Nothing here is called “{search}”.</p>}
        {groups.map(([group, list]) => (
          <section key={group} aria-label={group}>
            <h3 className="mb-2 font-mono text-xs text-muted">{group}</h3>
            <ul className="space-y-1.5">
              {list.map((item) => {
                const kind = kindOf(item);
                const Icon = ICONS[kind] ?? FileText;
                return (
                  <li key={item.id} className="flex items-center gap-1 rounded-xl border border-border bg-background/60 pr-1.5">
                    <a
                      href={`${api}/${item.id}/open`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setItems((all) => all?.map((i) => (i.id === item.id ? { ...i, opened: true } : i)) ?? null)}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2.5"
                    >
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indaba-deep-green text-white">
                        <Icon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{item.title}</span>
                        <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                          <span>{kind}</span>
                          {item.bytes !== undefined && <span className="font-mono tabular-nums">{sizeLabel(item.bytes)}</span>}
                          {item.openedCount !== undefined && <span className="font-mono tabular-nums">{item.openedCount} opened it</span>}
                          {item.opened && item.openedCount === undefined && (
                            <span className="inline-flex items-center gap-1">
                              <Check className="h-3 w-3" aria-hidden="true" /> Opened
                            </span>
                          )}
                        </span>
                      </span>
                      <ExternalLink className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                      <span className="sr-only">Opens in a new tab</span>
                    </a>
                    {canAdd && (
                      <>
                        <IconButton size="sm" icon={Pencil} label={`Edit ${item.title}`} onClick={() => setForm(item)} />
                        <IconButton size="sm" icon={Trash2} label={`Remove ${item.title}`} onClick={() => remove(item)} />
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      {form && (
        <ItemForm
          api={api}
          item={form === 'new' ? null : form}
          groups={[...new Set(items.map((i) => i.group).filter(Boolean))]}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            void load();
          }}
        />
      )}
    </div>
  );
}

function ItemForm({
  api,
  item,
  groups,
  onClose,
  onSaved,
}: {
  api: string;
  item: ShelfItem | null;
  groups: string[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { apiFetch } = useKabmeet();
  const [kind, setKind] = useState<'file' | 'link'>('file');
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState(item?.title ?? '');
  const [group, setGroup] = useState(item?.group ?? groups.at(-1) ?? '');
  const [url, setUrl] = useState('');
  const [sent, setSent] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  const choose = (picked: File | undefined) => {
    if (!picked) return;
    setError(
      !FILE_TYPES[fileExtension(picked.name)]
        ? 'This kind of file cannot go on the shelf. PDF, slides, documents, pictures, code and zip files can.'
        : picked.size > MAX_FILE_MB * 1024 * 1024
          ? `This file is ${sizeLabel(picked.size)}. A file can be up to ${MAX_FILE_MB} MB.`
          : null,
    );
    setFile(picked);
    setTitle((now) => now || picked.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSent(0);
    setError(null);
    try {
      if (item) await apiFetch(`${api}/${item.id}`, { method: 'PATCH', body: JSON.stringify({ title, group }) });
      else if (kind === 'link') await apiFetch(`${api}/links`, { method: 'POST', body: JSON.stringify({ title, group, url }) });
      else await upload(`${api}/files?${new URLSearchParams({ title, group, name: file!.name })}`, file!, setSent);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'It could not be saved.');
      setSent(null);
    }
  };

  const field = 'h-11 w-full rounded-xl border border-border bg-background px-3.5 text-base sm:text-sm';
  const ready = title.trim() && (item || (kind === 'link' ? url.trim() : file));
  return (
    <Dialog
      open
      onClose={onClose}
      title={item ? 'Edit' : 'Add to the shelf'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="shelf-form"
            disabled={!ready}
            busy={sent !== null}
            busyLabel={kind === 'file' && !item ? `Sending ${Math.round((sent ?? 0) * 100)}%` : 'Saving…'}
          >
            {item ? 'Save' : 'Add'}
          </Button>
        </>
      }
    >
      <form id="shelf-form" onSubmit={save} className="space-y-4">
        {!item && (
          <Tabs
            label="What to add"
            fill
            value={kind}
            onChange={setKind}
            tabs={[
              { id: 'file', label: 'File', icon: UploadCloud },
              { id: 'link', label: 'Link', icon: Link2 },
            ]}
          />
        )}
        {!item && kind === 'file' && (
          <button
            type="button"
            onClick={() => picker.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              choose(e.dataTransfer.files[0]);
            }}
            className="flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border px-4 py-8 text-sm text-muted hover:border-signal-green"
          >
            <UploadCloud className="h-7 w-7" strokeWidth={1.75} aria-hidden="true" />
            {file ? (
              <span className="max-w-full truncate font-semibold text-foreground">
                {file.name} · {sizeLabel(file.size)}
              </span>
            ) : (
              <span>
                Choose a file, or drop it here. Up to <span className="font-mono">{MAX_FILE_MB} MB</span>.
              </span>
            )}
          </button>
        )}
        <input
          ref={picker}
          type="file"
          className="hidden"
          accept={Object.keys(FILE_TYPES).map((ext) => `.${ext}`).join(',')}
          onChange={(e) => choose(e.target.files?.[0])}
        />
        {!item && kind === 'link' && (
          <label className="block text-sm font-medium">
            Address
            <input className={`mt-1.5 ${field}`} type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" required />
          </label>
        )}
        <label className="block text-sm font-medium">
          Title
          <input className={`mt-1.5 ${field}`} value={title} maxLength={140} onChange={(e) => setTitle(e.target.value)} required />
        </label>
        <label className="block text-sm font-medium">
          Week or topic <span className="font-normal text-muted">(things with the same word here stand together)</span>
          <input className={`mt-1.5 ${field}`} value={group} maxLength={60} onChange={(e) => setGroup(e.target.value)} list="shelf-groups" placeholder="Week 1" />
          <datalist id="shelf-groups">{groups.map((g) => <option key={g} value={g} />)}</datalist>
        </label>
        {error && (
          <p role="alert" className="text-sm font-medium text-live-red">
            {error}
          </p>
        )}
      </form>
    </Dialog>
  );
}
