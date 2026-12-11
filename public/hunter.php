<?php
declare(strict_types=1);
ini_set('display_errors', '0');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header('X-Robots-Tag: noindex, nofollow');
if (isset($_GET['stream'])) {
    header('Content-Type: text/event-stream; charset=utf-8');
    header('X-Accel-Buffering: no');
    @ini_set('zlib.output_compression', '0');
    while (ob_get_level()) { if (!@ob_end_flush()) break; }
    echo ':' . str_repeat(' ', 4096) . "\n\n";
    for ($n = 1; $n <= 3; $n++) {
        if (connection_aborted()) break;
        echo "data: $n\n\n";
        flush();
        if ($n < 3) usleep(1000000);
    }
    exit;
}
if (isset($_GET['check'])) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok'=>true,'phpSupportedFloor'=>PHP_VERSION_ID>=80300,'pdoMysql'=>class_exists('PDO')&&in_array('mysql', PDO::getAvailableDrivers(), true)]);
    exit;
}
header("Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
header('Content-Type: text/html; charset=utf-8');
?>
<!doctype html><html lang="ar-SD" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>القناص | تجربة الاستضافة</title><style>
*{box-sizing:border-box}body{margin:0;padding:20px;background:#071222;color:#f4f7ff;font:16px/1.55 system-ui,sans-serif;min-height:100svh;display:grid;place-items:center}main{width:min(100%,490px);background:#112544;border:1px solid #31567d;border-radius:22px;padding:22px}small{color:#f9ce72}h1{font-size:25px;line-height:1.25;margin:.35rem 0 .6rem}p,footer{color:#c9d7ed}dl{margin:1rem 0}dl div{display:grid;gap:.25rem;border-top:1px solid #385476;padding:10px 0}dd{margin:0;color:#acecd8;font-size:.92rem}button{width:100%;min-height:44px;border:0;border-radius:12px;background:#f9ce72;color:#132337;font:inherit;font-weight:800}footer{font-size:.84rem;margin-top:1rem}</style>
<main><small>ألعاب القناص · اختبار قبل الإطلاق</small><h1>تجربة الاستضافة والاتصال</h1><p>الصفحة دي ما بتدخل على قاعدة البيانات وما بتحتاج كلمة مرور. بتجرب سرعة الصفحة وبث أحداث تجريبية من الاستضافة.</p><dl aria-live="polite"><div><dt>الاتصال بالصفحة</dt><dd id="page">جارٍ القياس…</dd></div><div><dt>دعم PHP و MySQL</dt><dd id="php">جارٍ الفحص…</dd></div><div><dt>البث المباشر (SSE)</dt><dd id="sse">جارٍ الفحص…</dd></div></dl><button id="retry" type="button">أعد الاختبار</button><footer>النتيجة بتخص التلفون والشبكة دي. نجاح الاختبار ما بيعني إنو اللعبة اتفعّلت.</footer></main>
<script>(()=>{const $=id=>document.getElementById(id);const print=(x,t)=>$(x).textContent=t;let busy=false;function run(){if(busy)return;busy=true;$('retry').disabled=true;print('php','جارٍ الفحص…');print('sse','جارٍ الفحص…');const t=performance.now(),url=k=>{const u=new URL(location.href);u.search='';u.searchParams.set(k,'1');return u;};fetch(url('check'),{cache:'no-store',signal:AbortSignal.timeout(6500)}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(j=>{print('page',Math.round(performance.now()-t)+' مللي ثانية لطلب تجريبي');print('php',(j.phpSupportedFloor?'PHP 8.3 أو أحدث':'يتطلب PHP 8.3 أو أحدث')+' · '+(j.pdoMysql?'مشغّل MySQL موجود':'مشغّل PDO MySQL غير موجود'));}).catch(()=>{print('page','الصفحة فتحت، لكن طلب PHP ما اكتمل');print('php','ما قدرنا نتحقق');});let src,finish=msg=>{if(!busy)return;clearTimeout(timer);src?.close();busy=false;$('retry').disabled=false;print('sse',msg);};const timer=setTimeout(()=>finish('ما اكتمل خلال ٨ ثواني'),8000);const seen=[];try{src=new EventSource(url('stream'));src.onmessage=e=>{if(Number(e.data)!==seen.length+1){finish('نتيجة غير واضحة');return;}seen.push(performance.now());if(seen.length===3){const delta=seen[2]-seen[0];finish(delta>=1300?'وصلت ٣ إشارات على دفعات · البث شغّال':'وصلت الإشارات مع بعض · السيرفر غالباً بخزّن الرد قبل إرساله');}};src.onerror=()=>finish('اتصال البث ما اكتمل');}catch{finish('المتصفح ما قدر يبدأ البث');}}$('retry').onclick=run;run();})();</script></html>
