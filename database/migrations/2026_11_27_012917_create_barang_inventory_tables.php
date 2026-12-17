<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Master Kategori Barang (Khusus AdminBarang & SuperAdmin)
        Schema::create('item_categories', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('slug')->unique();
            $table->boolean('is_consumable')->default(false); // true = Habis Pakai, false = Aset (Wajib BAST saat distribusi)
            $table->text('description')->nullable();
            $table->timestamps();
        });

        // 2. Master & Stok Barang (Tabel Utama Halaman /barang)
        Schema::create('items', function (Blueprint $table) {
            $table->id();
            $table->string('item_code')->unique(); // Format 15 karakter: KO0052612310004
            $table->foreignId('category_id')->constrained('item_categories')->restrictOnDelete();
            $table->string('name');
            $table->string('funding_source')->nullable(); // Sumber Pendanaan (APBD, DAK, Hibah, dll.)
            $table->date('purchase_date')->nullable(); // Tanggal Pembelian
            $table->string('unit')->default('Unit'); // Unit, Rim, Box, Pcs, Set
            $table->integer('stock_available')->default(0); // Stok tersedia di gudang
            $table->integer('total_quantity')->default(0); // Total aset/barang tercatat
            $table->enum('condition', ['baik', 'rusak_ringan', 'rusak_berat'])->default('baik');
            $table->string('bast_status')->default('Belum di Delegasikan'); // 'Belum di Delegasikan', 'Sebagian Terdelegasi', 'Terdelegasi Penuh', atau 'Habis Pakai'
            $table->foreignId('opname_by')->nullable()->constrained('users')->nullOnDelete(); // User yang melakukan Opname
            $table->date('last_opname_date')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        // 3. Distribusi Barang / Pemegang BAST (Untuk Halaman Distribusi Barang)
        Schema::create('item_distributions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('item_id')->constrained('items')->cascadeOnDelete();
            $table->string('holder_name'); // Nama Pegawai Pemegang BAST (Wajib diisi)
            $table->string('holder_position')->nullable(); // Jabatan / Bidang Pegawai
            $table->integer('quantity')->default(1);
            $table->string('bast_number'); // Nomor BAST
            $table->date('bast_date'); // Tanggal BAST
            $table->enum('status', ['active', 'returned'])->default('active'); // active = sedang dipegang, returned = sudah dikembalikan ke gudang
            $table->date('returned_date')->nullable();
            $table->foreignId('distributed_by')->constrained('users')->restrictOnDelete();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        // 4. Riwayat Transaksi Barang Masuk & Keluar (Persediaan / Habis Pakai)
        Schema::create('item_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('item_id')->constrained('items')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->enum('type', ['in', 'out']);
            $table->integer('quantity');
            $table->string('recipient_name')->nullable(); // Penerima (opsional untuk ATK)
            $table->date('transaction_date');
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        // 5. Log Riwayat Stock Opname
        Schema::create('stock_opnames', function (Blueprint $table) {
            $table->id();
            $table->string('opname_code')->unique();
            $table->foreignId('item_id')->constrained('items')->cascadeOnDelete();
            $table->foreignId('conducted_by')->constrained('users')->restrictOnDelete();
            $table->integer('system_stock');
            $table->integer('physical_stock');
            $table->integer('difference');
            $table->date('opname_date');
            $table->enum('status', ['active', 'cancelled'])->default('active');
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        // 6. Pengajuan Koreksi Jumlah & Pembatalan Stock Opname (Approval AdminBarang)
        Schema::create('stock_adjustment_requests', function (Blueprint $table) {
            $table->id();
            $table->enum('request_type', ['stock_correction', 'cancel_opname']);
            $table->foreignId('item_id')->constrained('items')->cascadeOnDelete();
            $table->foreignId('stock_opname_id')->nullable()->constrained('stock_opnames')->nullOnDelete();
            $table->foreignId('requested_by')->constrained('users')->restrictOnDelete();
            $table->integer('current_quantity');
            $table->integer('requested_quantity')->nullable();
            $table->text('reason');
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->text('review_notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_adjustment_requests');
        Schema::dropIfExists('stock_opnames');
        Schema::dropIfExists('item_transactions');
        Schema::dropIfExists('item_distributions');
        Schema::dropIfExists('items');
        Schema::dropIfExists('item_categories');
    }
};