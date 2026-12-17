<?php

namespace App\Http\Controllers;

use App\Models\Item;
use App\Models\ItemCategory;
use App\Models\ItemDistribution;
use App\Models\ItemTransaction;
use App\Models\StockAdjustmentRequest;
use App\Models\StockOpname;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class BarangController extends Controller
{
    private function canManageBarangAdmin(Request $request): bool
    {
        $user = $request->user();
        if (! $user) {
            return false;
        }

        if ($user->hasAnyRole(['SuperAdmin', 'AdminBarang'])) {
            return true;
        }

        // Role Pimpinan memiliki level setara Admin Modul jika diberi izin akses modul barang oleh SuperAdmin
        return $user->hasRole('Pimpinan') && $user->can('barang.access');
    }

    public function index(Request $request): Response
    {
        $categories = ItemCategory::withCount('items')
            ->orderBy('name')
            ->get();

        $items = Item::with([
            'category:id,name,is_consumable',
            'opnameUser:id,name',
            'activeDistributions:id,bast_batch_code,item_id,holder_name,holder_position,quantity,bast_number,bast_date,bast_file_path',
        ])
            ->orderBy('kode_barang')
            ->orderBy('name')
            ->orderBy('register_number')
            ->get();

        $distributions = ItemDistribution::with([
            'item:id,item_code,kode_barang,register_number,name,brand_type,unit,category_id',
            'item.category:id,name',
            'distributor:id,name',
        ])
            ->orderByRaw("CASE WHEN status = 'active' THEN 0 ELSE 1 END")
            ->orderByDesc('bast_date')
            ->orderByDesc('id')
            ->get()
            ->map(function (ItemDistribution $dist) {
                $dist->setAttribute(
                    'bast_file_url',
                    $dist->bast_file_path ? Storage::url($dist->bast_file_path) : null
                );

                return $dist;
            });

        $transactions = ItemTransaction::with([
            'item:id,item_code,kode_barang,register_number,name,unit',
            'user:id,name',
        ])
            ->orderByDesc('transaction_date')
            ->orderByDesc('id')
            ->limit(100)
            ->get();

        $opnames = StockOpname::with([
            'item:id,item_code,kode_barang,register_number,name,unit',
            'conductor:id,name',
        ])
            ->orderByDesc('opname_date')
            ->orderByDesc('id')
            ->limit(100)
            ->get();

        $adjustmentRequests = StockAdjustmentRequest::with([
            'item:id,item_code,kode_barang,register_number,name,unit',
            'stockOpname:id,opname_code,opname_date,system_stock,physical_stock,status',
            'requester:id,name',
            'reviewer:id,name',
        ])
            ->orderByRaw("CASE WHEN status = 'pending' THEN 0 ELSE 1 END")
            ->orderByDesc('created_at')
            ->get();

        return Inertia::render('barang/index', [
            'categories' => $categories,
            'items' => $items,
            'distributions' => $distributions,
            'transactions' => $transactions,
            'opnames' => $opnames,
            'adjustmentRequests' => $adjustmentRequests,
            'canManageAdmin' => $this->canManageBarangAdmin($request),
            'stats' => [
                'total_items' => $items->count(),
                'total_stock_available' => $items->sum('stock_available'),
                'active_delegations' => $distributions->where('status', 'active')->sum('quantity'),
                'pending_adjustments' => $adjustmentRequests->where('status', 'pending')->count(),
            ],
        ]);
    }

    /**
     * Halaman Baru (/barang/stock): Menampilkan Id_barang, Nama Barang, dan Jumlah Stock
     */
    public function stock(): Response
    {
        $items = Item::with(['category:id,name,is_consumable'])
            ->orderBy('item_code')
            ->get()
            ->map(function (Item $item) {
                return [
                    'id' => $item->id,
                    'item_code' => $item->item_code,
                    'name' => $item->name,
                    'brand_type' => $item->brand_type,
                    'register_number' => $item->register_number,
                    'unit' => $item->unit,
                    'stock_available' => $item->stock_available,
                    'category_name' => $item->category?->name ?? '-',
                    'is_consumable' => (bool) ($item->category?->is_consumable ?? false),
                ];
            });

        return Inertia::render('barang/stock', [
            'items' => $items,
            'summary' => [
                'total_records' => $items->count(),
                'total_stock_gudang' => $items->sum('stock_available'),
            ],
        ]);
    }

    /**
     * Ekspor PDF KIB B F4 Landscape (330mm x 215mm) Tanpa Paginasi Cetak
     */
    public function exportInventoryPdf(Request $request)
    {
        $categoryId = $request->query('category', 'all');
        $search = trim((string) $request->query('search', ''));

        $query = Item::with(['category:id,name,is_consumable'])
            ->orderBy('kode_barang')
            ->orderBy('name')
            ->orderBy('register_number');

        $categoryLabel = 'Semua Kategori';
        if ($categoryId !== 'all' && is_numeric($categoryId)) {
            $query->where('category_id', $categoryId);
            $cat = ItemCategory::find($categoryId);
            if ($cat) {
                $categoryLabel = $cat->name;
            }
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('kode_barang', 'like', "%{$search}%")
                    ->orWhere('name', 'like', "%{$search}%")
                    ->orWhere('brand_type', 'like', "%{$search}%")
                    ->orWhere('register_number', 'like', "%{$search}%")
                    ->orWhere('acquisition_origin', 'like', "%{$search}%");
            });
        }

        $items = $query->get();

        // Kertas F4: 215mm x 330mm -> 609.45pt x 935.43pt
        $pdf = Pdf::loadView('pdf.inventory-stock', [
            'items' => $items,
            'categoryLabel' => $categoryLabel,
            'printedBy' => $request->user()->name,
        ])->setPaper([0, 0, 609.45, 935.43], 'landscape');

        return $pdf->stream('KIB-B-Peralatan-Dan-Mesin-' . now()->format('Ymd') . '.pdf');
    }

    /**
     * Input Barang Baru KIB B (Opsi A: Otomatis pecah per unit + Nomor Register 6 digit)
     */
    public function storeItem(Request $request): RedirectResponse
    {
        $isVehicle = $request->boolean('is_vehicle');

        $rules = [
            'category_id' => ['required', 'exists:item_categories,id'],
            'kode_barang' => ['required', 'string', 'max:100'],
            'name' => ['required', 'string', 'max:255'],
            'brand_type' => ['required', 'string', 'max:255'],
            'size_cc' => ['required', 'string', 'max:150'],
            'material' => ['required', 'string', 'max:150'],
            'purchase_year' => ['required', 'integer', 'min:1950', 'max:' . (now()->year + 1)],
            'is_vehicle' => ['required', 'boolean'],
            'acquisition_origin' => ['required', 'string', 'max:150'],
            'condition' => ['required', 'in:baik,rusak_ringan,rusak_berat'],
            'price' => ['required', 'numeric', 'min:0'],
            'unit' => ['required', 'string', 'max:50'],
            'initial_stock' => ['required', 'integer', 'min:1'],
            'opname_date' => ['required', 'date'],
            'notes' => ['nullable', 'string'],
        ];

        if ($isVehicle) {
            $rules['factory_number'] = ['required', 'string', 'max:150'];
            $rules['chassis_number'] = ['required', 'string', 'max:150'];
            $rules['engine_number'] = ['required', 'string', 'max:150'];
            $rules['police_number'] = ['required', 'string', 'max:50'];
            $rules['bpkb_number'] = ['required', 'string', 'max:150'];
        } else {
            $rules['factory_number'] = ['nullable', 'string', 'max:150'];
            $rules['chassis_number'] = ['nullable', 'string', 'max:150'];
            $rules['engine_number'] = ['nullable', 'string', 'max:150'];
            $rules['police_number'] = ['nullable', 'string', 'max:50'];
            $rules['bpkb_number'] = ['nullable', 'string', 'max:150'];
        }

        $validated = $request->validate($rules);

        DB::transaction(function () use ($validated, $isVehicle, $request) {
            $category = ItemCategory::findOrFail($validated['category_id']);
            $kodeBarang = trim($validated['kode_barang']);
            $itemName = trim($validated['name']);
            $qty = (int) $validated['initial_stock'];

            if ($category->is_consumable) {
                $itemCode = Item::generateItemCode($category, $validated['opname_date']);
                $item = Item::create([
                    'item_code' => $itemCode,
                    'kode_barang' => $kodeBarang,
                    'register_number' => '000001',
                    'category_id' => $category->id,
                    'name' => $itemName,
                    'brand_type' => trim($validated['brand_type']),
                    'size_cc' => trim($validated['size_cc']),
                    'material' => trim($validated['material']),
                    'purchase_year' => (int) $validated['purchase_year'],
                    'is_vehicle' => false,
                    'factory_number' => '-',
                    'chassis_number' => '-',
                    'engine_number' => '-',
                    'police_number' => '-',
                    'bpkb_number' => '-',
                    'acquisition_origin' => trim($validated['acquisition_origin']),
                    'funding_source' => trim($validated['acquisition_origin']),
                    'unit' => trim($validated['unit']),
                    'stock_available' => $qty,
                    'total_quantity' => $qty,
                    'condition' => $validated['condition'],
                    'price' => $validated['price'],
                    'bast_status' => 'Habis Pakai',
                    'opname_by' => $request->user()->id,
                    'last_opname_date' => $validated['opname_date'],
                    'notes' => $validated['notes'] ?? null,
                    'kdunit' => Item::PATENT_KDUNIT,
                ]);

                ItemTransaction::create([
                    'item_id' => $item->id,
                    'user_id' => $request->user()->id,
                    'type' => 'in',
                    'quantity' => $qty,
                    'recipient_name' => 'Saldo Awal / Gudang',
                    'transaction_date' => $validated['opname_date'],
                    'notes' => $validated['notes'] ?? 'Pencatatan stok awal barang',
                ]);
            } else {
                $startSeq = Item::getNextRegisterSequence($kodeBarang, $itemName);

                for ($i = 0; $i < $qty; $i++) {
                    $registerNumber = str_pad((string) ($startSeq + $i), 6, '0', STR_PAD_LEFT);
                    $itemCode = Item::generateItemCode($category, $validated['opname_date']);

                    $item = Item::create([
                        'item_code' => $itemCode,
                        'kode_barang' => $kodeBarang,
                        'register_number' => $registerNumber,
                        'category_id' => $category->id,
                        'name' => $itemName,
                        'brand_type' => trim($validated['brand_type']),
                        'size_cc' => trim($validated['size_cc']),
                        'material' => trim($validated['material']),
                        'purchase_year' => (int) $validated['purchase_year'],
                        'is_vehicle' => $isVehicle,
                        'factory_number' => $isVehicle ? trim($validated['factory_number']) : '-',
                        'chassis_number' => $isVehicle ? trim($validated['chassis_number']) : '-',
                        'engine_number' => $isVehicle ? trim($validated['engine_number']) : '-',
                        'police_number' => $isVehicle ? trim($validated['police_number']) : '-',
                        'bpkb_number' => $isVehicle ? trim($validated['bpkb_number']) : '-',
                        'acquisition_origin' => trim($validated['acquisition_origin']),
                        'funding_source' => trim($validated['acquisition_origin']),
                        'unit' => trim($validated['unit']),
                        'stock_available' => 1,
                        'total_quantity' => 1,
                        'condition' => $validated['condition'],
                        'price' => $validated['price'],
                        'bast_status' => 'Belum di Delegasikan',
                        'opname_by' => $request->user()->id,
                        'last_opname_date' => $validated['opname_date'],
                        'notes' => $validated['notes'] ?? null,
                        'kdunit' => Item::PATENT_KDUNIT,
                    ]);

                    ItemTransaction::create([
                        'item_id' => $item->id,
                        'user_id' => $request->user()->id,
                        'type' => 'in',
                        'quantity' => 1,
                        'recipient_name' => "Saldo Awal KIB B (Reg. {$registerNumber})",
                        'transaction_date' => $validated['opname_date'],
                        'notes' => $validated['notes'] ?? "Pencatatan aset KIB B Register {$registerNumber}",
                    ]);
                }
            }
        });

        return back()->with('success', 'Data barang KIB B berhasil disimpan dengan Nomor Register otomatis.');
    }

    /**
     * Hapus Data Barang (Khusus SuperAdmin, Pimpinan, & AdminBarang)
     */
    public function destroyItem(Request $request, Item $item): RedirectResponse
    {
        abort_unless(
            $this->canManageBarangAdmin($request),
            403,
            'Hanya SuperAdmin, Pimpinan, dan Admin Barang yang dapat menghapus data barang.'
        );

        if ($item->activeDistributions()->exists()) {
            throw ValidationException::withMessages([
                'item' => 'Barang tidak dapat dihapus karena masih aktif didelegasikan (BAST). Tarik kembali barang terlebih dahulu.',
            ]);
        }

        $itemName = $item->name;
        $item->delete();

        return back()->with('success', "Barang \"{$itemName}\" berhasil dihapus.");
    }

    /**
     * Transaksi Barang Masuk / Keluar
     */
    public function storeTransaction(Request $request, Item $item): RedirectResponse
    {
        $item->load('category');

        $validated = $request->validate([
            'type' => ['required', 'in:in,out'],
            'quantity' => ['required', 'integer', 'min:1'],
            'recipient_name' => ['nullable', 'string', 'max:255'],
            'transaction_date' => ['required', 'date'],
            'notes' => ['nullable', 'string'],
        ]);

        if ($validated['type'] === 'out') {
            if (! $item->category->is_consumable) {
                throw ValidationException::withMessages([
                    'type' => 'Barang kategori Aset/Non-Habis Pakai harus melalui menu Generate BAST saat diserahkan.',
                ]);
            }

            if ($validated['quantity'] > $item->stock_available) {
                throw ValidationException::withMessages([
                    'quantity' => "Stok tidak mencukupi. Sisa stok tersedia: {$item->stock_available} {$item->unit}.",
                ]);
            }
        }

        DB::transaction(function () use ($validated, $item, $request) {
            ItemTransaction::create([
                'item_id' => $item->id,
                'user_id' => $request->user()->id,
                'type' => $validated['type'],
                'quantity' => $validated['quantity'],
                'recipient_name' => $validated['recipient_name'] ?? null,
                'transaction_date' => $validated['transaction_date'],
                'notes' => $validated['notes'] ?? null,
            ]);

            if ($validated['type'] === 'in') {
                $item->increment('stock_available', $validated['quantity']);
                $item->increment('total_quantity', $validated['quantity']);
            } else {
                $item->decrement('stock_available', $validated['quantity']);
            }

            $this->refreshItemBastStatus($item->fresh(['category', 'activeDistributions']));
        });

        return back()->with('success', 'Transaksi barang berhasil dicatat.');
    }

    /**
     * Generate BAST Multi-Barang (Nomor BAST dikosongkan untuk diisi setelah cetak)
     */
    public function storeDistribution(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'holder_name' => ['required', 'string', 'max:255'],
            'holder_position' => ['nullable', 'string', 'max:255'],
            'bast_date' => ['required', 'date'],
            'notes' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.item_id' => ['required', 'exists:items,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
        ]);

        if (mb_strtolower(trim($validated['holder_name'])) === 'belum di delegasikan') {
            throw ValidationException::withMessages([
                'holder_name' => 'Nama pemegang BAST wajib diisi nama pegawai yang menerima barang.',
            ]);
        }

        $groupedItems = [];
        foreach ($validated['items'] as $entry) {
            $id = (int) $entry['item_id'];
            $groupedItems[$id] = ($groupedItems[$id] ?? 0) + (int) $entry['quantity'];
        }

        $batchCode = 'BAST-' . now()->format('YmdHis') . '-' . strtoupper(Str::random(4));

        DB::transaction(function () use ($validated, $groupedItems, $batchCode, $request) {
            $holderName = trim($validated['holder_name']);
            $holderPosition = ! empty($validated['holder_position']) ? trim($validated['holder_position']) : null;

            foreach ($groupedItems as $itemId => $qty) {
                $item = Item::with('category')->lockForUpdate()->findOrFail($itemId);

                if ($item->category->is_consumable) {
                    throw ValidationException::withMessages([
                        'items' => "Barang '{$item->name}' adalah barang habis pakai dan tidak menggunakan BAST.",
                    ]);
                }

                if ($qty > $item->stock_available) {
                    throw ValidationException::withMessages([
                        'items' => "Stok gudang '{$item->name}' (Reg. {$item->register_number}) tidak mencukupi.",
                    ]);
                }

                ItemDistribution::create([
                    'bast_batch_code' => $batchCode,
                    'item_id' => $item->id,
                    'holder_name' => $holderName,
                    'holder_position' => $holderPosition,
                    'quantity' => $qty,
                    'bast_number' => null,
                    'bast_date' => $validated['bast_date'],
                    'status' => 'active',
                    'distributed_by' => $request->user()->id,
                    'notes' => $validated['notes'] ?? null,
                ]);

                $recipientLabel = $holderPosition
                    ? "Delegasi BAST: {$holderName} — {$holderPosition}"
                    : "Delegasi BAST: {$holderName}";

                ItemTransaction::create([
                    'item_id' => $item->id,
                    'user_id' => $request->user()->id,
                    'type' => 'out',
                    'quantity' => $qty,
                    'recipient_name' => $recipientLabel,
                    'transaction_date' => $validated['bast_date'],
                    'notes' => $validated['notes'] ?? "Didelegasikan oleh {$request->user()->name} kepada {$holderName} (Reg. {$item->register_number})",
                ]);

                $item->decrement('stock_available', $qty);
                $this->refreshItemBastStatus($item->fresh(['category', 'activeDistributions']));
            }
        });

        return back()
            ->with('success', 'Draf BAST berhasil dibuat. Silakan cetak PDF BAST, tandatangani, lalu unggah arsipnya.')
            ->with('generated_bast_batch', $batchCode);
    }

    /**
     * Cetak / Unduh PDF Draf BAST
     */
    public function downloadBastPdf(string $batchCode)
    {
        $rows = ItemDistribution::with(['item', 'distributor'])
            ->where('bast_batch_code', $batchCode)
            ->get();

        if ($rows->isEmpty()) {
            abort(404, 'Data BAST tidak ditemukan.');
        }

        $first = $rows->first();

        $pdf = Pdf::loadView('pdf.bast', [
            'rows' => $rows,
            'bastNumber' => $first->bast_number,
            'bastDate' => $first->bast_date,
            'holderName' => $first->holder_name,
            'holderPosition' => $first->holder_position,
            'distributorName' => $first->distributor?->name ?? 'Pengurus Barang',
        ])->setPaper('a4', 'portrait');

        return $pdf->stream("BAST-{$first->holder_name}-{$batchCode}.pdf");
    }

    /**
     * Unggah File Dokumen BAST Bertanda Tangan + Lengkapi Nomor BAST Resmi (Maks. 10 MB)
     */
    public function uploadBastFile(Request $request, string $batchCode): RedirectResponse
    {
        $validated = $request->validate([
            'bast_number' => ['nullable', 'string', 'max:150'],
            'bast_file' => ['required', 'file', 'mimes:pdf,doc,docx,xls,xlsx', 'max:10240'],
        ], [
            'bast_file.required' => 'File dokumen BAST wajib dipilih.',
            'bast_file.mimes' => 'Format file harus berupa dokumen perkantoran (.pdf, .doc, .docx, .xls, atau .xlsx).',
            'bast_file.max' => 'Maksimal File Yang Diunggah 10 Mega Byte.',
        ]);

        $rows = ItemDistribution::where('bast_batch_code', $batchCode)->get();
        if ($rows->isEmpty()) {
            abort(404);
        }

        $oldPath = $rows->first()->bast_file_path;
        if ($oldPath && Storage::disk('public')->exists($oldPath)) {
            Storage::disk('public')->delete($oldPath);
        }

        $storedPath = $request->file('bast_file')->store('bast-archives', 'public');

        $updatePayload = ['bast_file_path' => $storedPath];
        if (! empty($validated['bast_number'])) {
            $updatePayload['bast_number'] = trim($validated['bast_number']);
        }

        ItemDistribution::where('bast_batch_code', $batchCode)->update($updatePayload);

        return back()->with('success', 'File arsip BAST bertanda tangan berhasil diunggah.');
    }

    /**
     * Pengembalian Barang dari Pemegang BAST kembali ke Gudang
     */
    public function returnDistribution(Request $request, ItemDistribution $distribution): RedirectResponse
    {
        if ($distribution->status === 'returned') {
            return back();
        }

        DB::transaction(function () use ($distribution, $request) {
            $distribution->update([
                'status' => 'returned',
                'returned_date' => now()->toDateString(),
            ]);

            $item = $distribution->item;
            $bastInfo = $distribution->bast_number ? " (No. {$distribution->bast_number})" : '';

            ItemTransaction::create([
                'item_id' => $item->id,
                'user_id' => $request->user()->id,
                'type' => 'in',
                'quantity' => $distribution->quantity,
                'recipient_name' => "Pengembalian BAST: {$distribution->holder_name}{$bastInfo}",
                'transaction_date' => now()->toDateString(),
                'notes' => "Diterima kembali di gudang oleh {$request->user()->name}",
            ]);

            $item->increment('stock_available', $distribution->quantity);
            $this->refreshItemBastStatus($item->fresh(['category', 'activeDistributions']));
        });

        return back()->with('success', 'Barang telah dikembalikan ke gudang.');
    }

    /**
     * Pencatatan Stock Opname Berkala
     */
    public function storeOpname(Request $request, Item $item): RedirectResponse
    {
        $validated = $request->validate([
            'physical_stock' => ['required', 'integer', 'min:0'],
            'opname_date' => ['required', 'date'],
            'condition' => ['required', 'in:baik,rusak_ringan,rusak_berat'],
            'notes' => ['nullable', 'string'],
        ]);

        DB::transaction(function () use ($validated, $item, $request) {
            $systemStock = $item->stock_available;
            $difference = $validated['physical_stock'] - $systemStock;
            $opnameCode = 'SO-' . now()->format('ymd') . '-' . str_pad((string) (StockOpname::count() + 1), 4, '0', STR_PAD_LEFT);

            StockOpname::create([
                'opname_code' => $opnameCode,
                'item_id' => $item->id,
                'conducted_by' => $request->user()->id,
                'system_stock' => $systemStock,
                'physical_stock' => $validated['physical_stock'],
                'difference' => $difference,
                'opname_date' => $validated['opname_date'],
                'status' => 'active',
                'notes' => $validated['notes'] ?? null,
            ]);

            $activeDistributedQty = $item->activeDistributions()->sum('quantity');

            $item->update([
                'stock_available' => $validated['physical_stock'],
                'total_quantity' => $validated['physical_stock'] + $activeDistributedQty,
                'condition' => $validated['condition'],
                'opname_by' => $request->user()->id,
                'last_opname_date' => $validated['opname_date'],
            ]);

            if ($difference !== 0) {
                ItemTransaction::create([
                    'item_id' => $item->id,
                    'user_id' => $request->user()->id,
                    'type' => $difference > 0 ? 'in' : 'out',
                    'quantity' => abs($difference),
                    'recipient_name' => "Penyesuaian Stock Opname ({$opnameCode})",
                    'transaction_date' => $validated['opname_date'],
                    'notes' => $validated['notes'] ?? 'Penyesuaian stok berdasarkan hasil Stock Opname',
                ]);
            }
        });

        return back()->with('success', 'Hasil Stock Opname berhasil disimpan.');
    }

    /**
     * Pengajuan Koreksi Jumlah atau Pembatalan Stock Opname
     */
    public function storeAdjustmentRequest(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'request_type' => ['required', 'in:stock_correction,cancel_opname'],
            'item_id' => ['required', 'exists:items,id'],
            'stock_opname_id' => ['nullable', 'exists:stock_opnames,id'],
            'requested_quantity' => ['nullable', 'integer', 'min:0'],
            'reason' => ['required', 'string', 'min:5'],
        ]);

        $item = Item::findOrFail($validated['item_id']);

        if ($validated['request_type'] === 'stock_correction' && $validated['requested_quantity'] === null) {
            throw ValidationException::withMessages([
                'requested_quantity' => 'Jumlah stok perbaikan wajib diisi.',
            ]);
        }

        if ($validated['request_type'] === 'cancel_opname' && empty($validated['stock_opname_id'])) {
            throw ValidationException::withMessages([
                'stock_opname_id' => 'Pilih data Stock Opname yang ingin dibatalkan.',
            ]);
        }

        StockAdjustmentRequest::create([
            'request_type' => $validated['request_type'],
            'item_id' => $item->id,
            'stock_opname_id' => $validated['stock_opname_id'] ?? null,
            'requested_by' => $request->user()->id,
            'current_quantity' => $item->stock_available,
            'requested_quantity' => $validated['requested_quantity'] ?? null,
            'reason' => $validated['reason'],
            'status' => 'pending',
        ]);

        return back()->with('success', 'Pengajuan koreksi berhasil dikirim dan menunggu persetujuan Admin Barang.');
    }

    /**
     * Persetujuan / Penolakan Pengajuan Koreksi oleh Pimpinan, AdminBarang, & SuperAdmin
     */
    public function reviewAdjustmentRequest(Request $request, StockAdjustmentRequest $adjustmentRequest): RedirectResponse
    {
        if (! $this->canManageBarangAdmin($request)) {
            abort(403, 'Hanya Pimpinan, Admin Barang, atau SuperAdmin yang berwenang menyetujui pengajuan ini.');
        }

        $validated = $request->validate([
            'decision' => ['required', 'in:approved,rejected'],
            'review_notes' => ['nullable', 'string'],
        ]);

        if ($adjustmentRequest->status !== 'pending') {
            return back();
        }

        DB::transaction(function () use ($validated, $adjustmentRequest, $request) {
            $adjustmentRequest->update([
                'status' => $validated['decision'],
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
                'review_notes' => $validated['review_notes'] ?? null,
            ]);

            if ($validated['decision'] === 'approved') {
                $item = $adjustmentRequest->item;
                $activeDistributedQty = $item->activeDistributions()->sum('quantity');

                if ($adjustmentRequest->request_type === 'stock_correction' && $adjustmentRequest->requested_quantity !== null) {
                    $diff = $adjustmentRequest->requested_quantity - $item->stock_available;
                    $item->update([
                        'stock_available' => $adjustmentRequest->requested_quantity,
                        'total_quantity' => $adjustmentRequest->requested_quantity + $activeDistributedQty,
                    ]);

                    if ($diff !== 0) {
                        ItemTransaction::create([
                            'item_id' => $item->id,
                            'user_id' => $request->user()->id,
                            'type' => $diff > 0 ? 'in' : 'out',
                            'quantity' => abs($diff),
                            'recipient_name' => 'Koreksi Jumlah Disetujui Admin',
                            'transaction_date' => now()->toDateString(),
                            'notes' => $adjustmentRequest->reason,
                        ]);
                    }
                } elseif ($adjustmentRequest->request_type === 'cancel_opname' && $adjustmentRequest->stockOpname) {
                    $opname = $adjustmentRequest->stockOpname;
                    $opname->update(['status' => 'cancelled']);

                    $item->update([
                        'stock_available' => $opname->system_stock,
                        'total_quantity' => $opname->system_stock + $activeDistributedQty,
                    ]);

                    $item->transactions()
                        ->where('recipient_name', "Penyesuaian Stock Opname ({$opname->opname_code})")
                        ->delete();
                }
            }
        });

        return back()->with('success', 'Keputusan persetujuan berhasil diproses.');
    }

    /**
     * Tambah Kategori Barang
     */
    public function storeCategory(Request $request): RedirectResponse
    {
        if (! $this->canManageBarangAdmin($request)) {
            abort(403, 'Hanya Pimpinan, Admin Barang, atau SuperAdmin yang dapat menambah kategori barang.');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100', 'unique:item_categories,name'],
            'is_consumable' => ['required', 'boolean'],
            'description' => ['nullable', 'string', 'max:500'],
        ]);

        ItemCategory::create([
            'name' => trim($validated['name']),
            'slug' => Str::slug($validated['name']),
            'is_consumable' => (bool) $validated['is_consumable'],
            'description' => $validated['description'] ?? null,
        ]);

        return back()->with('success', 'Kategori barang baru berhasil ditambahkan.');
    }

    /**
     * Hapus Kategori Barang
     */
    public function destroyCategory(Request $request, ItemCategory $category): RedirectResponse
    {
        if (! $this->canManageBarangAdmin($request)) {
            abort(403);
        }

        if ($category->items()->exists()) {
            throw ValidationException::withMessages([
                'category' => 'Kategori tidak dapat dihapus karena masih digunakan oleh data barang.',
            ]);
        }

        $category->delete();

        return back()->with('success', 'Kategori berhasil dihapus.');
    }

    private function refreshItemBastStatus(Item $item): void
    {
        if ($item->category->is_consumable) {
            $item->update(['bast_status' => 'Habis Pakai']);
            return;
        }

        $activeCount = $item->activeDistributions->count();
        if ($activeCount === 0) {
            $status = 'Belum di Delegasikan';
        } elseif ($item->stock_available > 0) {
            $status = "Sebagian Terdelegasi ({$activeCount} BAST)";
        } else {
            $status = "Terdelegasi Penuh ({$activeCount} BAST)";
        }

        $item->update(['bast_status' => $status]);
    }
}