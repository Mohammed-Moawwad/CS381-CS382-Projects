<?php
declare(strict_types=1);

namespace YIC\Models;

final class Feedback extends BaseModel
{
    private const POSITIVE = ['excellent', 'great', 'helpful', 'clear', 'engaging', 'friendly', 'recommended', 'organised'];
    private const NEGATIVE = ['slow', 'unclear', 'disappointing', 'confusing', 'crowded', 'not helpful', 'poor', 'broken'];

    /** Keyword-based sentiment: rating offset by positive and negative words found in the comment. */
    public static function sentimentFor(int $rating, string $comment): string
    {
        $score = $rating - 3;
        $text = mb_strtolower($comment);
        foreach (self::POSITIVE as $word) {
            if (str_contains($text, $word)) {
                $score++;
            }
        }
        foreach (self::NEGATIVE as $word) {
            if (str_contains($text, $word)) {
                $score--;
            }
        }
        return $score >= 1 ? 'positive' : ($score <= -1 ? 'negative' : 'neutral');
    }

    public function isOwnedBy(User $user): bool
    {
        return (int) $this->user_id === (int) $user->id;
    }

    /** Students may only change feedback that has not been reviewed yet. */
    public function isLocked(): bool
    {
        return $this->status !== 'new';
    }
}
