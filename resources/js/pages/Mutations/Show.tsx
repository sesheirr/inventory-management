/**
 * SIM-Inventaris Diskominfo Kabupaten Garut — v2 Logistics-Grade Mutation Waybill (React 19 + Inertia v2)
 *
 * Renders a 4-stage visual route tracker (Pengajuan -> Verifikasi Admin ->
 * Perpindahan Fisik -> Selesai) with Origin -> Destination waybill cards and
 * complete accountability details (Pengaju, Pemberi Izin, PJ, Penerima Barang).
 *
 * @author fwzann-abd <https://github.com/fwzann-abd>
 */

import React from 'react';
import { AppLayout } from '../../layouts/AppLayout';
import { Check, X, MapPin, ArrowRight, CheckCircle2, Clock } from 'lucide-react';

export interface MutationShowProps {
    mutation: {
        id: number;
        type?: string;
        jenis_mutasi?: string;
        quantity?: number;
        jumlah?: number;
        mutation_date?: string;
        tanggal_mutasi?: string;
        status: 'pending' | 'approved' | 'rejected';
        note?: string | null;
        keterangan?: string | null;
        responsible_person_name?: string | null;
        receiver_name?: string | null;
        product?: {
            id: number;
            name: string;
            kode_barang?: string | null;
        };
        user?: { name: string } | null;
        approver?: { name: string } | null;
        from_room?: { name: string } | null;
        to_room?: { name: string } | null;
    };
    csrfToken?: string;
    isAdmin?: boolean;
}

export default function MutationShow({
    mutation,
    csrfToken = '',
    isAdmin = false,
}: MutationShowProps) {
    const qty = mutation.quantity ?? mutation.jumlah ?? 0;
    const stages = [
        { step: 1, title: 'Pengajuan Tercatat', done: true },
        { step: 2, title: 'Verifikasi Admin', done: mutation.status !== 'pending' },
        { step: 3, title: 'Perpindahan Lokasi', done: mutation.status === 'approved' },
        { step: 4, title: 'Selesai & Tersinkron', done: mutation.status === 'approved' },
    ];

    return (
        <AppLayout
            title={`Detail Transaksi Mutasi #MT-${String(mutation.id).padStart(5, '0')}`}
            subtitle={`Perangkat: ${mutation.product?.name ?? '-'} • Jumlah: ${qty} unit`}
        >
            <div className="space-y-6">
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                        {stages.map((st) => (
                            <div
                                key={st.step}
                                className={`rounded-xl border p-3.5 flex items-center gap-3 ${
                                    st.done
                                        ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/30'
                                        : 'border-slate-200 dark:border-slate-800'
                                }`}
                            >
                                {st.done ? (
                                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                                ) : (
                                    <Clock className="h-5 w-5 text-amber-500 shrink-0" />
                                )}
                                <div>
                                    <div className="text-[10px] font-bold uppercase text-slate-400">
                                        Tahap {st.step}
                                    </div>
                                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                                        {st.title}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-4">
                        <div className="flex items-center gap-2.5">
                            <MapPin className="h-5 w-5 text-slate-500" />
                            <div>
                                <div className="text-[10px] font-bold uppercase text-slate-400">
                                    Lokasi Asal
                                </div>
                                <div className="text-sm font-bold">
                                    {mutation.from_room?.name ?? 'Gudang Utama'}
                                </div>
                            </div>
                        </div>
                        <div className="flex justify-center">
                            <ArrowRight className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="flex items-center gap-2.5">
                            <MapPin className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                            <div>
                                <div className="text-[10px] font-bold uppercase text-slate-400">
                                    Lokasi Tujuan
                                </div>
                                <div className="text-sm font-bold">
                                    {mutation.to_room?.name ?? 'Ruang Tujuan'}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5">
                            <div className="text-[10px] font-bold uppercase text-slate-400">Pengaju</div>
                            <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                                {mutation.user?.name ?? '-'}
                            </div>
                        </div>
                        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5">
                            <div className="text-[10px] font-bold uppercase text-slate-400">
                                {mutation.status === 'rejected' ? 'Ditolak Oleh' : 'Diizinkan Oleh'}
                            </div>
                            <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                                {mutation.approver?.name ?? (mutation.status === 'pending' ? 'Menunggu Izin Admin' : '-')}
                            </div>
                        </div>
                        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5">
                            <div className="text-[10px] font-bold uppercase text-slate-400">Penanggung Jawab</div>
                            <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                                {mutation.responsible_person_name || 'Belum diisi'}
                            </div>
                        </div>
                        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5">
                            <div className="text-[10px] font-bold uppercase text-slate-400">Penerima Barang</div>
                            <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                                {mutation.receiver_name || 'Belum diisi'}
                            </div>
                        </div>
                    </div>

                    {isAdmin && (
                        <form
                            action={`/mutations/${mutation.id}/parties`}
                            method="POST"
                            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3"
                        >
                            <input type="hidden" name="_token" value={csrfToken} />
                            <input type="hidden" name="_method" value="PATCH" />
                            <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                Atur Penanggung Jawab &amp; Penerima Barang (Manual Admin)
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <input
                                    type="text"
                                    name="responsible_person_name"
                                    maxLength={255}
                                    defaultValue={mutation.responsible_person_name ?? ''}
                                    placeholder="Nama penanggung jawab..."
                                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs outline-none"
                                />
                                <input
                                    type="text"
                                    name="receiver_name"
                                    maxLength={255}
                                    defaultValue={mutation.receiver_name ?? ''}
                                    placeholder="Nama penerima di lokasi (non-akun)..."
                                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs outline-none"
                                />
                            </div>
                            <div className="flex justify-end">
                                <button
                                    type="submit"
                                    className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                                >
                                    Simpan PJ &amp; Penerima
                                </button>
                            </div>
                        </form>
                    )}

                    {isAdmin && mutation.status === 'pending' && (
                        <div className="flex items-center justify-end gap-2">
                            <form action={`/mutations/${mutation.id}/approve`} method="POST">
                                <input type="hidden" name="_token" value={csrfToken} />
                                <input type="hidden" name="_method" value="PATCH" />
                                <button
                                    type="submit"
                                    title="Setujui Mutasi"
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                                >
                                    <Check className="h-4 w-4" />
                                </button>
                            </form>
                            <form action={`/mutations/${mutation.id}/reject`} method="POST">
                                <input type="hidden" name="_token" value={csrfToken} />
                                <input type="hidden" name="_method" value="PATCH" />
                                <button
                                    type="submit"
                                    title="Tolak Mutasi"
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </form>
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
