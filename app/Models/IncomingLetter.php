<?php

namespace App\Models;

use Carbon\Carbon;
use DateTimeInterface;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class IncomingLetter extends Model
{
    protected $fillable = [
        'letter_code',
        'disposition_code',
        'agenda_number',
        'attachment',
        'sender_address',
        'letter_date',
        'received_date',
        'letter_number',
        'subject',
        'urgency',
        'disposition_kadin',
        'disposition_sekdin',
        'disposition_target',
        'disposition_recipients',
        'disposition_actions',
        'disposition_custom_action_1',
        'disposition_custom_action_2',
        'disposition_notes',
        'disposition_employee_ids',
        'file_path',
        'disposed_file_path',
        'created_by',
        'disposed_at',
        'disposed_by_user_id',
        'disposed_by_position',
        'disposed_by_name',
    ];

    protected function casts(): array
    {
        return [
            'agenda_number' => 'integer',
            'letter_date' => 'date:Y-m-d',
            'received_date' => 'date:Y-m-d',
            'disposition_recipients' => 'array',
            'disposition_actions' => 'array',
            'disposition_employee_ids' => 'array',
            'disposed_at' => 'datetime',
        ];
    }

    public static function generateNextLetterCode(string $letterDate): string
    {
        $datePrefix = 'SUM' . Carbon::parse($letterDate)->format('dmy');

        $latestCode = static::where('letter_code', 'like', "{$datePrefix}%")
            ->orderByDesc('letter_code')
            ->value('letter_code');

        $nextSeq = $latestCode ? ((int) substr($latestCode, -4)) + 1 : 1;

        return $datePrefix . str_pad((string) $nextSeq, 4, '0', STR_PAD_LEFT);
    }

    public static function generateNextDispositionCode(?DateTimeInterface $date = null): string
    {
        $targetDate = $date ?? now();
        $datePrefix = 'DSP' . $targetDate->format('dmy');

        $latestCode = static::where('disposition_code', 'like', "{$datePrefix}%")
            ->orderByDesc('disposition_code')
            ->value('disposition_code');

        $nextSeq = $latestCode ? ((int) substr($latestCode, -4)) + 1 : 1;

        return $datePrefix . str_pad((string) $nextSeq, 4, '0', STR_PAD_LEFT);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function disposedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'disposed_by_user_id');
    }

    public function notifications(): HasMany
    {
        return $this->hasMany(LetterNotification::class, 'incoming_letter_id');
    }
}