import { router, usePage } from '@inertiajs/react';
import { BellRing, ExternalLink, Volume2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface GlobalLetterNotificationItem {
    id: number;
    stage: 'pimpinan' | 'kabid' | 'surat_keluar_ttd' | 'surat_keluar_siap_nomor';
    sender_name: string;
    incoming_letter_id?: number | null;
    outgoing_letter_id?: number | null;
    letter_code?: string | null;
    letter_number?: string;
    subject?: string;
    letter_date?: string;
    recipient_address?: string;
    signer_title?: string;
}

function playGlobalLetterAlertSound(): void {
    if (typeof window === 'undefined') return;
    try {
        const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;

        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
        }

        const notes = [880, 1174.66, 1318.51];
        notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.16);

            gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.16);
            gain.gain.exponentialRampToValueAtTime(0.32, ctx.currentTime + idx * 0.16 + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.16 + 0.45);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(ctx.currentTime + idx * 0.16);
            osc.stop(ctx.currentTime + idx * 0.16 + 0.48);
        });
    } catch {
        // Abaikan jika browser membatasi autoplay audio sebelum interaksi pertama
    }
}

export function GlobalLetterNotification() {
    const { props } = usePage<{
        auth?: { user?: { id: number } | null };
        pendingNotifications?: GlobalLetterNotificationItem[];
    }>();

    const userId = props.auth?.user?.id ?? null;
    const initialNotifications = props.pendingNotifications ?? [];

    const [queue, setQueue] = useState<GlobalLetterNotificationItem[]>(initialNotifications);
    const [acking, setAcking] = useState(false);
    const lastPlayedIdRef = useRef<number | null>(null);

    useEffect(() => {
        if (!userId) {
            setQueue([]);
            return;
        }
        if (Array.isArray(props.pendingNotifications)) {
            setQueue(props.pendingNotifications);
        }
    }, [userId, props.pendingNotifications]);

    const pollNotifications = useCallback(async () => {
        if (!userId) return;
        try {
            const res = await fetch('/sekretariat/notifications/poll', {
                headers: {
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
                cache: 'no-store',
            });
            if (!res.ok) return;
            const data = (await res.json()) as {
                notifications?: GlobalLetterNotificationItem[];
            };
            if (Array.isArray(data.notifications)) {
                setQueue(data.notifications);
            }
        } catch {
            // Abaikan error jaringan sementara
        }
    }, [userId]);

    useEffect(() => {
        if (!userId) return;

        pollNotifications();
        const interval = window.setInterval(pollNotifications, 4000);

        const onVisibilityOrFocus = () => {
            if (document.visibilityState === 'visible') {
                pollNotifications();
            }
        };

        window.addEventListener('focus', onVisibilityOrFocus);
        document.addEventListener('visibilitychange', onVisibilityOrFocus);

        return () => {
            window.clearInterval(interval);
            window.removeEventListener('focus', onVisibilityOrFocus);
            document.removeEventListener('visibilitychange', onVisibilityOrFocus);
        };
    }, [userId, pollNotifications]);

    useEffect(() => {
        if (!userId) return;
        const removeListener = router.on('finish', () => {
            pollNotifications();
        });
        return () => {
            removeListener();
        };
    }, [userId, pollNotifications]);

    const currentAlert = queue[0] ?? null;

    useEffect(() => {
        if (currentAlert && lastPlayedIdRef.current !== currentAlert.id) {
            lastPlayedIdRef.current = currentAlert.id;
            playGlobalLetterAlertSound();
        }
    }, [currentAlert]);

    useEffect(() => {
        if (!currentAlert) return;
        const unlockAudio = () => {
            playGlobalLetterAlertSound();
        };
        window.addEventListener('pointerdown', unlockAudio, { once: true });
        return () => window.removeEventListener('pointerdown', unlockAudio);
    }, [currentAlert]);

    const isOutgoingTtd = currentAlert?.stage === 'surat_keluar_ttd';
    const isOutgoingSiapNomor = currentAlert?.stage === 'surat_keluar_siap_nomor';
    const isOutgoingAlert = isOutgoingTtd || isOutgoingSiapNomor;

    const acknowledgeCurrent = async (redirectToTab = false) => {
        if (!currentAlert || acking) return;
        setAcking(true);

        const targetId = currentAlert.id;
        const targetUrl = isOutgoingAlert
            ? '/sekretariat?tab=surat-keluar'
            : '/sekretariat?tab=surat-masuk';
        const csrfToken =
            document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') ?? '';

        try {
            await fetch(`/sekretariat/notifications/${targetId}/ack`, {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
            });
        } catch {
            // Tetap hapus dari antrean lokal
        } finally {
            setQueue((prev) => prev.filter((item) => item.id !== targetId));
            setAcking(false);

            if (redirectToTab) {
                router.visit(targetUrl);
            }
        }
    };

    if (!userId || !currentAlert) {
        return null;
    }

    const badgeLabel = isOutgoingTtd
        ? 'Tanda Tangan Surat Keluar'
        : isOutgoingSiapNomor
          ? 'Penomoran Surat Keluar'
          : currentAlert.stage === 'kabid'
            ? 'Disposisi Surat Masuk'
            : 'Notifikasi Surat Masuk';

    const mainHeadline = isOutgoingTtd
        ? 'Ada Surat Keluar Baru Yang Perlu Ditandatangani'
        : isOutgoingSiapNomor
          ? `Surat Keluar Telah Ditandatangani oleh ${currentAlert.sender_name} & Siap Diberi Nomor`
          : `Ada Surat Baru Dari '${currentAlert.sender_name}'. Klik Ok Untuk Menghilangkan Pesan ini`;

    // Skema warna dinamis: #99ff33 untuk Surat Keluar yang perlu TTD, #9900ff untuk Surat Masuk & lainnya
    const theme = isOutgoingTtd
        ? {
              cardBorder: 'border-[#99ff33]',
              iconBox: 'bg-[#99ff33] text-zinc-950',
              badge: 'bg-[#99ff33]/15 text-[#4e8f00] dark:text-[#99ff33]',
              volumeIcon: 'text-[#66b800] dark:text-[#99ff33]',
              contentBox: 'border-[#99ff33]/40 bg-[#99ff33]/10',
              divider: 'border-[#99ff33]/25',
              letterCode: 'text-[#4e8f00] dark:text-[#99ff33]',
              secondaryBtn:
                  'border-[#99ff33]/50 text-[#4e8f00] hover:bg-[#99ff33]/15 dark:text-[#99ff33]',
              primaryBtn: 'bg-[#99ff33] text-zinc-950 hover:bg-[#82e61c]',
          }
        : {
              cardBorder: 'border-[#9900ff]',
              iconBox: 'bg-[#9900ff] text-white',
              badge: 'bg-[#9900ff]/15 text-[#7d00d1] dark:text-purple-300',
              volumeIcon: 'text-[#9900ff]',
              contentBox: 'border-[#9900ff]/35 bg-[#9900ff]/10',
              divider: 'border-[#9900ff]/20',
              letterCode: 'text-[#7d00d1] dark:text-purple-300',
              secondaryBtn:
                  'border-[#9900ff]/40 text-[#7d00d1] hover:bg-[#9900ff]/10 dark:text-purple-300',
              primaryBtn: 'bg-[#9900ff] text-white hover:bg-[#7d00d1]',
          };

    return (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
            <div
                className={`w-full max-w-lg rounded-2xl border-2 bg-card p-6 shadow-2xl ${theme.cardBorder}`}
            >
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div
                            className={`flex h-12 w-12 shrink-0 animate-bounce items-center justify-center rounded-2xl shadow-md ${theme.iconBox}`}
                        >
                            <BellRing className="h-6 w-6" />
                        </div>
                        <div>
                            <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${theme.badge}`}
                            >
                                {badgeLabel}
                            </span>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                Antrean Pesan: <strong>1</strong> dari{' '}
                                <strong>{queue.length}</strong> surat belum dibaca
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={playGlobalLetterAlertSound}
                        title="Bunyikan ulang suara notifikasi"
                        className="rounded-lg border p-2 text-muted-foreground hover:bg-muted"
                    >
                        <Volume2 className={`h-4 w-4 ${theme.volumeIcon}`} />
                    </button>
                </div>

                <div className={`mt-5 rounded-xl border p-4 ${theme.contentBox}`}>
                    <p className="text-base font-bold leading-snug text-foreground">
                        {mainHeadline}
                    </p>

                    {currentAlert.subject && (
                        <div
                            className={`mt-3 space-y-1 border-t pt-2.5 text-xs text-muted-foreground ${theme.divider}`}
                        >
                            {currentAlert.letter_code && (
                                <div>
                                    <span className="font-semibold text-foreground">ID Surat:</span>{' '}
                                    <span className={`font-mono font-bold ${theme.letterCode}`}>
                                        {currentAlert.letter_code}
                                    </span>
                                </div>
                            )}
                            {isOutgoingAlert ? (
                                <>
                                    {currentAlert.signer_title && (
                                        <div>
                                            <span className="font-semibold text-foreground">
                                                Penandatangan:
                                            </span>{' '}
                                            {currentAlert.signer_title}
                                        </div>
                                    )}
                                    {currentAlert.recipient_address && (
                                        <div>
                                            <span className="font-semibold text-foreground">
                                                Tujuan Surat:
                                            </span>{' '}
                                            {currentAlert.recipient_address}
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div>
                                    <span className="font-semibold text-foreground">
                                        Nomor Surat:
                                    </span>{' '}
                                    {currentAlert.letter_number}
                                </div>
                            )}
                            <div>
                                <span className="font-semibold text-foreground">Perihal:</span>{' '}
                                {currentAlert.subject}
                            </div>
                        </div>
                    )}
                </div>

                <div className="mt-6 flex flex-col-reverse items-center justify-end gap-2.5 sm:flex-row">
                    <button
                        type="button"
                        disabled={acking}
                        onClick={() => acknowledgeCurrent(true)}
                        className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors disabled:opacity-50 sm:w-auto ${theme.secondaryBtn}`}
                    >
                        <ExternalLink className="h-4 w-4" />
                        {isOutgoingAlert ? 'OK & Buka Surat Keluar' : 'OK & Buka Surat Masuk'}
                    </button>

                    <button
                        type="button"
                        disabled={acking}
                        onClick={() => acknowledgeCurrent(false)}
                        className={`w-full rounded-xl px-6 py-3 text-sm font-bold shadow-md transition-colors disabled:opacity-50 sm:w-auto ${theme.primaryBtn}`}
                    >
                        {acking ? 'Memproses...' : 'OK'}
                    </button>
                </div>
            </div>
        </div>
    );
}