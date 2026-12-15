<?php
declare(strict_types=1);
// Checks the rules for the homepage "หน่วยงานที่เกี่ยวข้อง" links, with no database.
require dirname(__DIR__).'/vendor/autoload.php';
use App\Controllers\Admin\RelatedLinksController as C;

function check(bool $condition, string $name): void {
    if (!$condition) throw new RuntimeException('FAIL: '.$name);
    echo 'PASS: '.$name."\n";
}
function clean(mixed $groups): array {
    $m = new ReflectionMethod(C::class, 'clean');
    $m->setAccessible(true);
    return $m->invoke(null, $groups);
}
function reject(mixed $groups, string $name): void {
    try { clean($groups); } catch (InvalidArgumentException $e) { echo 'PASS: rejected '.$name."\n"; return; }
    throw new RuntimeException('FAIL: accepted '.$name);
}
$one = static fn(string $url): array => [['title' => 'กลุ่ม', 'links' => [['label' => 'ลิงก์', 'url' => $url]]]];

check(clean($one('https://www.mtpf.or.th/'))[0]['links'][0]['url'] === 'https://www.mtpf.or.th/', 'https address accepted');
check(clean($one('http://203.154.140.191/cmt/webportal/d/index.php'))[0]['links'][0]['url'] !== '', 'http address accepted');
check(clean($one('/ethics#eth-board'))[0]['links'][0]['url'] === '/ethics#eth-board', 'page of this site accepted');
check(clean([['title' => '  ชื่อ   กลุ่ม ', 'links' => [['label' => ' ก   ข ', 'url' => '/a']]]])[0]['title'] === 'ชื่อ กลุ่ม', 'spaces tidied');
foreach (['javascript:alert(1)', 'data:text/html,x', '//evil.example', 'ftp://x.example', '/a\\b', 'https://a b.example', '', 'relative/path'] as $bad) {
    reject($one($bad), 'url '.$bad);
}
reject([], 'no groups');
reject(array_fill(0, 9, $one('/a')[0]), 'more than 8 groups');
reject([['title' => 'x', 'links' => []]], 'group without links');
reject([['title' => 'x', 'links' => array_fill(0, 21, ['label' => 'a', 'url' => '/a'])]], 'more than 20 links');
reject([['title' => str_repeat('ก', 81), 'links' => [['label' => 'a', 'url' => '/a']]]], 'group title over 80');
reject([['title' => 'x', 'links' => [['label' => '', 'url' => '/a']]]], 'empty link label');
reject('text', 'not a list');
echo "RELATED_LINKS_VALIDATION_TEST=PASS\n";
