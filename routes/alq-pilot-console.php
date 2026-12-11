<?php
use App\AlqPilot\Pilot;
use Illuminate\Support\Facades\Artisan;

Artisan::command('alq:pilot {operation=check} {uses=2}', function () {
    return app(Pilot::class)->manage($this->argument('operation'), $this->argument('uses'), fn ($text) => $this->line($text));
})->purpose('Check the isolated AlQannas database, create a private pilot code, or remove expired rows');
