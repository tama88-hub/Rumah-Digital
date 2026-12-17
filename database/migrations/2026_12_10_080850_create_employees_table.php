<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('employees', function (Blueprint $table) {
            $table->string('id', 20)->primary(); // Format: PE + DDMMYY + 00001 (Hidden PK)
            $table->unsignedInteger('sequence_number')->unique();
            $table->string('nip', 30)->nullable()->unique();
            $table->string('name');
            $table->date('birth_date');
            $table->string('rank', 100)->nullable(); // Pangkat (isian bebas)
            $table->string('grade', 50)->nullable(); // Golongan (isian bebas)
            $table->date('tmt')->nullable(); // Terhitung Mulai Tanggal (wajib jika punya NIP)
            $table->string('position'); // Status Pegawai / Jabatan (isian bebas)
            $table->enum('employment_type', [
                'PNS',
                'P3K Penuh Waktu',
                'P3K Paruh Waktu',
                'Jasa Kerja',
            ]); // Keterangan
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('employees');
    }
};