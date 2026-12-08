<?php
declare(strict_types=1);

namespace YIC\Core;

use YIC\Exceptions\ValidationException;

/**
 * Rule-based input validation. Rules are written per field as strings:
 * required, string, int, bool, email, min:N (length), max:N (length), between:A,B (number), in:a,b, regex:/.../, date, nullable
 * Returns only the validated fields (trimmed strings, cast numbers).
 */
final class Validator
{
    public static function validate(array $data, array $rules, array $labels = []): array
    {
        $errors = [];
        $clean = [];
        foreach ($rules as $field => $fieldRules) {
            $label = $labels[$field] ?? ucfirst(str_replace('_', ' ', $field));
            $value = $data[$field] ?? null;
            if (is_string($value)) {
                $value = trim($value);
            }
            $empty = $value === null || $value === '' || $value === [];
            $nullable = in_array('nullable', $fieldRules, true);

            if ($empty) {
                if (in_array('required', $fieldRules, true)) {
                    $errors[$field] = "{$label} is required.";
                } elseif ($nullable || in_array('bool', $fieldRules, true)) {
                    $clean[$field] = in_array('bool', $fieldRules, true) ? false : null;
                }
                continue;
            }

            foreach ($fieldRules as $rule) {
                $message = self::check($rule, $value, $label);
                if ($message !== null) {
                    $errors[$field] = $message;
                    break;
                }
            }
            if (!isset($errors[$field])) {
                $clean[$field] = self::cast($fieldRules, $value);
            }
        }
        if ($errors) {
            throw new ValidationException($errors);
        }
        return $clean;
    }

    private static function check(string $rule, mixed $value, string $label): ?string
    {
        [$name, $arg] = array_pad(explode(':', $rule, 2), 2, null);
        switch ($name) {
            case 'string':
                return is_string($value) ? null : "{$label} must be text.";
            case 'int':
                return filter_var($value, FILTER_VALIDATE_INT) !== false ? null : "{$label} must be a whole number.";
            case 'email':
                return filter_var($value, FILTER_VALIDATE_EMAIL) ? null : 'Enter a valid email address.';
            case 'min':
                return mb_strlen((string) $value) >= (int) $arg ? null : "{$label} must be at least {$arg} characters.";
            case 'max':
                return mb_strlen((string) $value) <= (int) $arg ? null : "{$label} must be at most {$arg} characters.";
            case 'between':
                [$a, $b] = array_map('intval', explode(',', (string) $arg));
                return is_numeric($value) && $value >= $a && $value <= $b ? null : "{$label} must be between {$a} and {$b}.";
            case 'in':
                return in_array((string) $value, explode(',', (string) $arg), true) ? null : "{$label} is not a valid choice.";
            case 'regex':
                return preg_match((string) $arg, (string) $value) === 1 ? null : "{$label} is not valid.";
            case 'date':
                $d = \DateTimeImmutable::createFromFormat('Y-m-d', (string) $value);
                return $d && $d->format('Y-m-d') === $value ? null : "{$label} must be a date (YYYY-MM-DD).";
            default:
                return null;
        }
    }

    private static function cast(array $rules, mixed $value): mixed
    {
        if (in_array('int', $rules, true) || in_array('between', array_map(fn($r) => explode(':', $r)[0], $rules), true)) {
            return (int) $value;
        }
        if (in_array('bool', $rules, true)) {
            return filter_var($value, FILTER_VALIDATE_BOOLEAN);
        }
        return $value;
    }
}
