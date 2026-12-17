import { Head, Link } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import {
    ArrowUpRight,
    Building2,
    FolderKanban,
    Package,
    ShieldCheck,
    Users,
    Wallet,
} from 'lucide-react';
import { usePermission } from '@/hooks/use-permission';

const moduleIconMap: Record<string, LucideIcon> = {
    barang: Package,
    keuangan: Wallet,
    sekretariat: Building2,
};

export default function Dashboard() {
    const { user, roles, modules, isSuperAdmin, isSecondaryAdmin } = usePermission();

    return (
        <>
            <Head title="Portal Utama" />

            <div className="flex flex-col gap-6 p-6">
                {/* Header Sapaan & Badge Level User */}
                <div className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-6 shadow-sm sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            Selamat Datang, {user?.name}
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Pilih aplikasi atau modul kerja di bawah ini sesuai hak akses Anda.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {roles.map((role) => (
                            <span
                                key={role}
                                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 py-1 text-xs font-semibold"
                            >
                                <ShieldCheck className="h-3.5 w-3.5 text-blue-500" />
                                {role}
                            </span>
                        ))}
                    </div>
                </div>

                {/* Daftar Aplikasi / Modul yang Diizinkan */}
                <div>
                    <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Aplikasi Tersedia ({modules.length})
                    </h2>

                    {modules.length > 0 ? (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {modules.map((mod) => {
                                const IconComponent =
                                    moduleIconMap[mod.permission_prefix] ?? FolderKanban;

                                return (
                                    <Link
                                        key={mod.id}
                                        href={`/modules/${mod.slug}`}
                                        className="group relative flex flex-col justify-between rounded-xl border bg-card p-5 shadow-sm transition-all hover:border-blue-500/50 hover:bg-accent/40"
                                    >
                                        <div>
                                            <div className="mb-4 flex items-center justify-between">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-foreground transition-colors group-hover:bg-blue-600 group-hover:text-white">
                                                    <IconComponent className="h-5 w-5" />
                                                </div>
                                                <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                                            </div>

                                            <h3 className="text-base font-bold tracking-tight">
                                                {mod.name}
                                            </h3>
                                            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                                                {mod.description}
                                            </p>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                            Belum ada modul aplikasi yang diaktifkan untuk akun Anda. Hubungi
                            Administrator untuk meminta akses.
                        </div>
                    )}
                </div>

                {/* Bagian Administrasi & Kontrol Akses (SuperAdmin & Admin Bidang) */}
                {(isSuperAdmin || isSecondaryAdmin) && (
                    <div>
                        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Administrasi & Kontrol Akses
                        </h2>

                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <Link
                                href="/access-control"
                                className="group flex items-start gap-4 rounded-xl border bg-card p-5 shadow-sm transition-all hover:border-amber-500/50 hover:bg-accent/40"
                            >
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-500">
                                    <Users className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold tracking-tight">
                                        {isSuperAdmin
                                            ? 'Manajemen User & Role Global'
                                            : 'Kelola Izin Staff Bidang'}
                                    </h3>
                                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                        {isSuperAdmin
                                            ? 'Atur akun pengguna, penetapan Admin bidang, dan hak akses sistem.'
                                            : 'Kelola hak akses dan izin operasional staff pada bidang Anda.'}
                                    </p>
                                </div>
                            </Link>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}