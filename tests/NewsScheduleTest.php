<?php
declare(strict_types=1);
// Publishing now or at a set time. A later time keeps the news off the public list until then, and the
// "scheduled" flag in the admin list must not change the edit version.
require __DIR__.'/WorkflowFixture.php';
use App\Core\Database;
use App\Services\NewsWorkflowService as News;
$pdo->exec("CREATE TABLE news_categories(id INTEGER PRIMARY KEY,name TEXT,slug TEXT,sort_order INTEGER DEFAULT 0,status TEXT);INSERT INTO news_categories(id,name,slug,status) VALUES(1,'ข่าวประชาสัมพันธ์','pr-news','active');
CREATE TABLE news(id INTEGER PRIMARY KEY,category_id INTEGER,title TEXT,slug TEXT,summary TEXT,content TEXT,cover_image TEXT,gallery_images TEXT,workflow_status TEXT,author_id INTEGER,created_by INTEGER,updated_by INTEGER,publish_at TEXT,created_at TEXT,updated_at TEXT,deleted_at TEXT);
INSERT INTO permissions VALUES(1,'news','view'),(2,'news','create'),(3,'news','update'),(4,'news','publish');INSERT INTO role_permissions VALUES(2,1),(2,2),(2,3),(3,1),(3,4);");
$input=['title'=>'Synthetic news','excerpt'=>'Fixture','content'=>'<p>Fixture news only</p>','category'=>'ประชาสัมพันธ์','workflow_status'=>'submitted'];
$submit=function()use($input){workflowLogin(2);return News::save($input,'/assets/img/news_placeholder.jpg');};
$listed=fn(int $id)=>array_values(array_filter(News::listing(),fn($r)=>(int)$r['id']===$id))[0];
$public=fn()=>(int)Database::value("SELECT COUNT(*) FROM news WHERE deleted_at IS NULL AND workflow_status='published' AND (publish_at IS NULL OR publish_at<=CURRENT_TIMESTAMP)");
try {
 // publish now
 $a=$submit();workflowLogin(3);News::publish((int)$a['id'],['version'=>$a['version']]);
 workflowCheck($public()===1&&$listed((int)$a['id'])['is_scheduled']===0,'publishing without a time goes live at once');
 // an empty time publishes now; a time in the past goes live at once but keeps that date (back-dating)
 $b=$submit();workflowLogin(3);News::publish((int)$b['id'],['version'=>$b['version'],'publish_at'=>'']);
 $past=date('Y-m-d\TH:i',strtotime('-5 days'));
 $c=$submit();workflowLogin(3);News::publish((int)$c['id'],['version'=>$c['version'],'publish_at'=>$past]);
 $backdated=$listed((int)$c['id']);
 workflowCheck($public()===3&&$backdated['is_scheduled']===0&&str_starts_with((string)$backdated['publish_at'],str_replace('T',' ',$past)),'a past date is kept and the news is public at once');
 workflowCheck((int)Database::value('SELECT publish_at<=CURRENT_TIMESTAMP FROM news WHERE id=?',[$b['id']])===1,'an empty time publishes now');
 // a later time
 $d=$submit();workflowLogin(3);$later=date('Y-m-d\TH:i',strtotime('+2 days'));News::publish((int)$d['id'],['version'=>$d['version'],'publish_at'=>$later]);
 $row=$listed((int)$d['id']);
 workflowCheck($row['workflow_status']==='published'&&$row['is_scheduled']===1&&str_starts_with((string)$row['publish_at'],str_replace('T',' ',$later)),'a later time is saved and flagged as scheduled');
 workflowCheck($public()===3,'scheduled news is not public before its time');
 Database::execute("UPDATE news SET publish_at=datetime('now','-1 minute') WHERE id=?",[$d['id']]);
 workflowCheck($public()===4&&$listed((int)$d['id'])['is_scheduled']===0,'it goes public by itself once its time has come');
 // the flag is not part of the edit version
 $e=$submit();workflowLogin(3);News::publish((int)$e['id'],['version'=>$e['version'],'publish_at'=>$later]);
 $seen=$listed((int)$e['id']);workflowLogin(2);
 $edited=News::save([...$input,'version'=>$seen['version'],'title'=>'Edited while scheduled'],'',(int)$e['id']);
 workflowCheck($edited['workflow_status']==='submitted'&&$edited['publish_at']===null,'a version taken from the list still saves a scheduled item, and the edit takes it offline');
 // bad input
 $f=$submit();workflowLogin(3);
 workflowFail(fn()=>News::publish((int)$f['id'],['version'=>$f['version'],'publish_at'=>'tomorrow morning']),422,'a time that is not a date is refused');
 workflowCheck(Database::value('SELECT workflow_status FROM news WHERE id=?',[$f['id']])==='submitted','a refused time publishes nothing');
 workflowFail(fn()=>News::publish((int)$f['id'],['version'=>$f['version'],'publish_at'=>'2569-12-21T09:00']),422,'a date far in the future (a Buddhist year typed as Gregorian) is refused');
 workflowFail(fn()=>News::publish((int)$f['id'],['version'=>$f['version'],'publish_at'=>'1990-01-01T09:00']),422,'a date before 2000 is refused');
 workflowLogin(2);workflowFail(fn()=>News::publish((int)$f['id'],['version'=>$f['version']]),403,'an editor still cannot publish or schedule');
}finally{workflowFinish();}
