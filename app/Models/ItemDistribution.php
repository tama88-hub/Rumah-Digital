<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ItemDistribution extends Model
{
    protected $fillable = [
        'bast_batch_code',
        'item_id',
        'holder_name',
        'holder_position',
        'quantity',
        'bast_number',
        'bast_date',
        'status',
        'returned_date',
        'distributed_by',
        'notes',
        'bast_file_path',
    ];

    protected $casts = [
        'bast_date' => 'date:Y-m-d',
        'returned_date' => 'date:Y-m-d',
    ];

    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class);
    }

    public function distributor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'distributed_by');
    }
}