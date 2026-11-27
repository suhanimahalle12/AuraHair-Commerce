"use client";

import { useState } from "react";
import { AButton, AField, AInput, ATextArea, AToggle, StatusChip } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

interface Testimonial {
  id: string;
  name: string;
  hairType: string;
  rating: number;
  quote: string;
  avatar: string;
  featured: boolean;
  published: boolean;
}

const INITIAL_TESTIMONIALS: Testimonial[] = [
  {
    id: "1",
    name: "Dr. Kavita Menon",
    hairType: "Dry & Thinning Hair",
    rating: 5,
    quote: "After 3 weeks of using the Ojas Bhringraj Oil ritual, my scalp feels remarkably nourished and hair fall has reduced visibly.",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80",
    featured: true,
    published: true,
  },
  {
    id: "2",
    name: "Priya Sharma",
    hairType: "Frizzy & Curly",
    rating: 5,
    quote: "The Hibiscus & Amla conditioner leaves my curls incredibly soft and defined without any heavy buildup.",
    avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=80",
    featured: true,
    published: true,
  },
  {
    id: "3",
    name: "Rohan Varma",
    hairType: "Scalp Irritation & Dandruff",
    rating: 5,
    quote: "Neem and Tea Tree Scalp Serum cleared my flakiness within two washes. Truly authentic Ayurvedic medicine.",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
    featured: false,
    published: true,
  },
];

export default function TestimonialsPage() {
  const { toast } = useToast();
  const [testimonials, setTestimonials] = useState<Testimonial[]>(INITIAL_TESTIMONIALS);
  const [form, setForm] = useState({
    name: "",
    hairType: "",
    rating: 5,
    quote: "",
    avatar: "",
    featured: true,
  });

  function addTestimonial() {
    if (!form.name || !form.quote) {
      toast("Please enter both a customer name and quote.", "error");
      return;
    }
    const created: Testimonial = {
      id: Date.now().toString(),
      name: form.name,
      hairType: form.hairType || "All Hair Types",
      rating: Number(form.rating),
      quote: form.quote,
      avatar: form.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
      featured: form.featured,
      published: true,
    };
    setTestimonials([created, ...testimonials]);
    setForm({ name: "", hairType: "", rating: 5, quote: "", avatar: "", featured: true });
    toast("Testimonial added successfully.");
  }

  function togglePublish(id: string) {
    setTestimonials((prev) =>
      prev.map((t) => (t.id === id ? { ...t, published: !t.published } : t))
    );
    toast("Testimonial status updated.");
  }

  function toggleFeatured(id: string) {
    setTestimonials((prev) =>
      prev.map((t) => (t.id === id ? { ...t, featured: !t.featured } : t))
    );
    toast("Testimonial featured state updated.");
  }

  function deleteTestimonial(id: string) {
    setTestimonials((prev) => prev.filter((t) => t.id !== id));
    toast("Testimonial removed.");
  }

  const section = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4";
  const h2 = "font-display text-xl font-500 text-oj-forest";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Testimonials Manager</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Manage customer reviews, testimonials, ratings, and featured homepage social proof.
        </p>
      </div>

      {/* Add Testimonial Form */}
      <section className={section} aria-label="Add Testimonial">
        <h2 className={h2}>Add Customer Testimonial</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <AField label="Customer Name">
            <AInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Meera Reddy" />
          </AField>
          <AField label="Hair Concern / Type">
            <AInput value={form.hairType} onChange={(e) => setForm({ ...form, hairType: e.target.value })} placeholder="e.g. Dry Scalp & Hair Fall" />
          </AField>
          <AField label="Star Rating">
            <select
              value={form.rating}
              onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}
              className="w-full rounded-md border border-oj-forest/20 bg-white/60 px-3 py-2 font-body text-sm text-oj-forest outline-none"
            >
              <option value="5">5 ★★★★★</option>
              <option value="4">4 ★★★★☆</option>
              <option value="3">3 ★★★☆☆</option>
            </select>
          </AField>
        </div>

        <AField label="Review Quote">
          <ATextArea
            rows={2}
            value={form.quote}
            onChange={(e) => setForm({ ...form, quote: e.target.value })}
            placeholder="Customer review statement..."
          />
        </AField>

        <div className="grid gap-4 sm:grid-cols-2 items-center">
          <AField label="Avatar Image URL (Optional)">
            <AInput value={form.avatar} onChange={(e) => setForm({ ...form, avatar: e.target.value })} placeholder="https://..." />
          </AField>
          <AToggle label="Feature on Homepage" checked={form.featured} onChange={(v) => setForm({ ...form, featured: v })} />
        </div>

        <div>
          <AButton onClick={addTestimonial}>+ Add Testimonial</AButton>
        </div>
      </section>

      {/* Existing Testimonials List */}
      <section className={section} aria-label="Published Testimonials">
        <h2 className={h2}>Published Testimonials ({testimonials.length})</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((t) => (
            <div key={t.id} className="flex flex-col justify-between border border-oj-forest/15 bg-white p-5 shadow-sm">
              <div>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 shrink-0 rounded-full bg-cover bg-center" style={{ backgroundImage: `url('${t.avatar}')` }} />
                  <div>
                    <h3 className="font-body text-sm font-600 text-oj-forest">{t.name}</h3>
                    <p className="font-body text-[11px] text-oj-ink/70">{t.hairType}</p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <span className="text-sm text-oj-gold">{"★".repeat(t.rating)}</span>
                  <div className="flex items-center gap-2">
                    <StatusChip value={t.published ? "published" : "hidden"} />
                    {t.featured ? (
                      <span className="rounded bg-oj-gold/10 px-2 py-0.5 font-body text-[10px] font-700 uppercase tracking-wider text-oj-forest">
                        Featured
                      </span>
                    ) : null}
                  </div>
                </div>

                <p className="mt-3 font-body text-xs text-oj-ink/80 italic">
                  &ldquo;{t.quote}&rdquo;
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-oj-forest/10 pt-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => togglePublish(t.id)}
                    className="font-body text-xs font-600 text-oj-forest hover:text-oj-gold"
                  >
                    {t.published ? "Hide" : "Publish"}
                  </button>
                  <span className="text-oj-forest/20">·</span>
                  <button
                    type="button"
                    onClick={() => toggleFeatured(t.id)}
                    className="font-body text-xs font-600 text-oj-forest hover:text-oj-gold"
                  >
                    {t.featured ? "Unfeature" : "Feature"}
                  </button>
                </div>
                <AButton tone="danger" onClick={() => deleteTestimonial(t.id)}>
                  Delete
                </AButton>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
