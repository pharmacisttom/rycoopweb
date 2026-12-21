<?php
declare(strict_types=1);
// The admin form offers four categories. Each must save, even when the database has no row for it yet.
require __DIR__.'/WorkflowFixture.php';
use App\Core\Database;
use App\Services\NewsWorkflowService as News;

$pdo->exec("CREATE TABLE news_categories(id INTEGER PRIMARY KEY,name TEXT NOT NULL,slug TEXT NOT NULL UNIQUE,description TEXT,sort_order INTEGER NOT NULL DEFAULT 0,status TEXT NOT NULL DEFAULT 'active');
INSERT INTO news_categories(id,name,slug,status) VALUES(1,'ข่าวประชาสัมพันธ์','pr-news','active'),(2,'กิจกรรม','activities','inactive');
CREATE TABLE news(id INTEGER PRIMARY KEY,category_id INTEGER,title TEXT,slug TEXT,summary TEXT,content TEXT,cover_image TEXT,gallery_images TEXT,workflow_status TEXT,publish_at TEXT,author_id INTEGER,created_by INTEGER,updated_by INTEGER,created_at TEXT,updated_at TEXT,deleted_at TEXT);");
workflowLogin(1);
preg_match("/NEWS_CATEGORIES = \[(.*?)\]/u",file_get_contents(__DIR__.'/../src/config/newsCategories.js'),$list);
preg_match_all("/'([^']+)'/u",$list[1]??'',$names);
workflowCheck($names[1]===['ประชาสัมพันธ์','ประกาศ','สินเชื่อ','การเงินและเงินฝาก'],'the form lists the four categories');
$save=fn(string $category)=>(int)News::save(['title'=>'Fixture','content'=>'<p>Fixture</p>','category'=>$category],null)['category_id'];
workflowCheck($save('ประชาสัมพันธ์')===1,'the main category keeps using the existing row');
foreach(array_slice($names[1],1) as $name){
    $first=$save($name);
    workflowCheck(Database::value('SELECT name FROM news_categories WHERE id=?',[$first])===$name,"$name is created on first use");
    workflowCheck($save($name)===$first,"$name is reused afterwards");
}
workflowCheck($save('ข่าวประชาสัมพันธ์')===1,'the earlier name still saves');
$before=(int)Database::value('SELECT COUNT(*) FROM news_categories');
workflowFail(fn()=>$save('ไม่มีหมวดนี้'),422,'an unknown category is refused');
workflowFail(fn()=>$save('กิจกรรม'),422,'a closed category is refused');
workflowCheck((int)Database::value('SELECT COUNT(*) FROM news_categories')===$before,'a refused save creates no category');
workflowFinish();
