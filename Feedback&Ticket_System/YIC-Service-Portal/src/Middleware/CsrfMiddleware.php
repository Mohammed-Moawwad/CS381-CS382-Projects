<?php
declare(strict_types=1);

namespace YIC\Middleware;

use YIC\Core\Request;
use YIC\Core\Session;
use YIC\Exceptions\AuthorizationException;

/** Every state-changing request must carry the session's token in the X-CSRF-Token header. */
final class CsrfMiddleware
{
    public function __construct(private Session $session)
    {
    }

    public function handle(Request $request): void
    {
        if (!$request->isUnsafe()) {
            return;
        }
        $sent = $request->header('X-CSRF-Token');
        if ($sent === null || !hash_equals($this->session->csrfToken(), $sent)) {
            throw new AuthorizationException('Security token missing or expired. Please reload the page.', 'csrf');
        }
    }
}
