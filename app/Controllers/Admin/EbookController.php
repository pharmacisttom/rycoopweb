<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Controllers\Api\UploadedFileController;
use App\Core\Auth;
use App\Core\Controller;
use App\Core\Database;
use App\Services\AdminCrudService;
use App\Services\AuditService;
use App\Services\MediaService;
use InvalidArgumentException;
use Throwable;

/**
 * Homepage e-books: the list, its order and where the card sits on the homepage.
 * Stored as one JSON value in site_settings, so no schema change is needed.
 * Router enforces admin login + super_admin + CSRF for POST.
 */
final class EbookController extends Controller
{
    private const KEY = 'homepage_ebooks';
    private const POSITIONS = ['below_hero', 'in_grid', 'bottom'];
    /** annual = annual reports, balance = summary statements of assets and liabilities. */
    private const CATEGORIES = ['annual', 'balance'];

    private static function read(bool $forUpdate = false): array
    {
        $raw = Database::value('SELECT `value` FROM site_settings WHERE `key`=?' . ($forUpdate ? AdminCrudService::lock() : ''), [self::KEY]);
        $data = is_string($raw) ? json_decode($raw, true) : null;
        return [
            'show' => (bool)($data['show'] ?? false),
            'position' => in_array($data['position'] ?? '', self::POSITIONS, true) ? $data['position'] : 'in_grid',
            'books' => array_values($data['books'] ?? []),
        ];
    }

    /** Applies one change under a row lock and records it. */
    private static function change(string $action, callable $apply): void
    {
        Database::transaction(function () use ($action, $apply): void {
            $old = self::read(true);
            $new = $apply($old);
            Database::execute(
                "INSERT INTO site_settings (`key`,`value`,`group`,is_public,updated_at) VALUES (?,?,'homepage',0,NOW()) ON DUPLICATE KEY UPDATE `value`=VALUES(`value`),updated_at=NOW()",
                [self::KEY, json_encode($new, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)]
            );
            AuditService::log('ebooks', $action, (string)(Auth::id() ?? ''), $old, $new);
        });
    }

    private static function present(array $book): array
    {
        return [
            'id' => $book['id'],
            'category' => $book['category'] ?? 'annual',
            'title' => $book['title'],
            'year' => $book['year'],
            'visible' => (bool)$book['visible'],
            'pdf_url' => UploadedFileController::url($book['pdf']),
            'cover_url' => $book['cover'] ? UploadedFileController::url($book['cover']) : null,
        ];
    }

    public function published(): void
    {
        try {
            $data = self::read();
            $books = array_values(array_filter($data['books'], static fn(array $b): bool => (bool)$b['visible']));
            $this->json(['success' => true, 'data' => [
                'show' => $data['show'],
                'position' => $data['position'],
                'managed' => array_filter($data['books'], static fn(array $b): bool => ($b['category'] ?? 'annual') === 'annual') !== [],
                'books' => array_map(self::present(...), $books),
            ]]);
        } catch (Throwable $e) {
            $this->json(['success' => false, 'message' => 'อ่านข้อมูล Ebook ไม่สำเร็จ'], 503);
        }
    }

    public function index(): void
    {
        if (!headers_sent()) header('Cache-Control: private, no-store');
        try {
            $data = self::read();
            $data['books'] = array_map(self::present(...), $data['books']);
            $this->json(['success' => true, 'data' => $data]);
        } catch (Throwable $e) {
            $this->json(['success' => false, 'message' => 'อ่านข้อมูล Ebook ไม่สำเร็จ'], 503);
        }
    }

    private function upload(string $field, string $pattern, string $wrongType, string $title): ?string
    {
        $file = $this->request->file($field);
        if (!$file || ($file['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) return null;
        if ($file['error'] !== UPLOAD_ERR_OK) throw new InvalidArgumentException(upload_error_message((int)$file['error']));
        if (!preg_match($pattern, (string)$file['name'])) throw new InvalidArgumentException($wrongType);
        return MediaService::upload($file, 'ebooks', $title)['path'];
    }

    public function store(): void { $this->save(null); }
    public function update(string $id): void { $this->save($id); }

    private function save(?string $id): void
    {
        $this->attempt(function () use ($id): void {
            $title = trim((string)$this->request->input('title', ''));
            $year = trim((string)$this->request->input('year', ''));
            if (mb_strlen($title) > 255) throw new InvalidArgumentException('ชื่อยาวเกินกำหนด');
            if ($year !== '' && !preg_match('/^\d{4}$/', $year)) throw new InvalidArgumentException('ปีต้องเป็นตัวเลข 4 หลัก เช่น 2568');
            $category = (string)$this->request->input('category', 'annual');
            if (!in_array($category, self::CATEGORIES, true)) throw new InvalidArgumentException('หมวดหมู่ไม่ถูกต้อง');
            if ($title === '') $title = trim(($category === 'balance' ? 'รายการย่อแสดงสินทรัพย์และหนี้สิน ' : ($year === '' ? 'Ebook' : 'รายงานประจำปี ')) . $year);
            $visible = $this->request->input('visible', '1') === '1';
            if ($id !== null && !in_array($id, array_column(self::read()['books'], 'id'), true)) throw new InvalidArgumentException('ไม่พบเล่มนี้ กรุณาโหลดใหม่');

            $pdf = $this->upload('pdf', '/\.pdf$/i', 'ไฟล์หนังสือต้องเป็น PDF', $title);
            $cover = $this->upload('cover', '/\.(jpe?g|png|webp)$/i', 'รูปปกต้องเป็น JPG, PNG หรือ WEBP', $title);
            if ($id === null && $pdf === null) throw new InvalidArgumentException('กรุณาเลือกไฟล์ PDF');
            $removeCover = $this->request->input('remove_cover') === '1';

            self::change($id === null ? 'create' : 'update', static function (array $data) use ($id, $category, $title, $year, $visible, $pdf, $cover, $removeCover): array {
                if ($id === null) {
                    array_unshift($data['books'], ['id' => bin2hex(random_bytes(6)), 'category' => $category, 'title' => $title, 'year' => $year, 'visible' => $visible, 'pdf' => $pdf, 'cover' => $cover]);
                    return $data;
                }
                foreach ($data['books'] as &$book) {
                    if ($book['id'] !== $id) continue;
                    $book = ['id' => $id, 'category' => $category, 'title' => $title, 'year' => $year, 'visible' => $visible,
                        'pdf' => $pdf ?? $book['pdf'], 'cover' => $cover ?? ($removeCover ? null : $book['cover'])];
                }
                unset($book);
                return $data;
            });
        });
    }

    public function destroy(string $id): void
    {
        $this->attempt(static function () use ($id): void {
            // The uploaded files stay in the media library.
            self::change('delete', static function (array $data) use ($id): array {
                $data['books'] = array_values(array_filter($data['books'], static fn(array $b): bool => $b['id'] !== $id));
                return $data;
            });
        });
    }

    /** Card visibility, card position and book order. */
    public function layout(): void
    {
        $this->attempt(function (): void {
            $show = $this->request->input('show');
            $position = $this->request->input('position');
            $order = $this->request->input('order');
            if ($position !== null && !in_array($position, self::POSITIONS, true)) throw new InvalidArgumentException('ตำแหน่งไม่ถูกต้อง');
            if ($order !== null && !is_array($order)) throw new InvalidArgumentException('ลำดับไม่ถูกต้อง');

            self::change('layout', static function (array $data) use ($show, $position, $order): array {
                if ($show !== null) $data['show'] = (bool)$show;
                if ($position !== null) $data['position'] = $position;
                if ($order !== null) {
                    $rank = array_flip(array_values(array_filter($order, 'is_string')));
                    usort($data['books'], static fn(array $a, array $b): int => ($rank[$a['id']] ?? PHP_INT_MAX) <=> ($rank[$b['id']] ?? PHP_INT_MAX));
                }
                return $data;
            });
        });
    }

    private function attempt(callable $action): void
    {
        try {
            $action();
            $this->json(['success' => true]);
        } catch (InvalidArgumentException $e) {
            $this->json(['success' => false, 'message' => $e->getMessage()], 422);
        } catch (Throwable $e) {
            error_log('E-book save failed: ' . $e->getMessage());
            $this->json(['success' => false, 'message' => 'บันทึกไม่ได้ กรุณาลองใหม่'], 503);
        }
    }
}
