<?php

namespace App\Http\Controllers;

use App\Models\Module;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PortalController extends Controller
{
    public function index(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        if (! $user->hasAnyRole(['SuperUser', 'Pimpinan', 'SuperAdmin'])) {
            return redirect()->route('dashboard');
        }

        $roles = $user->getRoleNames()->values()->all();
        $permissions = $user->getAllPermissions()->pluck('name')->values()->all();
        $isSuperAdmin = in_array('SuperAdmin', $roles, true);

        $modules = Module::where('is_active', true)
            ->orderBy('sort_order')
            ->get()
            ->when(! $isSuperAdmin, function ($collection) use ($permissions) {
                return $collection->filter(
                    fn (Module $mod) => in_array("{$mod->permission_prefix}.access", $permissions, true)
                );
            })
            ->values();

        return Inertia::render('portal/index', [
            'modules' => $modules,
            'isPimpinan' => $user->hasRole('Pimpinan'),
            'isSuperUser' => $user->hasRole('SuperUser'),
        ]);
    }
}