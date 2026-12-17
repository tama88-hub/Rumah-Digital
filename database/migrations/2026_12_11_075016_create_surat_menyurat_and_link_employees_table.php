<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Hubungkan tabel employees dengan akun login users (opsional, untuk Kadin/Sekdin/Kabid & modul lain)
        if (! Schema::hasColumn('employees', 'user_id')) {
            Schema::table('employees', function (Blueprint $table) {
                $table->foreignId('user_id')
                    ->nullable()
                    ->after('id')
                    ->constrained('users')
                    ->nullOnDelete();
            });
        }

        // 2. Tabel Agenda Surat Masuk (sesuai format buku agenda Dispendukcapil)
        Schema::create('incoming_letters', function (Blueprint $table) {
            $table->id();
            $table->unsignedInteger('agenda_number'); // NO URUT (per tahun/keseluruhan)
            $table->string('attachment')->nullable(); // LAMP
            $table->string('sender_address'); // ALAMAT PENGIRIM (Asal Surat)
            $table->date('letter_date'); // SURAT MASUK -> TGL
            $table->string('letter_number'); // SURAT MASUK -> NOMOR
            $table->text('subject'); // SURAT MASUK -> PERIHAL
            $table->text('disposition_kadin')->nullable(); // ISI DISPOSISI -> KEPALA DINAS
            $table->text('disposition_sekdin')->nullable(); // ISI DISPOSISI -> SEKRETARIS
            $table->text('disposition_target')->nullable(); // TUJUAN DISPOSISI (ringkasan teks)
            $table->json('disposition_employee_ids')->nullable(); // Daftar ID pegawai Kabid yang dituju
            $table->string('file_path')->nullable(); // File scan surat masuk (PDF/JPG/PNG)
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('disposed_at')->nullable();
            $table->timestamps();
        });

        // 3. Tabel Agenda Surat Keluar (sesuai format buku agenda Dispendukcapil)
        Schema::create('outgoing_letters', function (Blueprint $table) {
            $table->id();
            $table->unsignedInteger('agenda_number'); // NO
            $table->string('recipient_address'); // ALAMAT TUJUAN
            $table->date('letter_date'); // SURAT KELUAR -> TGL
            $table->text('subject'); // SURAT KELUAR -> PERIHAL
            $table->string('guide_number')->nullable(); // NOMOR PETUNJUK
            $table->text('notes')->nullable(); // KET
            $table->string('file_path')->nullable(); // File scan surat keluar (PDF/JPG/PNG)
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        // 4. Tabel Antrean Show Message untuk Kadin, Sekdin, dan Kabid
        Schema::create('letter_notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('incoming_letter_id')->constrained('incoming_letters')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('stage', 30); // 'pimpinan' (Kadin/Sekdin) atau 'kabid' (Disposisi ke Kabid)
            $table->string('sender_name'); // Nama pengirim surat untuk ditampilkan pada Show Message
            $table->timestamp('acknowledged_at')->nullable(); // Terisi saat pimpinan menekan tombol OK
            $table->timestamps();

            $table->index(['user_id', 'acknowledged_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('letter_notifications');
        Schema::dropIfExists('outgoing_letters');
        Schema::dropIfExists('incoming_letters');

        if (Schema::hasColumn('employees', 'user_id')) {
            Schema::table('employees', function (Blueprint $table) {
                $table->dropConstrainedForeignId('user_id');
            });
        }
    }
};