<?php

namespace App\Http\Middleware;

use App\Models\LetterNotification;
use App\Models\Module;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        $allowedModules = $user
            ? Module::where('is_active', true)
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get()
                ->filter(function (Module $mod) use ($user) {
                    if ($user->hasAnyRole(['SuperAdmin', 'SuperUser', 'Pimpinan'])) {
                        return true;
                    }

                    $prefix = $mod->permission_prefix ?: $mod->slug;
                    $adminRole = 'Admin' . ucfirst($prefix);

                    if ($prefix === 'sekretariat' && $user->hasAnyRole(['AdminSurat', 'Arsiparis'])) {
                        return true;
                    }

                    return $user->hasRole($adminRole)
                        || $user->can("{$prefix}.view")
                        || $user->can("{$prefix}.access");
                })
                ->values()
                ->all()
            : [];

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'email_verified_at' => $user->email_verified_at,
                    'roles' => $user->getRoleNames()->values()->all(),
                    'permissions' => $user->getAllPermissions()->pluck('name')->values()->all(),
                ] : null,
                'modules' => $allowedModules,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
            'pendingNotifications' => fn () => $user
                ? LetterNotification::with([
                    'incomingLetter:id,letter_code,sender_address,letter_number,subject,letter_date',
                    'outgoingLetter:id,letter_code,recipient_address,official_letter_number,subject,letter_date,signer_title',
                ])
                    ->where('user_id', $user->id)
                    ->whereNull('acknowledged_at')
                    ->orderBy('id')
                    ->get()
                    ->map(function (LetterNotification $n) {
                        if ($n->outgoing_letter_id && $n->outgoingLetter) {
                            return [
                                'id' => $n->id,
                                'stage' => $n->stage,
                                'sender_name' => $n->sender_name,
                                'incoming_letter_id' => null,
                                'outgoing_letter_id' => $n->outgoing_letter_id,
                                'letter_code' => $n->outgoingLetter->letter_code,
                                'letter_number' => $n->outgoingLetter->official_letter_number ?? 'Menunggu Penomoran',
                                'subject' => $n->outgoingLetter->subject,
                                'letter_date' => $n->outgoingLetter->letter_date?->format('Y-m-d'),
                                'recipient_address' => $n->outgoingLetter->recipient_address,
                                'signer_title' => $n->outgoingLetter->signer_title,
                            ];
                        }

                        return [
                            'id' => $n->id,
                            'stage' => $n->stage,
                            'sender_name' => $n->sender_name,
                            'incoming_letter_id' => $n->incoming_letter_id,
                            'outgoing_letter_id' => null,
                            'letter_code' => $n->incomingLetter?->letter_code,
                            'letter_number' => $n->incomingLetter?->letter_number,
                            'subject' => $n->incomingLetter?->subject,
                            'letter_date' => $n->incomingLetter?->letter_date?->format('Y-m-d'),
                        ];
                    })
                    ->values()
                    ->all()
                : [],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}