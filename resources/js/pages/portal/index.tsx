import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowUpRight,
    Building2,
    Crown,
    FolderKanban,
    LogOut,
    Settings,
    ShieldCheck,
    Sparkles,
    Wallet,
} from 'lucide-react';
import type { ModuleItem } from '@/hooks/use-permission';
import { usePermission } from '@/hooks/use-permission';

interface Props {
    modules: ModuleItem[];
    isPimpinan: boolean;
    isSuperUser: boolean;
}

function getModuleLaunchHref(slug: string): string {
    switch (slug) {
        case 'barang':
            return '/barang';
        case 'sekretariat':
            return '/sekretariat';
        default:
            return `/modules/${slug}`;
    }
}

export default function PortalLauncher({ modules, isPimpinan, isSuperUser }: Props) {
    const { user, roles } = usePermission();

    const handleLogout = () => {
        router.post('/logout');
    };

    const renderModuleVisual = (mod: ModuleItem) => {
        if (mod.slug === 'barang') {
            return (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-emerald-500/40 bg-black p-2 shadow-md transition-transform duration-300 group-hover:scale-105">
                    <img
                        src="/images/logo-manajemen-barang.png"
                        alt="Logo Manajemen Barang"
                        className="h-full w-full object-contain"
                    />
                </div>
            );
        }

        if (mod.slug === 'sekretariat') {
            return (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-purple-300/40 bg-gradient-to-br from-[#9900ff] to-[#470077] text-white shadow-md transition-transform duration-300 group-hover:scale-105">
                    <Building2 className="h-10 w-10" />
                </div>
            );
        }

        if (mod.slug === 'keuangan') {
            return (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-amber-400/40 bg-gradient-to-br from-amber-500 to-amber-700 text-white shadow-md transition-transform duration-300 group-hover:scale-105">
                    <Wallet className="h-10 w-10" />
                </div>
            );
        }

        return (
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-blue-400/40 bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-md transition-transform duration-300 group-hover:scale-105">
                <FolderKanban className="h-10 w-10" />
            </div>
        );
    };

    const getCardAccentClass = (slug: string) => {
        if (slug === 'barang') {
            return 'hover:border-emerald-500/60 hover:shadow-emerald-500/10';
        }
        if (slug === 'sekretariat') {
            return 'hover:border-[#9900ff]/60 hover:shadow-[#9900ff]/10';
        }
        return 'hover:border-blue-500/60 hover:shadow-blue-500/10';
    };

    const getBadgeAccentClass = (slug: string) => {
        if (slug === 'barang') {
            return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
        }
        if (slug === 'sekretariat') {
            return 'bg-[#9900ff]/10 text-[#7d00d1] dark:text-purple-300 border-[#9900ff]/30';
        }
        return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30';
    };

    return (
        <>
            <Head title="Portal Aplikasi — Rumah-Digital Dispendukcapil" />

            <div className="min-h-screen bg-background text-foreground flex flex-col">
                {/* Top Navigation Bar Ringkas (Tanpa Sidebar) */}
                <header className="sticky top-0 z-30 border-b bg-card/80 backdrop-blur-md">
                    <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold shadow-xs">
                                RD
                            </div>
                            <div>
                                <span className="block text-base font-bold tracking-tight">
                                    Rumah-Digital
                                </span>
                                <span className="block text-xs text-muted-foreground">
                                    Dispendukcapil Kabupaten Tulungagung
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 sm:gap-3">
                            <Link
                                href="/settings/profile"
                                className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                            >
                                <Settings className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">Pengaturan Akun</span>
                            </Link>

                            <button
                                type="button"
                                onClick={handleLogout}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-500/20 dark:text-red-400"
                            >
                                <LogOut className="h-3.5 w-3.5" />
                                <span>Keluar</span>
                            </button>
                        </div>
                    </div>
                </header>

                {/* Konten Utama 1 Halaman Penuh */}
                <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-6 py-10">
                    {/* Banner Sapaan & Identitas Peran */}
                    <div className="mb-10 flex flex-col justify-between gap-4 rounded-2xl border bg-card p-6 shadow-sm sm:flex-row sm:items-center sm:p-8">
                        <div>
                            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border bg-muted/70 px-3 py-1 text-xs font-semibold">
                                {isPimpinan ? (
                                    <>
                                        <Crown className="h-3.5 w-3.5 text-amber-500" />
                                        <span>Portal Eksekutif Pimpinan</span>
                                    </>
                                ) : isSuperUser ? (
                                    <>
                                        <Sparkles className="h-3.5 w-3.5 text-blue-500" />
                                        <span>Portal Akses Lintas Bidang (SuperUser)</span>
                                    </>
                                ) : (
                                    <>
                                        <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                                        <span>Portal Aplikasi Terpadu</span>
                                    </>
                                )}
                            </div>

                            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                                Selamat Datang, {user?.name}
                            </h1>
                            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
                                {isPimpinan
                                    ? 'Pilih aplikasi di bawah ini untuk memantau dan mengelola operasional bidang dengan kewenangan penuh tingkat modul.'
                                    : 'Pilih aplikasi di bawah ini untuk masuk ke ruang kerja operasional sesuai hak akses yang dikonfigurasi Administrator.'}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {roles.map((role) => (
                                <span
                                    key={role}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3.5 py-1.5 text-xs font-semibold"
                                >
                                    <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                                    {role}
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* Grid Kartu Modul Berbasis Logo */}
                    <div>
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Aplikasi & Modul Tersedia ({modules.length})
                            </h2>
                        </div>

                        {modules.length > 0 ? (
                            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                                {modules.map((mod) => {
                                    const targetHref = getModuleLaunchHref(mod.slug);

                                    return (
                                        <Link
                                            key={mod.id}
                                            href={targetHref}
                                            onClick={() => {
                                                if (typeof window !== 'undefined') {
                                                    window.sessionStorage.setItem(
                                                        'rumah_digital_workspace',
                                                        mod.slug,
                                                    );
                                                }
                                            }}
                                            className={`group relative flex flex-col justify-between rounded-2xl border bg-card p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${getCardAccentClass(mod.slug)}`}
                                        >
                                            <div>
                                                <div className="mb-5 flex items-start justify-between">
                                                    {renderModuleVisual(mod)}

                                                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border bg-muted/60 text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                                                        <ArrowUpRight className="h-4 w-4" />
                                                    </span>
                                                </div>

                                                <h3 className="text-xl font-bold tracking-tight">
                                                    {mod.name}
                                                </h3>
                                                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                                                    {mod.description}
                                                </p>
                                            </div>

                                            <div className="mt-6 flex items-center justify-between border-t pt-4">
                                                <span
                                                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getBadgeAccentClass(mod.slug)}`}
                                                >
                                                    {isPimpinan
                                                        ? 'Akses Penuh Pimpinan'
                                                        : 'Akses Operasional User'}
                                                </span>

                                                <span className="text-xs font-semibold text-primary group-hover:underline">
                                                    Buka Aplikasi →
                                                </span>
                                            </div>
                                        </Link>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="rounded-2xl border border-dashed bg-card p-12 text-center">
                                <p className="text-base font-semibold">
                                    Belum Ada Modul yang Diaktifkan
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Hubungi SuperAdmin untuk mengaktifkan izin akses modul pada akun Anda.
                                </p>
                            </div>
                        )}
                    </div>
                </main>

                <footer className="border-t py-4 text-center text-xs text-muted-foreground">
                    Rumah-Digital • Dinas Kependudukan dan Pencatatan Sipil Kabupaten Tulungagung
                </footer>
            </div>
        </>
    );
}