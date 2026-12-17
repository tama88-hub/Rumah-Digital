<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\IncomingLetter;
use App\Models\LetterNotification;
use App\Models\OutgoingLetter;
use App\Models\OutgoingLetterCategory;
use App\Models\User;
use App\Services\DispositionPdfService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class SekretariatController extends Controller
{
    private function canManageSekretariatAdmin(Request $request): bool
    {
        $user = $request->user();
        if (! $user) {
            return false;
        }

        return $user->hasAnyRole(['SuperAdmin', 'AdminSekretariat']);
    }

    private function canManageOutgoingCategory(User $user): bool
    {
        return $user->hasAnyRole(['SuperAdmin', 'AdminSurat', 'AdminSekretariat']);
    }

    private function canCreateOrEditOutgoing(User $user): bool
    {
        return $user->hasAnyRole(['SuperAdmin', 'AdminSekretariat', 'AdminSurat'])
            || $user->can('sekretariat.create')
            || $user->can('sekretariat.edit');
    }

    private function canNumberOutgoing(User $user): bool
    {
        return $user->hasAnyRole(['SuperAdmin', 'AdminSekretariat', 'AdminSurat', 'Arsiparis'])
            || $user->can('sekretariat.edit');
    }

    private function resolveEmployeeForUser(User $user): ?Employee
    {
        $emp = Employee::where('user_id', $user->id)->first();
        if ($emp) {
            return $emp;
        }

        $cleanUserName = mb_strtolower(trim($user->name));
        if ($cleanUserName !== '') {
            $byName = Employee::whereRaw('LOWER(name) LIKE ?', ["%{$cleanUserName}%"])
                ->get()
                ->sortBy('position_priority')
                ->first();

            if ($byName) {
                return $byName;
            }
        }

        if ($user->hasRole('Pimpinan')) {
            return Employee::get()
                ->filter(fn (Employee $e) => in_array($e->position_priority, [1, 2], true))
                ->sortBy('position_priority')
                ->first();
        }

        return null;
    }

    private function detectLeadershipRole(User $user): array
    {
        $emp = $this->resolveEmployeeForUser($user);
        $priority = $emp?->position_priority ?? 0;

        return [
            'employee' => $emp,
            'is_kadin' => $priority === 1,
            'is_sekdin' => $priority === 2,
            'is_top_leader' => in_array($priority, [1, 2], true),
            'is_kabid' => $priority === 3,
        ];
    }

    private function canManageDisposition(User $user): bool
    {
        if ($user->hasAnyRole(['SuperAdmin', 'Pimpinan'])) {
            return true;
        }

        $leaderInfo = $this->detectLeadershipRole($user);

        return $leaderInfo['is_top_leader'];
    }

    private function resolveSignerUserIdByTitle(string $signerTitle): ?int
    {
        $needle = mb_strtolower(trim($signerTitle));
        $employees = Employee::whereNotNull('user_id')->get();

        // 1. Cocokkan langsung terhadap jabatan di tabel employees
        $matched = $employees->first(function (Employee $emp) use ($needle) {
            $pos = mb_strtolower(trim($emp->position ?? ''));
            if ($pos === '') {
                return false;
            }

            if ($pos === $needle || str_contains($pos, $needle) || str_contains($needle, $pos)) {
                return true;
            }

            // Toleransi variasi penulisan "Kabid" vs "Kepala Bidang"
            $posNormalized = str_replace('kabid', 'kepala bidang', $pos);
            $needleNormalized = str_replace('kabid', 'kepala bidang', $needle);

            return $posNormalized === $needleNormalized
                || str_contains($posNormalized, $needleNormalized)
                || str_contains($needleNormalized, $posNormalized);
        });

        if ($matched?->user_id) {
            return (int) $matched->user_id;
        }

        // 2. Fallback berdasarkan prioritas jabatan jika Kepala Dinas / Sekretaris Dinas
        if (str_contains($needle, 'kepala dinas')) {
            $kadin = $employees->first(fn (Employee $e) => $e->position_priority === 1);
            if ($kadin?->user_id) {
                return (int) $kadin->user_id;
            }

            return User::role('Pimpinan')->value('id');
        }

        if (str_contains($needle, 'sekretaris dinas')) {
            $sekdin = $employees->first(fn (Employee $e) => $e->position_priority === 2);
            if ($sekdin?->user_id) {
                return (int) $sekdin->user_id;
            }
        }

        return null;
    }

    public function index(Request $request): Response
    {
        $user = $request->user();

        abort_unless(
            $user && (
                $this->canManageSekretariatAdmin($request)
                || $user->hasAnyRole(['Pimpinan', 'AdminSurat', 'Arsiparis'])
                || $user->can('sekretariat.access')
                || $user->can('sekretariat.view')
            ),
            403,
            'Anda tidak memiliki izin mengakses Workspace Kesekretariatan.'
        );

        $employees = Employee::with('user:id,name,email')
            ->get()
            ->sort(function (Employee $a, Employee $b) {
                if ($a->position_priority !== $b->position_priority) {
                    return $a->position_priority <=> $b->position_priority;
                }
                if ($a->grade_score !== $b->grade_score) {
                    return $b->grade_score <=> $a->grade_score;
                }
                $tmtA = $a->tmt ? $a->tmt->timestamp : PHP_INT_MAX;
                $tmtB = $b->tmt ? $b->tmt->timestamp : PHP_INT_MAX;
                if ($tmtA !== $tmtB) {
                    return $tmtA <=> $tmtB;
                }
                $birthA = $a->birth_date ? $a->birth_date->timestamp : PHP_INT_MAX;
                $birthB = $b->birth_date ? $b->birth_date->timestamp : PHP_INT_MAX;
                if ($birthA !== $birthB) {
                    return $birthA <=> $birthB;
                }
                if ($a->degree_score !== $b->degree_score) {
                    return $b->degree_score <=> $a->degree_score;
                }

                return strcmp($a->name, $b->name);
            })
            ->values();

        $availableUsers = User::orderBy('name')
            ->get(['id', 'name', 'email'])
            ->map(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'roles' => $u->getRoleNames()->values()->all(),
            ]);

        $incomingLetters = IncomingLetter::with('creator:id,name')
            ->orderByDesc('id')
            ->get()
            ->map(function (IncomingLetter $letter) {
                $cacheBust = $letter->updated_at?->timestamp ?? time();

                return [
                    'id' => $letter->id,
                    'letter_code' => $letter->letter_code,
                    'disposition_code' => $letter->disposition_code,
                    'attachment' => $letter->attachment,
                    'sender_address' => $letter->sender_address,
                    'letter_date' => $letter->letter_date?->format('Y-m-d'),
                    'received_date' => ($letter->received_date ?? $letter->created_at)?->format('Y-m-d'),
                    'letter_number' => $letter->letter_number,
                    'subject' => $letter->subject,
                    'urgency' => $letter->urgency,
                    'disposition_kadin' => $letter->disposition_kadin,
                    'disposition_sekdin' => $letter->disposition_sekdin,
                    'disposition_target' => $letter->disposition_target,
                    'disposition_recipients' => $letter->disposition_recipients ?? [],
                    'disposition_actions' => $letter->disposition_actions ?? [],
                    'disposition_custom_action_1' => $letter->disposition_custom_action_1,
                    'disposition_custom_action_2' => $letter->disposition_custom_action_2,
                    'disposition_notes' => $letter->disposition_notes,
                    'disposition_employee_ids' => $letter->disposition_employee_ids ?? [],
                    'file_url' => $letter->file_path ? Storage::url($letter->file_path) : null,
                    'disposed_file_url' => $letter->disposed_file_path
                        ? Storage::url($letter->disposed_file_path) . '?v=' . $cacheBust
                        : null,
                    'creator_name' => $letter->creator?->name ?? '-',
                    'disposed_at' => $letter->disposed_at?->toDateTimeString(),
                    'disposed_by_position' => $letter->disposed_by_position,
                    'disposed_by_name' => $letter->disposed_by_name,
                ];
            });

        $disposedLetters = $incomingLetters
            ->filter(fn (array $item) => ! empty($item['disposition_code']) || ! empty($item['disposed_at']))
            ->values();

        $outgoingCategories = OutgoingLetterCategory::orderBy('id')
            ->get(['id', 'name'])
            ->map(fn (OutgoingLetterCategory $cat) => [
                'id' => $cat->id,
                'name' => $cat->name,
            ])
            ->values();

        $outgoingLetters = OutgoingLetter::with([
            'category:id,name',
            'signer:id,name',
            'signedByUser:id,name',
            'numberedByUser:id,name',
            'creator:id,name',
        ])
            ->orderByDesc('id')
            ->get()
            ->map(function (OutgoingLetter $letter) use ($user) {
                $isAssignedSigner = $letter->signer_user_id && $letter->signer_user_id === $user->id;
                $canConfirmTtd = $letter->status === OutgoingLetter::STATUS_MENUNGGU_TTD
                    && (
                        $isAssignedSigner
                        || $user->hasAnyRole(['SuperAdmin', 'Pimpinan', 'AdminSurat', 'AdminSekretariat'])
                    );

                return [
                    'id' => $letter->id,
                    'letter_code' => $letter->letter_code,
                    'category_id' => $letter->category_id,
                    'category_name' => $letter->category?->name ?? '-',
                    'signer_title' => $letter->signer_title ?? '-',
                    'signer_user_id' => $letter->signer_user_id,
                    'signer_name' => $letter->signer?->name ?? null,
                    'status' => $letter->status ?? OutgoingLetter::STATUS_MENUNGGU_TTD,
                    'recipient_address' => $letter->recipient_address,
                    'letter_date' => $letter->letter_date?->format('Y-m-d'),
                    'official_letter_number' => $letter->official_letter_number,
                    'subject' => $letter->subject,
                    'guide_number' => $letter->guide_number,
                    'notes' => $letter->notes,
                    'file_url' => $letter->file_path ? Storage::url($letter->file_path) : null,
                    'signed_file_url' => $letter->signed_file_path ? Storage::url($letter->signed_file_path) : null,
                    'downloaded_at' => $letter->downloaded_at?->format('d-m-Y H:i'),
                    'signed_at' => $letter->signed_at?->format('d-m-Y H:i'),
                    'signed_by_name' => $letter->signedByUser?->name ?? null,
                    'numbered_at' => $letter->numbered_at?->format('d-m-Y H:i'),
                    'numbered_by_name' => $letter->numberedByUser?->name ?? null,
                    'creator_name' => $letter->creator?->name ?? '-',
                    'can_confirm_ttd' => (bool) $canConfirmTtd,
                ];
            });

        $leaderInfo = $this->detectLeadershipRole($user);
        $canManageAdmin = $this->canManageSekretariatAdmin($request);
        $canManageDisposition = $this->canManageDisposition($user);

        return Inertia::render('sekretariat/index', [
            'canManageAdmin' => $canManageAdmin,
            'canManageOutgoingCategory' => $this->canManageOutgoingCategory($user),
            'canCreateSurat' => $this->canCreateOrEditOutgoing($user),
            'canEditSurat' => $this->canCreateOrEditOutgoing($user),
            'canDeleteSurat' => $canManageAdmin || $user->hasRole('AdminSurat') || $user->can('sekretariat.delete'),
            'canNumberOutgoing' => $this->canNumberOutgoing($user),
            'canManageDisposition' => $canManageDisposition,
            'leaderContext' => [
                'is_kadin' => $leaderInfo['is_kadin'],
                'is_sekdin' => $leaderInfo['is_sekdin'],
                'is_top_leader' => $canManageDisposition,
                'is_kabid' => $leaderInfo['is_kabid'],
                'position' => $leaderInfo['employee']?->position ?? ($user->hasRole('SuperAdmin') ? 'SuperAdmin' : 'Pimpinan'),
                'name' => $leaderInfo['employee']?->name ?? $user->name,
            ],
            'employees' => $employees,
            'availableUsers' => $availableUsers,
            'incomingLetters' => $incomingLetters,
            'disposedLetters' => $disposedLetters,
            'outgoingCategories' => $outgoingCategories,
            'signerOptions' => OutgoingLetter::SIGNER_OPTIONS,
            'outgoingLetters' => $outgoingLetters,
            'stats' => [
                'total' => $employees->count(),
                'pns' => $employees->where('employment_type', 'PNS')->count(),
                'p3k_penuh' => $employees->where('employment_type', 'P3K Penuh Waktu')->count(),
                'p3k_paruh' => $employees->where('employment_type', 'P3K Paruh Waktu')->count(),
                'jasa_kerja' => $employees->where('employment_type', 'Jasa Kerja')->count(),
            ],
        ]);
    }

    // =========================================================================
    // PEGAWAI CRUD
    // =========================================================================

    public function storeEmployee(Request $request): RedirectResponse
    {
        abort_unless(
            $this->canManageSekretariatAdmin($request),
            403,
            'Hanya SuperAdmin dan Admin Sekretariat yang dapat menambah data pegawai.'
        );

        $validated = $this->validateEmployee($request);

        DB::transaction(function () use ($validated) {
            $generated = Employee::generateNextId($validated['birth_date']);

            Employee::create([
                'id' => $generated['id'],
                'user_id' => $validated['user_id'],
                'sequence_number' => $generated['sequence_number'],
                'nip' => $validated['nip'],
                'name' => trim($validated['name']),
                'birth_date' => $validated['birth_date'],
                'rank' => $validated['rank'],
                'grade' => $validated['grade'],
                'tmt' => $validated['tmt'],
                'position' => trim($validated['position']),
                'employment_type' => $validated['employment_type'],
            ]);
        });

        return back()->with('success', 'Data pegawai baru berhasil ditambahkan.');
    }

    public function updateEmployee(Request $request, Employee $employee): RedirectResponse
    {
        abort_unless(
            $this->canManageSekretariatAdmin($request),
            403,
            'Hanya SuperAdmin dan Admin Sekretariat yang dapat mengubah data pegawai.'
        );

        $validated = $this->validateEmployee($request, $employee->id);

        $employee->update([
            'user_id' => $validated['user_id'],
            'nip' => $validated['nip'],
            'name' => trim($validated['name']),
            'birth_date' => $validated['birth_date'],
            'rank' => $validated['rank'],
            'grade' => $validated['grade'],
            'tmt' => $validated['tmt'],
            'position' => trim($validated['position']),
            'employment_type' => $validated['employment_type'],
        ]);

        return back()->with('success', "Data pegawai \"{$employee->name}\" berhasil diperbarui.");
    }

    public function destroyEmployee(Request $request, Employee $employee): RedirectResponse
    {
        abort_unless(
            $this->canManageSekretariatAdmin($request),
            403,
            'Hanya SuperAdmin dan Admin Sekretariat yang dapat menghapus data pegawai.'
        );

        $employeeName = $employee->name;
        $employee->delete();

        return back()->with('success', "Data pegawai \"{$employeeName}\" berhasil dihapus.");
    }

    private function validateEmployee(Request $request, ?string $ignoreId = null): array
    {
        $isJasaKerja = $request->input('employment_type') === 'Jasa Kerja';
        $hasNip = trim((string) $request->input('nip', '')) !== '';

        $validated = $request->validate([
            'user_id' => [
                'nullable',
                'integer',
                Rule::exists('users', 'id'),
                Rule::unique('employees', 'user_id')->ignore($ignoreId, 'id'),
            ],
            'employment_type' => [
                'required',
                Rule::in(['PNS', 'P3K Penuh Waktu', 'P3K Paruh Waktu', 'Jasa Kerja']),
            ],
            'nip' => [
                $isJasaKerja ? 'nullable' : 'required',
                'string',
                'max:30',
                Rule::unique('employees', 'nip')->ignore($ignoreId, 'id'),
            ],
            'name' => ['required', 'string', 'max:255'],
            'birth_date' => ['required', 'date'],
            'rank' => ['nullable', 'string', 'max:100'],
            'grade' => ['nullable', 'string', 'max:50'],
            'tmt' => [
                $hasNip ? 'required' : 'nullable',
                'date',
            ],
            'position' => ['required', 'string', 'max:255'],
        ], [
            'user_id.unique' => 'Akun login tersebut sudah terhubung ke pegawai lain.',
            'nip.required' => 'NIP wajib diisi jika keterangan bukan Jasa Kerja.',
            'nip.unique' => 'NIP tersebut sudah terdaftar pada pegawai lain.',
            'tmt.required' => 'TMT wajib diisi apabila pegawai memiliki NIP.',
        ]);

        $validated['user_id'] = ! empty($validated['user_id']) ? (int) $validated['user_id'] : null;
        $validated['nip'] = $hasNip ? trim((string) $validated['nip']) : null;
        $validated['rank'] = trim((string) ($validated['rank'] ?? '')) !== '' ? trim((string) $validated['rank']) : null;
        $validated['grade'] = trim((string) ($validated['grade'] ?? '')) !== '' ? trim((string) $validated['grade']) : null;
        $validated['tmt'] = ! empty($validated['tmt']) ? $validated['tmt'] : null;

        return $validated;
    }

    // =========================================================================
    // SURAT MASUK + SHOW MESSAGE QUEUE (KADIN, SEKDIN, KABID)
    // =========================================================================

    public function storeIncomingLetter(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_unless(
            $user && ($this->canManageSekretariatAdmin($request) || $user->can('sekretariat.create')),
            403,
            'Anda tidak memiliki izin menambah Surat Masuk.'
        );

        $validated = $request->validate([
            'attachment' => ['nullable', 'string', 'max:100'],
            'sender_address' => ['required', 'string', 'max:255'],
            'letter_date' => ['required', 'date'],
            'letter_number' => ['required', 'string', 'max:150'],
            'subject' => ['required', 'string'],
            'file' => ['nullable', 'file', 'mimes:pdf,doc,docx,xls,xlsx', 'max:10240'],
        ], [
            'file.max' => 'Maksimal File Yang Diunggah 10 Mega Byte.',
            'file.mimes' => 'Format file harus berupa dokumen perkantoran (.pdf, .doc, .docx, .xls, atau .xlsx).',
        ]);

        DB::transaction(function () use ($validated, $request, $user) {
            $filePath = null;
            if ($request->hasFile('file')) {
                $filePath = $request->file('file')->store('surat-masuk', 'public');
            }

            $nextAgenda = ((int) (IncomingLetter::max('agenda_number') ?? 0)) + 1;
            $letterCode = IncomingLetter::generateNextLetterCode($validated['letter_date']);

            $letter = IncomingLetter::create([
                'letter_code' => $letterCode,
                'agenda_number' => $nextAgenda,
                'attachment' => ! empty($validated['attachment']) ? trim($validated['attachment']) : '-',
                'sender_address' => trim($validated['sender_address']),
                'letter_date' => $validated['letter_date'],
                'received_date' => now()->toDateString(),
                'letter_number' => trim($validated['letter_number']),
                'subject' => trim($validated['subject']),
                'file_path' => $filePath,
                'created_by' => $user->id,
            ]);

            $topLeaderUserIds = Employee::whereNotNull('user_id')
                ->get()
                ->filter(fn (Employee $emp) => in_array($emp->position_priority, [1, 2], true))
                ->pluck('user_id')
                ->unique()
                ->values();

            if ($topLeaderUserIds->isEmpty()) {
                $topLeaderUserIds = User::role('Pimpinan')->pluck('id')->unique()->values();
            }

            foreach ($topLeaderUserIds as $targetUserId) {
                LetterNotification::create([
                    'incoming_letter_id' => $letter->id,
                    'user_id' => $targetUserId,
                    'stage' => 'pimpinan',
                    'sender_name' => $letter->sender_address,
                ]);
            }
        });

        return back()->with('success', 'Surat masuk berhasil dicatat dan notifikasi dikirim ke Kadin & Sekdin.');
    }

    public function updateIncomingLetter(
        Request $request,
        IncomingLetter $incomingLetter,
        DispositionPdfService $pdfService,
    ): RedirectResponse {
        $user = $request->user();
        abort_unless(
            $user && ($this->canManageSekretariatAdmin($request) || $user->can('sekretariat.edit')),
            403,
            'Anda tidak memiliki izin mengubah Surat Masuk.'
        );

        $validated = $request->validate([
            'attachment' => ['nullable', 'string', 'max:100'],
            'sender_address' => ['required', 'string', 'max:255'],
            'letter_date' => ['required', 'date'],
            'letter_number' => ['required', 'string', 'max:150'],
            'subject' => ['required', 'string'],
            'file' => ['nullable', 'file', 'mimes:pdf,doc,docx,xls,xlsx', 'max:10240'],
        ], [
            'file.max' => 'Maksimal File Yang Diunggah 10 Mega Byte.',
            'file.mimes' => 'Format file harus berupa dokumen perkantoran (.pdf, .doc, .docx, .xls, atau .xlsx).',
        ]);

        $payload = [
            'attachment' => ! empty($validated['attachment']) ? trim($validated['attachment']) : '-',
            'sender_address' => trim($validated['sender_address']),
            'letter_date' => $validated['letter_date'],
            'letter_number' => trim($validated['letter_number']),
            'subject' => trim($validated['subject']),
        ];

        if ($request->hasFile('file')) {
            if ($incomingLetter->file_path && Storage::disk('public')->exists($incomingLetter->file_path)) {
                Storage::disk('public')->delete($incomingLetter->file_path);
            }
            $payload['file_path'] = $request->file('file')->store('surat-masuk', 'public');
        }

        $incomingLetter->update($payload);

        if ($incomingLetter->disposition_code) {
            $mergedPath = $pdfService->generateMergedPdf($incomingLetter->fresh());
            $incomingLetter->update(['disposed_file_path' => $mergedPath]);
        }

        return back()->with('success', 'Data Surat Masuk berhasil diperbarui.');
    }

    public function disposeIncomingLetter(
        Request $request,
        IncomingLetter $incomingLetter,
        DispositionPdfService $pdfService,
    ): RedirectResponse {
        $user = $request->user();

        abort_unless(
            $user && $this->canManageDisposition($user),
            403,
            'Hanya Pimpinan (Kepala Dinas / Sekretaris Dinas) dan SuperAdmin yang berwenang mengisi atau mengubah disposisi.'
        );

        $validated = $request->validate([
            'received_date' => ['nullable', 'date'],
            'urgency' => ['nullable', Rule::in(['Sangat segera', 'Segera', 'Rahasia'])],
            'recipients' => ['nullable', 'array'],
            'recipients.*' => ['string', 'max:150'],
            'actions' => ['nullable', 'array'],
            'actions.*' => ['string', 'max:150'],
            'custom_action_1' => ['nullable', 'string', 'max:150'],
            'custom_action_2' => ['nullable', 'string', 'max:150'],
            'notes' => ['nullable', 'string'],
        ]);

        $recipients = array_values(array_unique($validated['recipients'] ?? []));
        $actions = array_values(array_unique($validated['actions'] ?? []));
        $previousRecipients = $incomingLetter->disposition_recipients ?? [];

        $leaderInfo = $this->detectLeadershipRole($user);
        $signerPosition = $leaderInfo['employee']?->position
            ?? ($user->hasRole('SuperAdmin') ? 'SuperAdmin' : 'Pimpinan');
        $signerName = $leaderInfo['employee']?->name ?? $user->name;

        DB::transaction(function () use (
            $validated,
            $recipients,
            $actions,
            $previousRecipients,
            $incomingLetter,
            $user,
            $leaderInfo,
            $signerPosition,
            $signerName,
            $pdfService,
        ) {
            $dispositionCode = $incomingLetter->disposition_code
                ?: IncomingLetter::generateNextDispositionCode(now());

            $notesText = trim((string) ($validated['notes'] ?? '')) ?: null;

            $incomingLetter->update([
                'disposition_code' => $dispositionCode,
                'received_date' => ! empty($validated['received_date'])
                    ? $validated['received_date']
                    : ($incomingLetter->received_date ?? now()->toDateString()),
                'urgency' => $validated['urgency'] ?? null,
                'disposition_recipients' => $recipients,
                'disposition_target' => count($recipients) > 0 ? implode(', ', $recipients) : null,
                'disposition_actions' => $actions,
                'disposition_custom_action_1' => trim((string) ($validated['custom_action_1'] ?? '')) ?: null,
                'disposition_custom_action_2' => trim((string) ($validated['custom_action_2'] ?? '')) ?: null,
                'disposition_notes' => $notesText,
                'disposition_kadin' => $leaderInfo['is_sekdin'] ? $incomingLetter->disposition_kadin : $notesText,
                'disposition_sekdin' => $leaderInfo['is_sekdin'] ? $notesText : $incomingLetter->disposition_sekdin,
                'disposed_at' => $incomingLetter->disposed_at ?? now(),
                'disposed_by_user_id' => $user->id,
                'disposed_by_position' => $signerPosition,
                'disposed_by_name' => $signerName,
            ]);

            $mergedPath = $pdfService->generateMergedPdf($incomingLetter->fresh());
            $incomingLetter->update([
                'disposed_file_path' => $mergedPath,
            ]);

            $newlyAddedRecipients = array_diff($recipients, $previousRecipients);
            if (! empty($newlyAddedRecipients)) {
                $targetUserIds = Employee::whereNotNull('user_id')
                    ->get()
                    ->filter(function (Employee $emp) use ($newlyAddedRecipients) {
                        $empPos = mb_strtolower(trim($emp->position ?? ''));
                        foreach ($newlyAddedRecipients as $recLabel) {
                            $recLow = mb_strtolower(trim($recLabel));
                            if ($empPos === $recLow || str_contains($empPos, $recLow) || str_contains($recLow, $empPos)) {
                                return true;
                            }
                        }

                        return false;
                    })
                    ->pluck('user_id')
                    ->unique()
                    ->values();

                foreach ($targetUserIds as $kabidUserId) {
                    LetterNotification::create([
                        'incoming_letter_id' => $incomingLetter->id,
                        'user_id' => $kabidUserId,
                        'stage' => 'kabid',
                        'sender_name' => $incomingLetter->sender_address,
                    ]);
                }
            }
        });

        return back()->with('success', 'Disposisi berhasil disimpan dan Lembar Disposisi F4 disisipkan pada halaman 1 berkas surat.');
    }

    public function clearDisposition(Request $request, IncomingLetter $incomingLetter): RedirectResponse
    {
        $user = $request->user();

        abort_unless(
            $user && $this->canManageDisposition($user),
            403,
            'Hanya Pimpinan dan SuperAdmin yang dapat menghapus disposisi surat.'
        );

        if ($incomingLetter->disposed_file_path && Storage::disk('public')->exists($incomingLetter->disposed_file_path)) {
            Storage::disk('public')->delete($incomingLetter->disposed_file_path);
        }

        $incomingLetter->update([
            'disposition_code' => null,
            'urgency' => null,
            'disposition_kadin' => null,
            'disposition_sekdin' => null,
            'disposition_target' => null,
            'disposition_recipients' => null,
            'disposition_actions' => null,
            'disposition_custom_action_1' => null,
            'disposition_custom_action_2' => null,
            'disposition_notes' => null,
            'disposition_employee_ids' => null,
            'disposed_file_path' => null,
            'disposed_at' => null,
            'disposed_by_user_id' => null,
            'disposed_by_position' => null,
            'disposed_by_name' => null,
        ]);

        return back()->with('success', 'Disposisi surat berhasil dihapus.');
    }

    public function destroyIncomingLetter(Request $request, IncomingLetter $incomingLetter): RedirectResponse
    {
        $user = $request->user();
        abort_unless(
            $user && ($this->canManageSekretariatAdmin($request) || $user->can('sekretariat.delete')),
            403,
            'Anda tidak memiliki izin menghapus Surat Masuk.'
        );

        if ($incomingLetter->file_path && Storage::disk('public')->exists($incomingLetter->file_path)) {
            Storage::disk('public')->delete($incomingLetter->file_path);
        }

        if ($incomingLetter->disposed_file_path && Storage::disk('public')->exists($incomingLetter->disposed_file_path)) {
            Storage::disk('public')->delete($incomingLetter->disposed_file_path);
        }

        $incomingLetter->delete();

        return back()->with('success', 'Data Surat Masuk berhasil dihapus.');
    }

    // =========================================================================
    // POLLING & ACK NOTIFIKASI GLOBAL (SURAT MASUK + SURAT KELUAR)
    // =========================================================================

    public function pollNotifications(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['notifications' => []]);
        }

        $notifications = LetterNotification::with([
            'incomingLetter:id,letter_code,sender_address,letter_number,subject,letter_date',
            'outgoingLetter:id,letter_code,recipient_address,official_letter_number,subject,letter_date,signer_title',
        ])
            ->where('user_id', $user->id)
            ->whereNull('acknowledged_at')
            ->orderBy('id')
            ->get()
            ->map(function (LetterNotification $n) {
                if ($n->outgoing_letter_id && $n->outgoingLetter) {
                    return [
                        'id' => $n->id,
                        'stage' => $n->stage,
                        'sender_name' => $n->sender_name,
                        'incoming_letter_id' => null,
                        'outgoing_letter_id' => $n->outgoing_letter_id,
                        'letter_code' => $n->outgoingLetter->letter_code,
                        'letter_number' => $n->outgoingLetter->official_letter_number ?? 'Menunggu Penomoran',
                        'subject' => $n->outgoingLetter->subject,
                        'letter_date' => $n->outgoingLetter->letter_date?->format('Y-m-d'),
                        'recipient_address' => $n->outgoingLetter->recipient_address,
                        'signer_title' => $n->outgoingLetter->signer_title,
                    ];
                }

                return [
                    'id' => $n->id,
                    'stage' => $n->stage,
                    'sender_name' => $n->sender_name,
                    'incoming_letter_id' => $n->incoming_letter_id,
                    'outgoing_letter_id' => null,
                    'letter_code' => $n->incomingLetter?->letter_code,
                    'letter_number' => $n->incomingLetter?->letter_number,
                    'subject' => $n->incomingLetter?->subject,
                    'letter_date' => $n->incomingLetter?->letter_date?->format('Y-m-d'),
                ];
            })
            ->values();

        return response()->json([
            'notifications' => $notifications,
        ]);
    }

    public function acknowledgeNotification(Request $request, LetterNotification $notification): JsonResponse
    {
        abort_unless($request->user()?->id === $notification->user_id, 403);

        if (! $notification->acknowledged_at) {
            $notification->update([
                'acknowledged_at' => now(),
            ]);
        }

        return response()->json(['ok' => true]);
    }

    // =========================================================================
    // KATEGORI SURAT KELUAR (SUPERADMIN & ADMINSURAT)
    // =========================================================================

    public function storeOutgoingCategory(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_unless(
            $user && $this->canManageOutgoingCategory($user),
            403,
            'Hanya SuperAdmin dan AdminSurat yang dapat menambah kategori surat keluar.'
        );

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150', Rule::unique('outgoing_letter_categories', 'name')],
        ], [
            'name.required' => 'Nama kategori wajib diisi.',
            'name.unique' => 'Kategori surat keluar tersebut sudah tersedia.',
        ]);

        OutgoingLetterCategory::create([
            'name' => trim($validated['name']),
            'created_by' => $user->id,
        ]);

        return back()->with('success', 'Kategori surat keluar baru berhasil ditambahkan.');
    }

    public function destroyOutgoingCategory(Request $request, OutgoingLetterCategory $category): RedirectResponse
    {
        $user = $request->user();
        abort_unless(
            $user && $this->canManageOutgoingCategory($user),
            403,
            'Hanya SuperAdmin dan AdminSurat yang dapat menghapus kategori surat keluar.'
        );

        $name = $category->name;
        $category->delete();

        return back()->with('success', "Kategori \"{$name}\" berhasil dihapus.");
    }

    // =========================================================================
    // SURAT KELUAR CRUD + NOTIFIKASI PENANDATANGAN + KONFIRMASI TTD + NOMOR SURAT
    // =========================================================================

    public function storeOutgoingLetter(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_unless(
            $user && $this->canCreateOrEditOutgoing($user),
            403,
            'Anda tidak memiliki izin menambah Surat Keluar.'
        );

        $validated = $request->validate([
            'category_id' => ['required', 'integer', Rule::exists('outgoing_letter_categories', 'id')],
            'signer_title' => ['required', 'string', Rule::in(OutgoingLetter::SIGNER_OPTIONS)],
            'recipient_address' => ['required', 'string', 'max:255'],
            'letter_date' => ['required', 'date'],
            'subject' => ['required', 'string'],
            'guide_number' => ['nullable', 'string', 'max:150'],
            'notes' => ['nullable', 'string'],
            'file' => ['required', 'file', 'mimes:pdf,doc,docx,xls,xlsx', 'max:10240'],
        ], [
            'category_id.required' => 'Kategori surat keluar wajib dipilih.',
            'signer_title.required' => 'Pejabat penandatangan wajib dipilih.',
            'file.required' => 'Draf dokumen surat keluar wajib diunggah.',
            'file.max' => 'Maksimal File Yang Diunggah 10 Mega Byte.',
            'file.mimes' => 'Format file harus berupa dokumen perkantoran (.pdf, .doc, .docx, .xls, atau .xlsx).',
        ]);

        $signerUserId = $this->resolveSignerUserIdByTitle($validated['signer_title']);

        DB::transaction(function () use ($validated, $request, $user, $signerUserId) {
            $filePath = $request->file('file')->store('surat-keluar', 'public');
            $nextAgenda = ((int) (OutgoingLetter::max('agenda_number') ?? 0)) + 1;
            $letterCode = OutgoingLetter::generateNextLetterCode($validated['letter_date']);

            $letter = OutgoingLetter::create([
                'letter_code' => $letterCode,
                'agenda_number' => $nextAgenda,
                'category_id' => (int) $validated['category_id'],
                'signer_title' => $validated['signer_title'],
                'signer_user_id' => $signerUserId,
                'status' => OutgoingLetter::STATUS_MENUNGGU_TTD,
                'recipient_address' => trim($validated['recipient_address']),
                'letter_date' => $validated['letter_date'],
                'subject' => trim($validated['subject']),
                'guide_number' => trim((string) ($validated['guide_number'] ?? '')) ?: null,
                'notes' => trim((string) ($validated['notes'] ?? '')) ?: null,
                'file_path' => $filePath,
                'created_by' => $user->id,
            ]);

            if ($signerUserId) {
                LetterNotification::create([
                    'outgoing_letter_id' => $letter->id,
                    'user_id' => $signerUserId,
                    'stage' => 'surat_keluar_ttd',
                    'sender_name' => $letter->recipient_address,
                ]);
            }
        });

        return back()->with(
            'success',
            $signerUserId
                ? "Surat Keluar disimpan dan notifikasi dikirim ke {$validated['signer_title']}."
                : "Surat Keluar disimpan (catatan: akun login untuk {$validated['signer_title']} belum ditautkan di data pegawai)."
        );
    }

    public function updateOutgoingLetter(Request $request, OutgoingLetter $outgoingLetter): RedirectResponse
    {
        $user = $request->user();
        abort_unless(
            $user && $this->canCreateOrEditOutgoing($user),
            403,
            'Anda tidak memiliki izin mengubah Surat Keluar.'
        );

        $validated = $request->validate([
            'category_id' => ['required', 'integer', Rule::exists('outgoing_letter_categories', 'id')],
            'signer_title' => ['required', 'string', Rule::in(OutgoingLetter::SIGNER_OPTIONS)],
            'recipient_address' => ['required', 'string', 'max:255'],
            'letter_date' => ['required', 'date'],
            'subject' => ['required', 'string'],
            'guide_number' => ['nullable', 'string', 'max:150'],
            'notes' => ['nullable', 'string'],
            'file' => ['nullable', 'file', 'mimes:pdf,doc,docx,xls,xlsx', 'max:10240'],
        ], [
            'file.max' => 'Maksimal File Yang Diunggah 10 Mega Byte.',
            'file.mimes' => 'Format file harus berupa dokumen perkantoran (.pdf, .doc, .docx, .xls, atau .xlsx).',
        ]);

        $newSignerUserId = $this->resolveSignerUserIdByTitle($validated['signer_title']);
        $signerChanged = $newSignerUserId && $newSignerUserId !== $outgoingLetter->signer_user_id;

        $payload = [
            'category_id' => (int) $validated['category_id'],
            'signer_title' => $validated['signer_title'],
            'signer_user_id' => $newSignerUserId,
            'recipient_address' => trim($validated['recipient_address']),
            'letter_date' => $validated['letter_date'],
            'subject' => trim($validated['subject']),
            'guide_number' => trim((string) ($validated['guide_number'] ?? '')) ?: null,
            'notes' => trim((string) ($validated['notes'] ?? '')) ?: null,
        ];

        if ($request->hasFile('file')) {
            if ($outgoingLetter->file_path && Storage::disk('public')->exists($outgoingLetter->file_path)) {
                Storage::disk('public')->delete($outgoingLetter->file_path);
            }
            $payload['file_path'] = $request->file('file')->store('surat-keluar', 'public');
        }

        $outgoingLetter->update($payload);

        if ($signerChanged && $outgoingLetter->status === OutgoingLetter::STATUS_MENUNGGU_TTD) {
            LetterNotification::create([
                'outgoing_letter_id' => $outgoingLetter->id,
                'user_id' => $newSignerUserId,
                'stage' => 'surat_keluar_ttd',
                'sender_name' => $outgoingLetter->recipient_address,
            ]);
        }

        return back()->with('success', 'Data Surat Keluar berhasil diperbarui.');
    }

    public function downloadOutgoingLetter(Request $request, OutgoingLetter $outgoingLetter): BinaryFileResponse|RedirectResponse
    {
        $user = $request->user();
        abort_unless($user, 403);

        if (! $outgoingLetter->file_path || ! Storage::disk('public')->exists($outgoingLetter->file_path)) {
            return back()->with('error', 'Berkas draf Surat Keluar tidak ditemukan.');
        }

        if (! $outgoingLetter->downloaded_at && $outgoingLetter->signer_user_id === $user->id) {
            $outgoingLetter->update(['downloaded_at' => now()]);
        }

        $fullPath = Storage::disk('public')->path($outgoingLetter->file_path);
        $ext = strtolower(pathinfo($fullPath, PATHINFO_EXTENSION));
        $fileName = ($outgoingLetter->letter_code ?: 'Surat-Keluar') . '.' . $ext;

        // Jika PDF, tampilkan langsung di tab baru (inline) agar bisa langsung dilihat, dicetak, atau diunduh
        if ($ext === 'pdf') {
            return response()->file($fullPath, [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => 'inline; filename="' . $fileName . '"',
            ]);
        }

        // Untuk format non-PDF (.doc, .docx, .xls, .xlsx), tetap unduh otomatis
        return response()->download($fullPath, $fileName);
    }

    public function confirmOutgoingSigned(Request $request, OutgoingLetter $outgoingLetter): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user, 403);

        $isAuthorizedSigner = ($outgoingLetter->signer_user_id && $outgoingLetter->signer_user_id === $user->id)
            || $user->hasAnyRole(['SuperAdmin', 'Pimpinan', 'AdminSurat', 'AdminSekretariat']);

        abort_unless(
            $isAuthorizedSigner,
            403,
            'Anda tidak memiliki wewenang mengonfirmasi tanda tangan surat ini.'
        );

        DB::transaction(function () use ($outgoingLetter, $user) {
            $outgoingLetter->update([
                'status' => OutgoingLetter::STATUS_SUDAH_TTD,
                'signed_at' => now(),
                'signed_by' => $user->id,
            ]);

            // Tutup notifikasi "perlu ditandatangani" yang masih terbuka untuk surat ini
            LetterNotification::where('outgoing_letter_id', $outgoingLetter->id)
                ->where('stage', 'surat_keluar_ttd')
                ->whereNull('acknowledged_at')
                ->update(['acknowledged_at' => now()]);

            // Kirim notifikasi balik ke AdminSurat, Arsiparis, & pembuat surat (aman jika role belum dibuat)
            $existingRoles = \Spatie\Permission\Models\Role::whereIn('name', ['AdminSurat', 'Arsiparis'])
                ->pluck('name')
                ->all();

            $staffUserIds = collect();
            if (! empty($existingRoles)) {
                $staffUserIds = User::role($existingRoles)->pluck('id');
            }

            $staffUserIds = $staffUserIds
                ->push($outgoingLetter->created_by)
                ->filter()
                ->unique()
                ->values();

            foreach ($staffUserIds as $staffId) {
                LetterNotification::create([
                    'outgoing_letter_id' => $outgoingLetter->id,
                    'user_id' => $staffId,
                    'stage' => 'surat_keluar_siap_nomor',
                    'sender_name' => $outgoingLetter->signer_title ?? $user->name,
                ]);
            }
        });

        return back()->with('success', 'Konfirmasi Sudah TTD berhasil disimpan. Notifikasi penomoran dikirim ke AdminSurat & Arsiparis.');
    }

    public function assignOutgoingNumber(Request $request, OutgoingLetter $outgoingLetter): RedirectResponse
    {
        $user = $request->user();
        abort_unless(
            $user && $this->canNumberOutgoing($user),
            403,
            'Hanya AdminSurat, Arsiparis, atau SuperAdmin yang dapat membubuhkan nomor surat keluar.'
        );

        abort_unless(
            in_array($outgoingLetter->status, [OutgoingLetter::STATUS_SUDAH_TTD, OutgoingLetter::STATUS_BERNOMOR], true),
            422,
            'Surat Keluar harus dikonfirmasi Sudah TTD terlebih dahulu sebelum diberi nomor.'
        );

        $validated = $request->validate([
            'official_letter_number' => ['required', 'string', 'max:150'],
            'signed_file' => ['nullable', 'file', 'mimes:pdf,doc,docx,xls,xlsx', 'max:10240'],
        ], [
            'official_letter_number.required' => 'Nomor surat resmi wajib diisi.',
            'signed_file.max' => 'Maksimal File Yang Diunggah 10 Mega Byte.',
            'signed_file.mimes' => 'Format file harus dokumen perkantoran (.pdf, .doc, .docx, .xls, atau .xlsx).',
        ]);

        $payload = [
            'official_letter_number' => trim($validated['official_letter_number']),
            'status' => OutgoingLetter::STATUS_BERNOMOR,
            'numbered_at' => now(),
            'numbered_by' => $user->id,
        ];

        if ($request->hasFile('signed_file')) {
            if ($outgoingLetter->signed_file_path && Storage::disk('public')->exists($outgoingLetter->signed_file_path)) {
                Storage::disk('public')->delete($outgoingLetter->signed_file_path);
            }
            $payload['signed_file_path'] = $request->file('signed_file')->store('surat-keluar-ttd', 'public');
        }

        $outgoingLetter->update($payload);

        LetterNotification::where('outgoing_letter_id', $outgoingLetter->id)
            ->where('stage', 'surat_keluar_siap_nomor')
            ->whereNull('acknowledged_at')
            ->update(['acknowledged_at' => now()]);

        return back()->with('success', 'Nomor Surat Keluar resmi berhasil dibubuhkan dan siap diarsipkan.');
    }

    public function destroyOutgoingLetter(Request $request, OutgoingLetter $outgoingLetter): RedirectResponse
    {
        $user = $request->user();
        abort_unless(
            $user && ($this->canManageSekretariatAdmin($request) || $user->hasRole('AdminSurat') || $user->can('sekretariat.delete')),
            403,
            'Anda tidak memiliki izin menghapus Surat Keluar.'
        );

        if ($outgoingLetter->file_path && Storage::disk('public')->exists($outgoingLetter->file_path)) {
            Storage::disk('public')->delete($outgoingLetter->file_path);
        }

        if ($outgoingLetter->signed_file_path && Storage::disk('public')->exists($outgoingLetter->signed_file_path)) {
            Storage::disk('public')->delete($outgoingLetter->signed_file_path);
        }

        $outgoingLetter->delete();

        return back()->with('success', 'Data Surat Keluar berhasil dihapus.');
    }
}