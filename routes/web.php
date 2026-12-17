<?php

use App\Http\Controllers\AccessControl\AccessControlController;
use App\Http\Controllers\BarangController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ModuleController;
use App\Http\Controllers\PortalController;
use App\Http\Controllers\SekretariatController;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;

Route::get('/', function () {
    /** @var \App\Models\User|null $user */
    $user = Auth::user();

    if (! $user) {
        return redirect()->route('login');
    }

    return $user->hasAnyRole(['SuperUser', 'Pimpinan'])
        ? redirect()->route('portal.index')
        : redirect()->route('dashboard');
})->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::get('portal', [PortalController::class, 'index'])->name('portal.index');

    // Modul Manajemen Barang
    Route::prefix('barang')->name('barang.')->group(function () {
        Route::get('/', [BarangController::class, 'index'])->name('index');
        Route::get('/stock', [BarangController::class, 'stock'])->name('stock');
        Route::get('/export-pdf', [BarangController::class, 'exportInventoryPdf'])->name('export-pdf');
        Route::post('/items', [BarangController::class, 'storeItem'])->name('items.store');
        Route::delete('/items/{item}', [BarangController::class, 'destroyItem'])->name('items.destroy');
        Route::post('/items/{item}/transactions', [BarangController::class, 'storeTransaction'])->name('items.transactions.store');
        Route::post('/items/{item}/opname', [BarangController::class, 'storeOpname'])->name('items.opname.store');
        Route::post('/distributions', [BarangController::class, 'storeDistribution'])->name('distributions.store');
        Route::patch('/distributions/{distribution}/return', [BarangController::class, 'returnDistribution'])->name('distributions.return');
        Route::get('/bast/{batchCode}/pdf', [BarangController::class, 'downloadBastPdf'])->name('bast.pdf');
        Route::post('/bast/{batchCode}/upload', [BarangController::class, 'uploadBastFile'])->name('bast.upload');
        Route::post('/adjustments', [BarangController::class, 'storeAdjustmentRequest'])->name('adjustments.store');
        Route::patch('/adjustments/{adjustmentRequest}/review', [BarangController::class, 'reviewAdjustmentRequest'])->name('adjustments.review');
        Route::post('/categories', [BarangController::class, 'storeCategory'])->name('categories.store');
        Route::delete('/categories/{category}', [BarangController::class, 'destroyCategory'])->name('categories.destroy');
    });

    // Modul Manajemen Kesekretariatan (Kepegawaian, Surat Masuk/Keluar, Disposisi, Notifikasi)
    Route::prefix('sekretariat')->name('sekretariat.')->group(function () {
        Route::get('/', [SekretariatController::class, 'index'])->name('index');

        // Kepegawaian
        Route::post('/employees', [SekretariatController::class, 'storeEmployee'])->name('employees.store');
        Route::put('/employees/{employee}', [SekretariatController::class, 'updateEmployee'])->name('employees.update');
        Route::delete('/employees/{employee}', [SekretariatController::class, 'destroyEmployee'])->name('employees.destroy');

        // Surat Masuk & Disposisi Pimpinan
        Route::post('/surat-masuk', [SekretariatController::class, 'storeIncomingLetter'])->name('surat-masuk.store');
        Route::put('/surat-masuk/{incomingLetter}', [SekretariatController::class, 'updateIncomingLetter'])->name('surat-masuk.update');
        Route::post('/surat-masuk/{incomingLetter}/disposisi', [SekretariatController::class, 'disposeIncomingLetter'])->name('surat-masuk.disposisi');
        Route::delete('/surat-masuk/{incomingLetter}/disposisi', [SekretariatController::class, 'clearDisposition'])->name('surat-masuk.disposisi.destroy');
        Route::delete('/surat-masuk/{incomingLetter}', [SekretariatController::class, 'destroyIncomingLetter'])->name('surat-masuk.destroy');

        // Antrean Show Message + Suara Notifikasi (Surat Masuk & Surat Keluar)
        Route::get('/notifications/poll', [SekretariatController::class, 'pollNotifications'])->name('notifications.poll');
        Route::post('/notifications/{notification}/ack', [SekretariatController::class, 'acknowledgeNotification'])->name('notifications.ack');

        // Kategori Surat Keluar (SuperAdmin & AdminSurat)
        Route::post('/surat-keluar/kategori', [SekretariatController::class, 'storeOutgoingCategory'])->name('surat-keluar.kategori.store');
        Route::delete('/surat-keluar/kategori/{category}', [SekretariatController::class, 'destroyOutgoingCategory'])->name('surat-keluar.kategori.destroy');

        // Surat Keluar (Upload Draf -> TTD Basah -> Konfirmasi Sudah TTD -> Penomoran Resmi)
        Route::post('/surat-keluar', [SekretariatController::class, 'storeOutgoingLetter'])->name('surat-keluar.store');
        Route::put('/surat-keluar/{outgoingLetter}', [SekretariatController::class, 'updateOutgoingLetter'])->name('surat-keluar.update');
        Route::get('/surat-keluar/{outgoingLetter}/download', [SekretariatController::class, 'downloadOutgoingLetter'])->name('surat-keluar.download');
        Route::post('/surat-keluar/{outgoingLetter}/confirm-ttd', [SekretariatController::class, 'confirmOutgoingSigned'])->name('surat-keluar.confirm-ttd');
        Route::post('/surat-keluar/{outgoingLetter}/number', [SekretariatController::class, 'assignOutgoingNumber'])->name('surat-keluar.number');
        Route::delete('/surat-keluar/{outgoingLetter}', [SekretariatController::class, 'destroyOutgoingLetter'])->name('surat-keluar.destroy');
    });

    // Portal Modul Dinamis (/modules/barang, /modules/keuangan, dst.)
    Route::get('modules/{slug}', [ModuleController::class, 'show'])->name('modules.show');

    // Daftar Seluruh User (Khusus SuperAdmin & Admin Bidang)
    Route::get('/users', function (Request $request) {
        /** @var \App\Models\User $currentUser */
        $currentUser = $request->user();
        $isAdmin = $currentUser->getRoleNames()->contains(
            fn ($role) => $role === 'SuperAdmin' || str_starts_with($role, 'Admin')
        );

        abort_unless($isAdmin, 403, 'Anda tidak memiliki izin melihat daftar pengguna.');

        $modules = Schema::hasTable('modules')
            ? DB::table('modules')->get()
            : collect();

        $users = User::with(['roles', 'permissions'])
            ->orderBy('name')
            ->get()
            ->map(function ($user) use ($modules) {
                $roleNames = $user->getRoleNames();

                if ($roleNames->contains('SuperAdmin')) {
                    $bidang = 'Semua Bidang (Super Admin)';
                } else {
                    $fields = [];

                    foreach ($roleNames as $role) {
                        if ($role !== 'User') {
                            $fields[] = preg_replace('/^Admin/', 'Bidang ', $role);
                        }
                    }

                    foreach ($modules as $mod) {
                        $prefix = $mod->permission_prefix ?? $mod->slug ?? null;
                        if ($prefix && $user->can($prefix . '.view')) {
                            $fields[] = preg_replace('/^Manajemen\s+/i', 'Bidang ', $mod->name);
                        }
                    }

                    $uniqueFields = array_values(array_unique($fields));
                    $bidang = count($uniqueFields) > 0 ? implode(', ', $uniqueFields) : '-';
                }

                return [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'bidang' => $bidang,
                ];
            });

        return Inertia::render('users/index', [
            'users' => $users,
        ]);
    })->name('users.index');

    // Manajemen Kontrol Akses (SuperAdmin & SecondaryAdmin)
    Route::prefix('access-control')->name('access-control.')->group(function () {
        Route::get('/', [AccessControlController::class, 'index'])->name('index');
        Route::post('/users', [AccessControlController::class, 'storeUser'])->name('users.store');
        Route::put('/users/{user}', [AccessControlController::class, 'syncUserAccess'])->name('users.sync');
        Route::post('/users/{user}/reset-password', [AccessControlController::class, 'resetPassword'])->name('users.reset-password');
    });
});

require __DIR__.'/settings.php';