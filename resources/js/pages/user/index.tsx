import { Head } from '@inertiajs/react';
import { Search, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import AppLayout from '@/layouts/app-layout';

interface UserRow {
    id: number;
    name: string;
    email: string;
    bidang: string;
}

interface Props {
    users: UserRow[];
}

export default function UsersIndex({ users }: Props) {
    const [search, setSearch] = useState('');

    const filteredUsers = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return users;
        return users.filter(
            (u) =>
                u.name.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q) ||
                u.bidang.toLowerCase().includes(q),
        );
    }, [users, search]);

    return (
        <AppLayout>
            <Head title="Daftar User" />

            <div className="flex flex-col gap-6 p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl border bg-card">
                            <Users className="h-5 w-5" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold tracking-tight">Daftar User</h1>
                            <p className="text-xs text-muted-foreground">
                                Daftar seluruh pengguna terdaftar beserta bidang tugasnya.
                            </p>
                        </div>
                    </div>

                    <div className="relative w-full sm:w-72">
                        <Search className="absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Cari nama, email, bidang..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full rounded-lg border bg-background py-1.5 pr-3 pl-9 text-sm focus:outline-none"
                        />
                    </div>
                </div>

                <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b bg-muted/50 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            <tr>
                                <th className="w-16 px-4 py-3.5 text-center">No</th>
                                <th className="px-4 py-3.5">Nama</th>
                                <th className="px-4 py-3.5">Email</th>
                                <th className="px-4 py-3.5">Bidang</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {filteredUsers.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={4}
                                        className="px-4 py-10 text-center text-muted-foreground"
                                    >
                                        Data user tidak ditemukan.
                                    </td>
                                </tr>
                            ) : (
                                filteredUsers.map((user, idx) => (
                                    <tr key={user.id} className="hover:bg-muted/40">
                                        <td className="px-4 py-3 text-center text-xs text-muted-foreground">
                                            {idx + 1}
                                        </td>
                                        <td className="px-4 py-3 font-medium">{user.name}</td>
                                        <td className="px-4 py-3 text-muted-foreground">
                                            {user.email}
                                        </td>
                                        <td className="px-4 py-3">{user.bidang}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </AppLayout>
    );
}