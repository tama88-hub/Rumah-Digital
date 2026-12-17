<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Employee extends Model
{
    protected $table = 'employees';

    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = [
        'id',
        'user_id',
        'sequence_number',
        'nip',
        'name',
        'birth_date',
        'rank',
        'grade',
        'tmt',
        'position',
        'employment_type',
    ];

    protected function casts(): array
    {
        return [
            'user_id' => 'integer',
            'birth_date' => 'date:Y-m-d',
            'tmt' => 'date:Y-m-d',
            'sequence_number' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public static function generateNextId(string $birthDate): array
    {
        $maxSeq = (int) (static::max('sequence_number') ?? 0);
        $nextSeq = $maxSeq + 1;

        $formattedDate = Carbon::parse($birthDate)->format('dmy');
        $paddedSeq = str_pad((string) $nextSeq, 5, '0', STR_PAD_LEFT);

        return [
            'id' => "PE{$formattedDate}{$paddedSeq}",
            'sequence_number' => $nextSeq,
        ];
    }

    public function getPositionPriorityAttribute(): int
    {
        $pos = mb_strtolower(trim($this->position ?? ''));

        if (str_starts_with($pos, 'kepala dinas')) {
            return 1;
        }

        if (str_starts_with($pos, 'sekretaris dinas')) {
            return 2;
        }

        if (str_starts_with($pos, 'kepala bidang') || str_starts_with($pos, 'kabid')) {
            return 3;
        }

        return 4;
    }

    public function getGradeScoreAttribute(): int
    {
        $raw = strtoupper(trim((string) ($this->grade ?? '')));
        if ($raw === '' || $raw === '-') {
            return 0;
        }

        if (preg_match('/\b(IV|III|II|I)\s*[\/\-\s]?\s*([A-E])\b/', $raw, $m)) {
            $romanMap = ['IV' => 400, 'III' => 300, 'II' => 200, 'I' => 100];
            $subMap = ['E' => 50, 'D' => 40, 'C' => 30, 'B' => 20, 'A' => 10];

            return ($romanMap[$m[1]] ?? 0) + ($subMap[$m[2]] ?? 0);
        }

        $pppkMap = [
            'XVII' => 217, 'XVI' => 216, 'XV' => 215, 'XIV' => 214,
            'XIII' => 213, 'XII' => 212, 'XI' => 211, 'X' => 210,
            'IX' => 209, 'VIII' => 208, 'VII' => 207, 'VI' => 206,
            'V' => 205, 'IV' => 204, 'III' => 203, 'II' => 202, 'I' => 201,
        ];

        foreach ($pppkMap as $roman => $score) {
            if (preg_match('/\b' . $roman . '\b/', $raw)) {
                return $score;
            }
        }

        return 1;
    }

    public function getDegreeScoreAttribute(): int
    {
        $name = trim((string) ($this->name ?? ''));
        if ($name === '') {
            return 0;
        }

        if (preg_match('/(?:^|\s)Dr\.(?=\s|[A-Z])|\bPh\.?\s*D\b/i', $name)) {
            return 60;
        }

        if (preg_match('/(?:,\s*|\s)M\.[A-Za-z\.]+|\bSp\.[A-Za-z\.]+/', $name)) {
            return 50;
        }

        if (preg_match('/(?:,\s*|\s)(?:S\.[A-Za-z\.]+|SH|SE|ST|SPd|SSos|SKom|SIP|SAP|SSTP)\b|(?:^|\s)(?:Ir|Drs|Dra)\./', $name)) {
            return 40;
        }

        if (preg_match('/\bA\.?\s*Md(?:\.[A-Za-z\.]+)?\b/i', $name)) {
            return 30;
        }

        if (preg_match('/\bA\.?\s*Ma(?:\.[A-Za-z\.]+)?\b/i', $name)) {
            return 20;
        }

        if (preg_match('/(?:,\s*|\s)A\.P\b/', $name)) {
            return 10;
        }

        return 0;
    }
}