<?php
declare(strict_types=1);
// Reading a document must never make an administrator's next save look like an edit conflict.
require __DIR__.'/WorkflowFixture.php';
use App\Core\Database;
use App\Controllers\Public\DocumentController;
use App\Exceptions\SecurityGateException;
use App\Services\AdminCrudService as Crud;

$pdo->exec("CREATE TABLE document_categories(id INTEGER PRIMARY KEY,name TEXT,status TEXT,sort_order INTEGER,deleted_at TEXT);
CREATE TABLE documents(id INTEGER PRIMARY KEY,category_id INTEGER,title TEXT,slug TEXT,document_number TEXT,file_path TEXT,file_size INTEGER,file_type TEXT,year INTEGER,tag TEXT,effective_date TEXT,download_count INTEGER NOT NULL DEFAULT 0,sort_order INTEGER,status TEXT,created_by INTEGER,updated_by INTEGER,created_at TEXT,updated_at TEXT,deleted_at TEXT);
INSERT INTO document_categories VALUES(9,'ธรรมาภิบาล','active',1,NULL);
INSERT INTO documents(id,category_id,title,slug,file_path,file_size,file_type,year,sort_order,status,created_at,updated_at) VALUES(1,9,'Fixture','fixture','documents/fixture.pdf',10,'application/pdf',2569,1,'active','2026-12-01 00:00:00','2026-12-01 00:00:00');");
workflowLogin(1);

$loaded=Crud::listing('documents')[0];
DocumentController::countDownload(1);
$after=Crud::listing('documents')[0];
workflowCheck((int)$after['download_count']===1,'a download is still counted');
workflowCheck($after['updated_at']===$loaded['updated_at'],'a download is not recorded as an edit');
workflowCheck($after['version']===$loaded['version'],'a download does not change the edit version');

$saved=Crud::save('documents',['status'=>'inactive','version'=>$loaded['version']],1);
workflowCheck($saved['status']==='inactive'&&(int)$saved['download_count']===1,'an administrator can save after someone opened the file');

Crud::save('documents',['title'=>'Changed by someone else','version'=>$saved['version']],1);
workflowFail(fn()=>Crud::save('documents',['title'=>'Mine','version'=>$saved['version']],1),409,'a real edit by someone else is still a conflict');
workflowCheck(Database::value('SELECT title FROM documents WHERE id=1')==='Changed by someone else','a conflicting save writes nothing');

// SQLite has no ON UPDATE CURRENT_TIMESTAMP, so the MySQL half is asserted on the statement here and run for real in AdminCrudMySqlTest.
$source=file_get_contents(__DIR__.'/../app/Controllers/Public/DocumentController.php');
workflowCheck(substr_count($source,'download_count = download_count + 1')===1&&str_contains($source,'download_count = download_count + 1, updated_at = updated_at'),'the only download counter keeps updated_at on MySQL');
workflowFinish();
