<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('outgoing_letter_categories')) {
            Schema::create('outgoing_letter_categories', function (Blueprint $table) {
                $table->id();
                $table->string('name', 150)->unique();
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
            });

            $now = now();
            DB::table('outgoing_letter_categories')->insert([
                ['name' => 'Undangan', 'created_by' => null, 'created_at' => $now, 'updated_at' => $now],
                ['name' => 'Surat Tugas', 'created_by' => null, 'created_at' => $now, 'updated_at' => $now],
                ['name' => 'Perjanjian Kerja Sama (PKS)', 'created_by' => null, 'created_at' => $now, 'updated_at' => $now],
            ]);
        }

        Schema::table('outgoing_letters', function (Blueprint $table) {
            if (! Schema::hasColumn('outgoing_letters', 'category_id')) {
                $table->foreignId('category_id')
                    ->nullable()
                    ->after('agenda_number')
                    ->constrained('outgoing_letter_categories')
                    ->nullOnDelete();
            }

            if (! Schema::hasColumn('outgoing_letters', 'signer_title')) {
                $table->string('signer_title', 150)->nullable()->after('category_id');
            }

            if (! Schema::hasColumn('outgoing_letters', 'signer_user_id')) {
                $table->foreignId('signer_user_id')
                    ->nullable()
                    ->after('signer_title')
                    ->constrained('users')
                    ->nullOnDelete();
            }

            if (! Schema::hasColumn('outgoing_letters', 'status')) {
                // menunggu_ttd | sudah_ttd | bernomor
                $table->string('status', 30)->default('menunggu_ttd')->after('signer_user_id');
            }

            if (! Schema::hasColumn('outgoing_letters', 'official_letter_number')) {
                $table->string('official_letter_number', 150)->nullable()->after('letter_date');
            }

            if (! Schema::hasColumn('outgoing_letters', 'downloaded_at')) {
                $table->timestamp('downloaded_at')->nullable()->after('file_path');
            }

            if (! Schema::hasColumn('outgoing_letters', 'signed_at')) {
                $table->timestamp('signed_at')->nullable()->after('downloaded_at');
            }

            if (! Schema::hasColumn('outgoing_letters', 'signed_by')) {
                $table->foreignId('signed_by')
                    ->nullable()
                    ->after('signed_at')
                    ->constrained('users')
                    ->nullOnDelete();
            }

            if (! Schema::hasColumn('outgoing_letters', 'signed_file_path')) {
                $table->string('signed_file_path')->nullable()->after('signed_by');
            }

            if (! Schema::hasColumn('outgoing_letters', 'numbered_at')) {
                $table->timestamp('numbered_at')->nullable()->after('signed_file_path');
            }

            if (! Schema::hasColumn('outgoing_letters', 'numbered_by')) {
                $table->foreignId('numbered_by')
                    ->nullable()
                    ->after('numbered_at')
                    ->constrained('users')
                    ->nullOnDelete();
            }
        });

        Schema::table('letter_notifications', function (Blueprint $table) {
            if (Schema::hasColumn('letter_notifications', 'incoming_letter_id')) {
                $table->unsignedBigInteger('incoming_letter_id')->nullable()->change();
            }

            if (! Schema::hasColumn('letter_notifications', 'outgoing_letter_id')) {
                $table->foreignId('outgoing_letter_id')
                    ->nullable()
                    ->after('incoming_letter_id')
                    ->constrained('outgoing_letters')
                    ->cascadeOnDelete();
            }
        });
    }

    public function down(): void
    {
        Schema::table('letter_notifications', function (Blueprint $table) {
            if (Schema::hasColumn('letter_notifications', 'outgoing_letter_id')) {
                $table->dropConstrainedForeignId('outgoing_letter_id');
            }
        });

        Schema::table('outgoing_letters', function (Blueprint $table) {
            $foreignCols = ['category_id', 'signer_user_id', 'signed_by', 'numbered_by'];
            foreach ($foreignCols as $col) {
                if (Schema::hasColumn('outgoing_letters', $col)) {
                    $table->dropConstrainedForeignId($col);
                }
            }

            $plainCols = [
                'signer_title',
                'status',
                'official_letter_number',
                'downloaded_at',
                'signed_at',
                'signed_file_path',
                'numbered_at',
                'numbered_by',
            ];
            foreach ($plainCols as $col) {
                if (Schema::hasColumn('outgoing_letters', $col)) {
                    $table->dropColumn($col);
                }
            }
        });

        Schema::dropIfExists('outgoing_letter_categories');
    }
};