import { Head, useForm } from '@inertiajs/react';
import { Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';

interface LoginProps {
    status?: string;
}

export default function Login({ status }: LoginProps) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const hasFeedback = Boolean(status) || Object.keys(errors).length > 0;
    const [isLoginOpen, setIsLoginOpen] = useState<boolean>(hasFeedback);
    const [showPassword, setShowPassword] = useState<boolean>(false);

    useEffect(() => {
        if (hasFeedback) {
            setIsLoginOpen(true);
        }
    }, [hasFeedback]);

    const toggleLoginPanel = () => {
        setIsLoginOpen((prev) => !prev);
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post('/login', {
            onFinish: () => reset('password'),
        });
    };

    return (
        <div className="fixed inset-0 flex items-center justify-center overflow-y-auto bg-black px-6 py-10 text-white">
            <Head title="Rumah Digital - Portal Masuk" />

            {/* Efek cahaya biru halus di tengah layar */}
            <div className="pointer-events-none absolute top-1/2 left-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/10 blur-[130px]" />

            {/* Kontainer Utama Logo & Form */}
            <div
                className={`relative z-10 flex w-full max-w-5xl flex-col items-center justify-center transition-all duration-700 ease-in-out md:flex-row ${
                    isLoginOpen ? 'gap-8 md:gap-14' : 'gap-0'
                }`}
            >
                {/* Sisi Kiri / Tengah: Logo Rumah Digital (Bisa diklik untuk buka/tutup form) */}
                <div
                    onClick={toggleLoginPanel}
                    role="button"
                    tabIndex={0}
                    title={isLoginOpen ? 'Klik untuk menyembunyikan form login' : 'Klik untuk masuk ke portal'}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggleLoginPanel();
                        }
                    }}
                    className={`flex shrink-0 cursor-pointer flex-col items-center transition-all duration-700 ease-in-out select-none ${
                        isLoginOpen
                            ? 'w-60 hover:scale-[1.03] md:w-72'
                            : 'w-72 hover:scale-105 md:w-[440px]'
                    }`}
                >
                    <div className="w-full rounded-2xl bg-white p-6 shadow-2xl shadow-blue-500/20 transition-all duration-700 ease-in-out">
                        <img
                            src="/images/logo-rumah-digital.png"
                            alt="Logo Rumah Digital"
                            className="h-auto w-full object-contain"
                        />
                    </div>

                    <div
                        className={`overflow-hidden transition-all duration-500 ease-in-out ${
                            isLoginOpen ? 'mt-0 max-h-0 opacity-0' : 'mt-5 max-h-16 opacity-100'
                        }`}
                    >
                        <span className="inline-block animate-pulse rounded-full border border-blue-500/30 bg-zinc-900/90 px-5 py-2 text-xs font-medium tracking-wide text-blue-400">
                            Klik logo untuk masuk ke portal
                        </span>
                    </div>
                </div>

                {/* Sisi Kanan: Form Login (Transisi melebar & muncul/hilang halus) */}
                <div
                    className={`overflow-hidden transition-all duration-700 ease-in-out ${
                        isLoginOpen
                            ? 'max-h-[600px] w-full max-w-md translate-x-0 opacity-100'
                            : 'pointer-events-none max-h-0 max-w-0 translate-x-6 opacity-0'
                    }`}
                >
                    <div className="w-full rounded-2xl border border-zinc-800 bg-zinc-950/95 p-8 shadow-2xl shadow-blue-950/30">
                        <div className="mb-6">
                            <h2 className="text-2xl font-bold tracking-tight text-white">
                                Masuk ke Portal
                            </h2>
                            <p className="mt-1 text-xs text-zinc-400">
                                Silakan login menggunakan akun yang terdaftar.
                            </p>
                        </div>

                        {status && (
                            <div className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-medium text-emerald-400">
                                {status}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label
                                    htmlFor="email"
                                    className="mb-1.5 block text-xs font-semibold text-zinc-300"
                                >
                                    Alamat Email
                                </label>
                                <div className="relative">
                                    <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                                    <input
                                        id="email"
                                        type="email"
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                        placeholder="nama@rumahdigital.test"
                                        required
                                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-2.5 pr-3 pl-9 text-sm text-white placeholder-zinc-500 transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                                    />
                                </div>
                                {errors.email && (
                                    <p className="mt-1 text-xs text-red-400">{errors.email}</p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="password"
                                    className="mb-1.5 block text-xs font-semibold text-zinc-300"
                                >
                                    Kata Sandi
                                </label>
                                <div className="relative">
                                    <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                                    <input
                                        id="password"
                                        type={showPassword ? 'text' : 'password'}
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        placeholder="••••••••"
                                        required
                                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-2.5 pr-10 pl-9 text-sm text-white placeholder-zinc-500 transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                                        tabIndex={-1}
                                    >
                                        {showPassword ? (
                                            <EyeOff className="h-4 w-4" />
                                        ) : (
                                            <Eye className="h-4 w-4" />
                                        )}
                                    </button>
                                </div>
                                {errors.password && (
                                    <p className="mt-1 text-xs text-red-400">{errors.password}</p>
                                )}
                            </div>

                            <div className="flex items-center">
                                <input
                                    id="remember"
                                    type="checkbox"
                                    checked={data.remember}
                                    onChange={(e) => setData('remember', e.target.checked)}
                                    className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-blue-600 focus:ring-blue-500"
                                />
                                <label
                                    htmlFor="remember"
                                    className="ml-2 text-xs text-zinc-400 select-none"
                                >
                                    Ingat sesi saya
                                </label>
                            </div>

                            <button
                                type="submit"
                                disabled={processing}
                                className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#002b6b] to-[#0077e6] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition-all hover:from-[#00398f] hover:to-[#0088ff] focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-black focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {processing && <Loader2 className="h-4 w-4 animate-spin" />}
                                Login
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}