<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('settings/profile', [
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
        ]);
    }

    /**
     * Update the user's profile information (Hanya diizinkan untuk SuperAdmin).
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        if (! $request->user()->hasRole('SuperAdmin')) {
            abort(403, 'Hanya SuperAdmin yang berwenang mengubah nama dan email pengguna.');
        }

        $request->user()->fill($request->validated());

        if ($request->user()->isDirty('email')) {
            $request->user()->email_verified_at = null;
        }

        $request->user()->save();

        return to_route('profile.edit');
    }

    /**
     * Blokir penghapusan akun mandiri (termasuk SuperAdmin tidak bisa menghapus dirinya sendiri).
     */
    public function destroy(Request $request): RedirectResponse
    {
        abort(403, 'Penghapusan akun sendiri tidak diizinkan.');
    }
}