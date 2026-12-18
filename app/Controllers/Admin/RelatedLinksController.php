<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Auth;
use App\Core\Controller;
use App\Core\Database;
use App\Services\AuditService;
use InvalidArgumentException;
use Throwable;

/**
 * "สสธท. / หน่วยงานที่เกี่ยวข้อง" card on the homepage: groups of links kept as JSON in
 * site_settings (no migration). A link is an https/http address or a path inside this site.
 * No saved value means the page keeps its built-in list. Router enforces admin login,
 * super_admin and CSRF for POST.
 */
final class RelatedLinksController extends Controller
{
    private const KEY = 'homepage_related_links';
    private const MAX_GROUPS = 8;
    private const MAX_LINKS = 20;

    private static function saved(): ?array
    {
        $raw = Database::value('SELECT `value` FROM site_settings WHERE `key`=?', [self::KEY]);
        $data = is_string($raw) ? json_decode($raw, true) : null;
        return is_array($data['groups'] ?? null) ? $data['groups'] : null;
    }

    private static function text(mixed $value, string $what, int $max): string
    {
        if (!is_string($value)) throw new InvalidArgumentException("$what ไม่ถูกต้อง");
        $text = trim(preg_replace('/\s+/u', ' ', $value) ?? '');
        if ($text === '' || mb_strlen($text) > $max) throw new InvalidArgumentException("$what ต้องมี 1-$max ตัวอักษร");
        return $text;
    }

    private static function url(mixed $value): string
    {
        if (!is_string($value)) throw new InvalidArgumentException('ลิงก์ไม่ถูกต้อง');
        $url = trim($value);
        if ($url === '' || strlen($url) > 500 || preg_match('/[\x00-\x20\x7f]/', $url) === 1) throw new InvalidArgumentException('ลิงก์ไม่ถูกต้อง');
        if (preg_match('#^https?://#i', $url) === 1) {
            if (!filter_var($url, FILTER_VALIDATE_URL)) throw new InvalidArgumentException('ลิงก์ไม่ถูกต้อง: ' . $url);
            return $url;
        }
        // A path inside this site, e.g. /ethics#eth-board. "//host" would leave the site.
        if ($url[0] === '/' && !str_starts_with($url, '//') && !str_contains($url, '\\')) return $url;
        throw new InvalidArgumentException('ลิงก์ต้องขึ้นต้นด้วย https:// หรือ http:// หรือเป็นหน้าในเว็บที่ขึ้นต้นด้วย /');
    }

    /** @return array<int,array{title:string,links:array<int,array{label:string,url:string}>}> */
    private static function clean(mixed $input): array
    {
        if (!is_array($input) || !$input || count($input) > self::MAX_GROUPS) throw new InvalidArgumentException('กลุ่มลิงก์ต้องมี 1-' . self::MAX_GROUPS . ' กลุ่ม');
        $groups = [];
        foreach (array_values($input) as $group) {
            if (!is_array($group) || !is_array($group['links'] ?? null) || !$group['links'] || count($group['links']) > self::MAX_LINKS) {
                throw new InvalidArgumentException('แต่ละกลุ่มต้องมีลิงก์ 1-' . self::MAX_LINKS . ' รายการ');
            }
            $links = [];
            foreach (array_values($group['links']) as $link) {
                if (!is_array($link)) throw new InvalidArgumentException('ลิงก์ไม่ถูกต้อง');
                $links[] = ['label' => self::text($link['label'] ?? null, 'ชื่อลิงก์', 120), 'url' => self::url($link['url'] ?? null)];
            }
            $groups[] = ['title' => self::text($group['title'] ?? null, 'ชื่อกลุ่ม', 80), 'links' => $links];
        }
        return $groups;
    }

    public function published(): void
    {
        try {
            $this->json(['success' => true, 'data' => ['groups' => self::saved()]]);
        } catch (Throwable $e) {
            $this->json(['success' => false, 'message' => 'อ่านรายการลิงก์ไม่สำเร็จ'], 503);
        }
    }

    public function store(): void
    {
        try {
            $groups = self::clean($this->request->input('groups', []));
            Database::transaction(function () use ($groups): void {
                $old = self::saved();
                Database::execute(
                    "INSERT INTO site_settings (`key`,`value`,`group`,is_public,updated_at) VALUES (?,?,'homepage',0,NOW()) ON DUPLICATE KEY UPDATE `value`=VALUES(`value`),updated_at=NOW()",
                    [self::KEY, json_encode(['groups' => $groups], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE)]
                );
                AuditService::log('related_links', 'update', (string)(Auth::id() ?? ''), ['groups' => $old], ['groups' => $groups]);
            });
            $this->json(['success' => true, 'data' => ['groups' => $groups]]);
        } catch (InvalidArgumentException $e) {
            $this->json(['success' => false, 'message' => $e->getMessage()], 422);
        } catch (Throwable $e) {
            error_log('Related links save failed: ' . $e->getMessage());
            $this->json(['success' => false, 'message' => 'บันทึกไม่ได้ กรุณาลองใหม่'], 503);
        }
    }

    /** Back to the built-in list: forget the saved value. */
    public function reset(): void
    {
        try {
            Database::transaction(function (): void {
                $old = self::saved();
                Database::execute('DELETE FROM site_settings WHERE `key`=?', [self::KEY]);
                AuditService::log('related_links', 'reset', (string)(Auth::id() ?? ''), ['groups' => $old], null);
            });
            $this->json(['success' => true, 'data' => ['groups' => null]]);
        } catch (Throwable $e) {
            error_log('Related links reset failed: ' . $e->getMessage());
            $this->json(['success' => false, 'message' => 'คืนค่าเดิมไม่ได้ กรุณาลองใหม่'], 503);
        }
    }
}
