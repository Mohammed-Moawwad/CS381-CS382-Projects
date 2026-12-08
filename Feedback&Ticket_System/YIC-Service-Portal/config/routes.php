<?php
/**
 * Route table: [HTTP method, pattern, Controller@action, access]
 * access: 'public' | 'any' (any logged-in user) | list of allowed roles.
 * Paths are relative to /api/.
 */
return [
    // Authentication and profile
    ['GET', 'auth/csrf', 'AuthController@csrf', 'public'],
    ['GET', 'auth/me', 'AuthController@me', 'public'],
    ['POST', 'auth/login', 'AuthController@login', 'public'],
    ['POST', 'auth/logout', 'AuthController@logout', 'public'],
    ['POST', 'auth/register', 'AuthController@register', 'public'],
    ['PUT', 'profile', 'AuthController@updateProfile', 'any'],
    ['PUT', 'profile/password', 'AuthController@changePassword', 'any'],

    // Reference data
    ['GET', 'lookups/departments', 'LookupController@departments', 'public'],
    ['GET', 'lookups', 'LookupController@all', 'any'],

    // Users and activity (admin)
    ['GET', 'users', 'UserController@index', ['admin']],
    ['POST', 'users', 'UserController@store', ['admin']],
    ['PUT', 'users/:id', 'UserController@update', ['admin']],
    ['DELETE', 'users/:id', 'UserController@destroy', ['admin']],
    ['GET', 'activity', 'UserController@activity', ['admin']],

    // Feedback
    ['GET', 'feedback', 'FeedbackController@index', ['student', 'admin']],
    ['POST', 'feedback', 'FeedbackController@store', ['student']],
    ['PUT', 'feedback/:id', 'FeedbackController@update', ['student']],
    ['DELETE', 'feedback/:id', 'FeedbackController@destroy', ['student', 'admin']],
    ['POST', 'feedback/:id/response', 'FeedbackController@respond', ['admin']],
    ['PUT', 'feedback/:id/status', 'FeedbackController@status', ['admin']],

    // IT tickets (ownership and assignment are enforced in TicketService)
    ['GET', 'tickets', 'TicketController@index', 'any'],
    ['POST', 'tickets', 'TicketController@store', ['student', 'staff']],
    ['GET', 'tickets/:id', 'TicketController@show', 'any'],
    ['PUT', 'tickets/:id', 'TicketController@update', 'any'],
    ['DELETE', 'tickets/:id', 'TicketController@destroy', 'any'],
    ['POST', 'tickets/:id/assign', 'TicketController@assign', ['admin']],
    ['POST', 'tickets/:id/status', 'TicketController@status', 'any'],
    ['POST', 'tickets/:id/comments', 'TicketController@comment', 'any'],
    ['POST', 'tickets/:id/rating', 'TicketController@rate', 'any'],

    // Analytics (admin)
    ['GET', 'analytics/overview', 'AnalyticsController@overview', ['admin']],
    ['GET', 'analytics/feedback', 'AnalyticsController@feedback', ['admin']],
    ['GET', 'analytics/tickets', 'AnalyticsController@tickets', ['admin']],
    ['GET', 'analytics/compare', 'AnalyticsController@compare', ['admin']],
];
