<?php
declare(strict_types=1);
function db(): PDO { $c=require __DIR__.'/config.php'; return new PDO($c['dsn'],$c['user'],$c['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false,PDO::ATTR_STRINGIFY_FETCHES=>false,PDO::ATTR_TIMEOUT=>4]); }
function q(PDO $d,string $s,array $a=[]): PDOStatement { $p=$d->prepare($s);$p->execute($a);return $p; }
function uuid(): string { $x=bin2hex(random_bytes(16));return substr($x,0,8).'-'.substr($x,8,4).'-4'.substr($x,13,3).'-a'.substr($x,17,3).'-'.substr($x,20); }
function is_id(mixed $x): bool {return is_string($x)&&preg_match('/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/D',$x)===1;}
function alias_name(mixed $x): string {if(!is_string($x))return ''; $x=preg_replace('/[\x{0000}-\x{001f}\x{007f}\x{061c}\x{200e}\x{200f}\x{202a}-\x{202e}\x{2066}-\x{2069}]/u','',$x)??'';preg_match('/^.{0,24}/us',trim($x),$m);return $m[0]??'';}
function take(PDO $d,string $u,string $k,int $n,int $seconds): bool { $b=intdiv(time(),$seconds)*$seconds; q($d,'INSERT INTO alq_rate(uid,kind,slot,hits) VALUES(?,?,?,1) ON DUPLICATE KEY UPDATE hits=LEAST(hits+1,?)',[$u,$k,$b,$n+1]);return (int)q($d,'SELECT hits FROM alq_rate WHERE uid=? AND kind=? AND slot=?',[$u,$k,$b])->fetchColumn()<=$n; }
function member(PDO $d,string $r,string $u): bool {return !!q($d,'SELECT 1 FROM alq_members WHERE room=? AND uid=?',[$r,$u])->fetchColumn();}
function room(PDO $d,string $r,bool $lock=false): array|false {return q($d,'SELECT * FROM alq_rooms WHERE id=? AND expires>? AND closed=0'.($lock?' FOR UPDATE':''),[$r,time()])->fetch(PDO::FETCH_ASSOC);}
function info(PDO $d,array $r): array {return ['room'=>$r['id'],'owner'=>$r['owner'],'code'=>$r['code'],'expires'=>gmdate('c',(int)$r['expires']),'members'=>q($d,'SELECT uid AS id,alias AS name FROM alq_members WHERE room=? ORDER BY joined,uid',[$r['id']])->fetchAll(PDO::FETCH_ASSOC)];}
function event_out(PDO $d,string $r,string $p,string $k,array $x): void {q($d,'INSERT INTO alq_events(room,target,kind,payload,expires) VALUES(?,?,?,?,?)',[$r,$p,$k,json_encode($x,JSON_THROW_ON_ERROR|JSON_INVALID_UTF8_SUBSTITUTE),time()+900]);}
