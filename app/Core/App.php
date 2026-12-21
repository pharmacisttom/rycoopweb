<?php

declare(strict_types=1);

namespace App\Core;

class App
{
    private Router $router;
    private Request $request;
    private Response $response;

    public function __construct()
    {
        // Set timezone
        date_default_timezone_set(config('app.timezone', 'Asia/Bangkok'));

        // Initialize session
        Session::start();

        // Initialize core objects
        $this->request = new Request();
        $this->response = new Response();
        $this->router = new Router();
    }

    public function getRouter(): Router
    {
        return $this->router;
    }

    /**
     * When a file is bigger than PHP's post_max_size, PHP drops the whole body ($_POST and $_FILES
     * come in empty), so the CSRF check would fail with a confusing message. Catch it first and
     * tell the user the real reason and the limit.
     */
    private function rejectOversizedUpload(): void
    {
        if (strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? '')) !== 'POST') {
            return;
        }
        $length = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
        $limit = php_size_to_bytes((string)ini_get('post_max_size'));
        if ($length <= 0 || $limit <= 0 || $length <= $limit || $_POST !== [] || $_FILES !== []) {
            return;
        }
        $mb = max(1, (int)floor($limit / 1048576));
        $this->response->json([
            'success' => false,
            'code' => 'UPLOAD_TOO_LARGE',
            'message' => "ไฟล์ใหญ่เกินไป เซิร์ฟเวอร์รับไฟล์ได้ไม่เกิน {$mb} MB ต่อครั้ง กรุณาลดขนาดไฟล์แล้วลองใหม่",
        ], 413);
    }

    public function run(): void
    {
        try {
            // Load application routes
            $router = $this->router;
            $routesFile = dirname(__DIR__, 2) . '/config/routes.php';
            if (file_exists($routesFile)) {
                require $routesFile;
            }

            $this->rejectOversizedUpload();

            // Dispatch request
            $this->router->dispatch($this->request, $this->response);
        } catch (\Throwable $e) {
            Logger::error('Unhandled Application Exception: ' . $e->getMessage(), [
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString(),
            ]);

            if (config('app.debug', false)) {
                $this->response->setStatusCode(500);
                echo "<h1>500 Server Error</h1>";
                echo "<p><strong>Message:</strong> " . e($e->getMessage()) . "</p>";
                echo "<p><strong>File:</strong> " . e($e->getFile()) . " on line " . $e->getLine() . "</p>";
                echo "<pre>" . e($e->getTraceAsString()) . "</pre>";
            } else {
                $this->response->setStatusCode(500);
                if ($this->request->isAjax()) {
                    $this->response->json([
                        'success' => false,
                        'message' => 'เกิดข้อผิดพลาดภายในระบบ กรุณาลองใหม่อีกครั้งในภายหลัง'
                    ], 500);
                } else {
                    $html = '<!doctype html><html lang="th"><meta charset="utf-8">'
                        . '<meta name="viewport" content="width=device-width,initial-scale=1">'
                        . '<title>500 - ระบบขัดข้องชั่วคราว</title>'
                        . '<main><h1>ระบบขัดข้องชั่วคราว</h1>'
                        . '<p>เกิดข้อผิดพลาดภายในระบบ กรุณาลองใหม่ภายหลัง</p></main></html>';
                    $this->response->setContent($html)->send();
                }
            }
        }
    }
}
