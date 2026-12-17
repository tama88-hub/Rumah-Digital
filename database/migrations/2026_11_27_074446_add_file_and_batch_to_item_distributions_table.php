<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('item_distributions', function (Blueprint $table) {
            $table->string('bast_batch_code', 50)->nullable()->after('id')->index();
            $table->string('bast_number', 150)->nullable()->change();
            $table->string('bast_file_path')->nullable()->after('notes');
        });
    }

    public function down(): void
    {
        Schema::table('item_distributions', function (Blueprint $table) {
            $table->dropColumn(['bast_batch_code', 'bast_file_path']);
        });
    }
};