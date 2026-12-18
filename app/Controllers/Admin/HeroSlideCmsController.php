<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Controllers\Api\UploadedFileController;
use App\Core\Auth;
use App\Core\Controller;
use App\Core\Database;
use App\Services\AuditService;
use App\Services\MediaService;
use InvalidArgumentException;
use Throwable;

/**
 * JSON CMS for the homepage hero slides.
 * Router enforces admin login + super_admin + CSRF for POST.
 */
final class HeroSlideCmsController extends Controller
{
    /** Stored when a slide has no picture of its own; the homepage then shows the office photo. */
    private const DEFAULT_IMAGE = 'hero_bg_default.jpg';

    public function index(): void
    {
        if (!headers_sent()) header('Cache-Control: private, no-store');
        try {
            $rows = Database::query('SELECT id,title,subtitle,description,desktop_image,button_text,button_url,priority,status FROM hero_slides WHERE deleted_at IS NULL ORDER BY priority DESC, sort_order ASC, id ASC');
            $rows = array_map(static function (array $row): array {
                $stored = (string)($row['desktop_image'] ?? '');
                $row['image_url'] = $stored === '' || $stored === self::DEFAULT_IMAGE ? null : resolve_media_url($stored);
                unset($row['desktop_image']);
                return $row;
            }, $rows);
            $this->json(['success' => true, 'data' => $rows]);
        } catch (Throwable $e) {
            $this->json(['success' => false, 'message' => 'อ่านข้อมูลสไลด์ไม่สำเร็จ'], 503);
        }
    }

    public function store(): void { $this->save(null); }
    public function update(string $id): void { $this->save((int)$id); }

    private function validated(): array
    {
        $out = [];
        foreach (['title' => 255, 'subtitle' => 255, 'description' => 2000, 'button_text' => 100, 'button_url' => 255] as $key => $max) {
            $value = $this->request->input($key, '');
            if (!is_string($value) || mb_strlen($value) > $max) throw new InvalidArgumentException('ข้อความไม่ถูกต้องหรือยาวเกินกำหนด');
            $out[$key] = trim($value);
        }
        if ($out['button_url'] !== '' && !preg_match('~^(/(?!/)|https?://)~i', $out['button_url'])) {
            throw new InvalidArgumentException('ลิงก์ของปุ่มต้องขึ้นต้นด้วย / หรือ https://');
        }
        $rawPriority = $this->request->input('priority', 10);
        $priority = filter_var($rawPriority === '' ? 10 : $rawPriority, FILTER_VALIDATE_INT);
        if ($priority === false || $priority < 0 || $priority > 100000) throw new InvalidArgumentException('ลำดับไม่ถูกต้อง');
        $out['priority'] = $priority;
        $status = $this->request->input('status', 'active');
        if (!in_array($status, ['active', 'inactive'], true)) throw new InvalidArgumentException('สถานะไม่ถูกต้อง');
        $out['status'] = $status;
        return $out;
    }

    /** Returns the new image path, or null when the picture should stay as it is. */
    private function imageFromRequest(string $title): ?string
    {
        $file = $this->request->file('image');
        if ($file && ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
            if ($file['error'] !== UPLOAD_ERR_OK) throw new InvalidArgumentException('อัปโหลดรูปไม่สำเร็จ ไฟล์อาจใหญ่เกินไป');
            if (!preg_match('/\.(jpe?g|png|webp)$/i', (string)$file['name'])) throw new InvalidArgumentException('รองรับเฉพาะรูป JPG, PNG หรือ WEBP');
            return UploadedFileController::url(MediaService::upload($file, 'hero_slides', $title)['path']);
        }
        return $this->request->input('use_default_image') === '1' ? self::DEFAULT_IMAGE : null;
    }

    private function save(?int $id): void
    {
        try {
            $data = $this->validated();
            $old = null;
            if ($id !== null) {
                $old = Database::first('SELECT * FROM hero_slides WHERE id=? AND deleted_at IS NULL', [$id]);
                if (!$old) {
                    $this->json(['success' => false, 'message' => 'ไม่พบสไลด์นี้ กรุณาโหลดใหม่'], 404);
                    return;
                }
            }
            $image = $this->imageFromRequest($data['title']);

            if ($old === null) {
                $columns = [...$data, 'desktop_image' => $image ?? self::DEFAULT_IMAGE, 'created_by' => Auth::id()];
                $marks = implode(',', array_fill(0, count($columns), '?'));
                $id = (int)Database::insert('INSERT INTO hero_slides (' . implode(',', array_keys($columns)) . ') VALUES (' . $marks . ')', array_values($columns));
            } else {
                $columns = [...$data, 'updated_by' => Auth::id()];
                if ($image !== null) $columns['desktop_image'] = $image;
                $assignment = implode(',', array_map(static fn(string $c): string => $c . '=?', array_keys($columns)));
                Database::execute('UPDATE hero_slides SET ' . $assignment . ',updated_at=NOW() WHERE id=?', [...array_values($columns), $id]);
            }

            AuditService::log('hero_slides', $old === null ? 'create' : 'update', (string)$id, $old, $columns);
            $this->json(['success' => true, 'data' => ['id' => $id]], $old === null ? 201 : 200);
        } catch (InvalidArgumentException $e) {
            $this->json(['success' => false, 'message' => $e->getMessage()], 422);
        } catch (Throwable $e) {
            error_log('Hero slide save failed: ' . $e->getMessage());
            $this->json(['success' => false, 'message' => 'บันทึกไม่ได้ กรุณาลองใหม่'], 503);
        }
    }

    public function destroy(string $id): void
    {
        try {
            $old = Database::first('SELECT * FROM hero_slides WHERE id=? AND deleted_at IS NULL', [(int)$id]);
            if (!$old) {
                $this->json(['success' => false, 'message' => 'ไม่พบสไลด์นี้ กรุณาโหลดใหม่'], 404);
                return;
            }
            Database::execute('UPDATE hero_slides SET deleted_at=NOW(), updated_by=? WHERE id=?', [Auth::id(), (int)$id]);
            AuditService::log('hero_slides', 'delete', (string)(int)$id, $old);
            $this->json(['success' => true, 'message' => 'ลบสไลด์แล้ว']);
        } catch (Throwable $e) {
            $this->json(['success' => false, 'message' => 'ลบไม่สำเร็จ กรุณาลองใหม่'], 503);
        }
    }
}
