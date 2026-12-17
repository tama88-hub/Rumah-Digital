<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        if ($user && $user->hasAnyRole(['SuperUser', 'Pimpinan'])) {
            return redirect()->route('portal.index');
        }

        return Inertia::render('dashboard');
    }
}