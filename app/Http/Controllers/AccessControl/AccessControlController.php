<?php

namespace App\Http\Controllers\AccessControl;

use App\Http\Controllers\Controller;
use App\Models\Module;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class AccessControlController extends Controller
{
    private array $adminRoleToPrefix = [
        'AdminBarang'      => 'barang',
        'AdminKeuangan'    => 'keuangan',
        'AdminSekretariat' => 'sekretariat',
    ];

    public function index(Request $request): Response
    {
        $currentUser = $request->user();
        $isSuperAdmin = $currentUser->hasRole('SuperAdmin');

        $allowedPrefixes = $isSuperAdmin
            ? Module::pluck('permission_prefix')->all()
            : collect($this->adminRoleToPrefix)
                ->filter(fn ($prefix, $role) => $currentUser->hasRole($role))
                ->values()
                ->all();

        abort_if(empty($allowedPrefixes), 403, 'Anda tidak memiliki hak akses administrasi.');

        $modules = Module::whereIn('permission_prefix', $allowedPrefixes)
            ->orderBy('sort_order')
            ->get();

        $usersQuery = User::with(['roles', 'permissions'])->orderBy('name');
        if (! $isSuperAdmin) {
            $usersQuery->whereDoesntHave('roles', fn ($q) => $q->where('name', 'SuperAdmin'));
        }

        $users = $usersQuery->get()->map(fn (User $u) => [
            'id' => $u->id,
            'name' => $u->name,
            'email' => $u->email,
            'roles' => $u->getRoleNames()->values()->all(),
            'direct_permissions' => $u->getDirectPermissions()->pluck('name')->values()->all(),
            'effective_permissions' => $u->getAllPermissions()->pluck('name')->values()->all(),
        ]);

        return Inertia::render('access-control/index', [
            'users' => $users,
            'modules' => $modules,
            'availableRoles' => $isSuperAdmin ? Role::pluck('name')->values()->all() : [],
            'canManageRoles' => $isSuperAdmin,
            'resetPasswordResult' => $request->session()->get('reset_password_result'),
        ]);
    }

    public function storeUser(Request $request): RedirectResponse
    {
        abort_unless($request->user()->hasRole('SuperAdmin'), 403);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', 'string', Rule::exists('roles', 'name')],
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'email_verified_at' => now(),
        ]);

        $user->assignRole($validated['role']);
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        return back()->with('success', "Akun {$user->name} berhasil dibuat.");
    }

    public function syncUserAccess(Request $request, User $user): RedirectResponse
    {
        $currentUser = $request->user();
        $isSuperAdmin = $currentUser->hasRole('SuperAdmin');

        $allowedPrefixes = $isSuperAdmin
            ? Module::pluck('permission_prefix')->all()
            : collect($this->adminRoleToPrefix)
                ->filter(fn ($prefix, $role) => $currentUser->hasRole($role))
                ->values()
                ->all();

        abort_if(empty($allowedPrefixes), 403);

        if (! $isSuperAdmin && $user->hasRole('SuperAdmin')) {
            abort(403, 'Anda tidak diizinkan mengubah hak akses SuperAdmin.');
        }

        // 1. Jika SuperAdmin mengubah Role utama user
        $targetRole = $user->getRoleNames()->first() ?? 'User';
        if ($isSuperAdmin && $request->filled('role')) {
            $request->validate(['role' => ['required', 'string', Rule::exists('roles', 'name')]]);
            $targetRole = $request->input('role');
            $user->syncRoles([$targetRole]);
        }

        // 2. Sinkronisasi permission granular per modul
        $requestedPermissions = collect($request->input('permissions', []))
            ->filter(fn ($p) => is_string($p) && Permission::where('name', $p)->exists());

        $validNewPermissions = $requestedPermissions->filter(function ($perm) use ($allowedPrefixes) {
            foreach ($allowedPrefixes as $prefix) {
                if (str_starts_with($perm, "{$prefix}.")) {
                    return true;
                }
            }
            return false;
        });

        // Pertahankan direct permissions user di luar bidang admin saat ini
        $untouchedPermissions = $user->getDirectPermissions()
            ->pluck('name')
            ->reject(function ($perm) use ($allowedPrefixes) {
                foreach ($allowedPrefixes as $prefix) {
                    if (str_starts_with($perm, "{$prefix}.")) {
                        return true;
                    }
                }
                return false;
            });

        $user->syncPermissions($untouchedPermissions->merge($validNewPermissions)->unique()->values()->all());

        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        return back()->with('success', "Hak akses untuk {$user->name} ({$targetRole}) berhasil disimpan.");
    }

    public function resetPassword(Request $request, User $user): RedirectResponse
    {
        $currentUser = $request->user();
        $isSuperAdmin = $currentUser->hasRole('SuperAdmin');

        $allowedPrefixes = $isSuperAdmin
            ? Module::pluck('permission_prefix')->all()
            : collect($this->adminRoleToPrefix)
                ->filter(fn ($prefix, $role) => $currentUser->hasRole($role))
                ->values()
                ->all();

        abort_if(empty($allowedPrefixes), 403, 'Anda tidak memiliki hak akses administrasi.');

        if (! $isSuperAdmin && $user->hasRole('SuperAdmin')) {
            abort(403, 'Anda tidak diizinkan me-reset password SuperAdmin.');
        }

        $plainPassword = $this->generateStrongPassword8();

        $user->update([
            'password' => Hash::make($plainPassword),
        ]);

        return back()->with('reset_password_result', [
            'user_id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'password' => $plainPassword,
        ]);
    }

    private function generateStrongPassword8(): string
    {
        $upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
        $lower = 'abcdefghijkmnopqrstuvwxyz';
        $digits = '23456789';
        $symbols = '!@#$%&*?';

        $chars = [
            $upper[random_int(0, strlen($upper) - 1)],
            $upper[random_int(0, strlen($upper) - 1)],
            $lower[random_int(0, strlen($lower) - 1)],
            $lower[random_int(0, strlen($lower) - 1)],
            $digits[random_int(0, strlen($digits) - 1)],
            $digits[random_int(0, strlen($digits) - 1)],
            $symbols[random_int(0, strlen($symbols) - 1)],
            $symbols[random_int(0, strlen($symbols) - 1)],
        ];

        for ($i = count($chars) - 1; $i > 0; $i--) {
            $j = random_int(0, $i);
            [$chars[$i], $chars[$j]] = [$chars[$j], $chars[$i]];
        }

        return implode('', $chars);
    }
}