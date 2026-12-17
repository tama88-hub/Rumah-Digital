<?php

namespace Database\Seeders;

use App\Models\Module;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RbacPortalSeeder extends Seeder
{
    public function run(): void
    {
        // Reset cached roles and permissions
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        // 1. Daftar Modul Aktif (Unified Secretariat menggantikan Arsip, Surat, dan SiGenduk lama)
        $modulesData = [
            [
                'name' => 'Manajemen Barang',
                'slug' => 'barang',
                'description' => 'Pengelolaan inventaris KIB B, stok habis pakai, BAST distribusi, dan stock opname.',
                'icon' => 'Package',
                'permission_prefix' => 'barang',
                'is_active' => true,
                'sort_order' => 1,
            ],
            [
                'name' => 'Manajemen Kesekretariatan',
                'slug' => 'sekretariat',
                'description' => 'Pengelolaan data kepegawaian, surat masuk/keluar, kearsipan, dan agenda SiGenduk.',
                'icon' => 'Building2',
                'permission_prefix' => 'sekretariat',
                'is_active' => true,
                'sort_order' => 2,
            ],
        ];

        // Nonaktifkan / hapus modul lama yang sudah dilebur ke dalam Kesekretariatan
        Module::whereIn('slug', ['arsip', 'surat', 'sigenduk'])->delete();

        $actions = ['access', 'view', 'create', 'edit', 'delete'];

        foreach ($modulesData as $modData) {
            $module = Module::updateOrCreate(
                ['slug' => $modData['slug']],
                $modData
            );

            foreach ($actions as $action) {
                Permission::firstOrCreate([
                    'name' => "{$module->permission_prefix}.{$action}",
                    'guard_name' => 'web',
                ]);
            }
        }

        // Permission global sistem
        Permission::firstOrCreate([
            'name' => 'users.manage',
            'guard_name' => 'web',
        ]);

        // 2. Daftar Role Utama (termasuk Pimpinan & SuperUser)
        $roles = [
            'SuperAdmin',
            'AdminBarang',
            'AdminSekretariat',
            'Pimpinan',
            'SuperUser',
            'User',
        ];

        $roleModels = [];
        foreach ($roles as $roleName) {
            $roleModels[$roleName] = Role::firstOrCreate([
                'name' => $roleName,
                'guard_name' => 'web',
            ]);
        }

        // 3. Sinkronisasi Permission Bawaan Tiap Role
        // SuperAdmin mendapat seluruh permission
        $roleModels['SuperAdmin']->syncPermissions(Permission::all());

        // AdminBarang mendapat seluruh permission modul barang
        $barangPermissions = Permission::where('name', 'like', 'barang.%')->get();
        $roleModels['AdminBarang']->syncPermissions($barangPermissions);

        // AdminSekretariat mendapat seluruh permission modul sekretariat
        $sekretariatPermissions = Permission::where('name', 'like', 'sekretariat.%')->get();
        $roleModels['AdminSekretariat']->syncPermissions($sekretariatPermissions);

        // Pimpinan, SuperUser, dan User permission-nya diatur per-user oleh SuperAdmin di /access-control
        $roleModels['Pimpinan']->syncPermissions([]);
        $roleModels['SuperUser']->syncPermissions([]);
        $roleModels['User']->syncPermissions([]);

        // 4. Akun Default SuperAdmin (jika belum ada)
        $superAdmin = User::firstOrCreate(
            ['email' => 'superadmin@dukcapil.go.id'],
            [
                'name' => 'Super Admin',
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
            ]
        );

        if (! $superAdmin->hasRole('SuperAdmin')) {
            $superAdmin->assignRole('SuperAdmin');
        }
    }
}