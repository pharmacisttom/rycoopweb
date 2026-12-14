<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Controller;

/**
 * Streams public e-book and hero slide uploads through PHP.
 * The production Nginx only serves some upload folders directly, so these two
 * folders are read here. Only the random names MediaService creates are accepted.
 */
final class UploadedFileController extends Controller
{
    private const TYPES = [
        'pdf' => 'application/pdf', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg',
        'png' => 'image/png', 'webp' => 'image/webp',
    ];

    /** Public address of a stored upload path such as "ebooks/abc.pdf". */
    public static function url(string $path): string
    {
        [$folder, $name] = explode('/', $path, 2) + [1 => ''];
        return '/api/public/files/' . str_replace('_', '-', $folder) . '/' . $name;
    }

    public function ebook(string $filename): void { $this->stream('ebooks', $filename); }
    public function heroSlide(string $filename): void { $this->stream('hero_slides', $filename); }

    private function stream(string $folder, string $filename): void
    {
        header('X-Content-Type-Options: nosniff');
        if (!preg_match('/^[a-f0-9]{32}\.(pdf|jpe?g|png|webp)$/D', $filename, $match)) {
            http_response_code(404);
            return;
        }
        $file = storage_upload_path($folder . '/' . $filename);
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
