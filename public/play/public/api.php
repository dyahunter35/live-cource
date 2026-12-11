<?php
declare(strict_types=1);
ini_set('display_errors','0');
header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff'); header('Referrer-Policy: no-referrer'); header('X-Robots-Tag: noindex, nofollow');
function respond(mixed $data, int $status=200): never { http_response_code($status);header('Content-Type: application/json; charset=utf-8');echo json_encode(['data'=>$data],JSON_THROW_ON_ERROR|JSON_INVALID_UTF8_SUBSTITUTE);exit; }
function tx_done(PDO $d,mixed $value): never {$d->commit();respond($value);}
function emit_sse(string $type,array $data,?string $id=null): void { echo ($id===null?'':'id: '.$id."\n").'event: '.$type."\ndata: ".json_encode($data,JSON_THROW_ON_ERROR|JSON_INVALID_UTF8_SUBSTITUTE)."\n\n";flush(); }
// This browser-only pilot uses same-origin HTTPS and has no cross-origin allowlist.
if(($_SERVER['REQUEST_METHOD']??'')!=='POST')respond(null,405);
if(empty($_SERVER['HTTPS'])||$_SERVER['HTTPS']==='off'){if(PHP_SAPI!=='cli-server')respond(null,400);}
if(($_SERVER['HTTP_SEC_FETCH_SITE']??'')==='cross-site')respond(null,403);
if(!str_starts_with(strtolower($_SERVER['CONTENT_TYPE']??''),'application/json'))respond(null,415);
$raw=file_get_contents('php://input',false,null,0,36001);if($raw===false||strlen($raw)>36000)respond(null,413);
$a=json_decode($raw,true,8);if(!is_array($a))respond(null,400);
$op=$a['op']??'';if(!is_string($op))respond(null,400);
try {
 $home=getenv('HOME');
 $private=__DIR__.'/../alq-pilot-private'; // one level above the subdomain document root
 if(!is_file($private.'/bootstrap.php')&&$home)$private=$home.'/alq-pilot-private';
 $private=realpath($private);$doc=realpath($_SERVER['DOCUMENT_ROOT']??__DIR__);
 if(!$private||!$doc||$private===$doc||str_starts_with($private,$doc.DIRECTORY_SEPARATOR)||!is_file($private.'/bootstrap.php'))respond(null,503);
 require $private.'/bootstrap.php';
 $d=db();
 if($op==='auth'){
  $pass=$a['pass']??null;if(!is_string($pass)||!preg_match('/^[A-F0-9]{32}$/D',$pass))respond(null,403);
  $d->beginTransaction();
  $k=q($d,'UPDATE alq_passes SET uses=uses-1 WHERE code_hash=? AND uses>0 AND expires>?',[hash('sha256',$pass,true),time()]);if(!$k->rowCount())tx_done($d,null);
  $id=uuid();$token=bin2hex(random_bytes(32));q($d,'INSERT INTO alq_users(id,token,expires) VALUES(?,?,?)',[$id,hash('sha256',$token,true),time()+86400]);tx_done($d,['id'=>$id,'token'=>$token]);
 }
 $token=$a['token']??null;
 if(!is_string($token)||!preg_match('/^[0-9a-f]{64}$/D',$token))respond(null,401);
 $uid=q($d,'SELECT id FROM alq_users WHERE token=? AND expires>?',[hash('sha256',$token,true),time()])->fetchColumn();if(!is_string($uid))respond(null,401);
 if($op==='identity')respond($uid);
 if($op==='open'||$op==='enter'){
  if(!take($d,$uid,$op,$op==='open'?5:15,3600))respond(null,429);
  $d->beginTransaction();q($d,'SELECT id FROM alq_users WHERE id=? FOR UPDATE',[$uid]);
  $attached=q($d,'SELECT m.room FROM alq_members m JOIN alq_rooms r ON r.id=m.room WHERE m.uid=? AND r.expires>? AND r.closed=0',[$uid,time()])->fetchColumn();
  $name=alias_name($a['p_name']??'');
  if($op==='open'){
   if($attached)tx_done($d,null);
   $rid=uuid();$invite=strtoupper(bin2hex(random_bytes(9)));$expires=time()+5400;
   q($d,'INSERT INTO alq_rooms(id,code,owner,expires) VALUES(?,?,?,?)',[$rid,$invite,$uid,$expires]);
   q($d,'INSERT INTO alq_members(room,uid,alias,joined) VALUES(?,?,?,?)',[$rid,$uid,$name,time()]);tx_done($d,info($d,['id'=>$rid,'code'=>$invite,'owner'=>$uid,'expires'=>$expires]));
  }
  $code=$a['p_code']??null;if(!is_string($code)||!preg_match('/^[A-F0-9]{18}$/D',$code))tx_done($d,null);
  $r=q($d,'SELECT * FROM alq_rooms WHERE code=? AND expires>? AND closed=0 FOR UPDATE',[$code,time()])->fetch(PDO::FETCH_ASSOC);if(!$r)tx_done($d,null);
  if($attached===$r['id'])tx_done($d,info($d,$r));
  if($attached||(int)q($d,'SELECT COUNT(*) FROM alq_members WHERE room=?',[$r['id']])->fetchColumn()>=8)tx_done($d,null);
  q($d,'INSERT INTO alq_members(room,uid,alias,joined) VALUES(?,?,?,?)',[$r['id'],$uid,$name,time()]);event_out($d,$r['id'],$r['owner'],'member',['id'=>$uid,'name'=>$name]);tx_done($d,info($d,$r));
 }
 $rid=$a['p_room']??null;if(!is_id($rid))respond(null,400);
 if($op==='read'){$r=room($d,$rid);respond($r&&member($d,$rid,$uid)?info($d,$r):null);}
 if($op==='stream'){
  if(!room($d,$rid)||!member($d,$rid,$uid))respond(null,404);
  if(!take($d,$uid,'stream',12,60))respond(null,429);
  $since=$a['since']??'0';if(!is_string($since)||!preg_match('/^[0-9]{1,19}$/D',$since))respond(null,400);
  $ticket=bin2hex(random_bytes(16));q($d,'INSERT INTO alq_stream(uid,ticket,expires) VALUES(?,?,?) ON DUPLICATE KEY UPDATE ticket=VALUES(ticket),expires=VALUES(expires)',[$uid,$ticket,time()+24]);
  header('Content-Type: text/event-stream; charset=utf-8');header('X-Accel-Buffering: no');@ini_set('zlib.output_compression','0');while(ob_get_level())if(!@ob_end_flush())break;
  echo ':'.str_repeat(' ',4096)."\n\n";emit_sse('ready',[]);$end=microtime(true)+18;
  for($i=0;microtime(true)<$end;$i++){
   if(connection_aborted()||q($d,'SELECT ticket FROM alq_stream WHERE uid=? AND expires>?',[$uid,time()])->fetchColumn()!==$ticket)break;
   $rows=q($d,'SELECT id,kind,payload FROM alq_events WHERE room=? AND target=? AND id>? AND expires>? ORDER BY id LIMIT 40',[$rid,$uid,$since,time()])->fetchAll(PDO::FETCH_ASSOC);
   foreach($rows as $row){$since=(string)$row['id'];emit_sse($row['kind'],json_decode($row['payload'],true,10,JSON_THROW_ON_ERROR),$since);}
   if(!room($d,$rid)||!member($d,$rid,$uid)){emit_sse('ended',[]);exit;}
   if($i%6===0&&(!$rows)){echo ": heartbeat\n\n";flush();}
   usleep(550000);
  }emit_sse('rotate',[]);exit;
 }
 if(!in_array($op,['packet','leave'],true))respond(null,400);
 $d->beginTransaction();$r=room($d,$rid,true);if(!$r||!member($d,$rid,$uid))tx_done($d,false);
 if($op==='leave'){
  if($r['owner']===$uid){foreach(q($d,'SELECT uid FROM alq_members WHERE room=? AND uid<>?',[$rid,$uid])->fetchAll(PDO::FETCH_COLUMN) as $guest)event_out($d,$rid,$guest,'gone',['id'=>$uid]);q($d,'UPDATE alq_rooms SET closed=1 WHERE id=?',[$rid]);}
  else event_out($d,$rid,$r['owner'],'gone',['id'=>$uid]);
  q($d,'DELETE FROM alq_members WHERE room=? AND uid=?',[$rid,$uid]);tx_done($d,true);
 }
 $p=$a['p_to']??null;$line=$a['p_line']??null;
 if(!is_id($p)||$p===$uid||($r['owner']!==$p&&$r['owner']!==$uid)||!member($d,$rid,$p)||!is_string($line)||strlen($line)>16000||!is_array(json_decode($line,true,30)))tx_done($d,false);
 if(!take($d,$uid,'packet',120,10)||!take($d,$uid,'day',9000,86400))tx_done($d,false);
 event_out($d,$rid,$p,'packet',['from'=>$uid,'line'=>$line]);tx_done($d,true);
} catch(Throwable $e){if(isset($d)&&$d->inTransaction())$d->rollBack();if(!headers_sent())respond(null,503);}
