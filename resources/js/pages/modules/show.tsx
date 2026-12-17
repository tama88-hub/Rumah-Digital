import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, ArrowUpRight, Building2, Pencil, Plus, Trash2 } from 'lucide-react';
import type { ModuleItem } from '@/hooks/use-permission';
import { usePermission } from '@/hooks/use-permission';

interface Props {
    module: ModuleItem;
}

export default function ModuleShow({ module }: Props) {
    const { can } = usePermission();
    const prefix = module.permission_prefix;

    return (
        <>
            <Head title={module.name} />

            <div className="flex flex-col gap-6 p-6">
                {/* Header Modul & Tombol Aksi Berbasis Permission */}
                <div className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-6 shadow-sm sm:flex-row sm:items-center">
                    <div className="flex items-start gap-4">
                        {module.slug === 'barang' && (
                            <img
                                src="/images/logo-manajemen-barang.png"
                                alt="Logo Manajemen Barang"
                                className="h-14 w-14 shrink-0 rounded-xl border border-emerald-500/40 bg-black object-contain p-1 shadow-sm"
                            />
                        )}

                        {module.slug === 'sekretariat' && (
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#9900ff]/40 bg-[#9900ff]/15 text-[#9900ff] shadow-sm">
                                <Building2 className="h-7 w-7" />
                            </div>
                        )}

                        <div>
                            <button
                                type="button"
                                onClick={() => router.visit('/dashboard')}
                                className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                            >
                                <ArrowLeft className="h-3.5 w-3.5" />
                                Kembali ke Portal Utama
                            </button>
                            <h1 className="text-2xl font-bold tracking-tight">{module.name}</h1>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {module.description}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {module.slug === 'barang' && (
                            <Link
                                href="/barang"
                                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-emerald-700"
                            >
                                Buka Workspace Barang
                                <ArrowUpRight className="h-4 w-4" />
                            </Link>
                        )}

                        {module.slug === 'sekretariat' && (
                            <Link
                                href="/sekretariat"
                                className="inline-flex items-center gap-2 rounded-lg bg-[#9900ff] px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#7d00d1]"
                            >
                                Buka Workspace Kesekretariatan
                                <ArrowUpRight className="h-4 w-4" />
                            </Link>
                        )}

                        {can(`${prefix}.create`) && (
                            <button
                                type="button"
                                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                            >
                                <Plus className="h-4 w-4" />
                                Tambah Data
                            </button>
                        )}
                    </div>
                </div>

                {/* Area Konten / Tabel Modul */}
                <div className="rounded-xl border bg-card p-6 shadow-sm">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-base font-semibold">Daftar Data {module.name}</h2>
                        <div className="flex gap-2 text-xs text-muted-foreground">
                            {can(`${prefix}.edit`) && (
                                <span className="inline-flex items-center gap-1 rounded bg-blue-500/10 px-2.5 py-1 text-blue-600">
                                    <Pencil className="h-3 w-3" /> Izin Ubah Aktif
                                </span>
                            )}
                            {can(`${prefix}.delete`) && (
                                <span className="inline-flex items-center gap-1 rounded bg-red-500/10 px-2.5 py-1 text-red-600">
                                    <Trash2 className="h-3 w-3" /> Izin Hapus Aktif
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
                        Kerangka modul <strong>{module.name}</strong> siap diisi tabel CRUD atau
                        diintegrasikan ke sub-aplikasi terkait.
                    </div>
                </div>
            </div>
        </>
    );
}