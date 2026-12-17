import { usePage } from '@inertiajs/react';

export interface ModuleItem {
    id: number;
    name: string;
    slug: string;
    description?: string;
    icon?: string;
    permission_prefix: string;
    is_active?: boolean;
    sort_order?: number;
}

interface SharedAuthProps {
    auth?: {
        user?: {
            id: number;
            name: string;
            email: string;
            roles?: string[];
            permissions?: string[];
        };
        roles?: string[];
        permissions?: string[];
        modules?: ModuleItem[];
    };
    [key: string]: unknown;
}

export function usePermission() {
    const { auth } = usePage<SharedAuthProps>().props;

    const user = auth?.user;
    const roles: string[] = auth?.roles ?? user?.roles ?? [];
    const permissions: string[] = auth?.permissions ?? user?.permissions ?? [];
    const modules: ModuleItem[] = auth?.modules ?? [];

    const isSuperAdmin = roles.includes('SuperAdmin');
    const isPimpinan = roles.includes('Pimpinan');
    const isSuperUser = roles.includes('SuperUser');
    const isPortalLauncherRole = isPimpinan || isSuperUser;

    const isSecondaryAdmin = roles.some(
        (role) => typeof role === 'string' && role.startsWith('Admin') && role !== 'SuperAdmin',
    );

    const hasRole = (role: string | string[]): boolean => {
        if (Array.isArray(role)) {
            return role.some((r) => roles.includes(r));
        }
        return roles.includes(role);
    };

    const can = (permission: string): boolean => {
        if (isSuperAdmin) {
            return true;
        }
        return permissions.includes(permission);
    };

    const canAny = (permissionList: string[]): boolean => {
        if (isSuperAdmin) {
            return true;
        }
        return permissionList.some((perm) => permissions.includes(perm));
    };

    return {
        user,
        roles,
        permissions,
        modules,
        isSuperAdmin,
        isPimpinan,
        isSuperUser,
        isPortalLauncherRole,
        isSecondaryAdmin,
        hasRole,
        can,
        canAny,
    };
}