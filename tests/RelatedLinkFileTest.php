<?php
declare(strict_types=1);
// Checks the picture upload for homepage related links, with no database or web server:
// who may upload, what may be uploaded, and which names may be read back.
require dirname(__DIR__).'/vendor/autoload.php';

function check(bool $condition, string $name): void {
    if (!$condition) throw new RuntimeException('FAIL: '.$name);
    echo 'PASS: '.$name."\n";
}

$routes = (string)file_get_contents(dirname(__DIR__).'/config/routes.php');
$source = (string)file_get_contents(dirname(__DIR__).'/app/Controllers/Admin/RelatedLinkFileController.php');

preg_match("/post\('\/api\/admin\/related-links\/image'[^\r\n]*/", $routes, $up);
check(isset($up[0]) && str_contains($up[0], "RoleMiddleware(['super_admin'])") && str_contains($up[0], 'CsrfMiddleware')
    && str_contains($up[0], 'AuthMiddleware'), 'upload needs login, super_admin and CSRF');
preg_match("/get\('\/api\/public\/files\/related-links\/\{filename\}'[^\r\n]*/", $routes, $show);
check(isset($show[0]) && !str_contains($show[0], 'Middleware'), 'reading a picture is public');

check(preg_match("/MIME_EXT\s*=\s*\[([^\]]*)\]/", $source, $m) === 1
    && substr_count($m[1], '=>') === 3 && !str_contains($m[1], 'svg') && !str_contains($m[1], 'gif'), 'only JPEG, PNG and WebP accepted');
check(str_contains($source, 'is_uploaded_file') && str_contains($source, 'getimagesize') && str_contains($source, 'imagecreatefromstring'), 'file is checked and decoded again');
check(str_contains($source, 'bin2hex(random_bytes(16))'), 'stored under a random name');

// The read-back filter, taken from the controller itself.
preg_match('/preg_match\(\'(\/\^\[a-f0-9\]\{32\}[^\']+)\'/', $source, $r);
$re = $r[1] ?? '';
$name = str_repeat('a1', 16);
check($re !== '' && preg_match($re, $name.'.png') === 1 && preg_match($re, $name.'.webp') === 1 && preg_match($re, $name.'.jpg') === 1, 'real names are readable');
foreach (['../x.png', $name.'.svg', $name.'.php', $name.'.png.php', 'abc.png', $name.'.png/', substr($name, 0, 31).'.png', "$name.png\n"] as $bad) {
    check(preg_match($re, $bad) !== 1, 'name refused: '.addcslashes($bad, "\n"));
}
echo "RELATED_LINK_FILE_TEST=PASS\n";
