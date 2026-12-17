import { Head, useForm, usePage } from '@inertiajs/react';
import { Lock } from 'lucide-react';
import type { SyntheticEvent } from 'react';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePermission } from '@/hooks/use-permission';

interface ProfilePageProps {
    auth: {
        user: {
            name: string;
            email: string;
        };
    };
    [key: string]: unknown;
}

export default function Profile() {
    const { auth } = usePage<ProfilePageProps>().props;
    const { isSuperAdmin } = usePermission();

    const { data, setData, patch, errors, processing, recentlySuccessful } = useForm<{
        name: string;
        email: string;
    }>({
        name: auth.user.name ?? '',
        email: auth.user.email ?? '',
    });

    const submit = (e: SyntheticEvent) => {
        e.preventDefault();
        if (!isSuperAdmin) return;

        patch('/settings/profile', {
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title="Profile settings" />

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Informasi Profil"
                    description={
                        isSuperAdmin
                            ? 'Perbarui nama dan alamat email akun Anda'
                            : 'Data identitas akun dikelola terpusat oleh SuperAdmin'
                    }
                />

                {!isSuperAdmin && (
                    <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300">
                        <Lock className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>
                            Perubahan <strong>Nama</strong> dan <strong>Alamat Email</strong> hanya dapat dilakukan oleh <strong>SuperAdmin</strong>. Anda tetap dapat mengganti kata sandi pada menu <strong>Security</strong>.
                        </span>
                    </div>
                )}

                <form onSubmit={submit} className="space-y-6">
                    <div className="grid gap-2">
                        <Label htmlFor="name">Name</Label>

                        <Input
                            id="name"
                            className="mt-1 block w-full disabled:cursor-not-allowed disabled:opacity-75"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            required
                            disabled={!isSuperAdmin}
                            autoComplete="name"
                            placeholder="Full name"
                        />

                        <InputError className="mt-2" message={errors.name} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="email">Email address</Label>

                        <Input
                            id="email"
                            type="email"
                            className="mt-1 block w-full disabled:cursor-not-allowed disabled:opacity-75"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            required
                            disabled={!isSuperAdmin}
                            autoComplete="username"
                            placeholder="Email address"
                        />

                        <InputError className="mt-2" message={errors.email} />
                    </div>

                    {isSuperAdmin && (
                        <div className="flex items-center gap-4">
                            <Button disabled={processing}>Save</Button>

                            {recentlySuccessful && (
                                <p className="text-sm text-emerald-600 dark:text-emerald-400">
                                    Perubahan berhasil disimpan.
                                </p>
                            )}
                        </div>
                    )}
                </form>
            </div>
        </>
    );
}