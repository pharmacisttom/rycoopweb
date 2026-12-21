<?php
declare(strict_types=1);
// Checks the upload-limit messages: size parsing, Thai text per PHP upload error, and that a body
// bigger than post_max_size is refused with a clear message (run through a real PHP server).
require dirname(__DIR__).'/vendor/autoload.php';
require dirname(__DIR__).'/app/Core/Helpers.php';

function check(bool $condition, string $name): void {
    if (!$condition) throw new RuntimeException('FAIL: '.$name);
    echo 'PASS: '.$name."\n";
}

check(php_size_to_bytes('8M') === 8 * 1048576, '8M is 8 MB');
check(php_size_to_bytes('512K') === 512 * 1024, '512K parsed');
check(php_size_to_bytes('1G') === 1073741824, '1G parsed');
check(php_size_to_bytes('-1') === 0 && php_size_to_bytes('') === 0, 'unlimited/empty gives 0');

foreach ([UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE, UPLOAD_ERR_PARTIAL, UPLOAD_ERR_NO_FILE, UPLOAD_ERR_NO_TMP_DIR, UPLOAD_ERR_CANT_WRITE, 99] as $code) {
    check(preg_match('/[ก-๙]/u', upload_error_message($code)) === 1, "upload error $code has Thai text");
}
check(str_contains(upload_error_message(UPLOAD_ERR_INI_SIZE), 'MB'), 'size error names the limit');

// No English user-facing text left in the files translated for this change.
$files = ['Api/MediaLibraryController', 'Api/ActivityGalleryController'];
foreach ($files as $f) {
    $src = (string)file_get_contents(dirname(__DIR__)."/app/Controllers/$f.php");
    preg_match_all("/InvalidArgumentException\(\s*'([^']*)'/", $src, $m);
    $english = array_filter($m[1], static fn($t) => preg_match('/[ก-๙]/u', $t) !== 1);
    check($english === [], "$f has Thai messages only (".implode('; ', $english).')');
}

// Real request: body above post_max_size -> 413 with the limit in the message.
$port = 8191;
$router = sys_get_temp_dir().'/upl-router.php';
file_put_contents($router, '<?php $_SERVER["SCRIPT_NAME"]="/index.php"; require '.var_export(dirname(__DIR__).'/public/index.php', true).';');
$cmd = [PHP_BINARY, '-d', 'display_errors=0', '-d', 'post_max_size=1M', '-d', 'upload_max_filesize=1M', '-S', "127.0.0.1:$port", '-t', dirname(__DIR__).'/public', $router];
$proc = proc_open($cmd, [1 => ['file', 'NUL' === DIRECTORY_SEPARATOR ? 'NUL' : (PHP_OS_FAMILY === 'Windows' ? 'NUL' : '/dev/null'), 'w'], 2 => ['pipe', 'w']], $pipes);
try {
    for ($i = 0; $i < 30 && !@fsockopen('127.0.0.1', $port); $i++) usleep(200000);
    $ctx = stream_context_create(['http' => ['method' => 'POST', 'header' => "Content-Type: application/x-www-form-urlencoded\r\nAccept: application/json\r\n",
        'content' => 'x='.str_repeat('a', 2 * 1048576), 'ignore_errors' => true]]);
    $body = (string)file_get_contents("http://127.0.0.1:$port/api/admin/media", false, $ctx);
    $status = (int)substr($http_response_header[0] ?? 'HTTP/1.1 0', 9, 3);
    $json = json_decode($body, true);
    check($status === 413, 'oversized body returns 413 (got '.$status.')');
    check(($json['code'] ?? '') === 'UPLOAD_TOO_LARGE' && str_contains((string)($json['message'] ?? ''), '1 MB'), 'message names the 1 MB limit');
} finally {
    if (is_resource($proc)) { proc_terminate($proc); proc_close($proc); }
    @unlink($router);
}
echo "ALL PASSED\n";
