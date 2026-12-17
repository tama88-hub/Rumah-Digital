<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('incoming_letters', 'letter_code')) {
            Schema::table('incoming_letters', function (Blueprint $table) {
                $table->string('letter_code', 30)->nullable()->unique()->after('id');$table->unsignedInteger('agenda_number')->nullable()->change();
            });
        }

        if (! Schema::hasColumn('outgoing_letters', 'letter_code')) {
            Schema::table('outgoing_letters', function (Blueprint $table) {
                $table->string('letter_code', 30)->nullable()->unique()->after('id');$table->unsignedInteger('agenda_number')->nullable()->change();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('incoming_letters', 'letter_code')) {
            Schema::table('incoming_letters', function (Blueprint $table) {
                $table->dropUnique(['letter_code']);$table->dropColumn('letter_code');
            });
        }

        if (Schema::hasColumn('outgoing_letters', 'letter_code')) {
            Schema::table('outgoing_letters', function (Blueprint $table) {
                $table->dropUnique(['letter_code']);$table->dropColumn('letter_code');
            });
        }
    }
};