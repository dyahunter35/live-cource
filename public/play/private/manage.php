<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli')exit(1);
require __DIR__.'/bootstrap.php';
try {
 $d=db(); $cmd=$argv[1]??'check';
 if($cmd==='check'){foreach(['users','passes','rooms','members','events','rate','stream'] as $name)q($d,'SELECT 1 FROM alq_'.$name.' LIMIT 0');echo "Pilot database connection and tables OK\n";}
 elseif($cmd==='pass'){$uses=filter_var($argv[2]??'2',FILTER_VALIDATE_INT,['options'=>['min_range'=>1,'max_range'=>8]]);if($uses===false)exit(2);$p=strtoupper(bin2hex(random_bytes(16)));q($d,'INSERT INTO alq_passes VALUES(?,?,?)',[hash('sha256',$p,true),$uses,time()+3600]);echo $p.PHP_EOL;}
 elseif($cmd==='cleanup'){$now=time();foreach(['alq_events','alq_rooms','alq_users','alq_passes','alq_stream'] as $t)q($d,'DELETE FROM '.$t.' WHERE expires<?',[$now]);q($d,'DELETE FROM alq_rate WHERE slot<?',[$now-172800]);}
 else exit(2);
} catch(Throwable $e){fwrite(STDERR,"Pilot command failed; check the private configuration, database permissions and schema locally.\n");exit(1);}
