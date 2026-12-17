import { usePage } from '@inertiajs/react';

import AppLogoIcon from '@/components/app-logo-icon';

export default function AppLogo() {
    const { name } = usePage().props;

    return (
        <div className="flex w-full items-center gap-2">
            <div className="flex w-full items-center justify-center rounded-lg bg-white px-2.5 py-1.5 shadow-sm">
                <img
                    src="/images/logo-rumah-digital.png"
                    alt="Rumah Digital"
                    className="h-7 w-auto object-contain"
                />
            </div>
        </div>
    );
}
