import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    Boxes,
    Car,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    FileCheck2,
    FileDown,
    Package,
    Plus,
    Printer,
    RotateCcw,
    Search,
    Tags,
    Trash2,
    Upload,
    UserCheck,
    X,
    XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { usePermission } from '@/hooks/use-permission';

interface Category {
    id: number;
    name: string;
    slug: string;
    is_consumable: boolean;
    description: string | null;
    items_count?: number;
}

interface DistributionItem {
    id: number;
    bast_batch_code: string | null;
    item_id: number;
    holder_name: string;
    holder_position: string | null;
    quantity: number;
    bast_number: string | null;
    bast_date: string;
    status?: 'active' | 'returned';
    returned_date?: string | null;
    notes?: string | null;
    bast_file_path?: string | null;
    bast_file_url?: string | null;
    item?: {
        id: number;
        item_code: string;
        kode_barang: string | null;
        register_number: string;
        name: string;
        brand_type: string;
        unit: string;
        category?: { id: number; name: string };
    };
    distributor?: { id: number; name: string };
}

interface InventoryItem {
    id: number;
    item_code: string;
    kode_barang: string | null;
    register_number: string;
    category_id: number;
    name: string;
    brand_type: string;
    size_cc: string;
    material: string;
    purchase_year: number | null;
    is_vehicle: boolean;
    factory_number: string;
    chassis_number: string;
    engine_number: string;
    police_number: string;
    bpkb_number: string;
    acquisition_origin: string;
    unit: string;
    stock_available: number;
    total_quantity: number;
    condition: 'baik' | 'rusak_ringan' | 'rusak_berat';
    price: string | number;
    bast_status: string;
    last_opname_date: string | null;
    notes: string | null;
    kdunit: string;
    category: {
        id: number;
        name: string;
        is_consumable: boolean;
    };
    opname_user: {
        id: number;
        name: string;
    } | null;
    active_distributions: DistributionItem[];
}

interface TransactionLog {
    id: number;
    type: 'in' | 'out';
    quantity: number;
    recipient_name: string | null;
    transaction_date: string;
    notes: string | null;
    item: {
        id: number;
        item_code: string;
        kode_barang: string | null;
        register_number: string;
        name: string;
        unit: string;
    };
    user: { id: number; name: string };
}

interface OpnameLog {
    id: number;
    opname_code: string;
    system_stock: number;
    physical_stock: number;
    difference: number;
    opname_date: string;
    status: 'active' | 'cancelled';
    notes: string | null;
    item: {
        id: number;
        item_code: string;
        kode_barang: string | null;
        register_number: string;
        name: string;
        unit: string;
    };
    conductor: { id: number; name: string };
}

interface AdjustmentRequest {
    id: number;
    request_type: 'stock_correction' | 'cancel_opname';
    current_quantity: number;
    requested_quantity: number | null;
    reason: string;
    status: 'pending' | 'approved' | 'rejected';
    review_notes: string | null;
    created_at: string;
    item: {
        id: number;
        item_code: string;
        kode_barang: string | null;
        register_number: string;
        name: string;
        unit: string;
    };
    stock_opname?: {
        id: number;
        opname_code: string;
        opname_date: string;
        system_stock: number;
        physical_stock: number;
        status: string;
    } | null;
    requester: { id: number; name: string };
    reviewer?: { id: number; name: string } | null;
}

interface Props {
    categories: Category[];
    items: InventoryItem[];
    distributions: DistributionItem[];
    transactions: TransactionLog[];
    opnames: OpnameLog[];
    adjustmentRequests: AdjustmentRequest[];
    canManageAdmin: boolean;
    stats: {
        total_items: number;
        total_stock_available: number;
        active_delegations: number;
        pending_adjustments: number;
    };
}

const KIB_ITEMS_PER_PAGE = 10;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 Mega Byte
const ALLOWED_OFFICE_EXTENSIONS = ['pdf', 'doc', 'docx', 'xls', 'xlsx'];

function formatDateID(dateStr: string | null | undefined): string {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
}

function formatRupiah(val: string | number): string {
    const num = Number(val ?? 0);
    return new Intl.NumberFormat('id-ID', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(num);
}

export default function BarangIndex({
    categories,
    items,
    distributions,
    transactions,
    opnames,
    adjustmentRequests,
    canManageAdmin,
    stats,
}: Props) {
    const { url, props } = usePage<{
        flash?: { success?: string; generated_bast_batch?: string };
    }>();
    const { isSuperAdmin, isSecondaryAdmin } = usePermission();

    const activeTab = new URLSearchParams(url.split('?')[1] ?? '').get('tab') ?? 'ringkasan';
    const today = new Date().toISOString().split('T')[0];
    const currentYear = new Date().getFullYear();

    // Filter & Paginasi Tab 1: Buku Induk KIB B
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [kibPage, setKibPage] = useState(1);

    // Filter Tab 2: Distribusi Barang (BAST)
    const [distSearch, setDistSearch] = useState('');
    const [distItemFilter, setDistItemFilter] = useState<string>('all');
    const [distFieldFilter, setDistFieldFilter] = useState<string>('all');
    const [distStatusFilter, setDistStatusFilter] = useState<string>('active');

    // Modals
    const [showNewItemModal, setShowNewItemModal] = useState(false);
    const [showDistributeModal, setShowDistributeModal] = useState(false);
    const [uploadBastTarget, setUploadBastTarget] = useState<DistributionItem | null>(null);
    const [txItem, setTxItem] = useState<InventoryItem | null>(null);
    const [opnameItem, setOpnameItem] = useState<InventoryItem | null>(null);
    const [adjustItem, setAdjustItem] = useState<InventoryItem | null>(null);

    const filteredItems = useMemo(() => {
        return items.filter((item) => {
            const matchCategory =
                selectedCategory === 'all' || String(item.category_id) === selectedCategory;
            const q = searchQuery.toLowerCase();
            const matchQuery =
                !q ||
                (item.kode_barang ?? '').toLowerCase().includes(q) ||
                item.name.toLowerCase().includes(q) ||
                item.brand_type.toLowerCase().includes(q) ||
                item.register_number.toLowerCase().includes(q) ||
                item.acquisition_origin.toLowerCase().includes(q);

            return matchCategory && matchQuery;
        });
    }, [items, searchQuery, selectedCategory]);

    const totalKibPages = Math.max(1, Math.ceil(filteredItems.length / KIB_ITEMS_PER_PAGE));
    const safeKibPage = Math.min(kibPage, totalKibPages);

    const paginatedKibItems = useMemo(() => {
        const start = (safeKibPage - 1) * KIB_ITEMS_PER_PAGE;
        return filteredItems.slice(start, start + KIB_ITEMS_PER_PAGE);
    }, [filteredItems, safeKibPage]);

    const availableFields = useMemo(() => {
        const set = new Set<string>();
        for (const d of distributions) {
            if (d.holder_position && d.holder_position.trim() !== '') {
                set.add(d.holder_position.trim());
            }
        }
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [distributions]);

    const filteredDistributions = useMemo(() => {
        return distributions.filter((dist) => {
            const matchStatus =
                distStatusFilter === 'all' || (dist.status ?? 'active') === distStatusFilter;
            const matchItem =
                distItemFilter === 'all' || String(dist.item_id) === distItemFilter;
            const matchField =
                distFieldFilter === 'all' ||
                (dist.holder_position ?? '').trim().toLowerCase() ===
                    distFieldFilter.toLowerCase();

            const q = distSearch.toLowerCase();
            const matchSearch =
                !q ||
                dist.holder_name.toLowerCase().includes(q) ||
                (dist.bast_number ?? '').toLowerCase().includes(q) ||
                (dist.holder_position ?? '').toLowerCase().includes(q) ||
                (dist.item?.kode_barang ?? '').toLowerCase().includes(q) ||
                (dist.item?.name ?? '').toLowerCase().includes(q) ||
                (dist.distributor?.name ?? '').toLowerCase().includes(q);

            return matchStatus && matchItem && matchField && matchSearch;
        });
    }, [distributions, distSearch, distItemFilter, distFieldFilter, distStatusFilter]);

    // Form Input KIB B (Opsi A + Kendaraan Bermotor Kondisional Wajib)
    const newItemForm = useForm({
        category_id: categories[0]?.id ? String(categories[0].id) : '',
        kode_barang: '',
        name: '',
        brand_type: '',
        size_cc: '',
        material: '',
        purchase_year: currentYear,
        is_vehicle: false,
        factory_number: '',
        chassis_number: '',
        engine_number: '',
        police_number: '',
        bpkb_number: '',
        acquisition_origin: 'APBD',
        condition: 'baik' as 'baik' | 'rusak_ringan' | 'rusak_berat',
        price: '',
        unit: 'Unit',
        initial_stock: 1,
        opname_date: today,
        notes: '',
    });

    const assetItems = useMemo(
        () => items.filter((i) => !i.category.is_consumable && i.stock_available > 0),
        [items],
    );

    const allAssetCatalog = useMemo(
        () => items.filter((i) => !i.category.is_consumable),
        [items],
    );

    const distributeForm = useForm<{
        holder_name: string;
        holder_position: string;
        bast_date: string;
        notes: string;
        items: Array<{ item_id: string; quantity: number }>;
    }>({
        holder_name: '',
        holder_position: '',
        bast_date: today,
        notes: '',
        items: [{ item_id: assetItems[0]?.id ? String(assetItems[0].id) : '', quantity: 1 }],
    });

    const uploadBastForm = useForm<{
        bast_number: string;
        bast_file: File | null;
    }>({
        bast_number: '',
        bast_file: null,
    });

    const txForm = useForm({
        type: 'in' as 'in' | 'out',
        quantity: 1,
        recipient_name: '',
        transaction_date: today,
        notes: '',
    });

    const opnameForm = useForm({
        physical_stock: 0,
        opname_date: today,
        condition: 'baik' as 'baik' | 'rusak_ringan' | 'rusak_berat',
        notes: '',
    });

    const adjustForm = useForm({
        request_type: 'stock_correction' as 'stock_correction' | 'cancel_opname',
        item_id: '',
        stock_opname_id: '',
        requested_quantity: 0,
        reason: '',
    });

    const categoryForm = useForm({
        name: '',
        is_consumable: false,
        description: '',
    });

    const handleCategoryChangeInModal = (catId: string) => {
        const selected = categories.find((c) => String(c.id) === catId);
        const autoVehicle = selected
            ? /kendaraan|mobil|motor/i.test(selected.name)
            : false;

        newItemForm.setData((prev) => ({
            ...prev,
            category_id: catId,
            is_vehicle: autoVehicle,
        }));
    };

    const handleCreateItem = (e: React.FormEvent) => {
        e.preventDefault();
        newItemForm.post('/barang/items', {
            onSuccess: () => {
                newItemForm.setData({
                    category_id: categories[0]?.id ? String(categories[0].id) : '',
                    kode_barang: '',
                    name: '',
                    brand_type: '',
                    size_cc: '',
                    material: '',
                    purchase_year: currentYear,
                    is_vehicle: false,
                    factory_number: '',
                    chassis_number: '',
                    engine_number: '',
                    police_number: '',
                    bpkb_number: '',
                    acquisition_origin: 'APBD',
                    condition: 'baik',
                    price: '',
                    unit: 'Unit',
                    initial_stock: 1,
                    opname_date: today,
                    notes: '',
                });
                setShowNewItemModal(false);
            },
        });
    };

    const addBastItemRow = () => {
        const defaultId = assetItems[0]?.id ? String(assetItems[0].id) : '';
        distributeForm.setData('items', [
            ...distributeForm.data.items,
            { item_id: defaultId, quantity: 1 },
        ]);
    };

    const removeBastItemRow = (index: number) => {
        if (distributeForm.data.items.length <= 1) return;
        distributeForm.setData(
            'items',
            distributeForm.data.items.filter((_, idx) => idx !== index),
        );
    };

    const updateBastItemRow = (index: number, field: 'item_id' | 'quantity', val: string | number) => {
        const next = distributeForm.data.items.map((row, idx) =>
            idx === index ? { ...row, [field]: val } : row,
        );
        distributeForm.setData('items', next);
    };

    const handleCreateDistribution = (e: React.FormEvent) => {
        e.preventDefault();
        distributeForm.post('/barang/distributions', {
            onSuccess: (page) => {
                const batch = (
                    page.props as { flash?: { generated_bast_batch?: string } }
                ).flash?.generated_bast_batch;
                distributeForm.setData({
                    holder_name: '',
                    holder_position: '',
                    bast_date: today,
                    notes: '',
                    items: [
                        {
                            item_id: assetItems[0]?.id ? String(assetItems[0].id) : '',
                            quantity: 1,
                        },
                    ],
                });
                setShowDistributeModal(false);
                if (batch) {
                    window.open(`/barang/bast/${batch}/pdf`, '_blank', 'noopener');
                }
            },
        });
    };

    const isAllowedOfficeFile = (file: File): boolean => {
        const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
        return ALLOWED_OFFICE_EXTENSIONS.includes(ext);
    };

    const handleBastFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selected = e.target.files?.[0] ?? null;
        if (selected) {
            if (!isAllowedOfficeFile(selected)) {
                e.target.value = '';
                uploadBastForm.setData('bast_file', null);
                uploadBastForm.setError(
                    'bast_file',
                    'Format file harus .pdf, .doc, .docx, .xls, atau .xlsx.',
                );
                return;
            }
            if (selected.size > MAX_UPLOAD_BYTES) {
                e.target.value = '';
                uploadBastForm.setData('bast_file', null);
                uploadBastForm.setError('bast_file', 'Maksimal File Yang Diunggah 10 Mega Byte.');
                return;
            }
        }
        uploadBastForm.clearErrors('bast_file');
        uploadBastForm.setData('bast_file', selected);
    };

    const handleUploadBastSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!uploadBastTarget?.bast_batch_code) return;

        if (uploadBastForm.data.bast_file) {
            if (!isAllowedOfficeFile(uploadBastForm.data.bast_file)) {
                uploadBastForm.setError(
                    'bast_file',
                    'Format file harus .pdf, .doc, .docx, .xls, atau .xlsx.',
                );
                return;
            }
            if (uploadBastForm.data.bast_file.size > MAX_UPLOAD_BYTES) {
                uploadBastForm.setError('bast_file', 'Maksimal File Yang Diunggah 10 Mega Byte.');
                return;
            }
        }

        uploadBastForm.post(`/barang/bast/${uploadBastTarget.bast_batch_code}/upload`, {
            forceFormData: true,
            onSuccess: () => {
                uploadBastForm.reset();
                setUploadBastTarget(null);
            },
        });
    };

    const handleCreateTx = (e: React.FormEvent) => {
        e.preventDefault();
        if (!txItem) return;
        txForm.post(`/barang/items/${txItem.id}/transactions`, {
            onSuccess: () => {
                txForm.reset('recipient_name', 'notes');
                setTxItem(null);
            },
        });
    };

    const handleCreateOpname = (e: React.FormEvent) => {
        e.preventDefault();
        if (!opnameItem) return;
        opnameForm.post(`/barang/items/${opnameItem.id}/opname`, {
            onSuccess: () => {
                setOpnameItem(null);
            },
        });
    };

    const handleCreateAdjustment = (e: React.FormEvent) => {
        e.preventDefault();
        adjustForm.post('/barang/adjustments', {
            onSuccess: () => {
                adjustForm.reset('reason');
                setAdjustItem(null);
            },
        });
    };

    const handleCreateCategory = (e: React.FormEvent) => {
        e.preventDefault();
        categoryForm.post('/barang/categories', {
            onSuccess: () => {
                categoryForm.reset('name', 'description');
            },
        });
    };

    const handleReviewAdjustment = (id: number, decision: 'approved' | 'rejected') => {
        router.patch(`/barang/adjustments/${id}/review`, { decision });
    };

    const handleReturnAsset = (distId: number) => {
        if (!confirm('Konfirmasi pengembalian barang ini kembali ke stok gudang?')) return;
        router.patch(`/barang/distributions/${distId}/return`);
    };

    const handleDeleteItem = (item: InventoryItem) => {
        if (
            !window.confirm(
                `Hapus barang "${item.name}" (Register: ${item.register_number})? Data yang dihapus tidak dapat dikembalikan.`,
            )
        ) {
            return;
        }
        router.delete(`/barang/items/${item.id}`, {
            preserveScroll: true,
        });
    };

    const exportPdfUrl = `/barang/export-pdf?category=${encodeURIComponent(selectedCategory)}&search=${encodeURIComponent(searchQuery)}`;

    return (
        <>
            <Head title="Manajemen Barang — Workspace" />

            <div className="flex flex-col gap-6 p-6">
                {/* Flash Notification */}
                {props.flash?.success && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-600/30 bg-emerald-600/10 px-4 py-3 text-sm font-medium text-emerald-800 dark:text-emerald-300">
                        <div className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <span>{props.flash.success}</span>
                        </div>
                        {props.flash.generated_bast_batch && (
                            <a
                                href={`/barang/bast/${props.flash.generated_bast_batch}/pdf`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-600"
                            >
                                <Printer className="h-3.5 w-3.5" />
                                Buka PDF BAST
                            </a>
                        )}
                    </div>
                )}

                {/* Banner Identitas Aplikasi Manajemen Barang */}
                <div className="flex flex-col justify-between gap-4 rounded-xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950 via-green-900 to-emerald-950 p-6 text-white shadow-sm sm:flex-row sm:items-center">
                    <div className="flex items-center gap-4">
                        <img
                            src="/images/logo-manajemen-barang.png"
                            alt="Logo Manajemen Barang"
                            className="h-16 w-16 shrink-0 rounded-2xl border border-lime-400/30 bg-black object-contain p-1.5 shadow-md"
                        />
                        <div>
                            <div className="inline-flex items-center gap-1.5 rounded-full border border-lime-400/30 bg-emerald-500/20 px-2.5 py-0.5 text-xs font-medium text-lime-200">
                                KIB B — Peralatan dan Mesin (kdunit: 1.02.06.01.)
                            </div>
                            <h1 className="mt-1 text-2xl font-bold tracking-tight">
                                Manajemen Barang
                            </h1>
                            <p className="mt-0.5 text-sm text-emerald-100/80">
                                Kartu Inventaris Barang (KIB) B, distribusi BAST, dan Stock Opname.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {(isSuperAdmin || isSecondaryAdmin) && (
                            <Link
                                href="/dashboard"
                                className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-white/20"
                            >
                                <ArrowLeft className="h-4 w-4" />
                                Portal Utama
                            </Link>
                        )}

                        <button
                            type="button"
                            onClick={() => {
                                distributeForm.setData({
                                    holder_name: '',
                                    holder_position: '',
                                    bast_date: today,
                                    notes: '',
                                    items: [
                                        {
                                            item_id: assetItems[0]?.id
                                                ? String(assetItems[0].id)
                                                : '',
                                            quantity: 1,
                                        },
                                    ],
                                });
                                setShowDistributeModal(true);
                            }}
                            className="inline-flex items-center gap-2 rounded-lg border border-lime-400/40 bg-emerald-800/80 px-3.5 py-2 text-sm font-medium text-lime-100 transition-colors hover:bg-emerald-700"
                        >
                            <UserCheck className="h-4 w-4" />
                            Generate BAST
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                if (categories[0] && !newItemForm.data.category_id) {
                                    handleCategoryChangeInModal(String(categories[0].id));
                                }
                                setShowNewItemModal(true);
                            }}
                            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-emerald-950 shadow-sm transition-colors hover:bg-lime-400"
                        >
                            <Plus className="h-4 w-4" />
                            Input Barang
                        </button>
                    </div>
                </div>

                {/* 4 Kartu Statistik Ringkas */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-emerald-600/20 bg-card p-5 shadow-sm">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Total Unit Barang</span>
                            <Boxes className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <p className="mt-2 text-2xl font-bold">{stats.total_items}</p>
                        <p className="mt-1 text-xs text-muted-foreground">Unit fisik tercatat</p>
                    </div>

                    <div className="rounded-xl border border-emerald-600/20 bg-card p-5 shadow-sm">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Unit Tersedia di Gudang</span>
                            <Package className="h-4 w-4 text-green-600 dark:text-lime-400" />
                        </div>
                        <p className="mt-2 text-2xl font-bold">{stats.total_stock_available}</p>
                        <p className="mt-1 text-xs text-muted-foreground">Siap pakai / distribusi</p>
                    </div>

                    <div className="rounded-xl border border-emerald-600/20 bg-card p-5 shadow-sm">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Aset Terdelegasi (BAST)</span>
                            <FileCheck2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                        </div>
                        <p className="mt-2 text-2xl font-bold">{stats.active_delegations}</p>
                        <p className="mt-1 text-xs text-muted-foreground">Unit dipegang pegawai</p>
                    </div>

                    <div className="rounded-xl border border-emerald-600/20 bg-card p-5 shadow-sm">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>Menunggu Persetujuan</span>
                            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                        </div>
                        <p className="mt-2 text-2xl font-bold">{stats.pending_adjustments}</p>
                        <p className="mt-1 text-xs text-muted-foreground">Koreksi / batal Stock Opname</p>
                    </div>
                </div>

                {/* ========================================================= */}
                {/* TAB 1: BUKU INDUK KIB B (10 BARIS / HALAMAN + PDF F4)     */}
                {/* ========================================================= */}
                {activeTab === 'ringkasan' && (
                    <div className="rounded-xl border border-emerald-600/20 bg-card p-6 shadow-sm">
                        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div>
                                <h2 className="text-lg font-bold">
                                    Kartu Inventaris Barang (KIB) B — Peralatan dan Mesin
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    Menampilkan 10 unit fisik per halaman. Gunakan tombol Eksport Pdf untuk mencetak format resmi F4 Landscape tanpa terpotong.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <div className="relative">
                                    <Search className="absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
                                    <input
                                        type="text"
                                        placeholder="Cari kode barang, nama, merk..."
                                        value={searchQuery}
                                        onChange={(e) => {
                                            setSearchQuery(e.target.value);
                                            setKibPage(1);
                                        }}
                                        className="rounded-lg border bg-background py-1.5 pr-3 pl-9 text-sm focus:border-emerald-600 focus:outline-none"
                                    />
                                </div>

                                <select
                                    value={selectedCategory}
                                    onChange={(e) => {
                                        setSelectedCategory(e.target.value);
                                        setKibPage(1);
                                    }}
                                    className="rounded-lg border bg-background px-3 py-1.5 text-sm focus:border-emerald-600 focus:outline-none"
                                >
                                    <option value="all">Semua Kategori</option>
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.name}
                                        </option>
                                    ))}
                                </select>

                                <a
                                    href={exportPdfUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-600"
                                >
                                    <FileDown className="h-4 w-4" />
                                    Eksport Pdf
                                </a>
                            </div>
                        </div>

                        <div className="overflow-x-auto rounded-lg border">
                            <table className="w-full text-left text-xs">
                                <thead className="border-b bg-emerald-900 font-semibold uppercase tracking-wider text-white">
                                    <tr>
                                        <th className="px-3 py-3 text-center">No</th>
                                        <th className="px-3 py-3">Kode Barang</th>
                                        <th className="px-3 py-3">Nama Barang</th>
                                        <th className="px-3 py-3 text-center">No. Register</th>
                                        <th className="px-3 py-3">Merk / Type</th>
                                        <th className="px-3 py-3">Ukuran / cc</th>
                                        <th className="px-3 py-3">Bahan</th>
                                        <th className="px-3 py-3 text-center">Tahun</th>
                                        <th className="px-3 py-3">Nomor (Kendaraan)</th>
                                        <th className="px-3 py-3">Asal-Usul</th>
                                        <th className="px-3 py-3">Kondisi</th>
                                        <th className="px-3 py-3 text-right">Harga (Rp)</th>
                                        <th className="px-3 py-3">Keterangan</th>
                                        <th className="px-3 py-3 text-center">kdunit</th>
                                        <th className="px-3 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {paginatedKibItems.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={15}
                                                className="px-4 py-10 text-center text-sm text-muted-foreground"
                                            >
                                                Belum ada data barang. Klik tombol{' '}
                                                <strong>&ldquo;Input Barang&rdquo;</strong> di pojok kanan atas untuk mulai mencatat.
                                            </td>
                                        </tr>
                                    ) : (
                                        paginatedKibItems.map((item, idx) => (
                                            <tr key={item.id} className="hover:bg-muted/40">
                                                <td className="px-3 py-3 text-center text-muted-foreground">
                                                    {(safeKibPage - 1) * KIB_ITEMS_PER_PAGE + idx + 1}
                                                </td>
                                                <td className="px-3 py-3 font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                                                    {item.kode_barang || '-'}
                                                </td>
                                                <td className="px-3 py-3">
                                                    <div className="font-semibold text-foreground">
                                                        {item.name}
                                                    </div>
                                                    <div className="text-[11px] text-muted-foreground">
                                                        {item.category.name}
                                                    </div>
                                                </td>
                                                <td className="px-3 py-3 text-center font-mono font-semibold">
                                                    {item.register_number}
                                                </td>
                                                <td className="px-3 py-3">{item.brand_type}</td>
                                                <td className="px-3 py-3">{item.size_cc}</td>
                                                <td className="px-3 py-3">{item.material}</td>
                                                <td className="px-3 py-3 text-center">
                                                    {item.purchase_year || '-'}
                                                </td>
                                                <td className="px-3 py-3">
                                                    {item.is_vehicle ? (
                                                        <div className="space-y-0.5 text-[11px]">
                                                            <div>
                                                                <strong>Pol:</strong> {item.police_number}
                                                            </div>
                                                            <div>
                                                                <strong>Rangka:</strong> {item.chassis_number}
                                                            </div>
                                                            <div>
                                                                <strong>Mesin:</strong> {item.engine_number}
                                                            </div>
                                                            <div>
                                                                <strong>BPKB:</strong> {item.bpkb_number}
                                                            </div>
                                                            <div>
                                                                <strong>Pabrik:</strong> {item.factory_number}
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <span className="text-muted-foreground">-</span>
                                                    )}
                                                </td>
                                                <td className="px-3 py-3">{item.acquisition_origin}</td>
                                                <td className="px-3 py-3 capitalize">
                                                    {item.condition.replace('_', ' ')}
                                                </td>
                                                <td className="px-3 py-3 text-right font-semibold">
                                                    {formatRupiah(item.price)}
                                                </td>
                                                <td className="px-3 py-3">{item.notes || '-'}</td>
                                                <td className="px-3 py-3 text-center font-mono text-[11px]">
                                                    {item.kdunit || '1.02.06.01.'}
                                                </td>
                                                <td className="px-3 py-3 text-right">
                                                    <div className="inline-flex items-center justify-end gap-1">
                                                        {item.category.is_consumable && (
                                                            <button
                                                                type="button"
                                                                title="Mutasi Stok Persediaan"
                                                                onClick={() => {
                                                                    setTxItem(item);
                                                                    txForm.setData({
                                                                        type: 'in',
                                                                        quantity: 1,
                                                                        recipient_name: '',
                                                                        transaction_date: today,
                                                                        notes: '',
                                                                    });
                                                                }}
                                                                className="rounded border px-2 py-1 text-[11px] font-medium hover:bg-emerald-600/15"
                                                            >
                                                                +/- Stok
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            title="Stock Opname"
                                                            onClick={() => {
                                                                setOpnameItem(item);
                                                                opnameForm.setData({
                                                                    physical_stock: item.stock_available,
                                                                    opname_date: today,
                                                                    condition: item.condition,
                                                                    notes: '',
                                                                });
                                                            }}
                                                            className="rounded border px-2 py-1 text-[11px] font-medium hover:bg-blue-600/15"
                                                        >
                                                            Opname
                                                        </button>
                                                        <button
                                                            type="button"
                                                            title="Ajukan Koreksi"
                                                            onClick={() => {
                                                                setAdjustItem(item);
                                                                adjustForm.setData({
                                                                    request_type: 'stock_correction',
                                                                    item_id: String(item.id),
                                                                    stock_opname_id: '',
                                                                    requested_quantity:
                                                                        item.stock_available,
                                                                    reason: '',
                                                                });
                                                            }}
                                                            className="rounded border px-2 py-1 text-[11px] font-medium text-amber-700 hover:bg-amber-500/15 dark:text-amber-400"
                                                        >
                                                            Koreksi
                                                        </button>
                                                        {canManageAdmin && (
                                                            <button
                                                                type="button"
                                                                title="Hapus Barang"
                                                                onClick={() =>
                                                                    handleDeleteItem(item)
                                                                }
                                                                className="inline-flex items-center gap-1 rounded border border-red-500/40 px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-600/15 dark:text-red-400"
                                                            >
                                                                <Trash2 className="h-3 w-3" />
                                                                Hapus
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Paginasi 10 Baris */}
                        {filteredItems.length > KIB_ITEMS_PER_PAGE && (
                            <div className="mt-4 flex flex-col items-center justify-between gap-3 text-xs text-muted-foreground sm:flex-row">
                                <div>
                                    Menampilkan{' '}
                                    <strong>{(safeKibPage - 1) * KIB_ITEMS_PER_PAGE + 1}</strong> –{' '}
                                    <strong>
                                        {Math.min(
                                            safeKibPage * KIB_ITEMS_PER_PAGE,
                                            filteredItems.length,
                                        )}
                                    </strong>{' '}
                                    dari <strong>{filteredItems.length}</strong> unit barang
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        disabled={safeKibPage <= 1}
                                        onClick={() => setKibPage((p) => Math.max(1, p - 1))}
                                        className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-medium hover:bg-muted disabled:opacity-40"
                                    >
                                        <ChevronLeft className="h-3.5 w-3.5" />
                                        Sebelumnya
                                    </button>
                                    <span className="px-2 font-semibold text-foreground">
                                        Halaman {safeKibPage} / {totalKibPages}
                                    </span>
                                    <button
                                        type="button"
                                        disabled={safeKibPage >= totalKibPages}
                                        onClick={() =>
                                            setKibPage((p) => Math.min(totalKibPages, p + 1))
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
                )}

                {/* ========================================================= */}
                {/* TAB 2: DISTRIBUSI BARANG (BAST)                           */}
                {/* ========================================================= */}
                {activeTab === 'distribusi' && (
                    <div className="rounded-xl border border-emerald-600/20 bg-card p-6 shadow-sm">
                        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div>
                                <h2 className="text-lg font-bold">
                                    Distribusi Barang & Arsip BAST
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    Generate draf BAST multi-barang, cetak untuk ditandatangani, lalu unggah arsipnya.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    distributeForm.setData({
                                        holder_name: '',
                                        holder_position: '',
                                        bast_date: today,
                                        notes: '',
                                        items: [
                                            {
                                                item_id: assetItems[0]?.id
                                                    ? String(assetItems[0].id)
                                                    : '',
                                                quantity: 1,
                                            },
                                        ],
                                    });
                                    setShowDistributeModal(true);
                                }}
                                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                            >
                                <Printer className="h-4 w-4" />
                                Generate BAST Baru
                            </button>
                        </div>

                        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="relative">
                                <Search className="absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
                                <input
                                    type="text"
                                    placeholder="Cari penerima, No. BAST, kode..."
                                    value={distSearch}
                                    onChange={(e) => setDistSearch(e.target.value)}
                                    className="w-full rounded-lg border bg-background py-1.5 pr-3 pl-9 text-sm focus:border-emerald-600 focus:outline-none"
                                />
                            </div>

                            <select
                                value={distItemFilter}
                                onChange={(e) => setDistItemFilter(e.target.value)}
                                className="rounded-lg border bg-background px-3 py-1.5 text-sm focus:border-emerald-600 focus:outline-none"
                            >
                                <option value="all">Filter: Semua Barang</option>
                                {allAssetCatalog.map((asset) => (
                                    <option key={asset.id} value={asset.id}>
                                        {asset.name} — {asset.brand_type}
                                    </option>
                                ))}
                            </select>

                            <select
                                value={distFieldFilter}
                                onChange={(e) => setDistFieldFilter(e.target.value)}
                                className="rounded-lg border bg-background px-3 py-1.5 text-sm focus:border-emerald-600 focus:outline-none"
                            >
                                <option value="all">Filter: Semua Bidang</option>
                                {availableFields.map((field) => (
                                    <option key={field} value={field}>
                                        {field}
                                    </option>
                                ))}
                            </select>

                            <select
                                value={distStatusFilter}
                                onChange={(e) => setDistStatusFilter(e.target.value)}
                                className="rounded-lg border bg-background px-3 py-1.5 text-sm focus:border-emerald-600 focus:outline-none"
                            >
                                <option value="active">Status: Aktif Dipegang</option>
                                <option value="returned">Status: Sudah Dikembalikan</option>
                                <option value="all">Status: Semua Riwayat</option>
                            </select>
                        </div>

                        <div className="overflow-x-auto rounded-lg border">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b bg-emerald-900 text-xs font-semibold uppercase tracking-wider text-white">
                                    <tr>
                                        <th className="px-4 py-3.5">No. & Tgl BAST</th>
                                        <th className="px-4 py-3.5">Kode & Nama Barang</th>
                                        <th className="px-4 py-3.5">Jumlah</th>
                                        <th className="px-4 py-3.5">Pemegang BAST</th>
                                        <th className="px-4 py-3.5">Bidang / Jabatan</th>
                                        <th className="px-4 py-3.5">Didelegasikan Oleh</th>
                                        <th className="px-4 py-3.5">File BAST</th>
                                        <th className="px-4 py-3.5 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {filteredDistributions.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={8}
                                                className="px-4 py-10 text-center text-muted-foreground"
                                            >
                                                Tidak ada data pendelegasian BAST yang sesuai dengan filter saat ini.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredDistributions.map((dist) => {
                                            const isReturned = dist.status === 'returned';
                                            return (
                                                <tr key={dist.id} className="hover:bg-muted/40">
                                                    <td className="px-4 py-3">
                                                        <div className="font-semibold">
                                                            {dist.bast_number || (
                                                                <span className="italic text-muted-foreground">
                                                                    Nomor Belum Diisi
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="text-xs text-muted-foreground">
                                                            {formatDateID(dist.bast_date)}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                                            {dist.item?.kode_barang || '-'}
                                                        </div>
                                                        <div className="font-medium">
                                                            {dist.item?.name} —{' '}
                                                            <span className="text-xs text-muted-foreground">
                                                                {dist.item?.brand_type}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 font-semibold">
                                                        {dist.quantity} {dist.item?.unit}
                                                    </td>
                                                    <td className="px-4 py-3 font-medium text-emerald-800 dark:text-emerald-300">
                                                        {dist.holder_name}
                                                        {isReturned && (
                                                            <div className="text-[11px] font-normal text-muted-foreground">
                                                                Dikembalikan:{' '}
                                                                {formatDateID(dist.returned_date)}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-xs">
                                                        {dist.holder_position || '-'}
                                                    </td>
                                                    <td className="px-4 py-3 text-xs">
                                                        {dist.distributor?.name ?? '-'}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                            {dist.bast_file_url ? (
                                                                <a
                                                                    href={dist.bast_file_url}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="inline-flex items-center gap-1 rounded-md bg-emerald-600/15 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-600/25 dark:text-emerald-300"
                                                                >
                                                                    <ExternalLink className="h-3.5 w-3.5" />
                                                                    Lihat File BAST
                                                                </a>
                                                            ) : (
                                                                <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                                                                    Belum Diunggah
                                                                </span>
                                                            )}

                                                            {dist.bast_batch_code && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        uploadBastForm.clearErrors();
                                                                        setUploadBastTarget(dist);
                                                                        uploadBastForm.setData({
                                                                            bast_number:
                                                                                dist.bast_number ??
                                                                                '',
                                                                            bast_file: null,
                                                                        });
                                                                    }}
                                                                    className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium hover:bg-muted"
                                                                >
                                                                    <Upload className="h-3.5 w-3.5" />
                                                                    {dist.bast_file_url
                                                                        ? 'Ganti'
                                                                        : 'Unggah'}
                                                                </button>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        <div className="inline-flex items-center justify-end gap-1.5">
                                                            {dist.bast_batch_code && (
                                                                <a
                                                                    href={`/barang/bast/${dist.bast_batch_code}/pdf`}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium hover:bg-emerald-600/15"
                                                                >
                                                                    <Printer className="h-3.5 w-3.5" />
                                                                    Cetak
                                                                </a>
                                                            )}

                                                            {!isReturned ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleReturnAsset(dist.id)
                                                                    }
                                                                    className="inline-flex items-center gap-1 rounded-md border border-amber-600/40 px-2 py-1 text-xs font-medium text-amber-800 hover:bg-amber-500/15 dark:text-amber-300"
                                                                >
                                                                    <RotateCcw className="h-3.5 w-3.5" />
                                                                    Tarik
                                                                </button>
                                                            ) : (
                                                                <span className="text-xs text-muted-foreground">
                                                                    Selesai
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* ========================================================= */}
                {/* TAB 3: RIWAYAT BARANG MASUK & KELUAR                      */}
                {/* ========================================================= */}
                {activeTab === 'transaksi' && (
                    <div className="rounded-xl border border-emerald-600/20 bg-card p-6 shadow-sm">
                        <div className="mb-4">
                            <h2 className="text-lg font-bold">Riwayat Barang Masuk & Keluar</h2>
                            <p className="text-xs text-muted-foreground">
                                Jejak audit lengkap setiap pencatatan barang, mutasi persediaan, maupun pendelegasian & pengembalian BAST.
                            </p>
                        </div>

                        <div className="overflow-x-auto rounded-lg border">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b bg-emerald-900 text-xs font-semibold uppercase tracking-wider text-white">
                                    <tr>
                                        <th className="px-4 py-3.5">Tanggal</th>
                                        <th className="px-4 py-3.5">Jenis</th>
                                        <th className="px-4 py-3.5">Kode & Nama Barang</th>
                                        <th className="px-4 py-3.5">Jumlah</th>
                                        <th className="px-4 py-3.5">Penerima / Keterangan</th>
                                        <th className="px-4 py-3.5">Petugas</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {transactions.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={6}
                                                className="px-4 py-8 text-center text-muted-foreground"
                                            >
                                                Belum ada riwayat transaksi keluar-masuk.
                                            </td>
                                        </tr>
                                    ) : (
                                        transactions.map((tx) => (
                                            <tr key={tx.id} className="hover:bg-muted/40">
                                                <td className="px-4 py-3 text-xs">
                                                    {formatDateID(tx.transaction_date)}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {tx.type === 'in' ? (
                                                        <span className="rounded bg-emerald-600/15 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                                                            Barang Masuk
                                                        </span>
                                                    ) : (
                                                        <span className="rounded bg-orange-500/15 px-2 py-0.5 text-xs font-semibold text-orange-800 dark:text-orange-300">
                                                            Barang Keluar
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="font-mono text-xs text-emerald-700 dark:text-emerald-400">
                                                        {tx.item.kode_barang || '-'}
                                                    </div>
                                                    <div className="font-medium">{tx.item.name}</div>
                                                </td>
                                                <td className="px-4 py-3 font-semibold">
                                                    {tx.type === 'in' ? '+' : '-'}
                                                    {tx.quantity} {tx.item.unit}
                                                </td>
                                                <td className="px-4 py-3 text-xs">
                                                    <div className="font-medium">
                                                        {tx.recipient_name || '-'}
                                                    </div>
                                                    {tx.notes && (
                                                        <div className="text-[11px] text-muted-foreground">
                                                            {tx.notes}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-xs font-medium">
                                                    {tx.user.name}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* ========================================================= */}
                {/* TAB 4: RIWAYAT STOCK OPNAME                               */}
                {/* ========================================================= */}
                {activeTab === 'opname' && (
                    <div className="rounded-xl border border-emerald-600/20 bg-card p-6 shadow-sm">
                        <div className="mb-4">
                            <h2 className="text-lg font-bold">Catatan Stock Opname</h2>
                            <p className="text-xs text-muted-foreground">
                                Riwayat pemeriksaan kondisi dan keberadaan unit fisik barang.
                            </p>
                        </div>

                        <div className="overflow-x-auto rounded-lg border">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b bg-emerald-900 text-xs font-semibold uppercase tracking-wider text-white">
                                    <tr>
                                        <th className="px-4 py-3.5">Kode Opname</th>
                                        <th className="px-4 py-3.5">Tgl Opname</th>
                                        <th className="px-4 py-3.5">Barang</th>
                                        <th className="px-4 py-3.5">Stok Sistem</th>
                                        <th className="px-4 py-3.5">Stok Fisik</th>
                                        <th className="px-4 py-3.5">Selisih</th>
                                        <th className="px-4 py-3.5">Status</th>
                                        <th className="px-4 py-3.5">Petugas</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {opnames.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={8}
                                                className="px-4 py-8 text-center text-muted-foreground"
                                            >
                                                Belum ada riwayat Stock Opname berkala.
                                            </td>
                                        </tr>
                                    ) : (
                                        opnames.map((op) => (
                                            <tr key={op.id} className="hover:bg-muted/40">
                                                <td className="px-4 py-3 font-mono text-xs font-semibold">
                                                    {op.opname_code}
                                                </td>
                                                <td className="px-4 py-3 text-xs">
                                                    {formatDateID(op.opname_date)}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="font-medium">{op.item.name}</div>
                                                    <div className="font-mono text-xs text-emerald-700 dark:text-emerald-400">
                                                        {op.item.kode_barang || '-'}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">{op.system_stock}</td>
                                                <td className="px-4 py-3 font-bold">
                                                    {op.physical_stock}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {op.difference === 0 ? (
                                                        <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                                            Sesuai (0)
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                                                            {op.difference > 0
                                                                ? `+${op.difference}`
                                                                : op.difference}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {op.status === 'active' ? (
                                                        <span className="rounded bg-emerald-600/15 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                                                            Sah / Aktif
                                                        </span>
                                                    ) : (
                                                        <span className="rounded bg-red-500/15 px-2 py-0.5 text-xs font-medium text-red-700 dark:text-red-300">
                                                            Dibatalkan
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-xs">
                                                    {op.conductor.name}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* ========================================================= */}
                {/* TAB 5: KOREKSI JUMLAH & PEMBATALAN OPNAME                 */}
                {/* ========================================================= */}
                {activeTab === 'koreksi' && (
                    <div className="rounded-xl border border-emerald-600/20 bg-card p-6 shadow-sm">
                        <div className="mb-4">
                            <h2 className="text-lg font-bold">
                                Pengajuan Koreksi Jumlah & Pembatalan Stock Opname
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                Pengurus barang mengajukan perbaikan kesalahan input; Admin Barang melakukan persetujuan agar riwayat stok tetap teraudit.
                            </p>
                        </div>

                        <div className="overflow-x-auto rounded-lg border">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b bg-emerald-900 text-xs font-semibold uppercase tracking-wider text-white">
                                    <tr>
                                        <th className="px-4 py-3.5">Jenis Pengajuan</th>
                                        <th className="px-4 py-3.5">Barang</th>
                                        <th className="px-4 py-3.5">Perubahan</th>
                                        <th className="px-4 py-3.5">Alasan</th>
                                        <th className="px-4 py-3.5">Pemohon</th>
                                        <th className="px-4 py-3.5">Status</th>
                                        {canManageAdmin && (
                                            <th className="px-4 py-3.5 text-right">
                                                Persetujuan Admin
                                            </th>
                                        )}
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {adjustmentRequests.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={canManageAdmin ? 7 : 6}
                                                className="px-4 py-8 text-center text-muted-foreground"
                                            >
                                                Tidak ada pengajuan koreksi atau pembatalan saat ini.
                                            </td>
                                        </tr>
                                    ) : (
                                        adjustmentRequests.map((req) => (
                                            <tr key={req.id} className="hover:bg-muted/40">
                                                <td className="px-4 py-3 text-xs font-semibold">
                                                    {req.request_type === 'stock_correction'
                                                        ? 'Koreksi Jumlah Stok'
                                                        : `Batal Opname (${req.stock_opname?.opname_code ?? '-'})`}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="font-medium">{req.item.name}</div>
                                                    <div className="font-mono text-xs text-emerald-700 dark:text-emerald-400">
                                                        {req.item.kode_barang || '-'}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-xs">
                                                    {req.request_type === 'stock_correction' ? (
                                                        <span>
                                                            {req.current_quantity} →{' '}
                                                            <strong className="text-emerald-700 dark:text-emerald-300">
                                                                {req.requested_quantity}{' '}
                                                                {req.item.unit}
                                                            </strong>
                                                        </span>
                                                    ) : (
                                                        <span>
                                                            Kembalikan ke{' '}
                                                            <strong>
                                                                {req.stock_opname?.system_stock ?? 0}{' '}
                                                                {req.item.unit}
                                                            </strong>
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-xs">{req.reason}</td>
                                                <td className="px-4 py-3 text-xs">
                                                    {req.requester.name}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {req.status === 'pending' && (
                                                        <span className="rounded bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-800 dark:text-amber-300">
                                                            Menunggu Admin
                                                        </span>
                                                    )}
                                                    {req.status === 'approved' && (
                                                        <span className="rounded bg-emerald-600/15 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                                                            Disetujui
                                                        </span>
                                                    )}
                                                    {req.status === 'rejected' && (
                                                        <span className="rounded bg-red-500/15 px-2 py-0.5 text-xs font-medium text-red-700 dark:text-red-300">
                                                            Ditolak
                                                        </span>
                                                    )}
                                                </td>
                                                {canManageAdmin && (
                                                    <td className="px-4 py-3 text-right">
                                                        {req.status === 'pending' ? (
                                                            <div className="inline-flex gap-1.5">
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleReviewAdjustment(
                                                                            req.id,
                                                                            'approved',
                                                                        )
                                                                    }
                                                                    className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-500"
                                                                >
                                                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                                                    Setujui
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleReviewAdjustment(
                                                                            req.id,
                                                                            'rejected',
                                                                        )
                                                                    }
                                                                    className="inline-flex items-center gap-1 rounded bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-500"
                                                                >
                                                                    <XCircle className="h-3.5 w-3.5" />
                                                                    Tolak
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <span className="text-xs text-muted-foreground">
                                                                Oleh {req.reviewer?.name ?? 'Admin'}
                                                            </span>
                                                        )}
                                                    </td>
                                                )}
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* ========================================================= */}
                {/* TAB 6: KATEGORI BARANG                                    */}
                {/* ========================================================= */}
                {activeTab === 'kategori' && canManageAdmin && (
                    <div className="grid gap-6 lg:grid-cols-3">
                        <form
                            onSubmit={handleCreateCategory}
                            className="space-y-4 rounded-xl border border-emerald-600/25 bg-card p-6 shadow-sm"
                        >
                            <div className="flex items-center gap-2 border-b pb-3">
                                <Tags className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                                <h2 className="text-base font-bold">Tambah Kategori Barang</h2>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    Nama Kategori *
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={categoryForm.data.name}
                                    onChange={(e) => categoryForm.setData('name', e.target.value)}
                                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                                />
                                {categoryForm.errors.name && (
                                    <p className="mt-1 text-xs text-red-500">
                                        {categoryForm.errors.name}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="mb-2 block text-xs font-medium">
                                    Sifat Barang (Aturan BAST) *
                                </label>
                                <div className="space-y-2">
                                    <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 hover:bg-muted/40">
                                        <input
                                            type="radio"
                                            name="is_consumable"
                                            checked={categoryForm.data.is_consumable === false}
                                            onChange={() =>
                                                categoryForm.setData('is_consumable', false)
                                            }
                                            className="mt-0.5 accent-emerald-600"
                                        />
                                        <div className="text-xs">
                                            <div className="font-semibold text-emerald-700 dark:text-emerald-300">
                                                Bukan Barang Habis Pakai (Aset)
                                            </div>
                                            <div className="text-muted-foreground">
                                                Wajib menggunakan BAST saat didistribusikan ke pegawai.
                                            </div>
                                        </div>
                                    </label>

                                    <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 hover:bg-muted/40">
                                        <input
                                            type="radio"
                                            name="is_consumable"
                                            checked={categoryForm.data.is_consumable === true}
                                            onChange={() =>
                                                categoryForm.setData('is_consumable', true)
                                            }
                                            className="mt-0.5 accent-emerald-600"
                                        />
                                        <div className="text-xs">
                                            <div className="font-semibold text-green-700 dark:text-lime-300">
                                                Barang Habis Pakai (Persediaan)
                                            </div>
                                            <div className="text-muted-foreground">
                                                Misal: Kertas, ATK, Lampu. Tidak memerlukan BAST saat pengeluaran stok.
                                            </div>
                                        </div>
                                    </label>
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    Keterangan (Opsional)
                                </label>
                                <textarea
                                    rows={2}
                                    value={categoryForm.data.description}
                                    onChange={(e) =>
                                        categoryForm.setData('description', e.target.value)
                                    }
                                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={categoryForm.processing}
                                className="w-full rounded-lg bg-emerald-600 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                                Simpan Kategori
                            </button>
                        </form>

                        <div className="rounded-xl border border-emerald-600/20 bg-card p-6 shadow-sm lg:col-span-2">
                            <h2 className="mb-4 text-base font-bold">
                                Daftar Kategori Terdaftar
                            </h2>
                            <div className="overflow-x-auto rounded-lg border">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b bg-emerald-900 text-xs font-semibold uppercase tracking-wider text-white">
                                        <tr>
                                            <th className="px-4 py-3.5">Prefiks Id_barang</th>
                                            <th className="px-4 py-3.5">Nama Kategori</th>
                                            <th className="px-4 py-3.5">Aturan BAST</th>
                                            <th className="px-4 py-3.5">Jumlah Unit</th>
                                            <th className="px-4 py-3.5 text-right">Hapus</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {categories.map((cat) => {
                                            const prefix =
                                                cat.name
                                                    .replace(/[^A-Za-z]/g, '')
                                                    .slice(0, 2)
                                                    .toUpperCase() +
                                                String(cat.id).padStart(3, '0');
                                            return (
                                                <tr key={cat.id} className="hover:bg-muted/40">
                                                    <td className="px-4 py-3 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                                                        {prefix}...
                                                    </td>
                                                    <td className="px-4 py-3 font-medium">
                                                        {cat.name}
                                                    </td>
                                                    <td className="px-4 py-3 text-xs">
                                                        {cat.is_consumable ? (
                                                            <span className="rounded bg-green-600/15 px-2 py-0.5 font-medium text-green-800 dark:text-lime-300">
                                                                Habis Pakai (Tanpa BAST)
                                                            </span>
                                                        ) : (
                                                            <span className="rounded bg-emerald-600/15 px-2 py-0.5 font-medium text-emerald-800 dark:text-emerald-300">
                                                                Aset (Wajib BAST)
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-xs">
                                                        {cat.items_count ?? 0} unit
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                router.delete(
                                                                    `/barang/categories/${cat.id}`,
                                                                )
                                                            }
                                                            className="rounded p-1 text-red-600 hover:bg-red-500/15 dark:text-red-400"
                                                            title="Hapus Kategori"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* ================================================================= */}
            {/* MODAL 1: INPUT BARANG (TANPA PLACEHOLDER & TANPA INFO REGISTER)   */}
            {/* ================================================================= */}
            {showNewItemModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
                    <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-emerald-500/30 bg-card p-6 shadow-xl">
                        <div className="mb-4 flex items-center justify-between border-b pb-3">
                            <div>
                                <h3 className="text-lg font-bold">Input Barang Inventaris</h3>
                                <p className="text-xs text-muted-foreground">
                                    Seluruh kolom wajib diisi kecuali Keterangan. kdunit otomatis:{' '}
                                    <strong className="font-mono">1.02.06.01.</strong>
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowNewItemModal(false)}
                                className="rounded p-1 hover:bg-muted"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleCreateItem} className="space-y-3.5 text-sm">
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Kategori / Jenis Kelompok Barang *
                                    </label>
                                    <select
                                        required
                                        value={newItemForm.data.category_id}
                                        onChange={(e) =>
                                            handleCategoryChangeInModal(e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    >
                                        <option value="" disabled>
                                            -- Pilih Kategori --
                                        </option>
                                        {categories.map((cat) => (
                                            <option key={cat.id} value={cat.id}>
                                                {cat.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Kode Barang *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={newItemForm.data.kode_barang}
                                        onChange={(e) =>
                                            newItemForm.setData('kode_barang', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2 font-mono"
                                    />
                                </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Nama Barang (Generik) *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={newItemForm.data.name}
                                        onChange={(e) =>
                                            newItemForm.setData('name', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Merk / Type *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={newItemForm.data.brand_type}
                                        onChange={(e) =>
                                            newItemForm.setData('brand_type', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    />
                                </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-3">
                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Ukuran / cc *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={newItemForm.data.size_cc}
                                        onChange={(e) =>
                                            newItemForm.setData('size_cc', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium">Bahan *</label>
                                    <input
                                        type="text"
                                        required
                                        value={newItemForm.data.material}
                                        onChange={(e) =>
                                            newItemForm.setData('material', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Tahun Pembelian *
                                    </label>
                                    <input
                                        type="number"
                                        required
                                        min={1950}
                                        max={currentYear + 1}
                                        value={newItemForm.data.purchase_year}
                                        onChange={(e) =>
                                            newItemForm.setData(
                                                'purchase_year',
                                                Number(e.target.value),
                                            )
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    />
                                </div>
                            </div>

                            {/* Opsi Pilihan Apakah Jenis Barang Kendaraan Bermotor */}
                            <div className="rounded-xl border border-emerald-600/25 bg-muted/25 p-3">
                                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                                    <div className="flex items-center gap-2 text-xs font-semibold">
                                        <Car className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                        <span>Apakah barang ini Kendaraan Bermotor? *</span>
                                    </div>
                                    <select
                                        required
                                        value={newItemForm.data.is_vehicle ? 'yes' : 'no'}
                                        onChange={(e) =>
                                            newItemForm.setData(
                                                'is_vehicle',
                                                e.target.value === 'yes',
                                            )
                                        }
                                        className="rounded-lg border bg-background px-3 py-1.5 text-xs font-semibold"
                                    >
                                        <option value="no">Bukan Kendaraan Bermotor</option>
                                        <option value="yes">
                                            Ya, Kendaraan Bermotor (Wajib Isi 5 Nomor)
                                        </option>
                                    </select>
                                </div>

                                {newItemForm.data.is_vehicle && (
                                    <div className="mt-3 grid gap-3 border-t border-emerald-600/20 pt-3 sm:grid-cols-3">
                                        <div>
                                            <label className="mb-1 block text-xs font-medium">
                                                Nomor Pabrik *
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={newItemForm.data.factory_number}
                                                onChange={(e) =>
                                                    newItemForm.setData(
                                                        'factory_number',
                                                        e.target.value,
                                                    )
                                                }
                                                className="w-full rounded-lg border bg-background px-3 py-1.5 text-xs"
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-xs font-medium">
                                                Nomor Rangka *
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={newItemForm.data.chassis_number}
                                                onChange={(e) =>
                                                    newItemForm.setData(
                                                        'chassis_number',
                                                        e.target.value,
                                                    )
                                                }
                                                className="w-full rounded-lg border bg-background px-3 py-1.5 text-xs"
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-xs font-medium">
                                                Nomor Mesin *
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={newItemForm.data.engine_number}
                                                onChange={(e) =>
                                                    newItemForm.setData(
                                                        'engine_number',
                                                        e.target.value,
                                                    )
                                                }
                                                className="w-full rounded-lg border bg-background px-3 py-1.5 text-xs"
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-xs font-medium">
                                                Nomor Polisi *
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={newItemForm.data.police_number}
                                                onChange={(e) =>
                                                    newItemForm.setData(
                                                        'police_number',
                                                        e.target.value,
                                                    )
                                                }
                                                className="w-full rounded-lg border bg-background px-3 py-1.5 text-xs"
                                            />
                                        </div>
                                        <div className="sm:col-span-2">
                                            <label className="mb-1 block text-xs font-medium">
                                                Nomor BPKB *
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={newItemForm.data.bpkb_number}
                                                onChange={(e) =>
                                                    newItemForm.setData(
                                                        'bpkb_number',
                                                        e.target.value,
                                                    )
                                                }
                                                className="w-full rounded-lg border bg-background px-3 py-1.5 text-xs"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="grid gap-3 sm:grid-cols-3">
                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Asal-Usul / Cara *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={newItemForm.data.acquisition_origin}
                                        onChange={(e) =>
                                            newItemForm.setData(
                                                'acquisition_origin',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Kondisi *
                                    </label>
                                    <select
                                        required
                                        value={newItemForm.data.condition}
                                        onChange={(e) =>
                                            newItemForm.setData(
                                                'condition',
                                                e.target.value as
                                                    | 'baik'
                                                    | 'rusak_ringan'
                                                    | 'rusak_berat',
                                            )
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    >
                                        <option value="baik">Baik</option>
                                        <option value="rusak_ringan">Rusak Ringan</option>
                                        <option value="rusak_berat">Rusak Berat</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Harga Per Unit (Rp) *
                                    </label>
                                    <input
                                        type="number"
                                        required
                                        min={0}
                                        step="0.01"
                                        value={newItemForm.data.price}
                                        onChange={(e) =>
                                            newItemForm.setData('price', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    />
                                </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-3">
                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Jumlah Unit *
                                    </label>
                                    <input
                                        type="number"
                                        min={1}
                                        required
                                        value={newItemForm.data.initial_stock}
                                        onChange={(e) =>
                                            newItemForm.setData(
                                                'initial_stock',
                                                Number(e.target.value),
                                            )
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium">Satuan *</label>
                                    <input
                                        type="text"
                                        required
                                        value={newItemForm.data.unit}
                                        onChange={(e) =>
                                            newItemForm.setData('unit', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Tanggal Pencatatan *
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={newItemForm.data.opname_date}
                                        onChange={(e) =>
                                            newItemForm.setData('opname_date', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    Keterangan (Opsional)
                                </label>
                                <input
                                    type="text"
                                    value={newItemForm.data.notes}
                                    onChange={(e) => newItemForm.setData('notes', e.target.value)}
                                    className="w-full rounded-lg border bg-background px-3 py-2"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-3">
                                <button
                                    type="button"
                                    onClick={() => setShowNewItemModal(false)}
                                    className="rounded-lg border px-4 py-2 text-xs font-medium"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={newItemForm.processing}
                                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                                >
                                    Simpan Barang
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 2: GENERATE BAST MULTI-BARANG */}
            {showDistributeModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
                    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-emerald-500/30 bg-card p-6 shadow-xl">
                        <div className="mb-4 flex items-center justify-between border-b pb-3">
                            <div>
                                <h3 className="text-lg font-bold">
                                    Generate BAST Penyerahan Barang
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                    Nomor BAST dikosongkan otomatis untuk diisi setelah cetak.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowDistributeModal(false)}
                                className="rounded p-1 hover:bg-muted"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleCreateDistribution} className="space-y-4 text-sm">
                            <div className="grid gap-3 sm:grid-cols-3">
                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Kepada (Pemegang BAST) *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={distributeForm.data.holder_name}
                                        onChange={(e) =>
                                            distributeForm.setData('holder_name', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Bidang / Jabatan
                                    </label>
                                    <input
                                        type="text"
                                        value={distributeForm.data.holder_position}
                                        onChange={(e) =>
                                            distributeForm.setData(
                                                'holder_position',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Tanggal BAST *
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={distributeForm.data.bast_date}
                                        onChange={(e) =>
                                            distributeForm.setData('bast_date', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2.5 rounded-xl border border-emerald-600/25 bg-muted/20 p-3.5">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                                        Daftar Unit Barang ({distributeForm.data.items.length} Item)
                                    </span>
                                    <button
                                        type="button"
                                        onClick={addBastItemRow}
                                        className="inline-flex items-center gap-1 rounded-md bg-emerald-600/15 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-600/25 dark:text-emerald-300"
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                        Tambah Barang Lain
                                    </button>
                                </div>

                                {distributeForm.data.items.map((row, idx) => (
                                    <div key={idx} className="flex items-center gap-2">
                                        <select
                                            required
                                            value={row.item_id}
                                            onChange={(e) =>
                                                updateBastItemRow(idx, 'item_id', e.target.value)
                                            }
                                            className="flex-1 rounded-lg border bg-background px-3 py-2 text-xs sm:text-sm"
                                        >
                                            <option value="">-- Pilih Barang --</option>
                                            {assetItems.map((asset) => (
                                                <option key={asset.id} value={asset.id}>
                                                    [{asset.kode_barang || asset.item_code}] {asset.name}{' '}
                                                    ({asset.brand_type})
                                                </option>
                                            ))}
                                        </select>

                                        <input
                                            type="number"
                                            min={1}
                                            max={1}
                                            required
                                            value={row.quantity}
                                            onChange={(e) =>
                                                updateBastItemRow(
                                                    idx,
                                                    'quantity',
                                                    Number(e.target.value),
                                                )
                                            }
                                            className="w-20 rounded-lg border bg-background px-3 py-2 text-center"
                                        />

                                        {distributeForm.data.items.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() => removeBastItemRow(idx)}
                                                className="rounded-lg border p-2 text-red-600 hover:bg-red-500/15 dark:text-red-400"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        )}
                                    </div>
                                ))}

                                {distributeForm.errors.items && (
                                    <p className="text-xs text-red-500">
                                        {distributeForm.errors.items}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    Catatan Tambahan (Opsional)
                                </label>
                                <input
                                    type="text"
                                    value={distributeForm.data.notes}
                                    onChange={(e) => distributeForm.setData('notes', e.target.value)}
                                    className="w-full rounded-lg border bg-background px-3 py-2"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-3">
                                <button
                                    type="button"
                                    onClick={() => setShowDistributeModal(false)}
                                    className="rounded-lg border px-4 py-2 text-xs font-medium"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={distributeForm.processing}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                                >
                                    <Printer className="h-4 w-4" />
                                    Simpan & Generate PDF BAST
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 2B: UNGGAH ARSIP BAST (DOKUMEN PERKANTORAN & MAKSIMAL 10 MB) */}
            {uploadBastTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
                    <div className="w-full max-w-md rounded-2xl border border-emerald-500/30 bg-card p-6 shadow-xl">
                        <div className="mb-4 flex items-center justify-between border-b pb-3">
                            <div>
                                <h3 className="text-base font-bold">
                                    Unggah Arsip BAST Bertanda Tangan
                                </h3>
                                <p className="text-xs text-emerald-700 dark:text-emerald-400">
                                    Penerima: {uploadBastTarget.holder_name}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setUploadBastTarget(null)}
                                className="rounded p-1 hover:bg-muted"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleUploadBastSubmit} className="space-y-3.5 text-sm">
                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    Nomor BAST Resmi (Sesuai Surat Fisik)
                                </label>
                                <input
                                    type="text"
                                    value={uploadBastForm.data.bast_number}
                                    onChange={(e) =>
                                        uploadBastForm.setData('bast_number', e.target.value)
                                    }
                                    className="w-full rounded-lg border bg-background px-3 py-2"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    File Dokumen BAST (.pdf, .doc, .docx, .xls, .xlsx) *
                                </label>
                                <input
                                    type="file"
                                    required
                                    accept=".pdf,.doc,.docx,.xls,.xlsx"
                                    onChange={handleBastFileChange}
                                    className="w-full rounded-lg border bg-background px-3 py-2 text-xs file:mr-3 file:rounded file:border-0 file:bg-emerald-600 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white"
                                />
                                <small className="mt-1 block text-xs text-muted-foreground">
                                    Format: PDF, DOC, DOCX, XLS, XLSX. Maksimal File Yang Diunggah 10 Mega Byte
                                </small>
                                {uploadBastForm.errors.bast_file && (
                                    <p className="mt-1 text-xs font-medium text-red-500">
                                        {uploadBastForm.errors.bast_file}
                                    </p>
                                )}
                            </div>

                            <div className="flex justify-end gap-2 pt-3">
                                <button
                                    type="button"
                                    onClick={() => setUploadBastTarget(null)}
                                    className="rounded-lg border px-4 py-2 text-xs font-medium"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={uploadBastForm.processing}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                >
                                    <Upload className="h-3.5 w-3.5" />
                                    Unggah Arsip BAST
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 3: MUTASI STOK BARANG HABIS PAKAI */}
            {txItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
                    <div className="w-full max-w-md rounded-2xl border border-emerald-500/30 bg-card p-6 shadow-xl">
                        <div className="mb-4 flex items-center justify-between border-b pb-3">
                            <div>
                                <h3 className="text-base font-bold">Mutasi Stok Persediaan</h3>
                                <p className="text-xs text-emerald-700 dark:text-emerald-400">
                                    {txItem.name} (Sisa: {txItem.stock_available} {txItem.unit})
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setTxItem(null)}
                                className="rounded p-1 hover:bg-muted"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleCreateTx} className="space-y-3.5 text-sm">
                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    Jenis Transaksi *
                                </label>
                                <select
                                    value={txForm.data.type}
                                    onChange={(e) =>
                                        txForm.setData('type', e.target.value as 'in' | 'out')
                                    }
                                    className="w-full rounded-lg border bg-background px-3 py-2"
                                >
                                    <option value="in">Barang Masuk (Penambahan Stok)</option>
                                    <option value="out">Barang Keluar (Pemakaian Persediaan)</option>
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Jumlah ({txItem.unit}) *
                                    </label>
                                    <input
                                        type="number"
                                        min={1}
                                        required
                                        value={txForm.data.quantity}
                                        onChange={(e) =>
                                            txForm.setData('quantity', Number(e.target.value))
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Tanggal *
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={txForm.data.transaction_date}
                                        onChange={(e) =>
                                            txForm.setData('transaction_date', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    Penerima / Keterangan
                                </label>
                                <input
                                    type="text"
                                    value={txForm.data.recipient_name}
                                    onChange={(e) =>
                                        txForm.setData('recipient_name', e.target.value)
                                    }
                                    className="w-full rounded-lg border bg-background px-3 py-2"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-3">
                                <button
                                    type="button"
                                    onClick={() => setTxItem(null)}
                                    className="rounded-lg border px-4 py-2 text-xs font-medium"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={txForm.processing}
                                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                                >
                                    Simpan Transaksi
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 4: STOCK OPNAME BERKALA */}
            {opnameItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
                    <div className="w-full max-w-md rounded-2xl border border-emerald-500/30 bg-card p-6 shadow-xl">
                        <div className="mb-4 flex items-center justify-between border-b pb-3">
                            <div>
                                <h3 className="text-base font-bold">Stock Opname Fisik</h3>
                                <p className="text-xs text-emerald-700 dark:text-emerald-400">
                                    {opnameItem.name}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setOpnameItem(null)}
                                className="rounded p-1 hover:bg-muted"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleCreateOpname} className="space-y-3.5 text-sm">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Hasil Hitung Fisik *
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        required
                                        value={opnameForm.data.physical_stock}
                                        onChange={(e) =>
                                            opnameForm.setData(
                                                'physical_stock',
                                                Number(e.target.value),
                                            )
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Tanggal Opname *
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={opnameForm.data.opname_date}
                                        onChange={(e) =>
                                            opnameForm.setData('opname_date', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    Kondisi Fisik Terkini *
                                </label>
                                <select
                                    value={opnameForm.data.condition}
                                    onChange={(e) =>
                                        opnameForm.setData(
                                            'condition',
                                            e.target.value as 'baik' | 'rusak_ringan' | 'rusak_berat',
                                        )
                                    }
                                    className="w-full rounded-lg border bg-background px-3 py-2"
                                >
                                    <option value="baik">Baik</option>
                                    <option value="rusak_ringan">Rusak Ringan</option>
                                    <option value="rusak_berat">Rusak Berat</option>
                                </select>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    Catatan Opname
                                </label>
                                <input
                                    type="text"
                                    value={opnameForm.data.notes}
                                    onChange={(e) => opnameForm.setData('notes', e.target.value)}
                                    className="w-full rounded-lg border bg-background px-3 py-2"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-3">
                                <button
                                    type="button"
                                    onClick={() => setOpnameItem(null)}
                                    className="rounded-lg border px-4 py-2 text-xs font-medium"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={opnameForm.processing}
                                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                                >
                                    Simpan Hasil Opname
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 5: PENGAJUAN KOREKSI / PEMBATALAN OPNAME */}
            {adjustItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
                    <div className="w-full max-w-md rounded-2xl border border-amber-500/30 bg-card p-6 shadow-xl">
                        <div className="mb-4 flex items-center justify-between border-b pb-3">
                            <div>
                                <h3 className="text-base font-bold">
                                    Ajukan Koreksi / Pembatalan ke Admin
                                </h3>
                                <p className="text-xs text-amber-700 dark:text-amber-300">
                                    {adjustItem.name}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setAdjustItem(null)}
                                className="rounded p-1 hover:bg-muted"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleCreateAdjustment} className="space-y-3.5 text-sm">
                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    Jenis Pengajuan *
                                </label>
                                <select
                                    value={adjustForm.data.request_type}
                                    onChange={(e) =>
                                        adjustForm.setData(
                                            'request_type',
                                            e.target.value as 'stock_correction' | 'cancel_opname',
                                        )
                                    }
                                    className="w-full rounded-lg border bg-background px-3 py-2"
                                >
                                    <option value="stock_correction">
                                        Koreksi Salah Input Jumlah Stok
                                    </option>
                                    <option value="cancel_opname">
                                        Batalkan Catatan Stock Opname
                                    </option>
                                </select>
                            </div>

                            {adjustForm.data.request_type === 'stock_correction' ? (
                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Jumlah Stok Seharusnya ({adjustItem.unit}) *
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        required
                                        value={adjustForm.data.requested_quantity}
                                        onChange={(e) =>
                                            adjustForm.setData(
                                                'requested_quantity',
                                                Number(e.target.value),
                                            )
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    />
                                </div>
                            ) : (
                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Pilih Catatan Opname yang Dibatalkan *
                                    </label>
                                    <select
                                        required
                                        value={adjustForm.data.stock_opname_id}
                                        onChange={(e) =>
                                            adjustForm.setData('stock_opname_id', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2"
                                    >
                                        <option value="">-- Pilih Kode Opname --</option>
                                        {opnames
                                            .filter(
                                                (o) =>
                                                    o.item.id === adjustItem.id &&
                                                    o.status === 'active',
                                            )
                                            .map((o) => (
                                                <option key={o.id} value={o.id}>
                                                    {o.opname_code} ({formatDateID(o.opname_date)} —
                                                    Fisik: {o.physical_stock})
                                                </option>
                                            ))}
                                    </select>
                                </div>
                            )}

                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    Alasan Kesalahan Input *
                                </label>
                                <textarea
                                    rows={3}
                                    required
                                    value={adjustForm.data.reason}
                                    onChange={(e) => adjustForm.setData('reason', e.target.value)}
                                    className="w-full rounded-lg border bg-background px-3 py-2"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-3">
                                <button
                                    type="button"
                                    onClick={() => setAdjustItem(null)}
                                    className="rounded-lg border px-4 py-2 text-xs font-medium"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={adjustForm.processing}
                                    className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-black hover:bg-amber-400"
                                >
                                    Kirim Pengajuan ke Admin
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}