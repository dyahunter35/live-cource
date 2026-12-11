<?php
declare(strict_types=1);
namespace App\AlqPilot;
use PDO;
use PDOStatement;
use Throwable;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

function q(PDO $d,string $s,array $a=[]): PDOStatement { $p=$d->prepare($s);$p->execute($a);return $p; }
function uuid(): string { $x=bin2hex(random_bytes(16));return substr($x,0,8).'-'.substr($x,8,4).'-4'.substr($x,13,3).'-a'.substr($x,17,3).'-'.substr($x,20); }
function is_id(mixed $x): bool {return is_string($x)&&preg_match('/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/D',$x)===1;}
function alias_name(mixed $x): string {if(!is_string($x))return ''; $x=preg_replace('/[\x{0000}-\x{001f}\x{007f}\x{061c}\x{200e}\x{200f}\x{202a}-\x{202e}\x{2066}-\x{2069}]/u','',$x)??'';preg_match('/^.{0,24}/us',trim($x),$m);return $m[0]??'';}
function take(PDO $d,string $u,string $k,int $n,int $seconds): bool { $b=intdiv(time(),$seconds)*$seconds; q($d,'INSERT INTO alq_rate(uid,kind,slot,hits) VALUES(?,?,?,1) ON DUPLICATE KEY UPDATE hits=LEAST(hits+1,?)',[$u,$k,$b,$n+1]);return (int)q($d,'SELECT hits FROM alq_rate WHERE uid=? AND kind=? AND slot=?',[$u,$k,$b])->fetchColumn()<=$n; }
function member(PDO $d,string $r,string $u): bool {return !!q($d,'SELECT 1 FROM alq_members WHERE room=? AND uid=?',[$r,$u])->fetchColumn();}
function room(PDO $d,string $r,bool $lock=false): array|false {return q($d,'SELECT * FROM alq_rooms WHERE id=? AND expires>? AND closed=0'.($lock?' FOR UPDATE':''),[$r,time()])->fetch(PDO::FETCH_ASSOC);}
function info(PDO $d,array $r): array {return ['room'=>$r['id'],'owner'=>$r['owner'],'code'=>$r['code'],'expires'=>gmdate('c',(int)$r['expires']),'members'=>q($d,'SELECT uid AS id,alias AS name FROM alq_members WHERE room=? ORDER BY joined,uid',[$r['id']])->fetchAll(PDO::FETCH_ASSOC)];}
function event_out(PDO $d,string $r,string $p,string $k,array $x): void {q($d,'INSERT INTO alq_events(room,target,kind,payload,expires) VALUES(?,?,?,?,?)',[$r,$p,$k,json_encode($x,JSON_THROW_ON_ERROR|JSON_INVALID_UTF8_SUBSTITUTE),time()+900]);}

final class Pilot
{
    private function allowed(): bool
    {
        return app()->environment(['staging','local','testing']) && config('alq_pilot.enabled') === true;
    }
    private function headers(): array
    {
        return ['Cache-Control'=>'no-store', 'X-Content-Type-Options'=>'nosniff', 'Referrer-Policy'=>'no-referrer', 'X-Robots-Tag'=>'noindex, nofollow'];
    }
    private function json(mixed $data,int $status=200): Response
    {
        return response()->json(['data'=>$data],$status,$this->headers(),JSON_THROW_ON_ERROR|JSON_INVALID_UTF8_SUBSTITUTE);
    }
    private function commit(PDO $db,mixed $value): Response { $db->commit(); return $this->json($value); }
    private function db(): PDO
    {
        $dsn=config('alq_pilot.dsn');$u=config('alq_pilot.username');$p=config('alq_pilot.password');
        if(!is_string($dsn)||!str_starts_with($dsn,'mysql:')||!is_string($u)||$u==='')throw new \RuntimeException('Pilot DB not configured');
        return new PDO($dsn,$u,(string)$p,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false,PDO::ATTR_TIMEOUT=>4]);
    }
    private function emit(string $type,array $data,?string $id=null): void
    {
        echo ($id===null?'':'id: '.$id."\n").'event: '.$type."\ndata: ".json_encode($data,JSON_THROW_ON_ERROR|JSON_INVALID_UTF8_SUBSTITUTE)."\n\n";flush();
    }
    public function page(Request $request): Response
    {
        if(!$this->allowed())return response()->view('alq-pilot.unavailable',['reason'=>'disabled'],404,$this->headers());
        if(!$request->isSecure()&&!app()->environment(['local','testing']))return response()->view('alq-pilot.unavailable',['reason'=>'https'],400,$this->headers());
        return response()->view('alq-pilot.game',[],200,$this->headers());
    }
    public function handle(Request $request): Response
    {
        if(!$this->allowed())return $this->json(null,404);
        if(!$request->isSecure()&&!app()->environment(['local','testing']))return $this->json(null,400);
        if(in_array($request->header('Sec-Fetch-Site'),['cross-site','same-site'],true))return $this->json(null,403);
if(!str_starts_with(strtolower($request->header('Content-Type','')),'application/json'))return $this->json(null,415);
$raw=$request->getContent();if($raw===false||strlen($raw)>36000)return $this->json(null,413);
$a=json_decode($raw,true,8);if(!is_array($a))return $this->json(null,400);
$op=$a['op']??'';if(!is_string($op))return $this->json(null,400);
 try {
 $d=$this->db();
 if($op==='auth'){
  $pass=$a['pass']??null;if(!is_string($pass)||!preg_match('/^[A-F0-9]{32}$/D',$pass))return $this->json(null,403);
  $d->beginTransaction();
  $k=q($d,'UPDATE alq_passes SET uses=uses-1 WHERE code_hash=? AND uses>0 AND expires>?',[hash('sha256',$pass,true),time()]);if(!$k->rowCount())return $this->commit($d,null);
  $id=uuid();$token=bin2hex(random_bytes(32));q($d,'INSERT INTO alq_users(id,token,expires) VALUES(?,?,?)',[$id,hash('sha256',$token,true),time()+86400]);return $this->commit($d,['id'=>$id,'token'=>$token]);
 }
 $token=$a['token']??null;
 if(!is_string($token)||!preg_match('/^[0-9a-f]{64}$/D',$token))return $this->json(null,401);
 $uid=q($d,'SELECT id FROM alq_users WHERE token=? AND expires>?',[hash('sha256',$token,true),time()])->fetchColumn();if(!is_string($uid))return $this->json(null,401);
 if($op==='identity')return $this->json($uid);
 if($op==='open'||$op==='enter'){
  if(!take($d,$uid,$op,$op==='open'?5:15,3600))return $this->json(null,429);
  $d->beginTransaction();q($d,'SELECT id FROM alq_users WHERE id=? FOR UPDATE',[$uid]);
  $attached=q($d,'SELECT m.room FROM alq_members m JOIN alq_rooms r ON r.id=m.room WHERE m.uid=? AND r.expires>? AND r.closed=0',[$uid,time()])->fetchColumn();
  $name=alias_name($a['p_name']??'');
  if($op==='open'){
   if($attached)return $this->commit($d,null);
   $rid=uuid();$invite=strtoupper(bin2hex(random_bytes(9)));$expires=time()+5400;
   q($d,'INSERT INTO alq_rooms(id,code,owner,expires) VALUES(?,?,?,?)',[$rid,$invite,$uid,$expires]);
   q($d,'INSERT INTO alq_members(room,uid,alias,joined) VALUES(?,?,?,?)',[$rid,$uid,$name,time()]);return $this->commit($d,info($d,['id'=>$rid,'code'=>$invite,'owner'=>$uid,'expires'=>$expires]));
  }
  $code=$a['p_code']??null;if(!is_string($code)||!preg_match('/^[A-F0-9]{18}$/D',$code))return $this->commit($d,null);
  $r=q($d,'SELECT * FROM alq_rooms WHERE code=? AND expires>? AND closed=0 FOR UPDATE',[$code,time()])->fetch(PDO::FETCH_ASSOC);if(!$r)return $this->commit($d,null);
  if($attached===$r['id'])return $this->commit($d,info($d,$r));
  if($attached||(int)q($d,'SELECT COUNT(*) FROM alq_members WHERE room=?',[$r['id']])->fetchColumn()>=8)return $this->commit($d,null);
  q($d,'INSERT INTO alq_members(room,uid,alias,joined) VALUES(?,?,?,?)',[$r['id'],$uid,$name,time()]);event_out($d,$r['id'],$r['owner'],'member',['id'=>$uid,'name'=>$name]);return $this->commit($d,info($d,$r));
 }
 $rid=$a['p_room']??null;if(!is_id($rid))return $this->json(null,400);
 if($op==='read'){$r=room($d,$rid);return $this->json($r&&member($d,$rid,$uid)?info($d,$r):null);}
 if($op==='stream'){
  if(!room($d,$rid)||!member($d,$rid,$uid))return $this->json(null,404);
  if(!take($d,$uid,'stream',12,60))return $this->json(null,429);
  $since=$a['since']??'0';if(!is_string($since)||!preg_match('/^[0-9]{1,19}$/D',$since))return $this->json(null,400);
  $ticket=bin2hex(random_bytes(16));q($d,'INSERT INTO alq_stream(uid,ticket,expires) VALUES(?,?,?) ON DUPLICATE KEY UPDATE ticket=VALUES(ticket),expires=VALUES(expires)',[$uid,$ticket,time()+24]);
  return response()->stream(function () use ($d,$uid,$rid,$since,$ticket): void {
  @ini_set('zlib.output_compression','0');while(ob_get_level())if(!@ob_end_flush())break;
  echo ':'.str_repeat(' ',4096)."\n\n";$this->emit('ready',[]);$end=microtime(true)+18;
  for($i=0;microtime(true)<$end;$i++){
   if(connection_aborted()||q($d,'SELECT ticket FROM alq_stream WHERE uid=? AND expires>?',[$uid,time()])->fetchColumn()!==$ticket)break;
   $rows=q($d,'SELECT id,kind,payload FROM alq_events WHERE room=? AND target=? AND id>? AND expires>? ORDER BY id LIMIT 40',[$rid,$uid,$since,time()])->fetchAll(PDO::FETCH_ASSOC);
   foreach($rows as $row){$since=(string)$row['id'];$this->emit($row['kind'],json_decode($row['payload'],true,10,JSON_THROW_ON_ERROR),$since);}
   if(!room($d,$rid)||!member($d,$rid,$uid)){$this->emit('ended',[]);return;}
   if($i%6===0&&(!$rows)){echo ": heartbeat\n\n";flush();}
   usleep(550000);
  }$this->emit('rotate',[]);
  },200,$this->headers()+['Content-Type'=>'text/event-stream; charset=utf-8','X-Accel-Buffering'=>'no']);
 }
 if(!in_array($op,['packet','leave'],true))return $this->json(null,400);
 $d->beginTransaction();$r=room($d,$rid,true);if(!$r||!member($d,$rid,$uid))return $this->commit($d,false);
 if($op==='leave'){
  if($r['owner']===$uid){foreach(q($d,'SELECT uid FROM alq_members WHERE room=? AND uid<>?',[$rid,$uid])->fetchAll(PDO::FETCH_COLUMN) as $guest)event_out($d,$rid,$guest,'gone',['id'=>$uid]);q($d,'UPDATE alq_rooms SET closed=1 WHERE id=?',[$rid]);}
  else event_out($d,$rid,$r['owner'],'gone',['id'=>$uid]);
  q($d,'DELETE FROM alq_members WHERE room=? AND uid=?',[$rid,$uid]);return $this->commit($d,true);
 }
 $p=$a['p_to']??null;$line=$a['p_line']??null;
 if(!is_id($p)||$p===$uid||($r['owner']!==$p&&$r['owner']!==$uid)||!member($d,$rid,$p)||!is_string($line)||strlen($line)>16000||!is_array(json_decode($line,true,30)))return $this->commit($d,false);
 if(!take($d,$uid,'packet',120,10)||!take($d,$uid,'day',9000,86400))return $this->commit($d,false);
 event_out($d,$rid,$p,'packet',['from'=>$uid,'line'=>$line]);return $this->commit($d,true);
} catch(Throwable $e){if(isset($d)&&$d->inTransaction())$d->rollBack();return $this->json(null,503);}

    }
    public function manage(string $cmd,string $arg,callable $line): int
    {
        if(!$this->allowed()){ $line('Pilot disabled outside an explicitly enabled staging/local environment.');return 1; }
        try {
            $d=$this->db();
            if($cmd==='check'){foreach(['users','passes','rooms','members','events','rate','stream'] as $t)q($d,'SELECT 1 FROM alq_'.$t.' LIMIT 0');$line('Pilot database connection and tables OK');}
            elseif($cmd==='pass'){ $uses=filter_var($arg,FILTER_VALIDATE_INT,['options'=>['min_range'=>1,'max_range'=>8]]); if($uses===false)return 2; $p=strtoupper(bin2hex(random_bytes(16)));q($d,'INSERT INTO alq_passes VALUES(?,?,?)',[hash('sha256',$p,true),$uses,time()+3600]);$line($p); }
            elseif($cmd==='cleanup'){ $now=time();foreach(['alq_events','alq_rooms','alq_users','alq_passes','alq_stream'] as $t)q($d,'DELETE FROM '.$t.' WHERE expires<?',[$now]);q($d,'DELETE FROM alq_rate WHERE slot<?',[$now-172800]); }
            else return 2;
            return 0;
        } catch(Throwable $e) { $line('Pilot command failed. Check only the staging connection and schema.');return 1; }
    }
}
