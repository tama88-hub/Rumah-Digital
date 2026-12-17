<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Item extends Model
{
    public const PATENT_KDUNIT = '1.02.06.01.';

    protected $fillable = [
        'item_code',
        'kode_barang',
        'register_number',
        'category_id',
        'name',
        'brand_type',
        'size_cc',
        'material',
        'purchase_year',
        'is_vehicle',
        'factory_number',
        'chassis_number',
        'engine_number',
        'police_number',
        'bpkb_number',
        'acquisition_origin',
        'funding_source',
        'purchase_date',
        'unit',
        'stock_available',
        'total_quantity',
        'condition',
        'price',
        'bast_status',
        'opname_by',
        'last_opname_date',
        'notes',
        'kdunit',
    ];

    protected $casts = [
        'purchase_date' => 'date:Y-m-d',
        'last_opname_date' => 'date:Y-m-d',
        'is_vehicle' => 'boolean',
        'price' => 'decimal:2',
        'purchase_year' => 'integer',
    ];

    public function category(): BelongsTo
    {
        return $this->belongsTo(ItemCategory::class, 'category_id');
    }

    public function opnameUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'opname_by');
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(ItemTransaction::class);
    }

    public function distributions(): HasMany
    {
        return $this->hasMany(ItemDistribution::class);
    }

    public function activeDistributions(): HasMany
    {
        return $this->hasMany(ItemDistribution::class)->where('status', 'active');
    }

    public function opnames(): HasMany
    {
        return $this->hasMany(StockOpname::class);
    }

    /**
     * Generate Id_barang internal sistem: [2 Huruf Kategori][3 Digit ID][YYMMDD][4 Digit Urut]
     */
    public static function generateItemCode(ItemCategory $category, string $dateString): string
    {
        $cleanLetters = preg_replace('/[^A-Za-z]/', '', $category->name);
        $letters = strtoupper(substr($cleanLetters ?: 'BR', 0, 2));
        $letters = str_pad($letters, 2, 'X');

        $catId = str_pad((string) $category->id, 3, '0', STR_PAD_LEFT);
        $datePart = Carbon::parse($dateString)->format('ymd');
        $prefix = $letters . $catId . $datePart;

        $lastItem = self::where('item_code', 'like', $prefix . '%')
            ->orderByDesc('item_code')
            ->first();

        $nextSeq = 1;
        if ($lastItem) {
            $lastSeq = (int) substr($lastItem->item_code, -4);
            $nextSeq = $lastSeq + 1;
        }

        return $prefix . str_pad((string) $nextSeq, 4, '0', STR_PAD_LEFT);
    }

    /**
     * Hitung Nomor Register 6 digit berikutnya (000001, 000002, dst.) berdasarkan Kode Barang & Nama Barang
     */
    public static function getNextRegisterSequence(string $kodeBarang, string $name): int
    {
        $lastRegister = self::where('kode_barang', trim($kodeBarang))
            ->whereRaw('LOWER(name) = ?', [mb_strtolower(trim($name))])
            ->max('register_number');

        if (! $lastRegister) {
            return 1;
        }

        return ((int) $lastRegister) + 1;
    }
}