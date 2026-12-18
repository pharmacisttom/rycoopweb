<?php
declare(strict_types=1);
// The homepage and the announcements page must show what staff publish. The table here has exactly the
// columns of migration 003, so a query that names a column the real table lacks fails this test.
require __DIR__.'/WorkflowFixture.php';
use App\Controllers\Api\SpaApiController;
use App\Core\Request;

$migration=file_get_contents(__DIR__.'/../database/migrations/003_create_important_announcements_table.sql');
preg_match('/important_announcements`?\s*\((.*?)\n\)/s',$migration,$body);
preg_match_all('/^\s*`?([a-z_]+)`?\s+(?:bigint|int|tinyint|varchar|text|longtext|date|datetime|timestamp|enum)\b/im',$body[1]??'',$found);
$columns=array_values(array_unique($found[1]));
workflowCheck(in_array('publication_date',$columns,true)&&in_array('deleted_at',$columns,true),'the migration columns are read');
$pdo->sqliteCreateFunction('CURDATE',fn()=>date('Y-m-d'));
$pdo->exec('CREATE TABLE important_announcements('.implode(',',$columns).')');
$add=function(int $id,array $row)use($pdo):void{
    $row+=['id'=>$id,'title'=>"A$id",'slug'=>"a$id",'content'=>'<p>x</p>','priority'=>'general','is_pinned'=>0,'status'=>'published','publication_date'=>date('Y-m-d',strtotime('-10 days'))];
    $pdo->prepare('INSERT INTO important_announcements('.implode(',',array_keys($row)).') VALUES('.implode(',',array_fill(0,count($row),'?')).')')->execute(array_values($row));
};
$ids=function(string $action)use(&$out):array{
    $response=new WorkflowResponse();(new SpaApiController(workflowRequest(),$response))->$action();
    return array_map('intval',array_column($action==='home'?$response->data['data']['importantAnnouncements']:$response->data['data'],'id'));
};
$add(1,[]);
$add(2,['publication_date'=>date('Y-m-d'),'expiry_date'=>date('Y-m-d')]);
$add(3,['is_pinned'=>1,'publication_date'=>date('Y-m-d',strtotime('-90 days'))]);
$add(4,['status'=>'draft']);
$add(5,['status'=>'archived']);
$add(6,['publication_date'=>date('Y-m-d',strtotime('+1 day'))]);
$add(7,['expiry_date'=>date('Y-m-d',strtotime('-1 day'))]);
$add(8,['deleted_at'=>date('Y-m-d H:i:s')]);
workflowCheck($ids('announcements')===[3,2,1],'the list shows only current published announcements, pinned first then newest');
workflowCheck($ids('home')===[3,2,1],'the homepage shows the same announcements');
$add(9,['publication_date'=>date('Y-m-d',strtotime('-1 day'))]);
workflowCheck($ids('home')===[3,2,9],'the homepage shows at most three');
workflowCheck(count($ids('announcements'))===4,'the announcements page shows the rest');
workflowFinish();
