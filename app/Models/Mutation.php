<?php

namespace App\Models;

use App\Traits\LogsActivity;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Mutation extends Model
{
    use HasFactory;
    use LogsActivity;

    protected $fillable = [
        'product_id',
        'user_id',
        'responsible_person_name',
        'receiver_name',
        'type',
        'quantity',
        'from_room_id',
        'to_room_id',
        'mutation_date',
        'note',
        'status',
        'rejection_note',
        'approved_by',
        'approved_at',
    ];

    protected $casts = [
        'mutation_date' => 'date', // Mengubah menjadi tipe 'date' agar waktu/jam tidak ikut tampil
        'approved_at' => 'datetime',
    ];

    // Activity log defaults for Mutation
    protected $activityLabel = 'Mutasi';

    protected $activityNameField = 'id';

    // Mutation needs a custom description because it doesn't have a name field
    public function buildActivityDescription(string $action): string
    {
        $productName = $this->product?->name ?? ('#'.($this->product_id ?? $this->getKey()));
        $typeLabel = ucfirst(str_replace('_', ' ', (string) $this->type));

        return sprintf('Mutasi %s untuk %s: %s', strtolower($typeLabel), $productName, $action);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function fromRoom(): BelongsTo
    {
        return $this->belongsTo(Room::class, 'from_room_id');
    }

    public function toRoom(): BelongsTo
    {
        return $this->belongsTo(Room::class, 'to_room_id');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function scopePending($query)
    {
        return $query->where('status', 'pending');
    }

    public function statusBadgeClass(): string
    {
        return match ($this->status) {
            'pending' => 'bg-warning text-dark',
            'approved' => 'bg-success',
            'rejected' => 'bg-danger',
            default => 'bg-secondary',
        };
    }

    public function statusLabel(): string
    {
        return match ($this->status) {
            'pending' => 'Menunggu',
            'approved' => 'ACC',
            'rejected' => 'Ditolak',
            default => ucfirst($this->status),
        };
    }
}
