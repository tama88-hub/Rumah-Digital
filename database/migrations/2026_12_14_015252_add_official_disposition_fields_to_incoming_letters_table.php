<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('incoming_letters', function (Blueprint $table) {
            if (! Schema::hasColumn('incoming_letters', 'disposition_code')) {
                $table->string('disposition_code', 30)->nullable()->unique()->after('letter_code');
            }
            if (! Schema::hasColumn('incoming_letters', 'received_date')) {
                $table->date('received_date')->nullable()->after('letter_date');
            }
            if (! Schema::hasColumn('incoming_letters', 'urgency')) {
                $table->string('urgency', 50)->nullable()->after('subject'); // Sangat segera | Segera | Rahasia
            }
            if (! Schema::hasColumn('incoming_letters', 'disposition_recipients')) {
                $table->json('disposition_recipients')->nullable()->after('disposition_target');
            }
            if (! Schema::hasColumn('incoming_letters', 'disposition_actions')) {
                $table->json('disposition_actions')->nullable()->after('disposition_recipients');
            }
            if (! Schema::hasColumn('incoming_letters', 'disposition_custom_action_1')) {
                $table->string('disposition_custom_action_1')->nullable()->after('disposition_actions');
            }
            if (! Schema::hasColumn('incoming_letters', 'disposition_custom_action_2')) {
                $table->string('disposition_custom_action_2')->nullable()->after('disposition_custom_action_1');
            }
            if (! Schema::hasColumn('incoming_letters', 'disposition_notes')) {
                $table->text('disposition_notes')->nullable()->after('disposition_custom_action_2');
            }
            if (! Schema::hasColumn('incoming_letters', 'disposed_by_user_id')) {
                $table->foreignId('disposed_by_user_id')->nullable()->after('disposed_at')->constrained('users')->nullOnDelete();
            }
            if (! Schema::hasColumn('incoming_letters', 'disposed_by_position')) {
                $table->string('disposed_by_position')->nullable()->after('disposed_by_user_id');
            }
            if (! Schema::hasColumn('incoming_letters', 'disposed_by_name')) {
                $table->string('disposed_by_name')->nullable()->after('disposed_by_position');
            }
            if (! Schema::hasColumn('incoming_letters', 'disposed_file_path')) {
                $table->string('disposed_file_path')->nullable()->after('file_path');
            }
        });
    }

    public function down(): void
    {
        Schema::table('incoming_letters', function (Blueprint $table) {
            if (Schema::hasColumn('incoming_letters', 'disposed_by_user_id')) {
                $table->dropConstrainedForeignId('disposed_by_user_id');
            }
            $cols = [
                'disposition_code',
                'received_date',
                'urgency',
                'disposition_recipients',
                'disposition_actions',
                'disposition_custom_action_1',
                'disposition_custom_action_2',
                'disposition_notes',
                'disposed_by_position',
                'disposed_by_name',
                'disposed_file_path',
            ];
            foreach ($cols as $col) {
                if (Schema::hasColumn('incoming_letters', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};