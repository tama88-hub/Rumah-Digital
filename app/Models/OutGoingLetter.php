<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OutgoingLetter extends Model
{
    public const STATUS_MENUNGGU_TTD = 'menunggu_ttd';
    public const STATUS_SUDAH_TTD = 'sudah_ttd';
    public const STATUS_BERNOMOR = 'bernomor';

    public const SIGNER_OPTIONS = [
        'Kepala Dinas',
        'Sekretaris Dinas',
        'Kepala Bidang Pelayanan Pendaftaran Penduduk',
        'Kepala Bidang Pelayanan Pencatatan Sipil',
    ];

    protected $fillable = [
        'letter_code',
        'agenda_number',
        'category_id',
        'signer_title',
        'signer_user_id',
        'status',
        'recipient_address',
        'letter_date',
        'official_letter_number',
        'subject',
        'guide_number',
        'notes',
        'file_path',
        'downloaded_at',
        'signed_at',
        'signed_by',
        'signed_file_path',
        'numbered_at',
        'numbered_by',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'agenda_number' => 'integer',
            'letter_date' => 'date:Y-m-d',
            'downloaded_at' => 'datetime',
            'signed_at' => 'datetime',
            'numbered_at' => 'datetime',
        ];
    }

    public static function generateNextLetterCode(string $letterDate): string
    {
        $datePrefix = 'SUK' . Carbon::parse($letterDate)->format('dmy');

        $latestCode = static::where('letter_code', 'like', "{$datePrefix}%")
            ->orderByDesc('letter_code')
            ->value('letter_code');

        $nextSeq = $latestCode ? ((int) substr($latestCode, -4)) + 1 : 1;

        return $datePrefix . str_pad((string) $nextSeq, 4, '0', STR_PAD_LEFT);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(OutgoingLetterCategory::class, 'category_id');
    }

    public function signer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'signer_user_id');
    }

    public function signedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'signed_by');
    }

    public function numberedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'numbered_by');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}