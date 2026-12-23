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
 * JSON CMS for the events calendar (table `events`).
 * Admin routes: the router enforces login + super_admin + CSRF for POST.
 * `published()` is the public read used by the calendar page.
 */
final class EventCmsController extends Controller
{
    private const CATEGORIES = ['meeting', 'loan_window', 'dividend', 'holiday', 'activity', 'other'];
    private const STATUSES = ['upcoming', 'completed', 'cancelled'];
    private const COLUMNS = 'id, title, description, category, start_date, end_date, start_time, end_time, location, related_link, status, is_featured';

    /** GET /api/public/events?year=2569&month=12 : events that touch the month (Buddhist or Gregorian year); no month = upcoming. */
    public function published(): void
    {
        $year = (int)($this->request->query('year') ?? 0);
        $month = (int)($this->request->query('month') ?? 0);
        if ($year > 2400) $year -= 543;

        $where = "deleted_at IS NULL AND status <> 'cancelled'";
        $params = [];
        if ($year >= 2000 && $year <= 2200 && $month >= 1 && $month <= 12) {
            $first = sprintf('%04d-%02d-01', $year, $month);
            $where .= ' AND start_date <= LAST_DAY(?) AND COALESCE(end_date, start_date) >= ?';
            $params = [$first, $first];
        } else {
            $where .= ' AND COALESCE(end_date, start_date) >= CURDATE()';
        }
        try {
            $items = Database::query(
                'SELECT id, title, slug, description, category, start_date, end_date, start_time, end_time, location, related_link, status
                 FROM events WHERE ' . $where . ' ORDER BY start_date ASC, start_time ASC, sort_order ASC LIMIT 200',
                $params
            );
            $this->json(['success' => true, 'data' => $items]);
        } catch (Throwable $e) {
            $this->json(['success' => false, 'message' => 'โหลดปฏิทินไม่สำเร็จ กรุณาลองใหม่', 'data' => []], 503);
        }
    }

    /** GET /api/admin/events : every event that is not deleted, newest date first. */
    public function index(): void
    {
        if (!headers_sent()) header('Cache-Control: private, no-store');
        try {
            $rows = Database::query('SELECT ' . self::COLUMNS . ' FROM events WHERE deleted_at IS NULL ORDER BY start_date DESC, start_time ASC, id DESC LIMIT 500');
            $this->json(['success' => true, 'data' => $rows]);
        } catch (Throwable $e) {
            $this->json(['success' => false, 'message' => 'อ่านรายการกิจกรรมไม่สำเร็จ'], 503);
        }
    }

    public function store(): void { $this->save(null); }
    public function update(string $id): void { $this->save((int)$id); }

    private function text(string $key, int $max, bool $required = false): string
    {
        $value = $this->request->input($key, '');
        if (!is_string($value) || mb_strlen($value) > $max) throw new InvalidArgumentException('ข้อความไม่ถูกต้องหรือยาวเกินกำหนด');
        $value = trim($value);
        if ($required && $value === '') throw new InvalidArgumentException('กรุณาใส่ชื่อกิจกรรม');
        return $value;
    }

    private function date(string $key, bool $required): ?string
    {
        $value = $this->request->input($key, '');
        $value = is_string($value) ? trim($value) : '';
        if ($value === '') {
            if ($required) throw new InvalidArgumentException('กรุณาเลือกวันที่เริ่ม');
            return null;
        }
        $parsed = \DateTime::createFromFormat('!Y-m-d', $value);
        if (!$parsed || $parsed->format('Y-m-d') !== $value) throw new InvalidArgumentException('วันที่ไม่ถูกต้อง');
        return $value;
    }

    private function time(string $key): ?string
    {
        $value = $this->request->input($key, '');
        $value = is_string($value) ? trim($value) : '';
        if ($value === '') return null;
        if (!preg_match('/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/', $value)) throw new InvalidArgumentException('เวลาไม่ถูกต้อง');
        return strlen($value) === 5 ? $value . ':00' : $value;
    }

    private function validated(): array
    {
        $out = [
            'title' => $this->text('title', 255, true),
            'description' => $this->text('description', 2000),
            'location' => $this->text('location', 255),
            'related_link' => $this->text('related_link', 255),
            'start_date' => $this->date('start_date', true),
            'end_date' => $this->date('end_date', false),
            'start_time' => $this->time('start_time'),
            'end_time' => $this->time('end_time'),
        ];
        if ($out['end_date'] !== null && $out['end_date'] < $out['start_date']) throw new InvalidArgumentException('วันสิ้นสุดต้องไม่ก่อนวันที่เริ่ม');
        if ($out['related_link'] !== '' && !preg_match('~^(/(?!/)|https?://)~i', $out['related_link'])) {
            throw new InvalidArgumentException('ลิงก์ต้องขึ้นต้นด้วย / หรือ https://');
        }
        $category = $this->request->input('category', 'activity');
        if (!in_array($category, self::CATEGORIES, true)) throw new InvalidArgumentException('หมวดกิจกรรมไม่ถูกต้อง');
        $status = $this->request->input('status', 'upcoming');
        if (!in_array($status, self::STATUSES, true)) throw new InvalidArgumentException('สถานะไม่ถูกต้อง');
        $out['category'] = $category;
        $out['status'] = $status;
        $featured = $this->request->input('is_featured', 0);
        $out['is_featured'] = in_array($featured, [1, '1', true, 'true', 'on'], true) ? 1 : 0;
        return $out;
    }

    private function save(?int $id): void
    {
        try {
            $data = $this->validated();
            $old = null;
            if ($id !== null) {
                $old = Database::first('SELECT * FROM events WHERE id=? AND deleted_at IS NULL', [$id]);
                if (!$old) {
                    $this->json(['success' => false, 'message' => 'ไม่พบกิจกรรมนี้ กรุณาโหลดใหม่'], 404);
                    return;
                }
            }
            if ($old === null) {
                $columns = [...$data, 'slug' => 'event-' . bin2hex(random_bytes(6)), 'created_by' => Auth::id()];
                $marks = implode(',', array_fill(0, count($columns), '?'));
                $id = (int)Database::insert('INSERT INTO events (' . implode(',', array_keys($columns)) . ') VALUES (' . $marks . ')', array_values($columns));
            } else {
                $columns = [...$data, 'updated_by' => Auth::id()];
                $assignment = implode(',', array_map(static fn(string $c): string => $c . '=?', array_keys($columns)));
                Database::execute('UPDATE events SET ' . $assignment . ',updated_at=NOW() WHERE id=?', [...array_values($columns), $id]);
            }
            AuditService::log('events', $old === null ? 'create' : 'update', (string)$id, $old, $data);
            $this->json(['success' => true, 'data' => ['id' => $id]], $old === null ? 201 : 200);
        } catch (InvalidArgumentException $e) {
            $this->json(['success' => false, 'message' => $e->getMessage()], 422);
        } catch (Throwable $e) {
            error_log('Event save failed: ' . $e->getMessage());
            $this->json(['success' => false, 'message' => 'บันทึกไม่ได้ กรุณาลองใหม่'], 503);
        }
    }

    public function destroy(string $id): void
    {
        try {
            $old = Database::first('SELECT * FROM events WHERE id=? AND deleted_at IS NULL', [(int)$id]);
            if (!$old) {
                $this->json(['success' => false, 'message' => 'ไม่พบกิจกรรมนี้ กรุณาโหลดใหม่'], 404);
                return;
            }
            Database::execute('UPDATE events SET deleted_at=NOW(), updated_by=? WHERE id=?', [Auth::id(), (int)$id]);
            AuditService::log('events', 'delete', (string)(int)$id, $old);
            $this->json(['success' => true, 'message' => 'ลบกิจกรรมแล้ว']);
        } catch (Throwable $e) {
            $this->json(['success' => false, 'message' => 'ลบไม่สำเร็จ กรุณาลองใหม่'], 503);
        }
    }
}
