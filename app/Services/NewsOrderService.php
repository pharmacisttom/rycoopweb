<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\Database;

/**
 * Order of news set by dragging in the admin, kept in site_settings.
 * News added after the last save is not in the list and shows first.
 */
final class NewsOrderService
{
    public const KEY = 'news_manual_order';

    /** @return int[] */
    public static function ids(): array
    {
        // A missing or unreadable setting must never take the news list down.
        try {
            $raw = Database::value('SELECT `value` FROM site_settings WHERE `key`=?', [self::KEY]);
        } catch (\Throwable $e) {
            return [];
        }
        $data = is_string($raw) ? json_decode($raw, true) : null;
        return array_values(array_filter((array)($data['ids'] ?? []), 'is_int'));
    }

    /** Admin list in the same order as the site: unsaved items first, then pinned and newest. */
    public static function sort(array $rows): array
    {
        $rank = array_flip(self::ids());
        $key = static fn(array $r): array => [
            isset($rank[(int)$r['id']]) ? $rank[(int)$r['id']] + 1 : 0,
            -(int)($r['is_pinned'] ?? 0),
        ];
        usort($rows, static fn(array $a, array $b): int => ($key($a) <=> $key($b))
            ?: strcmp((string)($b['publish_at'] ?? $b['created_at'] ?? ''), (string)($a['publish_at'] ?? $a['created_at'] ?? ''))
            ?: ((int)$b['id'] <=> (int)$a['id']));
        return $rows;
    }

    /** Leading ORDER BY terms; empty until an order has been saved. Ids are integers only. */
    public static function orderBy(string $column): string
    {
        $ids = self::ids();
        return $ids ? 'FIELD(' . $column . ',' . implode(',', $ids) . '), ' : '';
    }
}
