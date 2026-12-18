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
 * "Frequently used" tab of the homepage documents card: an ordered list of
 * existing document ids, kept in site_settings. Files are not copied or moved.
 * Router enforces admin login + super_admin + CSRF for POST.
 */
final class FrequentDocumentController extends Controller
{
    private const KEY = 'homepage_frequent_documents';
    private const LIMIT = 7;

    private static function ids(): array
    {
        $raw = Database::value('SELECT `value` FROM site_settings WHERE `key`=?', [self::KEY]);
        $data = is_string($raw) ? json_decode($raw, true) : null;
        return array_values(array_filter((array)($data['ids'] ?? []), 'is_int'));
    }

    public function published(): void
    {
        try {
            $this->json(['success' => true, 'data' => ['ids' => self::ids()]]);
        } catch (Throwable $e) {
            $this->json(['success' => false, 'message' => 'อ่านรายการเอกสารที่ใช้บ่อยไม่สำเร็จ'], 503);
        }
    }

    public function store(): void
    {
        try {
            $input = $this->request->input('ids', []);
            if (!is_array($input)) throw new InvalidArgumentException('รายการเอกสารไม่ถูกต้อง');
            $ids = array_values(array_unique(array_map('intval', $input)));
            if (count($ids) > self::LIMIT) throw new InvalidArgumentException('เลือกได้ไม่เกิน ' . self::LIMIT . ' รายการ');
            foreach ($ids as $id) {
                if (!Database::value("SELECT id FROM documents WHERE id=? AND status='active' AND deleted_at IS NULL", [$id])) {
                    throw new InvalidArgumentException('ไม่พบเอกสารที่เลือก กรุณาโหลดใหม่');
                }
            }
            Database::transaction(function () use ($ids): void {
                $old = self::ids();
                Database::execute(
                    "INSERT INTO site_settings (`key`,`value`,`group`,is_public,updated_at) VALUES (?,?,'homepage',0,NOW()) ON DUPLICATE KEY UPDATE `value`=VALUES(`value`),updated_at=NOW()",
                    [self::KEY, json_encode(['ids' => $ids], JSON_THROW_ON_ERROR)]
                );
                AuditService::log('frequent_documents', 'update', (string)(Auth::id() ?? ''), ['ids' => $old], ['ids' => $ids]);
            });
            $this->json(['success' => true]);
        } catch (InvalidArgumentException $e) {
            $this->json(['success' => false, 'message' => $e->getMessage()], 422);
        } catch (Throwable $e) {
            error_log('Frequent documents save failed: ' . $e->getMessage());
            $this->json(['success' => false, 'message' => 'บันทึกไม่ได้ กรุณาลองใหม่'], 503);
        }
    }
}
