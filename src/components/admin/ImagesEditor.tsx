"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { AButton, AInput, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

export interface EditableImage {
  url: string;
  alt: string;
  order: number;
}

/** Multi-image upload with reorder + per-image alt text (CLAUDE.md §4 Products). */
export function ImagesEditor({
  images,
  onChange,
  max = 10,
}: {
  images: EditableImage[];
  onChange: (next: EditableImage[]) => void;
  max?: number;
}) {
  const api = useAdminApi();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function upload(file: File) {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/admin/uploads", { method: "POST", body: form });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        toast(body?.error?.message ?? "Upload failed", "error");
        return;
      }
      const { url } = (await res.json()) as { url: string };
      onChange([...images, { url, alt: "", order: images.length }]);
    } finally {
      setUploading(false);
    }
  }

  function move(index: number, dir: -1 | 1) {
    const next = [...images];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    const a = next[index]!;
    next[index] = next[target]!;
    next[target] = a;
    onChange(next.map((img, i) => ({ ...img, order: i })));
  }

  void api; // reserved for future signed-URL flows

  return (
    <div className="flex flex-col gap-3">
      {images.map((img, i) => (
        <div key={`${img.url}-${i}`} className="flex items-center gap-3 border border-oj-forest/15 bg-white/50 p-3">
          <div className="relative h-16 w-13 shrink-0 overflow-hidden bg-oj-sand/40" style={{ width: 52 }}>
            <Image src={img.url} alt={img.alt || "Product image"} fill sizes="52px" className="object-cover" />
          </div>
          <div className="min-w-0 flex-1">
            <AInput
              placeholder="Alt text (describe for SEO + screen readers)"
              value={img.alt}
              onChange={(e) =>
                onChange(images.map((m, j) => (j === i ? { ...m, alt: e.target.value } : m)))
              }
            />
          </div>
          <div className="flex shrink-0 gap-1">
            <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="px-2 py-1 text-oj-forest disabled:opacity-30">
              ↑
            </button>
            <button type="button" aria-label="Move down" disabled={i === images.length - 1} onClick={() => move(i, 1)} className="px-2 py-1 text-oj-forest disabled:opacity-30">
              ↓
            </button>
            <button
              type="button"
              aria-label="Remove image"
              onClick={() => onChange(images.filter((_, j) => j !== i).map((m, j) => ({ ...m, order: j })))}
              className="px-2 py-1 text-red-900"
            >
              ×
            </button>
          </div>
        </div>
      ))}
      {images.length < max ? (
        <div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,image/svg+xml"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file);
              e.target.value = "";
            }}
          />
          <AButton tone="ghost" onClick={() => fileRef.current?.click()} disabled={uploading}>
            {uploading ? "Uploading…" : "Upload image"}
          </AButton>
        </div>
      ) : null}
    </div>
  );
}
