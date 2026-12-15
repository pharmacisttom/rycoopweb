<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Auth;
use App\Core\Controller;
use App\Core\Database;
use App\Services\AuditService;
use App\Services\NewsOrderService;
use InvalidArgumentException;
use Throwable;

/** Saves the order of news. Router enforces admin login + news permission + CSRF. */
final class NewsOrderController extends Controller
{
    private const LIMIT = 1000;

    public function store(): void
    {
        try {
            $input = $this->request->input('ids', []);
            if (!is_array($input) || !$input || count($input) > self::LIMIT) throw new InvalidArgumentException('รายการข่าวไม่ถูกต้อง');
            $ids = array_values(array_unique(array_map('intval', $input)));
            $marks = implode(',', array_fill(0, count($ids), '?'));
            $found = (int)Database::value("SELECT COUNT(*) FROM news WHERE deleted_at IS NULL AND id IN ($marks)", $ids);
            if ($found !== count($ids)) throw new InvalidArgumentException('รายการข่าวเปลี่ยนไปแล้ว กรุณาโหลดใหม่');
            Database::transaction(function () use ($ids): void {
                $old = NewsOrderService::ids();
                Database::execute(
                    "INSERT INTO site_settings (`key`,`value`,`group`,is_public,updated_at) VALUES (?,?,'homepage',0,NOW()) ON DUPLICATE KEY UPDATE `value`=VALUES(`value`),updated_at=NOW()",
                    [NewsOrderService::KEY, json_encode(['ids' => $ids], JSON_THROW_ON_ERROR)]
                );
                AuditService::log('news', 'reorder', (string)(Auth::id() ?? ''), ['ids' => $old], ['ids' => $ids]);
            });
            $this->json(['success' => true]);
        } catch (InvalidArgumentException $e) {
            $this->json(['success' => false, 'message' => $e->getMessage()], 422);
        } catch (Throwable $e) {
            error_log('News order save failed: ' . $e->getMessage());
            $this->json(['success' => false, 'message' => 'บันทึกลำดับไม่ได้ กรุณาลองใหม่'], 503);
        }
    }
}
