/**
 * SIM-Inventaris Diskominfo Kabupaten Garut — v2 Mutation Create Wizard (React 19 + Inertia v2)
 *
 * @author fwzann-abd <https://github.com/fwzann-abd>
 */

import React, { useState } from 'react';
import { AppLayout } from '../../layouts/AppLayout';
import { Send, Users } from 'lucide-react';

export interface ProductOption {
    id: number;
    name: string;
    kode_barang?: string | null;
    barcode?: string | null;
    stock?: number;
    room_id?: number | null;
    room?: { id: number; name: string } | null;
}

export interface RoomOption {
    id: number;
    name: string;
}

export interface MutationCreateProps {
    products?: ProductOption[];
    rooms?: RoomOption[];
    selectedProductId?: number | null;
    csrfToken?: string;
}

export default function MutationCreate({
    products = [],
    rooms = [],
    selectedProductId = null,
    csrfToken = '',
}: MutationCreateProps) {
    const [productId, setProductId] = useState<string>(selectedProductId ? String(selectedProductId) : '');
    const [type, setType] = useState<string>(selectedProductId ? 'pindah_ruang' : 'masuk');
    const selectedProduct = products.find((p) => String(p.id) === productId);

    return (
        <AppLayout
            title="Formulir Pengajuan Mutasi Barang"
            subtitle="Catat perpindahan ruangan, barang masuk, atau barang keluar beserta penanggung jawab & penerima."
        >
            <form
                action="/mutations"
                method="POST"
                className="max-w-2xl rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs space-y-4"
            >
                <input type="hidden" name="_token" value={csrfToken} />
                <input type="hidden" name="from_room_id" value={selectedProduct?.room_id ?? ''} />

                <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Pilih Barang
                    </label>
                    <select
                        name="product_id"
                        value={productId}
                        onChange={(e) => setProductId(e.target.value)}
                        required
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-sm outline-none"
                    >
                        <option value="" disabled>
                            Pilih Barang yang Dimutasi
                        </option>
                        {products.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.name} ({p.room?.name ?? 'Belum ditentukan'} — Stok: {p.stock ?? 0})
                            </option>
                        ))}
                    </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Jenis Mutasi
                        </label>
                        <select
                            name="type"
                            value={type}
                            onChange={(e) => setType(e.target.value)}
                            required
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-sm outline-none"
                        >
                            <option value="pindah_ruang">Pindah Ruang</option>
                            <option value="masuk">Masuk (+Stok)</option>
                            <option value="keluar">Keluar (-Stok)</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Jumlah Unit
                        </label>
                        <input
                            type="number"
                            name="quantity"
                            min={1}
                            defaultValue={1}
                            required
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-sm outline-none"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {type !== 'keluar' && (
                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                Ruangan Tujuan
                            </label>
                            <select
                                name="to_room_id"
                                required={type === 'pindah_ruang'}
                                defaultValue=""
                                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-sm outline-none"
                            >
                                <option value="" disabled>
                                    Pilih Ruangan Tujuan
                                </option>
                                {rooms.map((r) => (
                                    <option key={r.id} value={r.id}>
                                        {r.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                    <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Tanggal Mutasi
                        </label>
                        <input
                            type="date"
                            name="mutation_date"
                            defaultValue={new Date().toISOString().slice(0, 10)}
                            required
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-sm outline-none"
                        />
                    </div>
                </div>

                <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-4 space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                        <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        <span>Penanggung Jawab &amp; Penerima Barang (Input Manual)</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                Penanggung Jawab
                            </label>
                            <input
                                type="text"
                                name="responsible_person_name"
                                maxLength={255}
                                placeholder="Nama penanggung jawab mutasi..."
                                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                Penerima Barang
                            </label>
                            <input
                                type="text"
                                name="receiver_name"
                                maxLength={255}
                                placeholder="Nama penerima di lokasi (non-akun)..."
                                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm outline-none"
                            />
                        </div>
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Catatan
                    </label>
                    <textarea
                        name="note"
                        rows={3}
                        placeholder="Alasan mutasi atau keterangan tambahan..."
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-sm outline-none"
                    />
                </div>

                <div className="flex justify-end">
                    <button
                        type="submit"
                        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
                    >
                        <Send className="h-4 w-4" />
                        <span>Simpan Pengajuan Mutasi</span>
                    </button>
                </div>
            </form>
        </AppLayout>
    );
}
