<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Auth;
use App\Core\Controller;
use App\Services\AuditService;
use InvalidArgumentException;
use Throwable;

/**
 * Pictures attached to a homepage related link (for example the loan schedule).
 * upload(): super_admin + CSRF (set in the router). show(): public, reads only the random
 * names that upload() creates, from the related_links upload folder. Only JPEG, PNG and WebP
 * are accepted; each file is decoded and saved again so nothing but pixels is kept.
 */
final class RelatedLinkFileController extends Controller
{
    private const FOLDER = 'related_links';
    private const MAX_BYTES = 8 * 1024 * 1024;
    private const MAX_PIXELS = 16000000;
    private const MAX_SIDE = 2600;
    private const TYPES = ['jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'];
    private const MIME_EXT = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];

    public function upload(): void
    {
        try {
            $file = $this->request->file('file');
            if (!$file || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK
                || !is_uploaded_file((string)($file['tmp_name'] ?? ''))) {
                throw new InvalidArgumentException($file ? upload_error_message((int)($file['error'] ?? UPLOAD_ERR_NO_FILE)) : 'กรุณาเลือกไฟล์รูปภาพ');
            }
            $size = (int)($file['size'] ?? 0);
            if ($size < 1 || $size > self::MAX_BYTES) throw new InvalidArgumentException('ไฟล์ต้องมีขนาดไม่เกิน 8 MB');
            $mime = (new \finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
            $ext = self::MIME_EXT[$mime] ?? null;
            if ($ext === null) throw new InvalidArgumentException('รองรับเฉพาะไฟล์ JPEG, PNG และ WebP');
            $dim = @getimagesize($file['tmp_name']);
            if (!$dim || (int)$dim[0] < 1 || (int)$dim[1] < 1 || (int)$dim[0] * (int)$dim[1] > self::MAX_PIXELS) {
                throw new InvalidArgumentException('ไฟล์รูปไม่ถูกต้องหรือมีขนาดภาพใหญ่เกินไป');
            }
            $raw = file_get_contents($file['tmp_name']);
            $image = $raw === false ? false : @imagecreatefromstring($raw);
            unset($raw);
            if (!$image) throw new InvalidArgumentException('อ่านไฟล์รูปไม่ได้');
            $w = imagesx($image);
            $h = imagesy($image);
            $scale = min(1, self::MAX_SIDE / max($w, $h));
            $nw = max(1, (int)round($w * $scale));
            $nh = max(1, (int)round($h * $scale));
            $out = imagecreatetruecolor($nw, $nh);
            if ($ext === 'jpg') {
                imagefill($out, 0, 0, imagecolorallocate($out, 255, 255, 255));
            } else {
                imagealphablending($out, false);
                imagesavealpha($out, true);
            }
            imagecopyresampled($out, $image, 0, 0, 0, 0, $nw, $nh, $w, $h);
            imagedestroy($image);

            $directory = storage_upload_path(self::FOLDER);
            if (!is_dir($directory) && !mkdir($directory, 0775, true) && !is_dir($directory)) {
                imagedestroy($out);
                throw new \RuntimeException('ที่เก็บไฟล์ใช้งานไม่ได้ในขณะนี้ กรุณาแจ้งผู้ดูแลระบบ');
            }
            $name = bin2hex(random_bytes(16)) . '.' . $ext;
            $destination = rtrim($directory, '/\\') . '/' . $name;
            // Lossless / high quality: these pictures are often small text (schedules, tables).
            $saved = match ($ext) {
                'png' => imagepng($out, $destination, 6),
                'webp' => imagewebp($out, $destination, 92),
                default => imagejpeg($out, $destination, 90),
            };
            imagedestroy($out);
            if (!$saved) throw new \RuntimeException('ประมวลผลรูปภาพไม่สำเร็จ กรุณาลองใหม่');
            @chmod($destination, 0644);

            $url = '/api/public/files/related-links/' . $name;
            AuditService::log('related_links', 'upload', (string)(Auth::id() ?? ''), null,
                ['file' => self::FOLDER . '/' . $name, 'original_name' => mb_substr(basename((string)($file['name'] ?? '')), 0, 120)]);
            $this->json(['success' => true, 'data' => ['url' => $url]], 201);
        } catch (InvalidArgumentException $e) {
            $this->json(['success' => false, 'message' => $e->getMessage()], 422);
        } catch (Throwable) {
            $this->json(['success' => false, 'message' => 'อัปโหลดไม่สำเร็จ กรุณาลองใหม่'], 503);
        }
    }

    public function show(string $filename): void
    {
        header('X-Content-Type-Options: nosniff');
        if (!preg_match('/^[a-f0-9]{32}\.(jpg|png|webp)$/D', $filename, $match)) {
            http_response_code(404);
            return;
        }
        $file = storage_upload_path(self::FOLDER . '/' . $filename);
        if (!is_file($file) || !is_readable($file)) {
            http_response_code(404);
            return;
        }
        if (session_status() === PHP_SESSION_ACTIVE) session_write_close();
        header_remove('Pragma');
        header_remove('Expires');
        header('Content-Type: ' . self::TYPES[$match[1]]);
        header('Content-Length: ' . filesize($file));
        header('Content-Disposition: inline; filename="' . $filename . '"');
        header('Cache-Control: public, max-age=604800');
        if (strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'HEAD') readfile($file);
    }
}
