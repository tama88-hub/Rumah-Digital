import { Head } from '@inertiajs/react';
import {
    Boxes,
    ChevronLeft,
    ChevronRight,
    Package,
    Search,
} from 'lucide-react';
import { useMemo, useState } from 'react';

interface StockItem {
    id: number;
    item_code: string;
    name: string;
    brand_type: string;
    register_number: string;
    unit: string;
    stock_available: number;
    category_name: string;
    is_consumable: boolean;
}

interface Props {
    items: StockItem[];
    summary: {
        total_records: number;
        total_stock_gudang: number;
    };
}

const ITEMS_PER_PAGE = 10;

export default function BarangStockPage({ items, summary }: Props) {
    const [search, setSearch] = useState('');
    const [currentPage, setCurrentPage] = useState(1);

    const filteredItems = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return items;
        return items.filter(
            (item) =>
                item.item_code.toLowerCase().includes(q) ||
                item.name.toLowerCase().includes(q) ||
                item.brand_type.toLowerCase().includes(q),
        );
    }, [items, search]);

    const totalPages = Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE));
    const safePage = Math.min(currentPage, totalPages);

    const paginatedItems = useMemo(() => {
        const start = (safePage - 1) * ITEMS_PER_PAGE;
        return filteredItems.slice(start, start + ITEMS_PER_PAGE);
    }, [filteredItems, safePage]);

    return (
        <>
            <Head title="Informasi Stock — Manajemen Barang" />

            <div className="flex flex-col gap-6 p-6">
                {/* Banner Header */}
                <div className="flex flex-col justify-between gap-4 rounded-xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950 via-green-900 to-emerald-950 p-6 text-white shadow-sm sm:flex-row sm:items-center">
                    <div className="flex items-center gap-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-lime-400/30 bg-emerald-500/20 text-lime-300">
                            <Boxes className="h-7 w-7" />
                        </div>
                        <div>
                            <div className="inline-flex items-center gap-1.5 rounded-full border border-lime-400/30 bg-emerald-500/20 px-2.5 py-0.5 text-xs font-medium text-lime-200">
                                Monitoring Persediaan Gudang
                            </div>
                            <h1 className="mt-1 text-2xl font-bold tracking-tight">
                                Informasi Stock
                            </h1>
                            <p className="mt-0.5 text-sm text-emerald-100/80">
                                Ringkasan ketersediaan stok barang berdasarkan Id_barang internal sistem.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Ringkasan Singkat */}
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-emerald-600/20 bg-card p-5 shadow-sm">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Total Entri Id_barang</span>
                            <Boxes className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <p className="mt-2 text-2xl font-bold">{summary.total_records}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Nomor identitas barang terdaftar di sistem
                        </p>
                    </div>

                    <div className="rounded-xl border border-emerald-600/20 bg-card p-5 shadow-sm">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Total Jumlah Stock di Gudang</span>
                            <Package className="h-4 w-4 text-green-600 dark:text-lime-400" />
                        </div>
                        <p className="mt-2 text-2xl font-bold">{summary.total_stock_gudang}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Unit fisik siap distribusi / belum didelegasikan BAST
                        </p>
                    </div>
                </div>

                {/* Tabel Stok Gudang (Id_barang, Nama Barang, Jumlah Stock) + Paginasi 10 Baris */}
                <div className="rounded-xl border border-emerald-600/20 bg-card p-6 shadow-sm">
                    <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                            <h2 className="text-lg font-bold">Daftar Ketersediaan Stock Barang</h2>
                            <p className="text-xs text-muted-foreground">
                                Menampilkan 10 baris data per halaman.
                            </p>
                        </div>

                        <div className="relative w-full sm:w-72">
                            <Search className="absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
                            <input
                                type="text"
                                placeholder="Cari Id_barang atau Nama Barang..."
                                value={search}
                                onChange={(e) => {
                                    setSearch(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className="w-full rounded-lg border bg-background py-1.5 pr-3 pl-9 text-sm focus:border-emerald-600 focus:outline-none"
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto rounded-lg border">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b bg-emerald-900 text-xs font-semibold uppercase tracking-wider text-white">
                                <tr>
                                    <th className="w-16 px-4 py-3.5 text-center">No</th>
                                    <th className="px-4 py-3.5">Id_barang</th>
                                    <th className="px-4 py-3.5">Nama Barang</th>
                                    <th className="px-4 py-3.5 text-right">Jumlah Stock</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {paginatedItems.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={4}
                                            className="px-4 py-10 text-center text-muted-foreground"
                                        >
                                            Data stok barang tidak ditemukan.
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedItems.map((item, idx) => (
                                        <tr key={item.id} className="hover:bg-muted/40">
                                            <td className="px-4 py-3 text-center text-xs text-muted-foreground">
                                                {(safePage - 1) * ITEMS_PER_PAGE + idx + 1}
                                            </td>
                                            <td className="px-4 py-3 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                                {item.item_code}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="font-medium">{item.name}</div>
                                                {item.brand_type && item.brand_type !== '-' && (
                                                    <div className="text-xs text-muted-foreground">
                                                        {item.brand_type}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                {item.stock_available > 0 ? (
                                                    <span className="inline-flex items-center rounded-md bg-emerald-600/15 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                                                        {item.stock_available} {item.unit}
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center rounded-md bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300">
                                                        0 {item.unit} (Terdelegasi)
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Kontrol Paginasi 10 Baris */}
                    {filteredItems.length > ITEMS_PER_PAGE && (
                        <div className="mt-4 flex flex-col items-center justify-between gap-3 text-xs text-muted-foreground sm:flex-row">
                            <div>
                                Menampilkan{' '}
                                <strong>{(safePage - 1) * ITEMS_PER_PAGE + 1}</strong> –{' '}
                                <strong>
                                    {Math.min(safePage * ITEMS_PER_PAGE, filteredItems.length)}
                                </strong>{' '}
                                dari <strong>{filteredItems.length}</strong> data
                            </div>
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    disabled={safePage <= 1}
                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                    className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-medium hover:bg-muted disabled:opacity-40"
                                >
                                    <ChevronLeft className="h-3.5 w-3.5" />
                                    Sebelumnya
                                </button>
                                <span className="px-2 font-semibold text-foreground">
                                    Halaman {safePage} / {totalPages}
                                </span>
                                <button
                                    type="button"
                                    disabled={safePage >= totalPages}
                                    onClick={() =>
                                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-medium hover:bg-muted disabled:opacity-40"
                                >
                                    Berikutnya
                                    <ChevronRight className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}