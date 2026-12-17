<?php

namespace App\Http\Controllers;

use App\Models\Module;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ModuleController extends Controller
{
    public function show(Request $request, string $slug): Response|RedirectResponse
    {
        $user = $request->user();

        $module = Module::where('slug', $slug)
            ->where('is_active', true)
            ->firstOrFail();

        $isSuperAdmin = $user->hasRole('SuperAdmin');

        abort_unless(
            $isSuperAdmin || $user->can("{$module->permission_prefix}.access"),
            403,
            "Anda tidak memiliki izin mengakses modul {$module->name}."
        );

        if ($module->slug === 'barang') {
            return redirect()->route('barang.index');
        }

        if ($module->slug === 'sekretariat') {
            return redirect()->route('sekretariat.index');
        }

        return Inertia::render('modules/show', [
            'module' => $module,
            'can' => [
                'view'   => $isSuperAdmin || $user->can("{$module->permission_prefix}.view"),
                'create' => $isSuperAdmin || $user->can("{$module->permission_prefix}.create"),
                'edit'   => $isSuperAdmin || $user->can("{$module->permission_prefix}.edit"),
                'delete' => $isSuperAdmin || $user->can("{$module->permission_prefix}.delete"),
            ],
        ]);
    }
}