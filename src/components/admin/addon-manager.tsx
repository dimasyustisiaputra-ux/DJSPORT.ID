"use client";

import { useActionState, useRef, useState } from "react";
import { geserAddon, hapusAddon, simpanAddon, type AddonState } from "@/app/admin/addon/actions";
import { inputClass, Notice } from "@/components/admin/product-form";
import { GambarInput } from "@/components/admin/banner-form";
import { rupiah } from "@/lib/format";

type AdminPilihan = { id: string; name: string; price: number | null; image_url: string | null };
export type AdminAddon = {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
  category_ids: string[];
  is_active: boolean;
  pilihan: AdminPilihan[] | null;
};
type Kategori = { id: string; name: string; sub: boolean };

/** Pilihan yang sedang diedit; harga berupa teks seperti diketik */
type DrafPilihan = { id: string; name: string; price: string; image_url: string | null };

/** Daftar pilihan di dalam satu add-on (mis. 10 jenis kerah). Dikirim bersama form sebagai JSON. */
function PilihanInput({ nilai, onChange }: { nilai: DrafPilihan[]; onChange: (f: (l: DrafPilihan[]) => DrafPilihan[]) => void }) {
  const ubah = (id: string, isi: Partial<DrafPilihan>) => onChange((l) => l.map((o) => (o.id === id ? { ...o, ...isi } : o)));
  const geser = (i: number, arah: -1 | 1) =>
    onChange((l) => {
      const baru = [...l];
      [baru[i], baru[i + arah]] = [baru[i + arah], baru[i]];
      return baru;
    });

  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium">Pilihan / jenis (opsional)</legend>
      <input type="hidden" name="pilihan" value={JSON.stringify(nilai)} />
      <div className="space-y-3 rounded-md border border-line bg-white p-3">
        <p className="text-xs text-muted">
          Mis. add-on Kerah berisi 10 jenis kerah. Pengunjung memilih salah satu. Kosongkan daftar ini bila add-on tidak punya jenis.
        </p>
        {nilai.map((o, i) => (
          <div key={o.id} className="flex gap-3 rounded-md bg-brand-paper p-3">
            <div className="flex flex-col">
              <button type="button" disabled={i === 0} onClick={() => geser(i, -1)} aria-label={`Naikkan pilihan ${i + 1}`} className="px-1 text-xs text-muted hover:text-brand-ink disabled:opacity-20">▲</button>
              <button type="button" disabled={i === nilai.length - 1} onClick={() => geser(i, 1)} aria-label={`Turunkan pilihan ${i + 1}`} className="px-1 text-xs text-muted hover:text-brand-ink disabled:opacity-20">▼</button>
            </div>
            <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-[170px_1fr_1fr]">
              <GambarInput label={`Gambar pilihan ${i + 1}`} hint="Kotak, 600×600 px." name="" value={o.image_url} onChange={(url) => ubah(o.id, { image_url: url })} />
              <label className="block">
                <span className="mb-1 block text-sm font-medium">Nama pilihan</span>
                <input required maxLength={60} value={o.name} onChange={(e) => ubah(o.id, { name: e.target.value })} placeholder="Kerah Polo" className={inputClass} />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium">Harga tambahan (Rp)</span>
                <input inputMode="numeric" value={o.price} onChange={(e) => ubah(o.id, { price: e.target.value })} placeholder="Sama dengan add-on" className={inputClass} />
              </label>
            </div>
            <button type="button" onClick={() => onChange((l) => l.filter((x) => x.id !== o.id))} className="self-start rounded-md px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50">
              Hapus
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => onChange((l) => [...l, { id: crypto.randomUUID(), name: "", price: "", image_url: null }])}
          className="rounded-md border border-line px-3 py-2 text-sm font-semibold hover:border-brand-ink"
        >
          + Tambah pilihan
        </button>
      </div>
    </fieldset>
  );
}

/** Form tambah / ubah add-on */
function AddonForm({ addon, kategori, onSelesai }: { addon?: AdminAddon; kategori: Kategori[]; onSelesai?: () => void }) {
  const [gambar, setGambar] = useState<string | null>(addon?.image_url ?? null);
  const [pilihan, setPilihan] = useState<DrafPilihan[]>(() =>
    (addon?.pilihan ?? []).map((o) => ({ ...o, price: o.price === null ? "" : o.price.toLocaleString("id-ID") })),
  );
  const ref = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<AddonState, FormData>(async (prev, fd) => {
    const res = await simpanAddon(addon?.id ?? null, prev, fd);
    if (res.ok) {
      if (addon) onSelesai?.();
      else {
        ref.current?.reset();
        setGambar(null);
        setPilihan([]);
      }
    }
    return res;
  }, {});

  return (
    <form ref={ref} action={action} className="space-y-4">
      <Notice state={state} />
      <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
        <GambarInput
          label="Gambar (kotak)"
          hint="Disarankan 600×600 px."
          name="image_url"
          value={gambar}
          onChange={setGambar}
        />
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Nama add-on</span>
              <input name="name" required maxLength={60} defaultValue={addon?.name} placeholder="Add On Collar" className={inputClass} />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Harga tambahan (Rp)</span>
              <input
                name="price"
                required
                inputMode="numeric"
                defaultValue={addon ? addon.price.toLocaleString("id-ID") : ""}
                placeholder="15.000"
                className={inputClass}
              />
              <span className="mt-1 block text-xs text-muted">Per pcs. Dipakai juga untuk pilihan yang harganya dikosongkan.</span>
            </label>
          </div>
          <PilihanInput nilai={pilihan} onChange={setPilihan} />
          <fieldset>
            <legend className="mb-1 text-sm font-medium">Tampil di kategori</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 rounded-md border border-line bg-white p-3">
              {kategori.map((k) => (
                <label key={k.id} className={`flex items-center gap-2 text-sm ${k.sub ? "text-muted" : "font-medium"}`}>
                  <input
                    type="checkbox"
                    name="category_ids"
                    value={k.id}
                    defaultChecked={addon?.category_ids.includes(k.id)}
                    className="h-4 w-4 accent-[var(--brand-orange)]"
                  />
                  {k.sub ? `↳ ${k.name}` : k.name}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="is_active" defaultChecked={addon?.is_active ?? true} className="h-4 w-4 accent-[var(--brand-orange)]" />
            Aktif (tampilkan di halaman produk)
          </label>
          <div className="flex gap-2">
            <button disabled={pending} className="brand-gradient rounded-md px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">
              {pending ? "Menyimpan…" : addon ? "Simpan" : "Tambah add-on"}
            </button>
            {addon && (
              <button type="button" onClick={onSelesai} className="rounded-md px-4 py-2 text-sm hover:bg-brand-paper">
                Batal
              </button>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}

function Baris({ addon, kategori, isFirst, isLast }: { addon: AdminAddon; kategori: Kategori[]; isFirst: boolean; isLast: boolean }) {
  const [edit, setEdit] = useState(false);
  const namaKategori = kategori.filter((k) => addon.category_ids.includes(k.id)).map((k) => k.name);

  if (edit) {
    return (
      <div className="py-4">
        <AddonForm addon={addon} kategori={kategori} onSelesai={() => setEdit(false)} />
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3 py-3">
      <div className="flex flex-col">
        <form action={geserAddon.bind(null, addon.id, -1)}>
          <button disabled={isFirst} aria-label={`Naikkan ${addon.name}`} className="px-1 text-xs text-muted hover:text-brand-ink disabled:opacity-20">▲</button>
        </form>
        <form action={geserAddon.bind(null, addon.id, 1)}>
          <button disabled={isLast} aria-label={`Turunkan ${addon.name}`} className="px-1 text-xs text-muted hover:text-brand-ink disabled:opacity-20">▼</button>
        </form>
      </div>
      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-line bg-brand-paper">
        {addon.image_url && (
          // eslint-disable-next-line @next/next/no-img-element -- pratinjau kecil di admin
          <img src={addon.image_url} alt="" className="h-full w-full object-cover" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">
          {addon.name}
          {!addon.is_active && <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-normal text-gray-500">nonaktif</span>}
        </p>
        <p className="text-sm text-brand-orange">
          +{rupiah(addon.price)}
          {!!addon.pilihan?.length && <span className="text-muted"> · {addon.pilihan.length} pilihan</span>}
        </p>
        <p className="truncate text-xs text-muted">{namaKategori.length ? namaKategori.join(", ") : "Belum ada kategori"}</p>
      </div>
      <button onClick={() => setEdit(true)} className="rounded-md border border-line px-3 py-1.5 text-xs font-semibold hover:border-brand-ink">
        Ubah
      </button>
      <form action={hapusAddon.bind(null, addon.id)}>
        <button
          onClick={(e) => {
            if (!window.confirm(`Hapus add-on "${addon.name}"? Ini tidak bisa dibatalkan.`)) e.preventDefault();
          }}
          className="rounded-md px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
        >
          Hapus
        </button>
      </form>
    </div>
  );
}

export function AddonManager({ addons, kategori }: { addons: AdminAddon[]; kategori: Kategori[] }) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-line bg-white p-5">
        <p className="mb-3 text-sm font-semibold">Tambah add-on</p>
        <AddonForm kategori={kategori} />
      </div>
      {addons.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">Belum ada add-on.</div>
      ) : (
        <div className="divide-y divide-line rounded-xl border border-line bg-white px-4">
          {addons.map((a, i) => (
            <Baris key={a.id} addon={a} kategori={kategori} isFirst={i === 0} isLast={i === addons.length - 1} />
          ))}
        </div>
      )}
    </div>
  );
}
