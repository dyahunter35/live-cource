<?php
use App\AlqPilot\Pilot;
use Illuminate\Support\Facades\Route;

// Loaded explicitly from the staging clone's bootstrap/app.php without web sessions.
Route::post('/alq-pilot-api', [Pilot::class, 'handle'])->name('alq.pilot.api');
