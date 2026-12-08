<?php
declare(strict_types=1);

namespace YIC\Services;

use YIC\Core\Validator;
use YIC\Exceptions\ValidationException;
use YIC\Repositories\AnalyticsRepository;

/** Validates the shared date filters and delegates to the aggregate queries. */
final class AnalyticsService
{
    public function __construct(private AnalyticsRepository $analytics)
    {
    }

    public function overview(array $query): array
    {
        return $this->analytics->overview($this->filters($query));
    }

    public function feedback(array $query): array
    {
        return $this->analytics->feedback($this->filters($query));
    }

    public function tickets(array $query): array
    {
        return $this->analytics->tickets($this->filters($query));
    }

    public function compare(array $query): array
    {
        return $this->analytics->compare($this->filters($query));
    }

    private function filters(array $query): array
    {
        $data = Validator::validate($query, ['from' => ['nullable', 'date'], 'to' => ['nullable', 'date']], ['from' => 'Start date', 'to' => 'End date']);
        if (!empty($data['from']) && !empty($data['to']) && $data['from'] > $data['to']) {
            throw new ValidationException(['from' => 'The start date must be before the end date.']);
        }
        return array_filter($data);
    }
}
