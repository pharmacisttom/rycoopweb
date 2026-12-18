<?php

declare(strict_types=1);

namespace App\Controllers\Public;

use App\Core\Controller;
use App\Core\Database;
use App\Core\Logger;
use App\Core\Session;

class DocumentController extends Controller
{
    public function index(): void
    {
        $categorySlug = $this->request->query('cat');
        $keyword = $this->request->query('q');
        $year = $this->request->query('year');

        $categories = Database::query("SELECT * FROM document_categories WHERE status = 'active' ORDER BY sort_order ASC");

        $sql = "SELECT d.*, c.name as category_name, c.slug as category_slug 
                FROM documents d 
                JOIN document_categories c ON d.category_id = c.id 
                WHERE d.status = 'active' AND d.deleted_at IS NULL";
        $params = [];

        if (!empty($categorySlug)) {
            $sql .= " AND c.slug = ?";
            $params[] = $categorySlug;
        }

        if (!empty($keyword)) {
            $sql .= " AND (d.title LIKE ? OR d.document_number LIKE ? OR d.tag LIKE ?)";
            $params[] = "%{$keyword}%";
            $params[] = "%{$keyword}%";
            $params[] = "%{$keyword}%";
        }

        if (!empty($year)) {
            $sql .= " AND d.year = ?";
            $params[] = (int) $year;
        }

        $sql .= " ORDER BY d.sort_order ASC, d.created_at DESC";
        $documents = Database::query($sql, $params);

        $this->render('public.documents.index', [
            'title' => 'ศูนย์ดาวน์โหลดเอกสารและระเบียบข้อบังคับ',
            'categories' => $categories,
            'documents' => $documents,
            'selectedCategory' => $categorySlug,
            'keyword' => $keyword,
            'year' => $year,
        ]);
    }

    /** updated_at is set to itself because MySQL would otherwise mark the document as edited on every download. */
    public static function countDownload(int $id): void
    {
        Database::execute("UPDATE documents SET download_count = download_count + 1, updated_at = updated_at WHERE id = ?", [$id]);
    }

    public function download(string $id): void
    {
        $apiRequest = str_starts_with((string) parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH), '/api/public/documents/');
        $notFound = function (string $message) use ($apiRequest): void {
            if ($apiRequest) {
                http_response_code(404);
                header('Content-Type: text/plain; charset=utf-8');
                header('Cache-Control: no-store');
                echo $message;
                return;
            }
            Session::flash('error', $message);
            $this->redirect(url('documents'));
        };

        $doc = Database::first("SELECT d.* FROM documents d JOIN document_categories c ON c.id=d.category_id WHERE d.id=? AND d.status='active' AND d.deleted_at IS NULL AND c.status='active' AND c.deleted_at IS NULL LIMIT 1", [(int) $id]);
        if (!$doc) {
            $notFound('ไม่พบเอกสารที่ระบุหรือเอกสารถูกยกเลิกการเผยแพร่แล้ว');
            return;
        }

        if (empty($doc['file_path'])) {
            Logger::error("Document ID #{$doc['id']} has no file_path associated.");
            $notFound('เอกสารนี้ยังไม่มีไฟล์แนบในระบบ กรุณาติดต่อเจ้าหน้าที่สหกรณ์');
            return;
        }

        // File download / preview
        try {
            $filePath = storage_upload_path((string) $doc['file_path']);
        } catch (\InvalidArgumentException $e) {
            Logger::error("Unsafe document path: Document ID #{$doc['id']}");
            $filePath = '';
        }

        if (file_exists($filePath) && is_file($filePath)) {
            // Increment download counter
            self::countDownload((int) $doc['id']);

            $mimeType = $doc['file_type'] ?: 'application/pdf';
            header('Content-Type: ' . $mimeType);
            header('Content-Disposition: inline; filename="' . basename($doc['file_path']) . '"');
            header('Content-Length: ' . filesize($filePath));
            header('Cache-Control: private, max-age=0, must-revalidate');
            header('Pragma: public');
            readfile($filePath);
            exit;
        } else {
            Logger::error("Missing document file on disk: Document ID #{$doc['id']}, Path: {$filePath}");
            $notFound('ขออภัย ไม่พบไฟล์เอกสารในระบบจัดเก็บ กรุณาติดต่อเจ้าหน้าที่สหกรณ์เพื่อขอรับเอกสาร (รหัสเอกสาร #' . $doc['id'] . ')');
        }
    }
}
