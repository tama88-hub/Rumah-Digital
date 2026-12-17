import { Link, usePage } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import {
    AlertCircle,
    Archive,
    ArrowLeft,
    ArrowLeftRight,
    Boxes,
    Building2,
    CalendarDays,
    ChevronDown,
    ClipboardCheck,
    FileCheck2,
    FolderKanban,
    IdCard,
    Inbox,
    LayoutGrid,
    Mail,
    Package,
    Send,
    Tags,
    UserCheck,
    Users,
    Wallet,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import AppLogo from '@/components/app-logo';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
} from '@/components/ui/sidebar';
import { usePermission } from '@/hooks/use-permission';
import { dashboard } from '@/routes';

const moduleIconMap: Record<string, LucideIcon> = {
    barang: Package,
    keuangan: Wallet,
    sekretariat: Building2,
};

export function AppSidebar() {
    const { url } = usePage();
    const {
        modules,
        isSuperAdmin,
        isSecondaryAdmin,
        isPimpinan,
        isPortalLauncherRole,
        hasRole,
    } = usePermission();

    const canManageAdmin = isSuperAdmin || isSecondaryAdmin;

    const canManageBarangWorkspaceAdmin =
        canManageAdmin || (isPimpinan && modules.some((m) => m.slug === 'barang'));

    const canManageOutgoingCategory =
        isSuperAdmin || hasRole(['AdminSurat', 'AdminSekretariat']);

    const isSingleBarangStaff =
        !canManageAdmin &&
        !isPortalLauncherRole &&
        modules.length === 1 &&
        modules[0]?.slug === 'barang';

    const isSingleSekretariatStaff =
        !canManageAdmin &&
        !isPortalLauncherRole &&
        modules.length === 1 &&
        modules[0]?.slug === 'sekretariat';

    const isSuratRoute =
        url.includes('tab=surat-masuk') ||
        url.includes('tab=disposisi-surat') ||
        url.includes('tab=surat-keluar') ||
        url.includes('tab=kategori-surat-keluar');

    const [suratOpen, setSuratOpen] = useState<boolean>(() => isSuratRoute);

    useEffect(() => {
        if (isSuratRoute) {
            setSuratOpen(true);
        }
    }, [isSuratRoute]);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (url.startsWith('/barang')) {
            window.sessionStorage.setItem('rumah_digital_workspace', 'barang');
        } else if (url.startsWith('/sekretariat')) {
            window.sessionStorage.setItem('rumah_digital_workspace', 'sekretariat');
        } else if (
            url === '/dashboard' ||
            url === '/portal' ||
            url.startsWith('/modules') ||
            url.startsWith('/access-control') ||
            url.startsWith('/users')
        ) {
            window.sessionStorage.removeItem('rumah_digital_workspace');
        }
    }, [url]);

    const savedWorkspace =
        typeof window !== 'undefined' && url.startsWith('/settings')
            ? window.sessionStorage.getItem('rumah_digital_workspace')
            : null;

    const isBarangWorkspace =
        url.startsWith('/barang') || isSingleBarangStaff || savedWorkspace === 'barang';

    const isSekretariatWorkspace =
        url.startsWith('/sekretariat') ||
        isSingleSekretariatStaff ||
        savedWorkspace === 'sekretariat';

    const barangMenus = [
        { title: 'Daftar & Stok Barang', href: '/barang', icon: LayoutGrid },
        { title: 'Informasi Stock', href: '/barang/stock', icon: Boxes },
        { title: 'Distribusi Barang (BAST)', href: '/barang?tab=distribusi', icon: UserCheck },
        { title: 'Barang Masuk / Keluar', href: '/barang?tab=transaksi', icon: ArrowLeftRight },
        { title: 'Stock Opname', href: '/barang?tab=opname', icon: ClipboardCheck },
        { title: 'Koreksi & Pembatalan', href: '/barang?tab=koreksi', icon: AlertCircle },
        ...(canManageBarangWorkspaceAdmin
            ? [{ title: 'Kategori Barang', href: '/barang?tab=kategori', icon: Tags }]
            : []),
    ];

    const sidebarThemeClass = isBarangWorkspace
        ? 'theme-barang'
        : isSekretariatWorkspace
          ? 'theme-sekretariat'
          : undefined;

    const portalHomeHref = isPortalLauncherRole ? '/portal' : dashboard();
    const showBackToPortalButton = canManageAdmin || isPortalLauncherRole;

    return (
        <Sidebar collapsible="icon" variant="inset" className={sidebarThemeClass}>
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        {isBarangWorkspace ? (
                            <SidebarMenuButton size="lg" asChild>
                                <Link href="/barang" className="flex items-center gap-3">
                                    <img
                                        src="/images/logo-manajemen-barang.png"
                                        alt="Logo Manajemen Barang"
                                        className="h-8 w-8 shrink-0 rounded-lg border border-lime-400/40 bg-black object-contain p-0.5"
                                    />
                                    <div className="grid flex-1 text-left text-sm leading-tight">
                                        <span className="truncate font-bold text-white">
                                            Manajemen Barang
                                        </span>
                                        <span className="truncate text-xs text-emerald-300/85">
                                            Inventaris & Aset
                                        </span>
                                    </div>
                                </Link>
                            </SidebarMenuButton>
                        ) : isSekretariatWorkspace ? (
                            <SidebarMenuButton size="lg" asChild>
                                <Link href="/sekretariat" className="flex items-center gap-3">
                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-purple-300/40 bg-[#9900ff] text-white">
                                        <Building2 className="h-4 w-4" />
                                    </div>
                                    <div className="grid flex-1 text-left text-sm leading-tight">
                                        <span className="truncate font-bold text-white">
                                            Kesekretariatan
                                        </span>
                                        <span className="truncate text-xs text-purple-200/85">
                                            Umum & Kepegawaian
                                        </span>
                                    </div>
                                </Link>
                            </SidebarMenuButton>
                        ) : (
                            <SidebarMenuButton size="lg" asChild>
                                <Link href={portalHomeHref} prefetch>
                                    <AppLogo />
                                </Link>
                            </SidebarMenuButton>
                        )}
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                {isBarangWorkspace ? (
                    <>
                        <SidebarGroup className="px-2 py-0">
                            <SidebarGroupLabel className="text-emerald-300/75">
                                Operasional Barang
                            </SidebarGroupLabel>
                            <SidebarMenu>
                                {barangMenus.map((item) => {
                                    const Icon = item.icon;
                                    const isActive =
                                        item.href === '/barang'
                                            ? url === '/barang'
                                            : url.startsWith(item.href);

                                    return (
                                        <SidebarMenuItem key={item.title}>
                                            <SidebarMenuButton
                                                asChild
                                                isActive={isActive}
                                                tooltip={{ children: item.title }}
                                            >
                                                <Link href={item.href}>
                                                    <Icon />
                                                    <span>{item.title}</span>
                                                </Link>
                                            </SidebarMenuButton>
                                        </SidebarMenuItem>
                                    );
                                })}
                            </SidebarMenu>
                        </SidebarGroup>

                        {showBackToPortalButton && (
                            <SidebarGroup className="mt-auto px-2 py-2">
                                <SidebarMenu>
                                    <SidebarMenuItem>
                                        <SidebarMenuButton
                                            asChild
                                            tooltip={{ children: 'Kembali ke Portal Utama' }}
                                            className="border border-emerald-600/50 bg-emerald-900/70 text-emerald-100 hover:bg-emerald-800 hover:text-white"
                                        >
                                            <Link
                                                href={portalHomeHref}
                                                onClick={() => {
                                                    if (typeof window !== 'undefined') {
                                                        window.sessionStorage.removeItem(
                                                            'rumah_digital_workspace',
                                                        );
                                                    }
                                                }}
                                            >
                                                <ArrowLeft />
                                                <span>Kembali ke Portal Utama</span>
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                </SidebarMenu>
                            </SidebarGroup>
                        )}
                    </>
                ) : isSekretariatWorkspace ? (
                    <>
                        <SidebarGroup className="px-2 py-0">
                            <SidebarGroupLabel className="text-purple-200/75">
                                Layanan Kesekretariatan
                            </SidebarGroupLabel>
                            <SidebarMenu>
                                {/* 1. Manajemen Pegawai */}
                                <SidebarMenuItem>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={
                                            url === '/sekretariat' ||
                                            url.includes('tab=pegawai')
                                        }
                                        tooltip={{ children: 'Manajemen Pegawai' }}
                                    >
                                        <Link href="/sekretariat">
                                            <IdCard />
                                            <span>Manajemen Pegawai</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>

                                {/* 2. Manajemen Surat (Surat Masuk, Disposisi Surat, Surat Keluar, Tambah Kategori) */}
                                <SidebarMenuItem>
                                    <SidebarMenuButton
                                        type="button"
                                        isActive={isSuratRoute}
                                        onClick={() => setSuratOpen((prev) => !prev)}
                                        tooltip={{ children: 'Manajemen Surat' }}
                                    >
                                        <Mail />
                                        <span>Manajemen Surat</span>
                                        <ChevronDown
                                            className={`ml-auto h-4 w-4 transition-transform duration-200 ${
                                                suratOpen ? 'rotate-180' : ''
                                            }`}
                                        />
                                    </SidebarMenuButton>

                                    {suratOpen && (
                                        <SidebarMenuSub>
                                            <SidebarMenuSubItem>
                                                <SidebarMenuSubButton
                                                    asChild
                                                    isActive={url.includes('tab=surat-masuk')}
                                                >
                                                    <Link href="/sekretariat?tab=surat-masuk">
                                                        <Inbox className="h-3.5 w-3.5" />
                                                        <span>Surat Masuk</span>
                                                    </Link>
                                                </SidebarMenuSubButton>
                                            </SidebarMenuSubItem>
                                            <SidebarMenuSubItem>
                                                <SidebarMenuSubButton
                                                    asChild
                                                    isActive={url.includes('tab=disposisi-surat')}
                                                >
                                                    <Link href="/sekretariat?tab=disposisi-surat">
                                                        <FileCheck2 className="h-3.5 w-3.5" />
                                                        <span>Disposisi Surat</span>
                                                    </Link>
                                                </SidebarMenuSubButton>
                                            </SidebarMenuSubItem>
                                            <SidebarMenuSubItem>
                                                <SidebarMenuSubButton
                                                    asChild
                                                    isActive={url.includes('tab=surat-keluar')}
                                                >
                                                    <Link href="/sekretariat?tab=surat-keluar">
                                                        <Send className="h-3.5 w-3.5" />
                                                        <span>Surat Keluar</span>
                                                    </Link>
                                                </SidebarMenuSubButton>
                                            </SidebarMenuSubItem>
                                            {canManageOutgoingCategory && (
                                                <SidebarMenuSubItem>
                                                    <SidebarMenuSubButton
                                                        asChild
                                                        isActive={url.includes(
                                                            'tab=kategori-surat-keluar',
                                                        )}
                                                    >
                                                        <Link href="/sekretariat?tab=kategori-surat-keluar">
                                                            <Tags className="h-3.5 w-3.5" />
                                                            <span>Tambah Kategori</span>
                                                        </Link>
                                                    </SidebarMenuSubButton>
                                                </SidebarMenuSubItem>
                                            )}
                                        </SidebarMenuSub>
                                    )}
                                </SidebarMenuItem>

                                {/* 3. Manajemen Arsip */}
                                <SidebarMenuItem>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={url.includes('tab=arsip')}
                                        tooltip={{ children: 'Manajemen Arsip' }}
                                    >
                                        <Link href="/sekretariat?tab=arsip">
                                            <Archive />
                                            <span>Manajemen Arsip</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>

                                {/* 4. SiGenduk */}
                                <SidebarMenuItem>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={url.includes('tab=sigenduk')}
                                        tooltip={{ children: 'SiGenduk' }}
                                    >
                                        <Link href="/sekretariat?tab=sigenduk">
                                            <CalendarDays />
                                            <span>SiGenduk</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            </SidebarMenu>
                        </SidebarGroup>

                        {showBackToPortalButton && (
                            <SidebarGroup className="mt-auto px-2 py-2">
                                <SidebarMenu>
                                    <SidebarMenuItem>
                                        <SidebarMenuButton
                                            asChild
                                            tooltip={{ children: 'Kembali ke Portal Utama' }}
                                            className="border border-[#9900ff]/50 bg-[#3d0066]/80 text-purple-100 hover:bg-[#52008a] hover:text-white"
                                        >
                                            <Link
                                                href={portalHomeHref}
                                                onClick={() => {
                                                    if (typeof window !== 'undefined') {
                                                        window.sessionStorage.removeItem(
                                                            'rumah_digital_workspace',
                                                        );
                                                    }
                                                }}
                                            >
                                                <ArrowLeft />
                                                <span>Kembali ke Portal Utama</span>
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                </SidebarMenu>
                            </SidebarGroup>
                        )}
                    </>
                ) : (
                    <SidebarGroup className="px-2 py-0">
                        <SidebarGroupLabel>Platform</SidebarGroupLabel>
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <SidebarMenuButton
                                    asChild
                                    isActive={url === '/dashboard' || url === '/portal'}
                                    tooltip={{ children: 'Dashboard' }}
                                >
                                    <Link href={portalHomeHref} prefetch>
                                        <LayoutGrid />
                                        <span>Dashboard</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>

                            {modules.map((mod) => {
                                const IconComponent =
                                    moduleIconMap[mod.permission_prefix] ?? FolderKanban;
                                const targetHref =
                                    mod.slug === 'barang'
                                        ? '/barang'
                                        : mod.slug === 'sekretariat'
                                          ? '/sekretariat'
                                          : `/modules/${mod.slug}`;

                                return (
                                    <SidebarMenuItem key={mod.id}>
                                        <SidebarMenuButton
                                            asChild
                                            isActive={url.startsWith(targetHref)}
                                            tooltip={{ children: mod.name }}
                                        >
                                            <Link href={targetHref} prefetch>
                                                <IconComponent />
                                                <span>{mod.name}</span>
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                );
                            })}

                            {(isSuperAdmin || isSecondaryAdmin) && (
                                <>
                                    <SidebarMenuItem>
                                        <SidebarMenuButton
                                            asChild
                                            isActive={url.startsWith('/users')}
                                            tooltip={{ children: 'Daftar User' }}
                                        >
                                            <Link href="/users">
                                                <UserCheck />
                                                <span>Daftar User</span>
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>

                                    <SidebarMenuItem>
                                        <SidebarMenuButton
                                            asChild
                                            isActive={url.startsWith('/access-control')}
                                            tooltip={{ children: 'Manajemen User & Role' }}
                                        >
                                            <Link href="/access-control" prefetch>
                                                <Users />
                                                <span>
                                                    {isSuperAdmin
                                                        ? 'Manajemen User & Role'
                                                        : 'Kelola Staff Bidang'}
                                                </span>
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                </>
                            )}
                        </SidebarMenu>
                    </SidebarGroup>
                )}
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}