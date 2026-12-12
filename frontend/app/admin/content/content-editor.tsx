"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CONTENT_PAGES, type ContentPageId, type EditorBlock } from "@/lib/content-catalog";
import { contentHref } from "@/lib/content-href";
import { resetContentFields, saveContentFields, uploadContentImageAction } from "./actions";

type Locale = "en" | "lv";
type Viewport = "desktop" | "mobile";
type Draft = { value: string; href: string; alt: string };

const FRAME_CSS = `
[data-content-id] { cursor: pointer !important; outline: 2px dashed transparent; outline-offset: 3px; }
[data-content-id]:hover { outline-color: #008060; background-color: rgba(0, 128, 96, 0.12); }
[data-content-id][data-content-selected="true"] { outline: 2px solid #008060 !important; outline-offset: 3px; background-color: rgba(0, 128, 96, 0.08); }
[aria-label="Cookie consent"] { display: none !important; }
html.content-editor-show-cookies [aria-label="Cookie consent"] { display: block !important; }
[aria-labelledby="newsletter-popup-title"] { display: none !important; }
`;

function draftKey(locale: Locale, id: string) {
  return `${locale}:${id}`;
}

function paintText(node: HTMLElement, value: string, multiline: boolean) {
  const label = node.querySelector(":scope > [data-content-label]");
  const target = (label as HTMLElement | null) ?? node;
  if (!multiline) {
    target.textContent = value;
    return;
  }
  const lines = value.split(/\n/).map((line) => line.trim()).filter(Boolean);
  target.replaceChildren();
  if (lines.length === 0) return;
  lines.forEach((line, index) => {
    if (index > 0) target.appendChild(document.createElement("br"));
    target.appendChild(document.createTextNode(line));
  });
}

function paintBlock(doc: Document, block: EditorBlock, draft: Draft, locale: Locale) {
  const nodes = doc.querySelectorAll<HTMLElement>(`[data-content-id="${CSS.escape(block.id)}"]`);
  nodes.forEach((node) => {
    node.setAttribute("data-content-value", draft.value);
    if (block.type === "image") {
      if (draft.value.trim()) {
        node.setAttribute("src", draft.value.trim());
        node.removeAttribute("srcset");
      }
      return;
    }
    if (block.attr === "placeholder" && node instanceof HTMLInputElement) {
      node.placeholder = draft.value;
      return;
    }
    if (!block.template) paintText(node, draft.value, !!block.multiline);
    if (block.hrefKey) {
      node.setAttribute("data-content-href-value", draft.href);
      const anchor = node instanceof HTMLAnchorElement ? node : node.closest("a");
      if (anchor) anchor.setAttribute("href", contentHref(locale, draft.href));
    }
  });
}

export function ContentEditor({
  packs,
  images,
}: {
  packs: { en: EditorBlock[]; lv: EditorBlock[] };
  images: string[];
}) {
  const router = useRouter();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [locale, setLocale] = useState<Locale>("lv");
  const [page, setPage] = useState<ContentPageId>("home");
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const [selectedId, setSelectedId] = useState<string>("hero.heading");
  const [query, setQuery] = useState("");
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [library, setLibrary] = useState(images);
  const [stage, setStage] = useState({ width: 1100, height: 720 });
  const [frameKey, setFrameKey] = useState(0);
  const [frameReady, setFrameReady] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const selectRef = useRef<(id: string) => void>(() => {});

  const blocks = packs[locale];
  const visible = useMemo(
    () => blocks.filter((block) => block.pages === "all" || block.pages.includes(page)),
    [blocks, page],
  );
  const selected = visible.find((block) => block.id === selectedId) ?? null;
  const pageMeta = CONTENT_PAGES.find((item) => item.id === page) ?? CONTENT_PAGES[0];

  const packStamp = blocks.map((block) => `${block.id}:${block.value}:${block.hrefValue}:${block.altValue}`).join("\n");
  useEffect(() => {
    setDrafts({});
  }, [packStamp]);

  useEffect(() => {
    setLibrary(images);
  }, [images]);

  useEffect(() => {
    if (visible.some((block) => block.id === selectedId)) return;
    const next = visible.find((block) => block.group !== "Header" && block.group !== "Footer" && block.group !== "Cookie banner");
    setSelectedId(next?.id ?? visible[0]?.id ?? "");
  }, [page, locale, visible, selectedId]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => setStage({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const readDraft = useCallback(
    (block: EditorBlock): Draft =>
      drafts[draftKey(locale, block.id)] ?? {
        value: block.value,
        href: block.hrefValue,
        alt: block.altValue,
      },
    [drafts, locale],
  );

  const markSelected = useCallback((id: string) => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    doc.querySelectorAll<HTMLElement>("[data-content-selected]").forEach((node) => {
      node.removeAttribute("data-content-selected");
    });
    doc.querySelectorAll<HTMLElement>(`[data-content-id="${CSS.escape(id)}"]`).forEach((node) => {
      node.setAttribute("data-content-selected", "true");
    });
    doc.documentElement.classList.toggle("content-editor-show-cookies", id.startsWith("cookies."));
    const first = doc.querySelector<HTMLElement>(`[data-content-id="${CSS.escape(id)}"]`);
    first?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, []);

  selectRef.current = (id: string) => {
    setSelectedId(id);
    setNotice(null);
    markSelected(id);
  };

  const armFrame = useCallback(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc?.head) return;
    let style = doc.getElementById("content-editor-style");
    if (!style) {
      style = doc.createElement("style");
      style.id = "content-editor-style";
      style.textContent = FRAME_CSS;
      doc.head.appendChild(style);
      doc.addEventListener(
        "click",
        (event) => {
          const target = event.target instanceof Element ? event.target : null;
          const node = target?.closest<HTMLElement>("[data-content-id]");
          if (!node) return;
          event.preventDefault();
          event.stopPropagation();
          const id = node.getAttribute("data-content-id");
          if (id) selectRef.current(id);
        },
        true,
      );
    }
    if (selectedId) markSelected(selectedId);
  }, [markSelected, selectedId]);

  useEffect(() => {
    if (!selected) return;
    const draft = readDraft(selected);
    const dirty = draft.value !== selected.value || draft.href !== selected.hrefValue || draft.alt !== selected.altValue;
    const doc = iframeRef.current?.contentDocument;
    if (!doc || !dirty) return;
    const node = doc.querySelector<HTMLElement>(`[data-content-id="${CSS.escape(selected.id)}"]`);
    const active = doc.activeElement;
    if (node && active instanceof Node && node.contains(active)) return;
    paintBlock(doc, selected, draft, locale);
  }, [selected, readDraft, locale, frameKey, frameReady]);

  useEffect(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc || !selected || selected.type === "image" || selected.template || selected.multiline || selected.attr) return;
    const node = doc.querySelector<HTMLElement>(`[data-content-id="${CSS.escape(selected.id)}"]`);
    const target = node?.querySelector<HTMLElement>(":scope > [data-content-label]") ?? node;
    if (!target) return;
    target.contentEditable = "true";
    const onInput = () => updateDraft({ value: target.innerText.replace(/\u00a0/g, " ") });
    target.addEventListener("input", onInput);
    return () => {
      target.removeEventListener("input", onInput);
      target.contentEditable = "false";
    };
    // updateDraft closes over the latest selected block; re-bind when the selection or frame changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, frameKey, frameReady, locale, page]);

  const frameWidth = viewport === "mobile" ? 390 : 1280;
  const scale = Math.min(1, stage.width / frameWidth);
  const frameHeight = Math.max(stage.height / scale, 640);

  function updateDraft(patch: Partial<Draft>) {
    if (!selected) return;
    const current = readDraft(selected);
    setDrafts((prev) => ({
      ...prev,
      [draftKey(locale, selected.id)]: { ...current, ...patch },
    }));
  }

  async function saveBlock(block: EditorBlock, draft: Draft) {
    setBusy(true);
    setNotice(null);
    const fields = [{ key: block.textKey, value: draft.value }];
    if (block.hrefKey) fields.push({ key: block.hrefKey, value: draft.href });
    if (block.altKey) fields.push({ key: block.altKey, value: draft.alt });
    const result = await saveContentFields({ locale, fields });
    setBusy(false);
    if (!result.ok) {
      setNotice(result.error);
      return;
    }
    setNotice("Saved. The public site is showing this now.");
    setFrameKey((key) => key + 1);
    router.refresh();
  }

  async function resetBlock(block: EditorBlock) {
    setBusy(true);
    setNotice(null);
    const keys = [block.textKey, block.hrefKey, block.altKey].filter((key): key is string => !!key);
    const result = await resetContentFields({ locale, keys });
    setBusy(false);
    if (!result.ok) {
      setNotice(result.error);
      return;
    }
    setNotice("Reset to the built-in text.");
    setFrameKey((key) => key + 1);
    router.refresh();
  }

  async function onUpload(file: File) {
    if (!selected || selected.type !== "image") return;
    setBusy(true);
    setNotice(null);
    const body = new FormData();
    body.set("file", file);
    const uploaded = await uploadContentImageAction(body);
    if (!uploaded.ok) {
      setBusy(false);
      setNotice(uploaded.error);
      return;
    }
    setLibrary((current) => [uploaded.url, ...current.filter((url) => url !== uploaded.url)]);
    const draft = { ...readDraft(selected), value: uploaded.url };
    updateDraft({ value: uploaded.url });
    await saveBlock(selected, draft);
  }

  const filtered = visible.filter((block) => {
    const haystack = `${block.label} ${block.group} ${block.textKey}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });
  const groups: { name: string; blocks: EditorBlock[] }[] = [];
  for (const block of filtered) {
    const group = groups.find((item) => item.name === block.group);
    if (group) group.blocks.push(block);
    else groups.push({ name: block.group, blocks: [block] });
  }

  const draft = selected ? readDraft(selected) : null;
  const overridden = selected
    ? selected.overridden || selected.hrefOverridden || selected.altOverridden
    : false;

  return (
    <div className="-m-4 flex h-[calc(100dvh-7.75rem)] min-h-[640px] flex-col bg-[var(--admin-bg)] sm:-m-6">
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-3">
        <div className="flex rounded-lg border border-[var(--admin-border)] p-0.5">
          {CONTENT_PAGES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPage(item.id)}
              className={`rounded-md px-3 py-1.5 text-sm ${
                page === item.id
                  ? "bg-[var(--admin-primary)] text-[var(--admin-primary-text)]"
                  : "text-[var(--admin-text-secondary)] hover:bg-[var(--admin-surface-hover)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex rounded-lg border border-[var(--admin-border)] p-0.5">
          {(["lv", "en"] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLocale(code)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                locale === code
                  ? "bg-[var(--admin-accent)] text-white"
                  : "text-[var(--admin-text-secondary)] hover:bg-[var(--admin-surface-hover)]"
              }`}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="flex rounded-lg border border-[var(--admin-border)] p-0.5">
          <button
            type="button"
            onClick={() => setViewport("desktop")}
            className={`rounded-md px-3 py-1.5 text-sm ${viewport === "desktop" ? "bg-[var(--admin-nav-active)] text-[var(--admin-text)] shadow-sm" : "text-[var(--admin-text-secondary)]"}`}
          >
            Desktop
          </button>
          <button
            type="button"
            onClick={() => setViewport("mobile")}
            className={`rounded-md px-3 py-1.5 text-sm ${viewport === "mobile" ? "bg-[var(--admin-nav-active)] text-[var(--admin-text)] shadow-sm" : "text-[var(--admin-text-secondary)]"}`}
          >
            390px
          </button>
        </div>
        <a
          href={`/${locale}${pageMeta.path}`}
          target="_blank"
          rel="noreferrer"
          className="ml-auto text-sm text-[var(--admin-accent-text)] hover:underline"
        >
          Open live page
        </a>
      </div>

      <div className="flex min-h-0 flex-1">
        <div ref={stageRef} className="relative min-w-0 flex-1 overflow-hidden bg-[#d9d3c7]">
          <iframe
            key={`${locale}-${page}-${frameKey}`}
            ref={iframeRef}
            title={`${pageMeta.label} preview (${locale})`}
            src={`/${locale}${pageMeta.path}`}
            onLoad={() => {
              armFrame();
              setFrameReady((ready) => ready + 1);
            }}
            style={{
              width: frameWidth,
              height: frameHeight,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
              marginLeft: Math.max(0, (stage.width - frameWidth * scale) / 2),
              border: 0,
              background: "white",
            }}
          />
        </div>

        <aside className="flex w-[360px] shrink-0 flex-col border-l border-[var(--admin-border)] bg-[var(--admin-surface)]">
          <div className="border-b border-[var(--admin-border)] px-4 py-3">
            <p className="text-sm font-semibold text-[var(--admin-text)]">Page content</p>
            <p className="mt-1 text-xs leading-5 text-[var(--admin-text-secondary)]">
              Hover a block in the preview and click it. Saving writes this language to the database and the public site updates immediately.
            </p>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Find a block"
              className="mt-3 w-full rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] px-3 py-2 text-sm text-[var(--admin-text)]"
            />
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
            {groups.map((group) => (
              <div key={group.name} className="mb-3">
                <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-subdued)]">
                  {group.name}
                </p>
                {group.blocks.map((block) => {
                  const active = block.id === selectedId;
                  const custom = block.overridden || block.hrefOverridden || block.altOverridden;
                  return (
                    <button
                      key={block.id}
                      type="button"
                      onClick={() => selectRef.current(block.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm ${
                        active
                          ? "bg-[var(--admin-accent-subdued)] text-[var(--admin-accent-text)]"
                          : "text-[var(--admin-text)] hover:bg-[var(--admin-surface-hover)]"
                      }`}
                    >
                      <span className="truncate">{block.label}</span>
                      {custom ? <span className="shrink-0 text-[10px] font-semibold uppercase">Edited</span> : null}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          {selected && draft ? (
            <form
              className="max-h-[46%] space-y-3 overflow-y-auto border-t border-[var(--admin-border)] px-4 py-3"
              onSubmit={(event) => {
                event.preventDefault();
                void saveBlock(selected, draft);
              }}
            >
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold text-[var(--admin-text)]">{selected.label}</h2>
                {overridden ? (
                  <span className="rounded-full bg-[var(--admin-accent-subdued)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--admin-accent-text)]">
                    Edited
                  </span>
                ) : null}
              </div>
              <p className="font-mono text-[11px] text-[var(--admin-text-subdued)]">{selected.textKey}</p>
              {selected.hint ? <p className="text-xs leading-5 text-[var(--admin-text-secondary)]">{selected.hint}</p> : null}

              {selected.type === "image" ? (
                <div className="space-y-2">
                  {draft.value ? (
                    // Admin preview of an uploaded storefront image. The public page uses next/image.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={draft.value} alt="" className="h-28 w-full rounded-lg object-cover" />
                  ) : (
                    <p className="rounded-lg bg-[var(--admin-surface-subdued)] px-3 py-2 text-xs text-[var(--admin-text-secondary)]">
                      No separate image. The page uses its built-in photo.
                    </p>
                  )}
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) void onUpload(file);
                    }}
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => fileRef.current?.click()}
                    className="w-full rounded-lg border border-[var(--admin-border-strong)] px-3 py-2 text-sm font-medium text-[var(--admin-text)] hover:bg-[var(--admin-surface-hover)] disabled:opacity-50"
                  >
                    Upload image
                  </button>
                  {library.length > 0 ? (
                    <div className="grid grid-cols-4 gap-1">
                      {library.slice(0, 8).map((url) => (
                        <button
                          key={url}
                          type="button"
                          onClick={() => updateDraft({ value: url })}
                          className={`overflow-hidden rounded border ${draft.value === url ? "border-[var(--admin-accent)]" : "border-transparent"}`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={url} alt="" className="h-12 w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  ) : null}
                  <label className="block text-xs text-[var(--admin-text-secondary)]">
                    Image path
                    <input
                      value={draft.value}
                      onChange={(event) => updateDraft({ value: event.target.value })}
                      className="mt-1 w-full rounded-lg border border-[var(--admin-border-strong)] px-2 py-1.5 text-sm text-[var(--admin-text)]"
                    />
                  </label>
                </div>
              ) : (
                <textarea
                  value={draft.value}
                  rows={selected.multiline ? 5 : 3}
                  onChange={(event) => updateDraft({ value: event.target.value })}
                  className="w-full rounded-lg border border-[var(--admin-border-strong)] px-2 py-1.5 text-sm text-[var(--admin-text)]"
                />
              )}

              {selected.hrefKey ? (
                <label className="block text-xs text-[var(--admin-text-secondary)]">
                  Link
                  <input
                    value={draft.href}
                    onChange={(event) => updateDraft({ href: event.target.value })}
                    className="mt-1 w-full rounded-lg border border-[var(--admin-border-strong)] px-2 py-1.5 text-sm text-[var(--admin-text)]"
                  />
                </label>
              ) : null}

              {selected.altKey ? (
                <label className="block text-xs text-[var(--admin-text-secondary)]">
                  Image description
                  <textarea
                    value={draft.alt}
                    rows={2}
                    onChange={(event) => updateDraft({ alt: event.target.value })}
                    className="mt-1 w-full rounded-lg border border-[var(--admin-border-strong)] px-2 py-1.5 text-sm text-[var(--admin-text)]"
                  />
                </label>
              ) : null}

              {notice ? <p className="text-xs text-[var(--admin-text-secondary)]">{notice}</p> : null}

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg bg-[var(--admin-primary)] px-3 py-2 text-sm font-medium text-[var(--admin-primary-text)] disabled:opacity-50"
                >
                  {busy ? "Saving…" : `Save ${locale.toUpperCase()}`}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void resetBlock(selected)}
                  className="rounded-lg px-3 py-2 text-sm text-[var(--admin-critical)] hover:bg-[var(--admin-critical-subdued)] disabled:opacity-50"
                >
                  Reset to default
                </button>
              </div>
            </form>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
