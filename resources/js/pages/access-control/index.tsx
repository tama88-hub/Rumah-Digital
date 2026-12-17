import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Check,
    CheckCircle2,
    Copy,
    KeyRound,
    Save,
    Search,
    UserPlus,
    X,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useMemo, useState } from 'react';
import type { ModuleItem } from '@/hooks/use-permission';

interface ManagedUser {
    id: number;
    name: string;
    email: string;
    roles: string[];
    direct_permissions: string[];
    effective_permissions: string[];
}

interface ResetPasswordResult {
    user_id: number;
    name: string;
    email: string;
    password: string;
}

interface Props {
    users: ManagedUser[];
    modules: ModuleItem[];
    availableRoles: string[];
    canManageRoles: boolean;
    resetPasswordResult?: ResetPasswordResult | null;
}

const ACTIONS = [
    { key: 'access', label: 'Akses Modul' },
    { key: 'view', label: 'Lihat' },
    { key: 'create', label: 'Tambah' },
    { key: 'edit', label: 'Ubah' },
    { key: 'delete', label: 'Hapus' },
];

export default function AccessControlIndex({
    users,
    modules,
    availableRoles,
    canManageRoles,
    resetPasswordResult,
}: Props) {
    const { props } = usePage<{
        flash?: { success?: string; error?: string };
        errors?: Record<string, string>;
    }>();

    // State per baris user: role & daftar checkbox izin
    const [rowRoles, setRowRoles] = useState<Record<number, string>>({});
    const [rowPerms, setRowPerms] = useState<Record<number, string[]>>({});
    const [savingUserId, setSavingUserId] = useState<number | null>(null);
    const [resettingUserId, setResettingUserId] = useState<number | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [copied, setCopied] = useState(false);
    const [dismissedResetBanner, setDismissedResetBanner] = useState(false);

    // Sinkronkan state lokal setiap kali props `users` diperbarui dari backend
    useEffect(() => {
        const nextRoles: Record<number, string> = {};
        const nextPerms: Record<number, string[]> = {};

        for (const u of users) {
            nextRoles[u.id] = u.roles[0] ?? 'User';
            nextPerms[u.id] = [...u.direct_permissions];
        }

        setRowRoles(nextRoles);
        setRowPerms(nextPerms);
    }, [users]);

    const newUserForm = useForm({
        name: '',
        email: '',
        password: '',
        role: 'User',
    });

    const filteredUsers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return users;

        return users.filter(
            (u) =>
                u.name.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q) ||
                (rowRoles[u.id] ?? u.roles[0] ?? '').toLowerCase().includes(q),
        );
    }, [users, searchQuery, rowRoles]);

    const toggleRowPermission = (userId: number, permName: string) => {
        setRowPerms((prev) => {
            const current = prev[userId] ?? [];
            const exists = current.includes(permName);
            const updated = exists
                ? current.filter((p) => p !== permName)
                : [...current, permName];

            return {
                ...prev,
                [userId]: updated,
            };
        });
    };

    const toggleAllModulePermissions = (
        userId: number,
        prefix: string,
        shouldSelectAll: boolean,
    ) => {
        const modulePermKeys = ACTIONS.map((act) => `${prefix}.${act.key}`);

        setRowPerms((prev) => {
            const current = prev[userId] ?? [];
            const withoutModule = current.filter((p) => !modulePermKeys.includes(p));
            const updated = shouldSelectAll
                ? [...withoutModule, ...modulePermKeys]
                : withoutModule;

            return {
                ...prev,
                [userId]: updated,
            };
        });
    };

    const isRowDirty = (u: ManagedUser): boolean => {
        const currentRole = rowRoles[u.id] ?? (u.roles[0] ?? 'User');
        const originalRole = u.roles[0] ?? 'User';
        if (canManageRoles && currentRole !== originalRole) {
            return true;
        }

        const currentPerms = [...(rowPerms[u.id] ?? [])].sort();
        const originalPerms = [...u.direct_permissions].sort();

        if (currentPerms.length !== originalPerms.length) {
            return true;
        }

        return currentPerms.some((val, idx) => val !== originalPerms[idx]);
    };

    const handleSaveRow = (u: ManagedUser) => {
        setSavingUserId(u.id);
        router.put(
            `/access-control/users/${u.id}`,
            {
                role: canManageRoles ? rowRoles[u.id] : undefined,
                permissions: rowPerms[u.id] ?? [],
            },
            {
                preserveScroll: true,
                onFinish: () => setSavingUserId(null),
            },
        );
    };

    const handleResetPassword = (u: ManagedUser) => {
        if (
            !window.confirm(
                `Reset password untuk "${u.name}" (${u.email}) menjadi password acak 8 karakter baru?`,
            )
        ) {
            return;
        }

        setResettingUserId(u.id);
        setCopied(false);
        setDismissedResetBanner(false);
        router.post(
            `/access-control/users/${u.id}/reset-password`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setResettingUserId(null),
            },
        );
    };

    const handleCopyPassword = async (pwd: string) => {
        try {
            await navigator.clipboard.writeText(pwd);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        } catch {
            // Fallback jika clipboard API diblokir
        }
    };

    const handleCreateUser = (e: FormEvent) => {
        e.preventDefault();
        newUserForm.post('/access-control/users', {
            preserveScroll: true,
            onSuccess: () => newUserForm.reset(),
        });
    };

    return (
        <>
            <Head title="Kontrol Akses Pengguna" />

            <div className="flex flex-col gap-6 p-6">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">
                        Manajemen Hak Akses Pengguna
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {canManageRoles
                            ? 'Kelola akun pengguna, role, reset password, dan izin akses tiap modul langsung dalam tabel.'
                            : 'Atur izin akses, reset password, dan operasional staff pada bidang yang Anda kelola.'}
                    </p>
                </div>

                {/* Flash Notification Berhasil */}
                {props.flash?.success && (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-200">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                        <span>{props.flash.success}</span>
                    </div>
                )}

                {/* Flash / Validation Error */}
                {(props.flash?.error || Object.keys(props.errors ?? {}).length > 0) && (
                    <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm font-medium text-red-600 dark:text-red-300">
                        {props.flash?.error ??
                            Object.values(props.errors ?? {}).join(' • ')}
                    </div>
                )}

                {/* Banner Hasil Reset Password Baru */}
                {resetPasswordResult && !dismissedResetBanner && (
                    <div className="flex flex-col justify-between gap-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 sm:flex-row sm:items-center">
                        <div className="space-y-1">
                            <p className="text-sm font-semibold text-amber-800 dark:text-amber-200">
                                Password baru untuk {resetPasswordResult.name} ({resetPasswordResult.email}) berhasil dibuat:
                            </p>
                            <div className="flex items-center gap-2.5">
                                <code className="rounded-md border border-amber-500/40 bg-background px-3 py-1 font-mono text-base font-bold tracking-wider text-amber-700 select-all dark:text-amber-300">
                                    {resetPasswordResult.password}
                                </code>
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleCopyPassword(resetPasswordResult.password)
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted"
                                >
                                    {copied ? (
                                        <>
                                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                                            Tersalin
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="h-3.5 w-3.5" />
                                            Salin Password
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setDismissedResetBanner(true)}
                            className="self-end rounded-lg p-1.5 text-muted-foreground hover:bg-muted sm:self-center"
                            title="Tutup"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                )}

                {/* Form Tambah User Baru (Khusus SuperAdmin) */}
                {canManageRoles && (
                    <form
                        onSubmit={handleCreateUser}
                        className="grid gap-3 rounded-xl border bg-card p-5 shadow-sm md:grid-cols-5"
                    >
                        <input
                            type="text"
                            placeholder="Nama Lengkap"
                            value={newUserForm.data.name}
                            onChange={(e) => newUserForm.setData('name', e.target.value)}
                            required
                            className="rounded-lg border bg-background px-3 py-2 text-sm"
                        />
                        <input
                            type="email"
                            placeholder="Email"
                            value={newUserForm.data.email}
                            onChange={(e) => newUserForm.setData('email', e.target.value)}
                            required
                            className="rounded-lg border bg-background px-3 py-2 text-sm"
                        />
                        <input
                            type="password"
                            placeholder="Password (min. 8 karakter)"
                            value={newUserForm.data.password}
                            onChange={(e) => newUserForm.setData('password', e.target.value)}
                            required
                            className="rounded-lg border bg-background px-3 py-2 text-sm"
                        />
                        <select
                            value={newUserForm.data.role}
                            onChange={(e) => newUserForm.setData('role', e.target.value)}
                            className="rounded-lg border bg-background px-3 py-2 text-sm"
                        >
                            {availableRoles.map((r) => (
                                <option key={r} value={r}>
                                    Role: {r}
                                </option>
                            ))}
                        </select>
                        <button
                            type="submit"
                            disabled={newUserForm.processing}
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                        >
                            <UserPlus className="h-4 w-4" />
                            Tambah Akun
                        </button>
                    </form>
                )}

                {/* Tabel Matriks Semua Pengguna & Hak Akses per Modul */}
                <div className="rounded-xl border bg-card p-5 shadow-sm">
                    <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                            <h2 className="text-base font-bold">
                                Daftar Pengguna & Matriks Izin ({filteredUsers.length})
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                Centang izin tiap modul lalu klik tombol <strong>Simpan</strong> pada baris pengguna yang diubah.
                            </p>
                        </div>

                        <div className="relative w-full sm:w-72">
                            <Search className="absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
                            <input
                                type="text"
                                placeholder="Cari nama, email, atau role..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full rounded-lg border bg-background py-1.5 pr-3 pl-9 text-sm focus:border-primary focus:outline-none"
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto rounded-lg border">
                        <table className="w-full text-left text-xs">
                            <thead className="border-b bg-muted/70 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                <tr>
                                    <th className="px-3 py-3 text-center">No</th>
                                    <th className="min-w-[190px] px-3 py-3">Pengguna</th>
                                    <th className="min-w-[165px] px-3 py-3">Role Utama</th>
                                    {modules.map((mod) => (
                                        <th
                                            key={mod.id}
                                            className="min-w-[230px] border-l px-3 py-3"
                                        >
                                            <span className="font-bold text-foreground">
                                                {mod.name}
                                            </span>
                                            <span className="mt-0.5 block font-normal lowercase text-muted-foreground">
                                                ({mod.permission_prefix}.*)
                                            </span>
                                        </th>
                                    ))}
                                    <th className="min-w-[175px] border-l px-3 py-3 text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {filteredUsers.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={4 + modules.length}
                                            className="px-4 py-10 text-center text-sm text-muted-foreground"
                                        >
                                            Tidak ada pengguna yang sesuai pencarian.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredUsers.map((u, idx) => {
                                        const activeRole = rowRoles[u.id] ?? (u.roles[0] ?? 'User');
                                        const currentPerms = rowPerms[u.id] ?? [];
                                        const dirty = isRowDirty(u);
                                        const isSaving = savingUserId === u.id;
                                        const isResetting = resettingUserId === u.id;
                                        const isUserSuperAdmin = activeRole === 'SuperAdmin';

                                        return (
                                            <tr
                                                key={u.id}
                                                className={`align-top transition-colors ${
                                                    dirty
                                                        ? 'bg-primary/5'
                                                        : 'hover:bg-muted/30'
                                                }`}
                                            >
                                                <td className="px-3 py-3.5 text-center text-muted-foreground">
                                                    {idx + 1}
                                                </td>

                                                {/* Kolom Nama & Email */}
                                                <td className="px-3 py-3.5">
                                                    <div className="font-semibold text-foreground">
                                                        {u.name}
                                                    </div>
                                                    <div className="mt-0.5 text-[11px] text-muted-foreground">
                                                        {u.email}
                                                    </div>
                                                    {dirty && (
                                                        <span className="mt-1.5 inline-block rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-300">
                                                            Belum disimpan
                                                        </span>
                                                    )}
                                                </td>

                                                {/* Kolom Role */}
                                                <td className="px-3 py-3.5">
                                                    {canManageRoles ? (
                                                        <select
                                                            value={activeRole}
                                                            onChange={(e) =>
                                                                setRowRoles((prev) => ({
                                                                    ...prev,
                                                                    [u.id]: e.target.value,
                                                                }))
                                                            }
                                                            className="w-full rounded-lg border bg-background px-2.5 py-1.5 text-xs font-medium focus:border-primary focus:outline-none"
                                                        >
                                                            {availableRoles.map((r) => (
                                                                <option key={r} value={r}>
                                                                    {r}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    ) : (
                                                        <span className="inline-flex rounded-full bg-primary/15 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                                                            {activeRole}
                                                        </span>
                                                    )}

                                                    {activeRole === 'Pimpinan' && (
                                                        <p className="mt-1 text-[10px] leading-tight text-muted-foreground">
                                                            Setara Admin pada modul yang dicentang &ldquo;Akses Modul&rdquo;.
                                                        </p>
                                                    )}
                                                    {activeRole === 'SuperUser' && (
                                                        <p className="mt-1 text-[10px] leading-tight text-muted-foreground">
                                                            Akses lintas modul dengan level user biasa.
                                                        </p>
                                                    )}
                                                </td>

                                                {/* Kolom Izin per Modul */}
                                                {modules.map((mod) => {
                                                    const prefix = mod.permission_prefix;
                                                    const moduleKeys = ACTIONS.map(
                                                        (a) => `${prefix}.${a.key}`,
                                                    );
                                                    const isRoleInheritedAdmin =
                                                        isUserSuperAdmin ||
                                                        (activeRole === 'AdminBarang' &&
                                                            prefix === 'barang') ||
                                                        (activeRole === 'AdminSekretariat' &&
                                                            prefix === 'sekretariat') ||
                                                        (activeRole === 'AdminKeuangan' &&
                                                            prefix === 'keuangan');

                                                    const allChecked = moduleKeys.every((k) =>
                                                        currentPerms.includes(k),
                                                    );

                                                    return (
                                                        <td
                                                            key={mod.id}
                                                            className="border-l px-3 py-3.5"
                                                        >
                                                            {isRoleInheritedAdmin ? (
                                                                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                                                                    Otomatis Penuh ({activeRole})
                                                                </div>
                                                            ) : (
                                                                <div className="space-y-1.5">
                                                                    <div className="flex items-center justify-between border-b pb-1">
                                                                        <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                                                                            Izin Aksi
                                                                        </span>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                toggleAllModulePermissions(
                                                                                    u.id,
                                                                                    prefix,
                                                                                    !allChecked,
                                                                                )
                                                                            }
                                                                            className="text-[10px] font-semibold text-primary hover:underline"
                                                                        >
                                                                            {allChecked
                                                                                ? 'Kosongkan'
                                                                                : 'Pilih Semua'}
                                                                        </button>
                                                                    </div>

                                                                    <div className="grid grid-cols-2 gap-1">
                                                                        {ACTIONS.map((act) => {
                                                                            const permKey = `${prefix}.${act.key}`;
                                                                            const checked =
                                                                                currentPerms.includes(
                                                                                    permKey,
                                                                                );

                                                                            return (
                                                                                <label
                                                                                    key={permKey}
                                                                                    className={`flex cursor-pointer items-center gap-1.5 rounded px-1.5 py-1 text-[11px] transition-colors ${
                                                                                        checked
                                                                                            ? 'bg-primary/10 font-medium text-foreground'
                                                                                            : 'text-muted-foreground hover:bg-muted/60'
                                                                                    }`}
                                                                                >
                                                                                    <input
                                                                                        type="checkbox"
                                                                                        checked={
                                                                                            checked
                                                                                        }
                                                                                        onChange={() =>
                                                                                            toggleRowPermission(
                                                                                                u.id,
                                                                                                permKey,
                                                                                            )
                                                                                        }
                                                                                        className="h-3.5 w-3.5 rounded text-primary"
                                                                                    />
                                                                                    <span>
                                                                                        {act.label}
                                                                                    </span>
                                                                                </label>
                                                                            );
                                                                        })}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </td>
                                                    );
                                                })}

                                                {/* Kolom Aksi (Simpan & Reset Password) */}
                                                <td className="border-l px-3 py-3.5 text-right">
                                                    <div className="flex flex-col items-end gap-1.5">
                                                        <button
                                                            type="button"
                                                            disabled={isSaving}
                                                            onClick={() => handleSaveRow(u)}
                                                            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                                                                dirty
                                                                    ? 'bg-primary text-primary-foreground shadow-xs hover:bg-primary/90'
                                                                    : 'border bg-background text-foreground hover:bg-muted'
                                                            }`}
                                                        >
                                                            <Save className="h-3.5 w-3.5" />
                                                            {isSaving ? 'Menyimpan...' : 'Simpan'}
                                                        </button>

                                                        <button
                                                            type="button"
                                                            disabled={isResetting}
                                                            onClick={() => handleResetPassword(u)}
                                                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-[11px] font-medium text-amber-700 hover:bg-amber-500/20 disabled:opacity-50 dark:text-amber-300"
                                                        >
                                                            <KeyRound className="h-3 w-3" />
                                                            {isResetting
                                                                ? 'Mereset...'
                                                                : 'Reset Password'}
                                                        </button>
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
            </div>
        </>
    );
}