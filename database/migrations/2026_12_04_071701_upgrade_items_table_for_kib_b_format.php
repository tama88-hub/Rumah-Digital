<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('items', function (Blueprint $table) {
            $table->string('kode_barang', 100)->nullable()->after('item_code')->index();
            $table->string('register_number', 10)->default('000001')->after('kode_barang');
            $table->string('brand_type', 255)->default('-')->after('name');
            $table->string('size_cc', 150)->default('-')->after('brand_type');
            $table->string('material', 150)->default('-')->after('size_cc');
            $table->unsignedSmallInteger('purchase_year')->nullable()->after('material');

            // 5 Nomor khusus Kendaraan Bermotor
            $table->boolean('is_vehicle')->default(false)->after('purchase_year');
            $table->string('factory_number', 150)->default('-')->after('is_vehicle');
            $table->string('chassis_number', 150)->default('-')->after('factory_number');
            $table->string('engine_number', 150)->default('-')->after('chassis_number');
            $table->string('police_number', 50)->default('-')->after('engine_number');
            $table->string('bpkb_number', 150)->default('-')->after('police_number');

            // Asal-usul cara, Harga perolehan per unit, dan kdunit paten Dispendukcapil Tulungagung
            $table->string('acquisition_origin', 150)->default('APBD')->after('bpkb_number');
            $table->decimal('price', 15, 2)->default(0)->after('condition');
            $table->string('kdunit', 50)->default('1.02.06.01.')->after('notes');
        });
    }

    public function down(): void
    {
        Schema::table('items', function (Blueprint $table) {
            $table->dropColumn([
                'kode_barang',
                'register_number',
                'brand_type',
                'size_cc',
                'material',
                'purchase_year',
                'is_vehicle',
                'factory_number',
                'chassis_number',
                'engine_number',
                'police_number',
                'bpkb_number',
                'acquisition_origin',
                'price',
                'kdunit',
            ]);
        });
    }
};