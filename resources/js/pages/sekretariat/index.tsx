import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    Archive,
    ArrowLeft,
    Building2,
    CalendarDays,
    CheckCircle2,
    FileCheck2,
    FileSignature,
    FileText,
    Hash,
    IdCard,
    Inbox,
    Maximize2,
    Minimize2,
    Monitor,
    Pencil,
    Plus,
    Search,
    Send,
    Tags,
    Trash2,
    Users,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { usePermission } from '@/hooks/use-permission';

type EmploymentType = 'PNS' | 'P3K Penuh Waktu' | 'P3K Paruh Waktu' | 'Jasa Kerja';
type OutgoingStatus = 'menunggu_ttd' | 'sudah_ttd' | 'bernomor';

interface LinkedUserSummary {
    id: number;
    name: string;
    email: string;
    roles?: string[];
}

interface EmployeeItem {
    id: string;
    user_id: number | null;
    user?: LinkedUserSummary | null;
    nip: string | null;
    name: string;
    birth_date: string;
    rank: string | null;
    grade: string | null;
    tmt: string | null;
    position: string;
    employment_type: EmploymentType;
}

interface IncomingLetterItem {
    id: number;
    letter_code: string | null;
    disposition_code: string | null;
    attachment: string | null;
    sender_address: string;
    letter_date: string;
    received_date: string | null;
    letter_number: string;
    subject: string;
    urgency: string | null;
    disposition_kadin: string | null;
    disposition_sekdin: string | null;
    disposition_target: string | null;
    disposition_recipients: string[];
    disposition_actions: string[];
    disposition_custom_action_1: string | null;
    disposition_custom_action_2: string | null;
    disposition_notes: string | null;
    file_url: string | null;
    disposed_file_url: string | null;
    creator_name: string;
    disposed_at: string | null;
    disposed_by_position: string | null;
    disposed_by_name: string | null;
}

interface OutgoingCategoryItem {
    id: number;
    name: string;
}

interface OutgoingLetterItem {
    id: number;
    letter_code: string | null;
    category_id: number | null;
    category_name: string;
    signer_title: string;
    signer_user_id: number | null;
    signer_name: string | null;
    status: OutgoingStatus;
    recipient_address: string;
    letter_date: string;
    official_letter_number: string | null;
    subject: string;
    guide_number: string | null;
    notes: string | null;
    file_url: string | null;
    signed_file_url: string | null;
    downloaded_at: string | null;
    signed_at: string | null;
    signed_by_name: string | null;
    numbered_at: string | null;
    numbered_by_name: string | null;
    creator_name: string;
    can_confirm_ttd: boolean;
}

interface Props {
    canManageAdmin: boolean;
    canManageOutgoingCategory: boolean;
    canCreateSurat: boolean;
    canEditSurat: boolean;
    canDeleteSurat: boolean;
    canNumberOutgoing: boolean;
    canManageDisposition: boolean;
    leaderContext: {
        is_kadin: boolean;
        is_sekdin: boolean;
        is_top_leader: boolean;
        is_kabid: boolean;
        position: string;
        name: string;
    };
    employees: EmployeeItem[];
    availableUsers: LinkedUserSummary[];
    incomingLetters: IncomingLetterItem[];
    disposedLetters: IncomingLetterItem[];
    outgoingCategories: OutgoingCategoryItem[];
    signerOptions: string[];
    outgoingLetters: OutgoingLetterItem[];
    stats: {
        total: number;
        pns: number;
        p3k_penuh: number;
        p3k_paruh: number;
        jasa_kerja: number;
    };
}

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 Mega Byte
const ALLOWED_OFFICE_EXTENSIONS = ['pdf', 'doc', 'docx', 'xls', 'xlsx'];

const DISPOSITION_RECIPIENT_OPTIONS = [
    'Sekretaris',
    'Kabid Pelayanan Pendaftaran Penduduk',
    'Kabid Pelayanan Pencatatan Sipil',
    'Kabid Pengelolaan Informasi Administrasi Kependudukan',
    'Kabid Pemanfaatan Data dan Inovasi Pelayanan',
];

const DISPOSITION_ACTION_OPTIONS = [
    'Tanggapan dan Saran',
    'Proses lebih lanjut',
    'Koordinasi / konfirmasikan',
];

const URGENCY_OPTIONS = ['Sangat segera', 'Segera', 'Rahasia'];

function formatDateID(dateStr: string | null | undefined): string {
    if (!dateStr) return '-';
    const parts = dateStr.split('T')[0].split('-');
    if (parts.length === 3) {
        return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    return dateStr;
}

function getEmploymentBadgeClass(type: EmploymentType): string {
    switch (type) {
        case 'PNS':
            return 'bg-[#9900ff]/15 text-[#7d00d1] dark:text-purple-300 border-[#9900ff]/30';
        case 'P3K Penuh Waktu':
            return 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30';
        case 'P3K Paruh Waktu':
            return 'bg-sky-600/15 text-sky-800 dark:text-sky-300 border-sky-500/30';
        case 'Jasa Kerja':
            return 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30';
    }
}

function getOutgoingStatusBadge(status: OutgoingStatus): { label: string; className: string } {
    switch (status) {
        case 'sudah_ttd':
            return {
                label: 'Sudah TTD',
                className:
                    'bg-sky-500/15 text-sky-700 border-sky-500/30 dark:text-sky-300',
            };
        case 'bernomor':
            return {
                label: 'Bernomor & Siap Arsip',
                className:
                    'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
            };
        default:
            return {
                label: 'Menunggu TTD',
                className:
                    'bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300',
            };
    }
}

export default function SekretariatIndex({
    canManageAdmin,
    canManageOutgoingCategory,
    canCreateSurat,
    canEditSurat,
    canDeleteSurat,
    canNumberOutgoing,
    canManageDisposition,
    leaderContext,
    employees,
    availableUsers,
    incomingLetters,
    disposedLetters,
    outgoingCategories,
    signerOptions,
    outgoingLetters,
    stats,
}: Props) {
    const { url, props } = usePage<{
        flash?: { success?: string; error?: string };
    }>();
    const { isSuperAdmin, isSecondaryAdmin, isPortalLauncherRole } = usePermission();

    const activeTab = new URLSearchParams(url.split('?')[1] ?? '').get('tab') ?? 'pegawai';
    const portalHomeHref = isPortalLauncherRole ? '/portal' : '/dashboard';

    const isAllowedOfficeFile = (file: File): boolean => {
        const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
        return ALLOWED_OFFICE_EXTENSIONS.includes(ext);
    };

    // =========================================================================
    // STATE TAB 1: KEPEGAWAIAN
    // =========================================================================
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState<string>('all');
    const [showEmployeeModal, setShowEmployeeModal] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState<EmployeeItem | null>(null);
    const [isTvMode, setIsTvMode] = useState(false);
    const tvContainerRef = useRef<HTMLDivElement | null>(null);

    const employeeForm = useForm<{
        user_id: string;
        nip: string;
        name: string;
        birth_date: string;
        rank: string;
        grade: string;
        tmt: string;
        position: string;
        employment_type: EmploymentType;
    }>({
        user_id: '',
        nip: '',
        name: '',
        birth_date: '',
        rank: '',
        grade: '',
        tmt: '',
        position: '',
        employment_type: 'PNS',
    });

    const filteredEmployees = useMemo(() => {
        return employees.filter((emp) => {
            const matchType = filterType === 'all' || emp.employment_type === filterType;
            const q = searchQuery.toLowerCase();
            const matchQuery =
                !q ||
                (emp.nip ?? '').toLowerCase().includes(q) ||
                emp.name.toLowerCase().includes(q) ||
                (emp.rank ?? '').toLowerCase().includes(q) ||
                (emp.grade ?? '').toLowerCase().includes(q) ||
                emp.position.toLowerCase().includes(q) ||
                emp.employment_type.toLowerCase().includes(q);

            return matchType && matchQuery;
        });
    }, [employees, searchQuery, filterType]);

    useEffect(() => {
        const handleFullscreenChange = () => {
            if (!document.fullscreenElement) {
                setIsTvMode(false);
            }
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
    }, []);

    const enterTvFullscreen = async () => {
        setIsTvMode(true);
        setTimeout(async () => {
            try {
                if (tvContainerRef.current && !document.fullscreenElement) {
                    await tvContainerRef.current.requestFullscreen();
                }
            } catch {
                // Tetap full-viewport overlay
            }
        }, 30);
    };

    const exitTvFullscreen = async () => {
        try {
            if (document.fullscreenElement) {
                await document.exitFullscreen();
            }
        } catch {
            // Abaikan
        }
        setIsTvMode(false);
    };

    const openCreateEmployeeModal = () => {
        setEditingEmployee(null);
        employeeForm.clearErrors();
        employeeForm.setData({
            user_id: '',
            nip: '',
            name: '',
            birth_date: '',
            rank: '',
            grade: '',
            tmt: '',
            position: '',
            employment_type: 'PNS',
        });
        setShowEmployeeModal(true);
    };

    const openEditEmployeeModal = (emp: EmployeeItem) => {
        setEditingEmployee(emp);
        employeeForm.clearErrors();
        employeeForm.setData({
            user_id: emp.user_id ? String(emp.user_id) : '',
            nip: emp.nip ?? '',
            name: emp.name,
            birth_date: emp.birth_date ? emp.birth_date.split('T')[0] : '',
            rank: emp.rank ?? '',
            grade: emp.grade ?? '',
            tmt: emp.tmt ? emp.tmt.split('T')[0] : '',
            position: emp.position,
            employment_type: emp.employment_type,
        });
        setShowEmployeeModal(true);
    };

    const handleSubmitEmployee = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingEmployee) {
            employeeForm.put(`/sekretariat/employees/${editingEmployee.id}`, {
                preserveScroll: true,
                onSuccess: () => {
                    setShowEmployeeModal(false);
                    setEditingEmployee(null);
                },
            });
        } else {
            employeeForm.post('/sekretariat/employees', {
                preserveScroll: true,
                onSuccess: () => {
                    employeeForm.reset();
                    setShowEmployeeModal(false);
                },
            });
        }
    };

    const handleDeleteEmployee = (emp: EmployeeItem) => {
        if (
            !window.confirm(
                `Hapus data pegawai "${emp.name}"? Data yang dihapus tidak dapat dikembalikan.`,
            )
        ) {
            return;
        }
        router.delete(`/sekretariat/employees/${emp.id}`, { preserveScroll: true });
    };

    // =========================================================================
    // STATE TAB 2 & 3: SURAT MASUK & LEMBAR DISPOSISI RESMI (F4)
    // =========================================================================
    const [incomingSearch, setIncomingSearch] = useState('');
    const [dispositionSearch, setDispositionSearch] = useState('');
    const [showIncomingModal, setShowIncomingModal] = useState(false);
    const [editingIncoming, setEditingIncoming] = useState<IncomingLetterItem | null>(null);
    const [disposingLetter, setDisposingLetter] = useState<IncomingLetterItem | null>(null);

    const incomingForm = useForm<{
        _method?: string;
        attachment: string;
        sender_address: string;
        letter_date: string;
        letter_number: string;
        subject: string;
        file: File | null;
    }>({
        attachment: '-',
        sender_address: '',
        letter_date: new Date().toISOString().split('T')[0],
        letter_number: '',
        subject: '',
        file: null,
    });

    const dispositionForm = useForm<{
        received_date: string;
        urgency: string;
        recipients: string[];
        actions: string[];
        custom_action_1: string;
        custom_action_2: string;
        notes: string;
    }>({
        received_date: new Date().toISOString().split('T')[0],
        urgency: 'Segera',
        recipients: [],
        actions: [],
        custom_action_1: '',
        custom_action_2: '',
        notes: '',
    });

    const filteredIncoming = useMemo(() => {
        const q = incomingSearch.trim().toLowerCase();
        if (!q) return incomingLetters;
        return incomingLetters.filter(
            (item) =>
                (item.letter_code ?? '').toLowerCase().includes(q) ||
                item.sender_address.toLowerCase().includes(q) ||
                item.letter_number.toLowerCase().includes(q) ||
                item.subject.toLowerCase().includes(q) ||
                (item.disposition_target ?? '').toLowerCase().includes(q),
        );
    }, [incomingLetters, incomingSearch]);

    const filteredDisposed = useMemo(() => {
        const q = dispositionSearch.trim().toLowerCase();
        if (!q) return disposedLetters;
        return disposedLetters.filter(
            (item) =>
                (item.disposition_code ?? '').toLowerCase().includes(q) ||
                item.letter_number.toLowerCase().includes(q) ||
                item.sender_address.toLowerCase().includes(q) ||
                item.subject.toLowerCase().includes(q) ||
                (item.disposition_target ?? '').toLowerCase().includes(q),
        );
    }, [disposedLetters, dispositionSearch]);

    const openCreateIncomingModal = () => {
        setEditingIncoming(null);
        incomingForm.clearErrors();
        incomingForm.setData({
            _method: undefined,
            attachment: '-',
            sender_address: '',
            letter_date: new Date().toISOString().split('T')[0],
            letter_number: '',
            subject: '',
            file: null,
        });
        setShowIncomingModal(true);
    };

    const openEditIncomingModal = (letter: IncomingLetterItem) => {
        setEditingIncoming(letter);
        incomingForm.clearErrors();
        incomingForm.setData({
            _method: 'PUT',
            attachment: letter.attachment ?? '-',
            sender_address: letter.sender_address,
            letter_date: letter.letter_date,
            letter_number: letter.letter_number,
            subject: letter.subject,
            file: null,
        });
        setShowIncomingModal(true);
    };

    const handleIncomingFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selected = e.target.files?.[0] ?? null;
        if (selected) {
            if (!isAllowedOfficeFile(selected)) {
                e.target.value = '';
                incomingForm.setData('file', null);
                incomingForm.setError(
                    'file',
                    'Format file harus .pdf, .doc, .docx, .xls, atau .xlsx.',
                );
                return;
            }
            if (selected.size > MAX_UPLOAD_BYTES) {
                e.target.value = '';
                incomingForm.setData('file', null);
                incomingForm.setError('file', 'Maksimal File Yang Diunggah 10 Mega Byte.');
                return;
            }
        }
        incomingForm.clearErrors('file');
        incomingForm.setData('file', selected);
    };

    const handleSubmitIncoming = (e: React.FormEvent) => {
        e.preventDefault();
        if (incomingForm.data.file) {
            if (!isAllowedOfficeFile(incomingForm.data.file)) {
                incomingForm.setError(
                    'file',
                    'Format file harus .pdf, .doc, .docx, .xls, atau .xlsx.',
                );
                return;
            }
            if (incomingForm.data.file.size > MAX_UPLOAD_BYTES) {
                incomingForm.setError('file', 'Maksimal File Yang Diunggah 10 Mega Byte.');
                return;
            }
        }
        if (editingIncoming) {
            incomingForm.post(`/sekretariat/surat-masuk/${editingIncoming.id}`, {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    setShowIncomingModal(false);
                    setEditingIncoming(null);
                },
            });
        } else {
            incomingForm.post('/sekretariat/surat-masuk', {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    incomingForm.reset();
                    setShowIncomingModal(false);
                },
            });
        }
    };

    const openDispositionModal = (letter: IncomingLetterItem) => {
        setDisposingLetter(letter);
        dispositionForm.clearErrors();
        dispositionForm.setData({
            received_date:
                letter.received_date ?? new Date().toISOString().split('T')[0],
            urgency: letter.urgency ?? 'Segera',
            recipients: [...(letter.disposition_recipients ?? [])],
            actions: [...(letter.disposition_actions ?? [])],
            custom_action_1: letter.disposition_custom_action_1 ?? '',
            custom_action_2: letter.disposition_custom_action_2 ?? '',
            notes:
                letter.disposition_notes ??
                letter.disposition_kadin ??
                letter.disposition_sekdin ??
                '',
        });
    };

    const toggleRecipientOption = (opt: string) => {
        const current = dispositionForm.data.recipients;
        const exists = current.includes(opt);
        dispositionForm.setData(
            'recipients',
            exists ? current.filter((item) => item !== opt) : [...current, opt],
        );
    };

    const toggleActionOption = (opt: string) => {
        const current = dispositionForm.data.actions;
        const exists = current.includes(opt);
        dispositionForm.setData(
            'actions',
            exists ? current.filter((item) => item !== opt) : [...current, opt],
        );
    };

    const handleSubmitDisposition = (e: React.FormEvent) => {
        e.preventDefault();
        if (!disposingLetter) return;

        dispositionForm.post(`/sekretariat/surat-masuk/${disposingLetter.id}/disposisi`, {
            preserveScroll: true,
            onSuccess: () => {
                setDisposingLetter(null);
            },
        });
    };

    const handleClearDisposition = (letter: IncomingLetterItem) => {
        if (
            !window.confirm(
                `Hapus disposisi (${letter.disposition_code ?? letter.letter_number})? File Surat Masuk asli tetap aman.`,
            )
        ) {
            return;
        }
        router.delete(`/sekretariat/surat-masuk/${letter.id}/disposisi`, {
            preserveScroll: true,
        });
    };

    const handleDeleteIncoming = (letter: IncomingLetterItem) => {
        if (!window.confirm(`Hapus agenda Surat Masuk (${letter.letter_number})?`)) {
            return;
        }
        router.delete(`/sekretariat/surat-masuk/${letter.id}`, { preserveScroll: true });
    };

    // =========================================================================
    // STATE TAB 4: SURAT KELUAR + KATEGORI + KONFIRMASI TTD + PENOMORAN
    // =========================================================================
    const [outgoingSearch, setOutgoingSearch] = useState('');
    const [showOutgoingModal, setShowOutgoingModal] = useState(false);
    const [editingOutgoing, setEditingOutgoing] = useState<OutgoingLetterItem | null>(null);
    const [numberingOutgoing, setNumberingOutgoing] = useState<OutgoingLetterItem | null>(null);
    const [confirmingSignedOutgoing, setConfirmingSignedOutgoing] =
        useState<OutgoingLetterItem | null>(null);
    const [isConfirmingSigned, setIsConfirmingSigned] = useState(false);

    const categoryForm = useForm<{ name: string }>({ name: '' });

    const outgoingForm = useForm<{
        _method?: string;
        category_id: string;
        signer_title: string;
        recipient_address: string;
        letter_date: string;
        subject: string;
        guide_number: string;
        notes: string;
        file: File | null;
    }>({
        category_id: outgoingCategories[0] ? String(outgoingCategories[0].id) : '',
        signer_title: signerOptions[0] ?? 'Kepala Dinas',
        recipient_address: '',
        letter_date: new Date().toISOString().split('T')[0],
        subject: '',
        guide_number: '',
        notes: '',
        file: null,
    });

    const numberForm = useForm<{
        official_letter_number: string;
        signed_file: File | null;
    }>({
        official_letter_number: '',
        signed_file: null,
    });

    const filteredOutgoing = useMemo(() => {
        const q = outgoingSearch.trim().toLowerCase();
        if (!q) return outgoingLetters;
        return outgoingLetters.filter(
            (item) =>
                (item.letter_code ?? '').toLowerCase().includes(q) ||
                item.category_name.toLowerCase().includes(q) ||
                item.signer_title.toLowerCase().includes(q) ||
                (item.official_letter_number ?? '').toLowerCase().includes(q) ||
                item.recipient_address.toLowerCase().includes(q) ||
                item.subject.toLowerCase().includes(q) ||
                (item.guide_number ?? '').toLowerCase().includes(q) ||
                (item.notes ?? '').toLowerCase().includes(q),
        );
    }, [outgoingLetters, outgoingSearch]);

    const handleSubmitCategory = (e: React.FormEvent) => {
        e.preventDefault();
        categoryForm.post('/sekretariat/surat-keluar/kategori', {
            preserveScroll: true,
            onSuccess: () => categoryForm.reset(),
        });
    };

    const handleDeleteCategory = (cat: OutgoingCategoryItem) => {
        if (!window.confirm(`Hapus kategori "${cat.name}"?`)) {
            return;
        }
        router.delete(`/sekretariat/surat-keluar/kategori/${cat.id}`, {
            preserveScroll: true,
        });
    };

    const openCreateOutgoingModal = () => {
        setEditingOutgoing(null);
        outgoingForm.clearErrors();
        outgoingForm.setData({
            _method: undefined,
            category_id: outgoingCategories[0] ? String(outgoingCategories[0].id) : '',
            signer_title: signerOptions[0] ?? 'Kepala Dinas',
            recipient_address: '',
            letter_date: new Date().toISOString().split('T')[0],
            subject: '',
            guide_number: '',
            notes: '',
            file: null,
        });
        setShowOutgoingModal(true);
    };

    const openEditOutgoingModal = (letter: OutgoingLetterItem) => {
        setEditingOutgoing(letter);
        outgoingForm.clearErrors();
        outgoingForm.setData({
            _method: 'PUT',
            category_id: letter.category_id ? String(letter.category_id) : '',
            signer_title: letter.signer_title || (signerOptions[0] ?? 'Kepala Dinas'),
            recipient_address: letter.recipient_address,
            letter_date: letter.letter_date,
            subject: letter.subject,
            guide_number: letter.guide_number ?? '',
            notes: letter.notes ?? '',
            file: null,
        });
        setShowOutgoingModal(true);
    };

    const handleOutgoingFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selected = e.target.files?.[0] ?? null;
        if (selected) {
            if (!isAllowedOfficeFile(selected)) {
                e.target.value = '';
                outgoingForm.setData('file', null);
                outgoingForm.setError(
                    'file',
                    'Format file harus .pdf, .doc, .docx, .xls, atau .xlsx.',
                );
                return;
            }
            if (selected.size > MAX_UPLOAD_BYTES) {
                e.target.value = '';
                outgoingForm.setData('file', null);
                outgoingForm.setError('file', 'Maksimal File Yang Diunggah 10 Mega Byte.');
                return;
            }
        }
        outgoingForm.clearErrors('file');
        outgoingForm.setData('file', selected);
    };

    const handleSubmitOutgoing = (e: React.FormEvent) => {
        e.preventDefault();
        if (outgoingForm.data.file) {
            if (!isAllowedOfficeFile(outgoingForm.data.file)) {
                outgoingForm.setError(
                    'file',
                    'Format file harus .pdf, .doc, .docx, .xls, atau .xlsx.',
                );
                return;
            }
            if (outgoingForm.data.file.size > MAX_UPLOAD_BYTES) {
                outgoingForm.setError('file', 'Maksimal File Yang Diunggah 10 Mega Byte.');
                return;
            }
        }
        if (editingOutgoing) {
            outgoingForm.post(`/sekretariat/surat-keluar/${editingOutgoing.id}`, {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    setShowOutgoingModal(false);
                    setEditingOutgoing(null);
                },
            });
        } else {
            outgoingForm.post('/sekretariat/surat-keluar', {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    outgoingForm.reset();
                    setShowOutgoingModal(false);
                },
            });
        }
    };

    const handleConfirmSigned = (letter: OutgoingLetterItem) => {
        setConfirmingSignedOutgoing(letter);
    };

    const submitConfirmSigned = () => {
        if (!confirmingSignedOutgoing || isConfirmingSigned) return;
        setIsConfirmingSigned(true);

        router.post(
            `/sekretariat/surat-keluar/${confirmingSignedOutgoing.id}/confirm-ttd`,
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    setIsConfirmingSigned(false);
                    setConfirmingSignedOutgoing(null);
                },
            },
        );
    };

    const openNumberModal = (letter: OutgoingLetterItem) => {
        setNumberingOutgoing(letter);
        numberForm.clearErrors();
        numberForm.setData({
            official_letter_number: letter.official_letter_number ?? '',
            signed_file: null,
        });
    };

    const handleSubmitNumber = (e: React.FormEvent) => {
        e.preventDefault();
        if (!numberingOutgoing) return;

        numberForm.post(`/sekretariat/surat-keluar/${numberingOutgoing.id}/number`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setNumberingOutgoing(null);
                numberForm.reset();
            },
        });
    };

    const handleDeleteOutgoing = (letter: OutgoingLetterItem) => {
        if (!window.confirm(`Hapus agenda Surat Keluar tujuan "${letter.recipient_address}"?`)) {
            return;
        }
        router.delete(`/sekretariat/surat-keluar/${letter.id}`, { preserveScroll: true });
    };

    const isJasaKerjaSelected = employeeForm.data.employment_type === 'Jasa Kerja';
    const hasNipInput = employeeForm.data.nip.trim() !== '';

    const hasIncomingActions = canManageDisposition || canEditSurat || canDeleteSurat;

    return (
        <>
            <Head title="Manajemen Kesekretariatan — Workspace" />

            <div className="flex flex-col gap-6 p-6">
                {/* Flash Notification */}
                {props.flash?.success && (
                    <div className="flex items-center gap-2 rounded-xl border border-[#9900ff]/35 bg-[#9900ff]/10 px-4 py-3 text-sm font-medium text-[#6b00b3] dark:text-purple-200">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#9900ff]" />
                        <span>{props.flash.success}</span>
                    </div>
                )}

                {props.flash?.error && (
                    <div className="flex items-center gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm font-medium text-red-700 dark:text-red-300">
                        <X className="h-4 w-4 shrink-0 text-red-500" />
                        <span>{props.flash.error}</span>
                    </div>
                )}

                {/* Banner Identitas Aplikasi Kesekretariatan (#9900ff) */}
                <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#9900ff]/40 bg-gradient-to-r from-[#260040] via-[#470077] to-[#260040] p-6 text-white shadow-sm sm:flex-row sm:items-center">
                    <div className="flex items-center gap-4">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-purple-300/30 bg-[#9900ff] text-white shadow-md">
                            <Building2 className="h-8 w-8" />
                        </div>
                        <div>
                            <div className="inline-flex items-center gap-1.5 rounded-full border border-purple-300/30 bg-[#9900ff]/30 px-2.5 py-0.5 text-xs font-medium text-purple-100">
                                Subbagian Umum & Kepegawaian — Dispendukcapil
                            </div>
                            <h1 className="mt-1 text-2xl font-bold tracking-tight">
                                Manajemen Kesekretariatan
                            </h1>
                            <p className="mt-0.5 text-sm text-purple-100/80">
                                Pengelolaan data pegawai, surat masuk/keluar, disposisi pimpinan, kearsipan, dan agenda SiGenduk.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {(isSuperAdmin || isSecondaryAdmin || canManageAdmin || isPortalLauncherRole) && (
                            <Link
                                href={portalHomeHref}
                                className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-white/20"
                            >
                                <ArrowLeft className="h-4 w-4" />
                                Portal Utama
                            </Link>
                        )}

                        {activeTab === 'pegawai' && (
                            <>
                                <button
                                    type="button"
                                    onClick={enterTvFullscreen}
                                    className="inline-flex items-center gap-2 rounded-lg border border-purple-300/40 bg-white/15 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-white/25"
                                >
                                    <Monitor className="h-4 w-4" />
                                    Tampilan TV (Full Screen)
                                </button>

                                {canManageAdmin && (
                                    <button
                                        type="button"
                                        onClick={openCreateEmployeeModal}
                                        className="inline-flex items-center gap-2 rounded-lg bg-[#9900ff] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#b033ff]"
                                    >
                                        <Plus className="h-4 w-4" />
                                        Tambah Pegawai
                                    </button>
                                )}
                            </>
                        )}
                    </div>
                </div>

                {/* ========================================================= */}
                {/* TAB 1: MANAJEMEN PEGAWAI                                  */}
                {/* ========================================================= */}
                {activeTab === 'pegawai' && (
                    <>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                            <div className="rounded-xl border border-[#9900ff]/25 bg-card p-4 shadow-sm">
                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    <span>Total Pegawai</span>
                                    <Users className="h-4 w-4 text-[#9900ff]" />
                                </div>
                                <p className="mt-2 text-2xl font-bold">{stats.total}</p>
                            </div>
                            <div className="rounded-xl border border-[#9900ff]/20 bg-card p-4 shadow-sm">
                                <div className="text-xs text-muted-foreground">PNS</div>
                                <p className="mt-2 text-2xl font-bold text-[#9900ff]">{stats.pns}</p>
                            </div>
                            <div className="rounded-xl border border-[#9900ff]/20 bg-card p-4 shadow-sm">
                                <div className="text-xs text-muted-foreground">P3K Penuh Waktu</div>
                                <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                                    {stats.p3k_penuh}
                                </p>
                            </div>
                            <div className="rounded-xl border border-[#9900ff]/20 bg-card p-4 shadow-sm">
                                <div className="text-xs text-muted-foreground">P3K Paruh Waktu</div>
                                <p className="mt-2 text-2xl font-bold text-sky-600 dark:text-sky-400">
                                    {stats.p3k_paruh}
                                </p>
                            </div>
                            <div className="rounded-xl border border-[#9900ff]/20 bg-card p-4 shadow-sm">
                                <div className="text-xs text-muted-foreground">Jasa Kerja</div>
                                <p className="mt-2 text-2xl font-bold text-amber-600 dark:text-amber-400">
                                    {stats.jasa_kerja}
                                </p>
                            </div>
                        </div>

                        <div className="rounded-xl border border-[#9900ff]/25 bg-card p-6 shadow-sm">
                            <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                                <div className="flex items-center gap-2.5">
                                    <IdCard className="h-5 w-5 text-[#9900ff]" />
                                    <div>
                                        <h2 className="text-lg font-bold">Daftar Pegawai</h2>
                                        <p className="text-xs text-muted-foreground">
                                            Diurutkan otomatis sesuai aturan DUK: Kepala Dinas, Sekretaris Dinas, Kepala Bidang, Golongan, TMT terlama, Usia tertua, & Gelar tertinggi.
                                        </p>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    <div className="relative">
                                        <Search className="absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
                                        <input
                                            type="text"
                                            placeholder="Cari NIP, nama, pangkat, status..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            className="rounded-lg border bg-background py-1.5 pr-3 pl-9 text-sm focus:border-[#9900ff] focus:outline-none"
                                        />
                                    </div>

                                    <select
                                        value={filterType}
                                        onChange={(e) => setFilterType(e.target.value)}
                                        className="rounded-lg border bg-background px-3 py-1.5 text-sm focus:border-[#9900ff] focus:outline-none"
                                    >
                                        <option value="all">Semua Keterangan</option>
                                        <option value="PNS">PNS</option>
                                        <option value="P3K Penuh Waktu">P3K Penuh Waktu</option>
                                        <option value="P3K Paruh Waktu">P3K Paruh Waktu</option>
                                        <option value="Jasa Kerja">Jasa Kerja</option>
                                    </select>

                                    <button
                                        type="button"
                                        onClick={enterTvFullscreen}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#9900ff] px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#7d00d1]"
                                    >
                                        <Maximize2 className="h-4 w-4" />
                                        Mode TV Full Screen
                                    </button>
                                </div>
                            </div>

                            <div className="overflow-x-auto rounded-lg border">
                                <table className="w-full text-left text-xs">
                                    <thead className="border-b bg-[#3d0066] font-semibold uppercase tracking-wider text-white">
                                        <tr>
                                            <th className="px-3 py-3 text-center">No</th>
                                            <th className="px-3 py-3">NIP</th>
                                            <th className="px-3 py-3">Nama Pegawai</th>
                                            <th className="px-3 py-3 text-center">Tanggal Lahir</th>
                                            <th className="px-3 py-3">Pangkat</th>
                                            <th className="px-3 py-3 text-center">Golongan</th>
                                            <th className="px-3 py-3 text-center">TMT</th>
                                            <th className="px-3 py-3">Status Pegawai</th>
                                            <th className="px-3 py-3 text-center">Keterangan</th>
                                            {canManageAdmin && (
                                                <th className="px-3 py-3 text-right">Aksi</th>
                                            )}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {filteredEmployees.length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={canManageAdmin ? 10 : 9}
                                                    className="px-4 py-10 text-center text-sm text-muted-foreground"
                                                >
                                                    Belum ada data pegawai yang sesuai.
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredEmployees.map((emp, idx) => (
                                                <tr key={emp.id} className="hover:bg-muted/40">
                                                    <td className="px-3 py-3 text-center text-muted-foreground">
                                                        {idx + 1}
                                                    </td>
                                                    <td className="px-3 py-3 font-mono font-medium">
                                                        {emp.nip || (
                                                            <span className="text-muted-foreground">
                                                                -
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        <div className="font-semibold text-foreground">
                                                            {emp.name}
                                                        </div>
                                                        {emp.user && (
                                                            <span className="mt-0.5 inline-block rounded bg-[#9900ff]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#7d00d1] dark:text-purple-300">
                                                                Akun: {emp.user.email}
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-3 text-center">
                                                        {formatDateID(emp.birth_date)}
                                                    </td>
                                                    <td className="px-3 py-3">{emp.rank || '-'}</td>
                                                    <td className="px-3 py-3 text-center font-semibold">
                                                        {emp.grade || '-'}
                                                    </td>
                                                    <td className="px-3 py-3 text-center">
                                                        {formatDateID(emp.tmt)}
                                                    </td>
                                                    <td className="px-3 py-3 font-medium">
                                                        {emp.position}
                                                    </td>
                                                    <td className="px-3 py-3 text-center">
                                                        <span
                                                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getEmploymentBadgeClass(emp.employment_type)}`}
                                                        >
                                                            {emp.employment_type}
                                                        </span>
                                                    </td>
                                                    {canManageAdmin && (
                                                        <td className="px-3 py-3 text-right">
                                                            <div className="inline-flex items-center justify-end gap-1">
                                                                <button
                                                                    type="button"
                                                                    title="Edit Pegawai"
                                                                    onClick={() =>
                                                                        openEditEmployeeModal(emp)
                                                                    }
                                                                    className="inline-flex items-center gap-1 rounded border border-[#9900ff]/40 px-2 py-1 text-[11px] font-medium text-[#7d00d1] hover:bg-[#9900ff]/15 dark:text-purple-300"
                                                                >
                                                                    <Pencil className="h-3 w-3" />
                                                                    Edit
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    title="Hapus Pegawai"
                                                                    onClick={() =>
                                                                        handleDeleteEmployee(emp)
                                                                    }
                                                                    className="inline-flex items-center gap-1 rounded border border-red-500/40 px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-600/15 dark:text-red-400"
                                                                >
                                                                    <Trash2 className="h-3 w-3" />
                                                                    Hapus
                                                                </button>
                                                            </div>
                                                        </td>
                                                    )}
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                )}

                {/* ========================================================= */}
                {/* TAB 2: AGENDA SURAT MASUK                                 */}
                {/* ========================================================= */}
                {activeTab === 'surat-masuk' && (
                    <div className="rounded-xl border border-[#9900ff]/25 bg-card p-6 shadow-sm">
                        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div className="flex items-center gap-2.5">
                                <Inbox className="h-5 w-5 text-[#9900ff]" />
                                <div>
                                    <h2 className="text-lg font-bold">
                                        Buku Agenda Surat Masuk
                                    </h2>
                                    <p className="text-xs text-muted-foreground">
                                        Surat masuk baru otomatis mengirim Show Message bersuara ke Kepala Dinas & Sekretaris Dinas.
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <div className="relative">
                                    <Search className="absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
                                    <input
                                        type="text"
                                        placeholder="Cari ID surat, pengirim, nomor, perihal..."
                                        value={incomingSearch}
                                        onChange={(e) => setIncomingSearch(e.target.value)}
                                        className="rounded-lg border bg-background py-1.5 pr-3 pl-9 text-sm focus:border-[#9900ff] focus:outline-none"
                                    />
                                </div>

                                {canCreateSurat && (
                                    <button
                                        type="button"
                                        onClick={openCreateIncomingModal}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#9900ff] px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-[#7d00d1]"
                                    >
                                        <Plus className="h-4 w-4" />
                                        Tambah Surat Masuk
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="overflow-x-auto rounded-lg border">
                            <table className="w-full border-collapse text-left text-xs">
                                <thead className="bg-[#3d0066] text-[11px] font-bold uppercase tracking-wider text-white">
                                    <tr>
                                        <th
                                            rowSpan={2}
                                            className="whitespace-nowrap border-r border-purple-400/30 px-3 py-2.5"
                                        >
                                            ID SURAT
                                        </th>
                                        <th
                                            rowSpan={2}
                                            className="border-r border-purple-400/30 px-3 py-2.5 text-center"
                                        >
                                            LAMP
                                        </th>
                                        <th
                                            rowSpan={2}
                                            className="min-w-[170px] border-r border-purple-400/30 px-3 py-2.5"
                                        >
                                            ALAMAT PENGIRIM
                                        </th>
                                        <th
                                            colSpan={3}
                                            className="border-b border-r border-purple-400/30 px-3 py-2 text-center"
                                        >
                                            SURAT MASUK
                                        </th>
                                        <th
                                            colSpan={2}
                                            className="border-b border-r border-purple-400/30 px-3 py-2 text-center"
                                        >
                                            ISI DISPOSISI
                                        </th>
                                        <th
                                            rowSpan={2}
                                            className="min-w-[170px] border-r border-purple-400/30 px-3 py-2.5"
                                        >
                                            TUJUAN DISPOSISI
                                        </th>
                                        <th
                                            rowSpan={2}
                                            className="border-r border-purple-400/30 px-3 py-2.5 text-center"
                                        >
                                            BERKAS
                                        </th>
                                        {hasIncomingActions && (
                                            <th rowSpan={2} className="px-3 py-2.5 text-right">
                                                AKSI
                                            </th>
                                        )}
                                    </tr>
                                    <tr className="bg-[#4f0085]">
                                        <th className="whitespace-nowrap border-r border-purple-400/30 px-3 py-2 text-center">
                                            TGL
                                        </th>
                                        <th className="min-w-[140px] border-r border-purple-400/30 px-3 py-2">
                                            NOMOR
                                        </th>
                                        <th className="min-w-[200px] border-r border-purple-400/30 px-3 py-2">
                                            PERIHAL
                                        </th>
                                        <th className="min-w-[160px] border-r border-purple-400/30 px-3 py-2">
                                            KEPALA DINAS
                                        </th>
                                        <th className="min-w-[160px] border-r border-purple-400/30 px-3 py-2">
                                            SEKRETARIS
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {filteredIncoming.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={hasIncomingActions ? 11 : 10}
                                                className="px-4 py-10 text-center text-sm text-muted-foreground"
                                            >
                                                Belum ada catatan Surat Masuk.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredIncoming.map((item) => {
                                            const viewFileUrl =
                                                item.disposed_file_url ?? item.file_url;

                                            return (
                                                <tr
                                                    key={item.id}
                                                    className="align-top hover:bg-muted/40"
                                                >
                                                    <td className="whitespace-nowrap border-r px-3 py-3 font-mono font-bold text-[#7d00d1] dark:text-purple-300">
                                                        {item.letter_code ?? '-'}
                                                    </td>
                                                    <td className="border-r px-3 py-3 text-center">
                                                        {item.attachment || '-'}
                                                    </td>
                                                    <td className="border-r px-3 py-3 font-semibold text-foreground">
                                                        {item.sender_address}
                                                    </td>
                                                    <td className="whitespace-nowrap border-r px-3 py-3 text-center">
                                                        {formatDateID(item.letter_date)}
                                                    </td>
                                                    <td className="border-r px-3 py-3 font-mono font-medium">
                                                        {item.letter_number}
                                                    </td>
                                                    <td className="border-r px-3 py-3 leading-relaxed">
                                                        {item.subject}
                                                    </td>
                                                    <td className="border-r px-3 py-3 whitespace-pre-line text-foreground">
                                                        {item.disposition_kadin || (
                                                            <span className="italic text-muted-foreground">
                                                                Belum ada
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="border-r px-3 py-3 whitespace-pre-line text-foreground">
                                                        {item.disposition_sekdin || (
                                                            <span className="italic text-muted-foreground">
                                                                Belum ada
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="border-r px-3 py-3">
                                                        {item.disposition_target ? (
                                                            <span className="inline-block rounded-lg border border-[#9900ff]/30 bg-[#9900ff]/10 px-2 py-1 text-[11px] font-medium text-[#7d00d1] dark:text-purple-200">
                                                                {item.disposition_target}
                                                            </span>
                                                        ) : (
                                                            <span className="italic text-muted-foreground">
                                                                -
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="border-r px-3 py-3 text-center">
                                                        {viewFileUrl ? (
                                                            <a
                                                                href={viewFileUrl}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                                                            >
                                                                <FileText className="h-3 w-3" />
                                                                Lihat
                                                            </a>
                                                        ) : (
                                                            <span className="text-muted-foreground">
                                                                -
                                                            </span>
                                                        )}
                                                    </td>
                                                    {hasIncomingActions && (
                                                        <td className="px-3 py-3 text-right">
                                                            <div className="flex flex-col items-end gap-1">
                                                                {canManageDisposition && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            openDispositionModal(item)
                                                                        }
                                                                        className="inline-flex items-center gap-1 rounded bg-[#9900ff] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#7d00d1]"
                                                                    >
                                                                        <FileCheck2 className="h-3 w-3" />
                                                                        Disposisi
                                                                    </button>
                                                                )}

                                                                {canEditSurat && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            openEditIncomingModal(item)
                                                                        }
                                                                        className="inline-flex items-center gap-1 rounded border border-[#9900ff]/40 px-2 py-1 text-[11px] font-medium text-[#7d00d1] hover:bg-[#9900ff]/15 dark:text-purple-300"
                                                                    >
                                                                        <Pencil className="h-3 w-3" />
                                                                        Edit
                                                                    </button>
                                                                )}

                                                                {canDeleteSurat && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            handleDeleteIncoming(item)
                                                                        }
                                                                        className="inline-flex items-center gap-1 rounded border border-red-500/40 px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-600/15 dark:text-red-400"
                                                                    >
                                                                        <Trash2 className="h-3 w-3" />
                                                                        Hapus
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    )}
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* ========================================================= */}
                {/* TAB 3: DISPOSISI SURAT                                    */}
                {/* ========================================================= */}
                {activeTab === 'disposisi-surat' && (
                    <div className="rounded-xl border border-[#9900ff]/25 bg-card p-6 shadow-sm">
                        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div className="flex items-center gap-2.5">
                                <FileCheck2 className="h-5 w-5 text-[#9900ff]" />
                                <div>
                                    <h2 className="text-lg font-bold">
                                        Daftar Disposisi Surat ({filteredDisposed.length})
                                    </h2>
                                    <p className="text-xs text-muted-foreground">
                                        Surat yang telah didisposisi pimpinan otomatis menyisipkan 1 halaman Lembar Disposisi F4 pada halaman pertama berkas PDF.
                                    </p>
                                </div>
                            </div>

                            <div className="relative">
                                <Search className="absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
                                <input
                                    type="text"
                                    placeholder="Cari ID disposisi, nomor, asal surat..."
                                    value={dispositionSearch}
                                    onChange={(e) => setDispositionSearch(e.target.value)}
                                    className="rounded-lg border bg-background py-1.5 pr-3 pl-9 text-sm focus:border-[#9900ff] focus:outline-none"
                                />
                            </div>
                        </div>

                        <div className="overflow-x-auto rounded-lg border">
                            <table className="w-full border-collapse text-left text-xs">
                                <thead className="bg-[#3d0066] text-[11px] font-bold uppercase tracking-wider text-white">
                                    <tr>
                                        <th className="border-r border-purple-400/30 px-3 py-3">
                                            ID Disposisi
                                        </th>
                                        <th className="border-r border-purple-400/30 px-3 py-3">
                                            Nomor Surat
                                        </th>
                                        <th className="whitespace-nowrap border-r border-purple-400/30 px-3 py-3 text-center">
                                            Tanggal Surat
                                        </th>
                                        <th className="min-w-[170px] border-r border-purple-400/30 px-3 py-3">
                                            Asal Surat
                                        </th>
                                        <th className="min-w-[220px] border-r border-purple-400/30 px-3 py-3">
                                            Perihal
                                        </th>
                                        <th className="min-w-[200px] border-r border-purple-400/30 px-3 py-3">
                                            Tujuan Disposisi
                                        </th>
                                        <th className="border-r border-purple-400/30 px-3 py-3 text-center">
                                            Lihat Surat
                                        </th>
                                        {canManageDisposition && (
                                            <th className="px-3 py-3 text-right">Aksi</th>
                                        )}
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {filteredDisposed.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={canManageDisposition ? 8 : 7}
                                                className="px-4 py-10 text-center text-sm text-muted-foreground"
                                            >
                                                Belum ada surat yang didisposisi oleh pimpinan.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredDisposed.map((item) => {
                                            const mergedUrl =
                                                item.disposed_file_url ?? item.file_url;

                                            return (
                                                <tr
                                                    key={item.id}
                                                    className="align-top hover:bg-muted/40"
                                                >
                                                    <td className="border-r px-3 py-3 font-mono font-bold text-[#7d00d1] dark:text-purple-300">
                                                        {item.disposition_code ?? '-'}
                                                    </td>
                                                    <td className="border-r px-3 py-3 font-mono font-medium">
                                                        {item.letter_number}
                                                    </td>
                                                    <td className="whitespace-nowrap border-r px-3 py-3 text-center">
                                                        {formatDateID(item.letter_date)}
                                                    </td>
                                                    <td className="border-r px-3 py-3 font-semibold text-foreground">
                                                        {item.sender_address}
                                                    </td>
                                                    <td className="border-r px-3 py-3 leading-relaxed">
                                                        {item.subject}
                                                    </td>
                                                    <td className="border-r px-3 py-3">
                                                        {item.disposition_recipients &&
                                                        item.disposition_recipients.length > 0 ? (
                                                            <div className="flex flex-wrap gap-1">
                                                                {item.disposition_recipients.map(
                                                                    (rec) => (
                                                                        <span
                                                                            key={rec}
                                                                            className="rounded-md border border-[#9900ff]/30 bg-[#9900ff]/10 px-2 py-0.5 text-[11px] font-medium text-[#7d00d1] dark:text-purple-200"
                                                                        >
                                                                            {rec}
                                                                        </span>
                                                                    ),
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <span className="text-muted-foreground">
                                                                {item.disposition_target || '-'}
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="border-r px-3 py-3 text-center">
                                                        {mergedUrl ? (
                                                            <a
                                                                href={mergedUrl}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-xs hover:bg-emerald-700"
                                                            >
                                                                <FileText className="h-3.5 w-3.5" />
                                                                Lihat Surat
                                                            </a>
                                                        ) : (
                                                            <span className="text-muted-foreground">
                                                                -
                                                            </span>
                                                        )}
                                                    </td>
                                                    {canManageDisposition && (
                                                        <td className="px-3 py-3 text-right">
                                                            <div className="inline-flex items-center justify-end gap-1">
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        openDispositionModal(item)
                                                                    }
                                                                    className="inline-flex items-center gap-1 rounded border border-[#9900ff]/40 px-2 py-1 text-[11px] font-medium text-[#7d00d1] hover:bg-[#9900ff]/15 dark:text-purple-300"
                                                                >
                                                                    <Pencil className="h-3 w-3" />
                                                                    Edit
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleClearDisposition(item)
                                                                    }
                                                                    className="inline-flex items-center gap-1 rounded border border-red-500/40 px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-600/15 dark:text-red-400"
                                                                >
                                                                    <Trash2 className="h-3 w-3" />
                                                                    Hapus
                                                                </button>
                                                            </div>
                                                        </td>
                                                    )}
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* ========================================================= */}
                {/* TAB 4: AGENDA SURAT KELUAR + TTD BASAH + PENOMORAN        */}
                {/* ========================================================= */}
                {activeTab === 'surat-keluar' && (
                    <div className="rounded-xl border border-[#9900ff]/25 bg-card p-6 shadow-sm">
                        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div className="flex items-center gap-2.5">
                                <Send className="h-5 w-5 text-[#9900ff]" />
                                <div>
                                    <h2 className="text-lg font-bold">Buku Agenda Surat Keluar</h2>
                                    <p className="text-xs text-muted-foreground">
                                        Alur: Unggah Draf → Notifikasi Penandatangan → TTD Basah → Konfirmasi Sudah TTD → Penomoran Resmi.
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <div className="relative">
                                    <Search className="absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
                                    <input
                                        type="text"
                                        placeholder="Cari ID, kategori, tujuan, nomor, perihal..."
                                        value={outgoingSearch}
                                        onChange={(e) => setOutgoingSearch(e.target.value)}
                                        className="rounded-lg border bg-background py-1.5 pr-3 pl-9 text-sm focus:border-[#9900ff] focus:outline-none"
                                    />
                                </div>

                                {canCreateSurat && (
                                    <button
                                        type="button"
                                        onClick={openCreateOutgoingModal}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#9900ff] px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-[#7d00d1]"
                                    >
                                        <Plus className="h-4 w-4" />
                                        Tambah Surat Keluar
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="overflow-x-auto rounded-lg border">
                            <table className="w-full border-collapse text-left text-xs">
                                <thead className="bg-[#3d0066] text-[11px] font-bold uppercase tracking-wider text-white">
                                    <tr>
                                        <th className="whitespace-nowrap border-r border-purple-400/30 px-3 py-3">
                                            ID & Kategori
                                        </th>
                                        <th className="min-w-[160px] border-r border-purple-400/30 px-3 py-3">
                                            Penandatangan
                                        </th>
                                        <th className="min-w-[160px] border-r border-purple-400/30 px-3 py-3">
                                            Alamat Tujuan
                                        </th>
                                        <th className="whitespace-nowrap border-r border-purple-400/30 px-3 py-3 text-center">
                                            Tgl Surat
                                        </th>
                                        <th className="min-w-[200px] border-r border-purple-400/30 px-3 py-3">
                                            Perihal & No. Resmi
                                        </th>
                                        <th className="border-r border-purple-400/30 px-3 py-3 text-center">
                                            Status TTD
                                        </th>
                                        <th className="border-r border-purple-400/30 px-3 py-3 text-center">
                                            Berkas
                                        </th>
                                        <th className="px-3 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {filteredOutgoing.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={8}
                                                className="px-4 py-10 text-center text-sm text-muted-foreground"
                                            >
                                                Belum ada catatan Surat Keluar.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredOutgoing.map((item) => {
                                            const badge = getOutgoingStatusBadge(item.status);
                                            const canAssignNumber =
                                                canNumberOutgoing &&
                                                (item.status === 'sudah_ttd' ||
                                                    item.status === 'bernomor');

                                            return (
                                                <tr
                                                    key={item.id}
                                                    className="align-top hover:bg-muted/40"
                                                >
                                                    <td className="border-r px-3 py-3">
                                                        <div className="font-mono font-bold text-[#7d00d1] dark:text-purple-300">
                                                            {item.letter_code ?? '-'}
                                                        </div>
                                                        <span className="mt-1 inline-block rounded-full border border-[#9900ff]/30 bg-[#9900ff]/10 px-2 py-0.5 text-[10px] font-semibold text-[#7d00d1] dark:text-purple-200">
                                                            {item.category_name}
                                                        </span>
                                                    </td>
                                                    <td className="border-r px-3 py-3">
                                                        <div className="font-semibold text-foreground">
                                                            {item.signer_title}
                                                        </div>
                                                        {item.signer_name && (
                                                            <div className="text-[11px] text-muted-foreground">
                                                                {item.signer_name}
                                                            </div>
                                                        )}
                                                        {item.downloaded_at && (
                                                            <div className="mt-1 text-[10px] text-sky-600 dark:text-sky-400">
                                                                Diunduh: {item.downloaded_at}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="border-r px-3 py-3 font-medium text-foreground">
                                                        {item.recipient_address}
                                                    </td>
                                                    <td className="whitespace-nowrap border-r px-3 py-3 text-center">
                                                        {formatDateID(item.letter_date)}
                                                    </td>
                                                    <td className="border-r px-3 py-3">
                                                        <div className="leading-relaxed text-foreground">
                                                            {item.subject}
                                                        </div>
                                                        {item.official_letter_number && (
                                                            <div className="mt-1 inline-flex items-center gap-1 rounded bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                                                                <Hash className="h-3 w-3" />
                                                                {item.official_letter_number}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="border-r px-3 py-3 text-center">
                                                        <span
                                                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${badge.className}`}
                                                        >
                                                            {badge.label}
                                                        </span>
                                                        {item.signed_at && (
                                                            <div className="mt-1 text-[10px] text-muted-foreground">
                                                                TTD: {item.signed_at}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="border-r px-3 py-3 text-center">
                                                        <div className="flex flex-col items-center gap-1">
                                                            {item.file_url ? (
                                                                <a
                                                                    href={`/sekretariat/surat-keluar/${item.id}/download`}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="inline-flex items-center gap-1 rounded border border-[#9900ff]/40 bg-[#9900ff]/10 px-2 py-1 text-[11px] font-semibold text-[#7d00d1] hover:bg-[#9900ff]/20 dark:text-purple-300"
                                                                >
                                                                    <FileText className="h-3 w-3" />
                                                                    Lihat Surat
                                                                </a>
                                                            ) : (
                                                                <span className="text-muted-foreground">
                                                                    -
                                                                </span>
                                                            )}

                                                            {item.signed_file_url && (
                                                                <a
                                                                    href={item.signed_file_url}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                                                                >
                                                                    <FileText className="h-3 w-3" />
                                                                    Scan TTD
                                                                </a>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-3 py-3 text-right">
                                                        <div className="flex flex-col items-end gap-1">
                                                            {item.can_confirm_ttd && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleConfirmSigned(item)
                                                                    }
                                                                    className="inline-flex items-center gap-1 rounded bg-sky-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-sky-700"
                                                                >
                                                                    <FileSignature className="h-3 w-3" />
                                                                    Konfirmasi Sudah TTD
                                                                </button>
                                                            )}

                                                            {canAssignNumber && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        openNumberModal(item)
                                                                    }
                                                                    className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                                                                >
                                                                    <Hash className="h-3 w-3" />
                                                                    {item.status === 'bernomor'
                                                                        ? 'Ubah Nomor'
                                                                        : 'Beri Nomor Resmi'}
                                                                </button>
                                                            )}

                                                            {canEditSurat && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        openEditOutgoingModal(item)
                                                                    }
                                                                    className="inline-flex items-center gap-1 rounded border border-[#9900ff]/40 px-2 py-1 text-[11px] font-medium text-[#7d00d1] hover:bg-[#9900ff]/15 dark:text-purple-300"
                                                                >
                                                                    <Pencil className="h-3 w-3" />
                                                                    Edit
                                                                </button>
                                                            )}

                                                            {canDeleteSurat && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleDeleteOutgoing(item)
                                                                    }
                                                                    className="inline-flex items-center gap-1 rounded border border-red-500/40 px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-600/15 dark:text-red-400"
                                                                >
                                                                    <Trash2 className="h-3 w-3" />
                                                                    Hapus
                                                                </button>
                                                            )}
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
                )}

                {/* ========================================================= */}
                {/* TAB 5: TAMBAH KATEGORI SURAT KELUAR                       */}
                {/* ========================================================= */}
                {activeTab === 'kategori-surat-keluar' && (
                    <div className="rounded-xl border border-[#9900ff]/25 bg-card p-6 shadow-sm">
                        <div className="mb-5 flex items-center gap-2.5 border-b pb-3">
                            <Tags className="h-5 w-5 text-[#9900ff]" />
                            <div>
                                <h2 className="text-lg font-bold">
                                    Manajemen Kategori Surat Keluar
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    Kategori yang ditambahkan di sini akan otomatis muncul pada dropdown form unggah Surat Keluar.
                                </p>
                            </div>
                        </div>

                        {canManageOutgoingCategory ? (
                            <div className="grid gap-6 md:grid-cols-2">
                                <form
                                    onSubmit={handleSubmitCategory}
                                    className="rounded-xl border bg-muted/20 p-4"
                                >
                                    <label className="mb-1.5 block text-xs font-semibold">
                                        Nama Kategori Baru *
                                    </label>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            required
                                            value={categoryForm.data.name}
                                            onChange={(e) =>
                                                categoryForm.setData('name', e.target.value)
                                            }
                                            placeholder="Contoh: Surat Undangan, Surat Tugas, PKS..."
                                            className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:border-[#9900ff] focus:outline-none"
                                        />
                                        <button
                                            type="submit"
                                            disabled={categoryForm.processing}
                                            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#9900ff] px-4 py-2 text-sm font-semibold text-white hover:bg-[#7d00d1] disabled:opacity-50"
                                        >
                                            <Plus className="h-4 w-4" />
                                            Simpan
                                        </button>
                                    </div>
                                    {categoryForm.errors.name && (
                                        <p className="mt-1.5 text-xs text-red-500">
                                            {categoryForm.errors.name}
                                        </p>
                                    )}
                                </form>

                                <div className="overflow-hidden rounded-xl border">
                                    <table className="w-full text-left text-xs">
                                        <thead className="bg-[#3d0066] text-white">
                                            <tr>
                                                <th className="px-3 py-2.5">Nama Kategori</th>
                                                <th className="px-3 py-2.5 text-right">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {outgoingCategories.length === 0 ? (
                                                <tr>
                                                    <td
                                                        colSpan={2}
                                                        className="px-3 py-6 text-center text-muted-foreground"
                                                    >
                                                        Belum ada kategori surat keluar.
                                                    </td>
                                                </tr>
                                            ) : (
                                                outgoingCategories.map((cat) => (
                                                    <tr
                                                        key={cat.id}
                                                        className="hover:bg-muted/40"
                                                    >
                                                        <td className="px-3 py-2.5 font-semibold">
                                                            {cat.name}
                                                        </td>
                                                        <td className="px-3 py-2.5 text-right">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleDeleteCategory(cat)
                                                                }
                                                                className="inline-flex items-center gap-1 rounded border border-red-500/40 px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-600/15 dark:text-red-400"
                                                            >
                                                                <Trash2 className="h-3 w-3" />
                                                                Hapus
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        ) : (
                            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                                Hanya SuperAdmin, AdminSurat, dan AdminSekretariat yang dapat mengelola kategori surat keluar.
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'arsip' && (
                    <div className="rounded-xl border border-[#9900ff]/25 bg-card p-6 shadow-sm">
                        <div className="mb-4 flex items-center gap-2.5 border-b pb-3">
                            <Archive className="h-5 w-5 text-[#9900ff]" />
                            <div>
                                <h2 className="text-lg font-bold">Manajemen Arsip</h2>
                                <p className="text-xs text-muted-foreground">
                                    Penyimpanan berkas digital, kode klasifikasi arsip, dan lokasi penyimpanan fisik.
                                </p>
                            </div>
                        </div>
                        <div className="rounded-lg border border-dashed border-[#9900ff]/30 p-10 text-center text-sm text-muted-foreground">
                            Modul Manajemen Arsip siap dikembangkan berikutnya.
                        </div>
                    </div>
                )}

                {activeTab === 'sigenduk' && (
                    <div className="rounded-xl border border-[#9900ff]/25 bg-card p-6 shadow-sm">
                        <div className="mb-4 flex items-center gap-2.5 border-b pb-3">
                            <CalendarDays className="h-5 w-5 text-[#9900ff]" />
                            <div>
                                <h2 className="text-lg font-bold">
                                    SiGenduk — Sistem Informasi Agenda Dukcapil
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    Jadwal kegiatan dinas, undangan rapat, dan penugasan pegawai.
                                </p>
                            </div>
                        </div>
                        <div className="rounded-lg border border-dashed border-[#9900ff]/30 p-10 text-center text-sm text-muted-foreground">
                            Modul SiGenduk siap dikembangkan berikutnya.
                        </div>
                    </div>
                )}
            </div>

            {/* ================================================================= */}
            {/* MODAL TAMBAH / EDIT PEGAWAI                                       */}
            {/* ================================================================= */}
            {showEmployeeModal && canManageAdmin && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
                    <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#9900ff]/40 bg-card p-6 shadow-xl">
                        <div className="mb-4 flex items-center justify-between border-b pb-3">
                            <div>
                                <h3 className="text-lg font-bold">
                                    {editingEmployee ? 'Edit Data Pegawai' : 'Tambah Data Pegawai'}
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                    Tautkan Akun Login pada Kepala Dinas, Sekretaris Dinas, & Kepala Bidang agar notifikasi disposisi surat otomatis terkirim ke komputer masing-masing.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowEmployeeModal(false)}
                                className="rounded p-1 hover:bg-muted"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmitEmployee} className="space-y-4 text-sm">
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        NIP {isJasaKerjaSelected ? '(Opsional untuk Jasa Kerja)' : '*'}
                                    </label>
                                    <input
                                        type="text"
                                        required={!isJasaKerjaSelected}
                                        value={employeeForm.data.nip}
                                        onChange={(e) =>
                                            employeeForm.setData('nip', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2 font-mono focus:border-[#9900ff] focus:outline-none"
                                    />
                                    {employeeForm.errors.nip && (
                                        <p className="mt-1 text-xs text-red-500">
                                            {employeeForm.errors.nip}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Nama Pegawai *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={employeeForm.data.name}
                                        onChange={(e) =>
                                            employeeForm.setData('name', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2 focus:border-[#9900ff] focus:outline-none"
                                    />
                                    {employeeForm.errors.name && (
                                        <p className="mt-1 text-xs text-red-500">
                                            {employeeForm.errors.name}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Tanggal Lahir *
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={employeeForm.data.birth_date}
                                        onChange={(e) =>
                                            employeeForm.setData('birth_date', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2 focus:border-[#9900ff] focus:outline-none"
                                    />
                                    {employeeForm.errors.birth_date && (
                                        <p className="mt-1 text-xs text-red-500">
                                            {employeeForm.errors.birth_date}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        TMT {hasNipInput ? '*' : '(Opsional)'}
                                    </label>
                                    <input
                                        type="date"
                                        required={hasNipInput}
                                        value={employeeForm.data.tmt}
                                        onChange={(e) =>
                                            employeeForm.setData('tmt', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2 focus:border-[#9900ff] focus:outline-none"
                                    />
                                    {employeeForm.errors.tmt && (
                                        <p className="mt-1 text-xs text-red-500">
                                            {employeeForm.errors.tmt}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Pangkat
                                    </label>
                                    <input
                                        type="text"
                                        value={employeeForm.data.rank}
                                        onChange={(e) =>
                                            employeeForm.setData('rank', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2 focus:border-[#9900ff] focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Golongan
                                    </label>
                                    <input
                                        type="text"
                                        value={employeeForm.data.grade}
                                        onChange={(e) =>
                                            employeeForm.setData('grade', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2 focus:border-[#9900ff] focus:outline-none"
                                    />
                                </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Status Pegawai / Jabatan *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={employeeForm.data.position}
                                        onChange={(e) =>
                                            employeeForm.setData('position', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2 focus:border-[#9900ff] focus:outline-none"
                                    />
                                    {employeeForm.errors.position && (
                                        <p className="mt-1 text-xs text-red-500">
                                            {employeeForm.errors.position}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Keterangan *
                                    </label>
                                    <select
                                        required
                                        value={employeeForm.data.employment_type}
                                        onChange={(e) =>
                                            employeeForm.setData(
                                                'employment_type',
                                                e.target.value as EmploymentType,
                                            )
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2 focus:border-[#9900ff] focus:outline-none"
                                    >
                                        <option value="PNS">PNS</option>
                                        <option value="P3K Penuh Waktu">P3K Penuh Waktu</option>
                                        <option value="P3K Paruh Waktu">P3K Paruh Waktu</option>
                                        <option value="Jasa Kerja">Jasa Kerja</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    Akun Login Terhubung (Opsional — Wajib untuk Kadin, Sekdin, & Kabid)
                                </label>
                                <select
                                    value={employeeForm.data.user_id}
                                    onChange={(e) =>
                                        employeeForm.setData('user_id', e.target.value)
                                    }
                                    className="w-full rounded-lg border bg-background px-3 py-2 focus:border-[#9900ff] focus:outline-none"
                                >
                                    <option value="">-- Tidak ditautkan ke akun login --</option>
                                    {availableUsers.map((u) => (
                                        <option key={u.id} value={u.id}>
                                            {u.name} ({u.email})
                                        </option>
                                    ))}
                                </select>
                                {employeeForm.errors.user_id && (
                                    <p className="mt-1 text-xs text-red-500">
                                        {employeeForm.errors.user_id}
                                    </p>
                                )}
                            </div>

                            <div className="flex justify-end gap-2 pt-3">
                                <button
                                    type="button"
                                    onClick={() => setShowEmployeeModal(false)}
                                    className="rounded-lg border px-4 py-2 text-xs font-medium"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={employeeForm.processing}
                                    className="rounded-lg bg-[#9900ff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7d00d1] disabled:opacity-50"
                                >
                                    {editingEmployee ? 'Simpan Perubahan' : 'Simpan Pegawai'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ================================================================= */}
            {/* MODAL TAMBAH / EDIT SURAT MASUK                                   */}
            {/* ================================================================= */}
            {showIncomingModal && (canCreateSurat || canEditSurat) && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
                    <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#9900ff]/40 bg-card p-6 shadow-xl">
                        <div className="mb-4 flex items-center justify-between border-b pb-3">
                            <div>
                                <h3 className="text-lg font-bold">
                                    {editingIncoming
                                        ? 'Edit Agenda Surat Masuk'
                                        : 'Tambah Agenda Surat Masuk Baru'}
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                    Surat masuk baru otomatis mengirim Show Message bersuara ke Kepala Dinas & Sekretaris Dinas.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowIncomingModal(false)}
                                className="rounded p-1 hover:bg-muted"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmitIncoming} className="space-y-4 text-sm">
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Lampiran (LAMP)
                                    </label>
                                    <input
                                        type="text"
                                        value={incomingForm.data.attachment}
                                        onChange={(e) =>
                                            incomingForm.setData('attachment', e.target.value)
                                        }
                                        placeholder="Contoh: 1 Bendel / -"
                                        className="w-full rounded-lg border bg-background px-3 py-2 focus:border-[#9900ff] focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Tanggal Surat (TGL) *
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={incomingForm.data.letter_date}
                                        onChange={(e) =>
                                            incomingForm.setData('letter_date', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2 focus:border-[#9900ff] focus:outline-none"
                                    />
                                </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Alamat Pengirim / Asal Surat *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={incomingForm.data.sender_address}
                                        onChange={(e) =>
                                            incomingForm.setData('sender_address', e.target.value)
                                        }
                                        placeholder="Contoh: Kemendagri / Setda Kab. Tulungagung"
                                        className="w-full rounded-lg border bg-background px-3 py-2 focus:border-[#9900ff] focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Nomor Surat (Isian Manual) *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={incomingForm.data.letter_number}
                                        onChange={(e) =>
                                            incomingForm.setData('letter_number', e.target.value)
                                        }
                                        placeholder="Ketik nomor surat sesuai dokumen fisik"
                                        className="w-full rounded-lg border bg-background px-3 py-2 font-mono focus:border-[#9900ff] focus:outline-none"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium">Perihal *</label>
                                <textarea
                                    rows={3}
                                    required
                                    value={incomingForm.data.subject}
                                    onChange={(e) =>
                                        incomingForm.setData('subject', e.target.value)
                                    }
                                    className="w-full rounded-lg border bg-background px-3 py-2 focus:border-[#9900ff] focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    Unggah File Dokumen Surat Masuk (.pdf, .doc, .docx, .xls, .xlsx)
                                </label>
                                <input
                                    type="file"
                                    accept=".pdf,.doc,.docx,.xls,.xlsx"
                                    onChange={handleIncomingFileChange}
                                    className="w-full rounded-lg border bg-background px-3 py-2 text-xs file:mr-3 file:rounded file:border-0 file:bg-[#9900ff] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white"
                                />
                                <small className="mt-1 block text-xs text-muted-foreground">
                                    Format: PDF, DOC, DOCX, XLS, XLSX. Maksimal File Yang Diunggah 10 Mega Byte
                                </small>
                                {incomingForm.errors.file && (
                                    <p className="mt-1 text-xs font-medium text-red-500">
                                        {incomingForm.errors.file}
                                    </p>
                                )}
                            </div>

                            <div className="flex justify-end gap-2 pt-3">
                                <button
                                    type="button"
                                    onClick={() => setShowIncomingModal(false)}
                                    className="rounded-lg border px-4 py-2 text-xs font-medium"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={incomingForm.processing}
                                    className="rounded-lg bg-[#9900ff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7d00d1] disabled:opacity-50"
                                >
                                    {editingIncoming ? 'Simpan Perubahan' : 'Simpan & Kirim ke Pimpinan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ================================================================= */}
            {/* MODAL FORM LEMBAR DISPOSISI RESMI PIMPINAN (F4 PUTIH BERSIH)      */}
            {/* ================================================================= */}
            {disposingLetter && canManageDisposition && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
                    <div className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#9900ff]/40 bg-card p-6 shadow-2xl">
                        <div className="mb-4 flex items-center justify-between border-b pb-3">
                            <div>
                                <h3 className="text-lg font-bold">
                                    Lembar Disposisi Pimpinan — Dispendukcapil Tulungagung
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                    Saat disimpan, sistem menyisipkan 1 halaman Lembar Disposisi ukuran F4 (latar putih bersih) di halaman 1 file surat.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDisposingLetter(null)}
                                className="rounded p-1 hover:bg-muted"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="mb-4 grid gap-3 rounded-xl border bg-muted/40 p-3.5 text-xs sm:grid-cols-2">
                            <div className="space-y-1">
                                <div>
                                    <span className="font-semibold">Surat dari:</span>{' '}
                                    {disposingLetter.sender_address}
                                </div>
                                <div>
                                    <span className="font-semibold">No. Surat:</span>{' '}
                                    <span className="font-mono">{disposingLetter.letter_number}</span>
                                </div>
                                <div>
                                    <span className="font-semibold">Tgl. Surat:</span>{' '}
                                    {formatDateID(disposingLetter.letter_date)}
                                </div>
                            </div>
                            <div className="space-y-1">
                                <div>
                                    <span className="font-semibold">Perihal:</span>{' '}
                                    {disposingLetter.subject}
                                </div>
                            </div>
                        </div>

                        <form onSubmit={handleSubmitDisposition} className="space-y-4 text-sm">
                            <div className="grid gap-4 rounded-xl border p-3.5 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold">
                                        Diterima Tgl.
                                    </label>
                                    <input
                                        type="date"
                                        value={dispositionForm.data.received_date}
                                        onChange={(e) =>
                                            dispositionForm.setData('received_date', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-1.5 text-xs focus:border-[#9900ff] focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-xs font-semibold">
                                        Sifat Surat
                                    </label>
                                    <div className="flex flex-wrap gap-3 pt-1">
                                        {URGENCY_OPTIONS.map((urg) => (
                                            <label
                                                key={urg}
                                                className="flex cursor-pointer items-center gap-1.5 text-xs"
                                            >
                                                <input
                                                    type="radio"
                                                    name="urgency"
                                                    checked={dispositionForm.data.urgency === urg}
                                                    onChange={() =>
                                                        dispositionForm.setData('urgency', urg)
                                                    }
                                                    className="text-[#9900ff]"
                                                />
                                                <span>{urg}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="rounded-xl border p-3.5">
                                    <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#7d00d1] dark:text-purple-300">
                                        Teruskan kepada Sdr. :
                                    </label>
                                    <div className="space-y-2">
                                        {DISPOSITION_RECIPIENT_OPTIONS.map((opt) => {
                                            const checked =
                                                dispositionForm.data.recipients.includes(opt);
                                            return (
                                                <label
                                                    key={opt}
                                                    className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2 text-xs transition-colors ${
                                                        checked
                                                            ? 'border-[#9900ff] bg-[#9900ff]/10 font-medium'
                                                            : 'hover:bg-muted/50'
                                                    }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() => toggleRecipientOption(opt)}
                                                        className="mt-0.5 rounded text-[#9900ff]"
                                                    />
                                                    <span>{opt}</span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="rounded-xl border p-3.5">
                                    <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#7d00d1] dark:text-purple-300">
                                        Dengan hormat harap :
                                    </label>
                                    <div className="space-y-2">
                                        {DISPOSITION_ACTION_OPTIONS.map((act) => {
                                            const checked =
                                                dispositionForm.data.actions.includes(act);
                                            return (
                                                <label
                                                    key={act}
                                                    className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2 text-xs transition-colors ${
                                                        checked
                                                            ? 'border-[#9900ff] bg-[#9900ff]/10 font-medium'
                                                            : 'hover:bg-muted/50'
                                                    }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() => toggleActionOption(act)}
                                                        className="rounded text-[#9900ff]"
                                                    />
                                                    <span>{act}</span>
                                                </label>
                                            );
                                        })}

                                        <input
                                            type="text"
                                            value={dispositionForm.data.custom_action_1}
                                            onChange={(e) =>
                                                dispositionForm.setData(
                                                    'custom_action_1',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Harapan tambahan 1 (opsional)..."
                                            className="w-full rounded-lg border bg-background px-2.5 py-1.5 text-xs focus:border-[#9900ff] focus:outline-none"
                                        />

                                        <input
                                            type="text"
                                            value={dispositionForm.data.custom_action_2}
                                            onChange={(e) =>
                                                dispositionForm.setData(
                                                    'custom_action_2',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Harapan tambahan 2 (opsional)..."
                                            className="w-full rounded-lg border bg-background px-2.5 py-1.5 text-xs focus:border-[#9900ff] focus:outline-none"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold">
                                    Catatan Disposisi :
                                </label>
                                <textarea
                                    rows={4}
                                    value={dispositionForm.data.notes}
                                    onChange={(e) =>
                                        dispositionForm.setData('notes', e.target.value)
                                    }
                                    placeholder="Tuliskan catatan / arahan pimpinan di sini..."
                                    className="w-full rounded-lg border bg-background px-3 py-2 focus:border-[#9900ff] focus:outline-none"
                                />
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                    Penandatangan pada Lembar Disposisi:{' '}
                                    <strong>{leaderContext.position}</strong> —{' '}
                                    <strong>{leaderContext.name}</strong>
                                </p>
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setDisposingLetter(null)}
                                    className="rounded-lg border px-4 py-2 text-xs font-medium"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={dispositionForm.processing}
                                    className="rounded-lg bg-[#9900ff] px-5 py-2 text-xs font-semibold text-white hover:bg-[#7d00d1] disabled:opacity-50"
                                >
                                    {dispositionForm.processing
                                        ? 'Membuat Lembar Disposisi F4...'
                                        : 'Simpan Disposisi & Sisipkan Halaman F4'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ================================================================= */}
            {/* MODAL TAMBAH / EDIT SURAT KELUAR                                  */}
            {/* ================================================================= */}
            {showOutgoingModal && (canCreateSurat || canEditSurat) && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
                    <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#9900ff]/40 bg-card p-6 shadow-xl">
                        <div className="mb-4 flex items-center justify-between border-b pb-3">
                            <div>
                                <h3 className="text-lg font-bold">
                                    {editingOutgoing
                                        ? 'Edit Agenda Surat Keluar'
                                        : 'Tambah Agenda Surat Keluar Baru'}
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                    Notifikasi otomatis akan dikirim ke Pejabat Penandatangan yang dipilih.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowOutgoingModal(false)}
                                className="rounded p-1 hover:bg-muted"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmitOutgoing} className="space-y-4 text-sm">
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Kategori Surat Keluar *
                                    </label>
                                    <select
                                        required
                                        value={outgoingForm.data.category_id}
                                        onChange={(e) =>
                                            outgoingForm.setData('category_id', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2 focus:border-[#9900ff] focus:outline-none"
                                    >
                                        <option value="">-- Pilih Kategori --</option>
                                        {outgoingCategories.map((cat) => (
                                            <option key={cat.id} value={cat.id}>
                                                {cat.name}
                                            </option>
                                        ))}
                                    </select>
                                    {outgoingForm.errors.category_id && (
                                        <p className="mt-1 text-xs text-red-500">
                                            {outgoingForm.errors.category_id}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Pejabat Penandatangan *
                                    </label>
                                    <select
                                        required
                                        value={outgoingForm.data.signer_title}
                                        onChange={(e) =>
                                            outgoingForm.setData('signer_title', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2 focus:border-[#9900ff] focus:outline-none"
                                    >
                                        {signerOptions.map((opt) => (
                                            <option key={opt} value={opt}>
                                                {opt}
                                            </option>
                                        ))}
                                    </select>
                                    {outgoingForm.errors.signer_title && (
                                        <p className="mt-1 text-xs text-red-500">
                                            {outgoingForm.errors.signer_title}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Tanggal Surat Keluar (TGL) *
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={outgoingForm.data.letter_date}
                                        onChange={(e) =>
                                            outgoingForm.setData('letter_date', e.target.value)
                                        }
                                        className="w-full rounded-lg border bg-background px-3 py-2 focus:border-[#9900ff] focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium">
                                        Nomor Petunjuk (Isian Manual)
                                    </label>
                                    <input
                                        type="text"
                                        value={outgoingForm.data.guide_number}
                                        onChange={(e) =>
                                            outgoingForm.setData('guide_number', e.target.value)
                                        }
                                        placeholder="Ketik nomor petunjuk manual"
                                        className="w-full rounded-lg border bg-background px-3 py-2 font-mono focus:border-[#9900ff] focus:outline-none"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    Alamat Tujuan *
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={outgoingForm.data.recipient_address}
                                    onChange={(e) =>
                                        outgoingForm.setData('recipient_address', e.target.value)
                                    }
                                    className="w-full rounded-lg border bg-background px-3 py-2 focus:border-[#9900ff] focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium">Perihal *</label>
                                <textarea
                                    rows={3}
                                    required
                                    value={outgoingForm.data.subject}
                                    onChange={(e) =>
                                        outgoingForm.setData('subject', e.target.value)
                                    }
                                    className="w-full rounded-lg border bg-background px-3 py-2 focus:border-[#9900ff] focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    Keterangan (KET)
                                </label>
                                <input
                                    type="text"
                                    value={outgoingForm.data.notes}
                                    onChange={(e) => outgoingForm.setData('notes', e.target.value)}
                                    className="w-full rounded-lg border bg-background px-3 py-2 focus:border-[#9900ff] focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    Unggah Draf Dokumen Surat Keluar{' '}
                                    {editingOutgoing ? '(Opsional jika tidak diganti)' : '*'}
                                </label>
                                <input
                                    type="file"
                                    required={!editingOutgoing}
                                    accept=".pdf,.doc,.docx,.xls,.xlsx"
                                    onChange={handleOutgoingFileChange}
                                    className="w-full rounded-lg border bg-background px-3 py-2 text-xs file:mr-3 file:rounded file:border-0 file:bg-[#9900ff] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white"
                                />
                                <small className="mt-1 block text-xs text-muted-foreground">
                                    Format: PDF, DOC, DOCX, XLS, XLSX. Maksimal File Yang Diunggah 10 Mega Byte
                                </small>
                                {outgoingForm.errors.file && (
                                    <p className="mt-1 text-xs font-medium text-red-500">
                                        {outgoingForm.errors.file}
                                    </p>
                                )}
                            </div>

                            <div className="flex justify-end gap-2 pt-3">
                                <button
                                    type="button"
                                    onClick={() => setShowOutgoingModal(false)}
                                    className="rounded-lg border px-4 py-2 text-xs font-medium"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={outgoingForm.processing}
                                    className="rounded-lg bg-[#9900ff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7d00d1] disabled:opacity-50"
                                >
                                    {editingOutgoing
                                        ? 'Simpan Perubahan'
                                        : 'Simpan & Kirim Notifikasi TTD'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ================================================================= */}
            {/* MODAL INPUT NOMOR SURAT RESMI (SETELAH KONFIRMASI SUDAH TTD)      */}
            {/* ================================================================= */}
            {numberingOutgoing && canNumberOutgoing && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
                    <div className="w-full max-w-lg rounded-2xl border border-emerald-500/40 bg-card p-6 shadow-xl">
                        <div className="mb-4 flex items-center justify-between border-b pb-3">
                            <div>
                                <h3 className="text-lg font-bold">
                                    Penomoran Resmi Surat Keluar
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                    ID: <strong>{numberingOutgoing.letter_code}</strong> —{' '}
                                    {numberingOutgoing.subject}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setNumberingOutgoing(null)}
                                className="rounded p-1 hover:bg-muted"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmitNumber} className="space-y-4 text-sm">
                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    Nomor Surat Resmi *
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={numberForm.data.official_letter_number}
                                    onChange={(e) =>
                                        numberForm.setData(
                                            'official_letter_number',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Contoh: 470/123/407.114/2026"
                                    className="w-full rounded-lg border bg-background px-3 py-2 font-mono focus:border-emerald-500 focus:outline-none"
                                />
                                {numberForm.errors.official_letter_number && (
                                    <p className="mt-1 text-xs text-red-500">
                                        {numberForm.errors.official_letter_number}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    Unggah Scan Dokumen Bertanda Tangan Basah (Opsional)
                                </label>
                                <input
                                    type="file"
                                    accept=".pdf,.doc,.docx,.xls,.xlsx"
                                    onChange={(e) =>
                                        numberForm.setData(
                                            'signed_file',
                                            e.target.files?.[0] ?? null,
                                        )
                                    }
                                    className="w-full rounded-lg border bg-background px-3 py-2 text-xs file:mr-3 file:rounded file:border-0 file:bg-emerald-600 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white"
                                />
                                <small className="mt-1 block text-xs text-muted-foreground">
                                    Maksimal File Yang Diunggah 10 Mega Byte
                                </small>
                                {numberForm.errors.signed_file && (
                                    <p className="mt-1 text-xs text-red-500">
                                        {numberForm.errors.signed_file}
                                    </p>
                                )}
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setNumberingOutgoing(null)}
                                    className="rounded-lg border px-4 py-2 text-xs font-medium"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={numberForm.processing}
                                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                >
                                    {numberForm.processing
                                        ? 'Menyimpan...'
                                        : 'Simpan Nomor Surat Resmi'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ================================================================= */}
            {/* MODAL KONFIRMASI SUDAH TTD (TEMA UNGU KESEKRETARIATAN)            */}
            {/* ================================================================= */}
            {confirmingSignedOutgoing && (
                <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-md rounded-2xl border-2 border-[#9900ff] bg-card p-6 shadow-2xl">
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#9900ff] text-white shadow-md">
                                    <FileSignature className="h-5 w-5" />
                                </div>
                                <div>
                                    <span className="inline-flex rounded-full bg-[#9900ff]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#7d00d1] dark:text-purple-300">
                                        Konfirmasi Tanda Tangan
                                    </span>
                                    <h3 className="mt-0.5 text-base font-bold text-foreground">
                                        Konfirmasi Sudah TTD
                                    </h3>
                                </div>
                            </div>

                            <button
                                type="button"
                                disabled={isConfirmingSigned}
                                onClick={() => setConfirmingSignedOutgoing(null)}
                                className="rounded-lg p-1 text-muted-foreground hover:bg-muted disabled:opacity-50"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="mt-4 rounded-xl border border-[#9900ff]/35 bg-[#9900ff]/10 p-4 text-sm">
                            <p className="font-semibold leading-snug text-foreground">
                                Pastikan Surat Keluar berikut sudah ditandatangani secara fisik sebelum melanjutkan ke tahap penomoran resmi:
                            </p>

                            <div className="mt-3 space-y-1 border-t border-[#9900ff]/20 pt-2.5 text-xs text-muted-foreground">
                                <div>
                                    <span className="font-semibold text-foreground">ID Surat:</span>{' '}
                                    <span className="font-mono font-bold text-[#7d00d1] dark:text-purple-300">
                                        {confirmingSignedOutgoing.letter_code ?? '-'}
                                    </span>
                                </div>
                                <div>
                                    <span className="font-semibold text-foreground">
                                        Penandatangan:
                                    </span>{' '}
                                    {confirmingSignedOutgoing.signer_title}
                                </div>
                                <div>
                                    <span className="font-semibold text-foreground">
                                        Tujuan Surat:
                                    </span>{' '}
                                    {confirmingSignedOutgoing.recipient_address}
                                </div>
                                <div>
                                    <span className="font-semibold text-foreground">Perihal:</span>{' '}
                                    {confirmingSignedOutgoing.subject}
                                </div>
                            </div>
                        </div>

                        <div className="mt-5 flex flex-col-reverse items-center justify-end gap-2 sm:flex-row">
                            <button
                                type="button"
                                disabled={isConfirmingSigned}
                                onClick={() => setConfirmingSignedOutgoing(null)}
                                className="w-full rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors hover:bg-muted disabled:opacity-50 sm:w-auto"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                disabled={isConfirmingSigned}
                                onClick={submitConfirmSigned}
                                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#9900ff] px-5 py-2.5 text-xs font-bold text-white shadow-md transition-colors hover:bg-[#7d00d1] disabled:opacity-50 sm:w-auto"
                            >
                                <CheckCircle2 className="h-4 w-4" />
                                {isConfirmingSigned ? 'Memproses...' : 'Ya, Sudah Ditandatangani'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ================================================================= */}
            {/* OVERLAY MODE TV FULL SCREEN (KOLOM NIP SAMPAI TMT)                */}
            {/* ================================================================= */}
            {isTvMode && (
                <div
                    ref={tvContainerRef}
                    className="fixed inset-0 z-[100] flex flex-col overflow-auto bg-[#160026] p-6 text-white"
                >
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-purple-500/30 pb-4">
                        <div className="flex items-center gap-3">
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#9900ff] text-white shadow-md">
                                <Building2 className="h-6 w-6" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold tracking-tight">
                                    Daftar Kepegawaian — Dispendukcapil Kabupaten Tulungagung
                                </h2>
                                <p className="text-sm text-purple-200/80">
                                    Total Tercatat: {filteredEmployees.length} Pegawai
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={exitTvFullscreen}
                            className="inline-flex items-center gap-2 rounded-lg border border-purple-300/40 bg-[#9900ff] px-4 py-2 text-sm font-semibold text-white shadow-md transition-colors hover:bg-[#b033ff]"
                        >
                            <Minimize2 className="h-4 w-4" />
                            Keluar Layar Penuh
                        </button>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-purple-500/30 bg-[#210038] shadow-lg">
                        <table className="w-full text-left text-base">
                            <thead className="border-b border-purple-400/30 bg-[#9900ff] text-sm font-bold uppercase tracking-wider text-white">
                                <tr>
                                    <th className="px-4 py-3.5 text-center">No</th>
                                    <th className="px-4 py-3.5">NIP</th>
                                    <th className="px-4 py-3.5">Nama Pegawai</th>
                                    <th className="px-4 py-3.5 text-center">Tanggal Lahir</th>
                                    <th className="px-4 py-3.5">Pangkat</th>
                                    <th className="px-4 py-3.5 text-center">Golongan</th>
                                    <th className="px-4 py-3.5 text-center">TMT</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-purple-500/20">
                                {filteredEmployees.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-4 py-12 text-center text-lg text-purple-200/70"
                                        >
                                            Belum ada data pegawai.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredEmployees.map((emp, idx) => (
                                        <tr
                                            key={emp.id}
                                            className="odd:bg-[#260040]/70 even:bg-[#1c0030]/70"
                                        >
                                            <td className="px-4 py-3 text-center text-purple-200/80">
                                                {idx + 1}
                                            </td>
                                            <td className="px-4 py-3 font-mono text-base font-medium text-purple-100">
                                                {emp.nip || '-'}
                                            </td>
                                            <td className="px-4 py-3 text-base font-bold text-white">
                                                {emp.name}
                                            </td>
                                            <td className="px-4 py-3 text-center text-purple-100">
                                                {formatDateID(emp.birth_date)}
                                            </td>
                                            <td className="px-4 py-3 text-purple-100">
                                                {emp.rank || '-'}
                                            </td>
                                            <td className="px-4 py-3 text-center font-bold text-purple-200">
                                                {emp.grade || '-'}
                                            </td>
                                            <td className="px-4 py-3 text-center text-purple-100">
                                                {formatDateID(emp.tmt)}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </>
    );
}