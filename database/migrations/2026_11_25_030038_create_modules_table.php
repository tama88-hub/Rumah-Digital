<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('modules', function (Blueprint $table) {
            $table->id();
            $table->string('name');                 // Contoh: Manajemen Barang
            $table->string('slug')->unique();       // Contoh: barang
            $table->string('description')->nullable();
            $table->string('icon')->default('Box'); // Nama ikon Lucide React
            $table->string('route_prefix');         // Contoh: modules.barang
            $table->string('permission_prefix');    // Contoh: barang (untuk barang.view, barang.create, dll)
            $table->boolean('is_active')->default(true);
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('modules');
    }
};
