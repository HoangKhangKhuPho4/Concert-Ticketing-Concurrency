<#
.SYNOPSIS
    Startup script for TicketFlow (Docker Compose: MySQL, Redis, Kafka, Backend, Frontend, Nginx).
#>

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  TICKETFLOW CONCURRENT TICKETING SYSTEM - STARTUP SCRIPT " -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan

# 1. Check Docker
if (!(Get-Command "docker" -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] Docker is not installed or not in PATH." -ForegroundColor Red
    exit 1
}

$dockerRunning = docker info 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Docker Daemon is not running. Please start Docker Desktop first!" -ForegroundColor Red
    exit 1
}

Write-Host "[1/3] Starting infrastructure and services via Docker Compose..." -ForegroundColor Green
docker compose up -d --build --remove-orphans

if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Failed to start Docker Compose containers." -ForegroundColor Red
    exit 1
}

Write-Host "[2/3] Checking container status..." -ForegroundColor Green
docker compose ps

Write-Host "--------------------------------------------------------" -ForegroundColor Cyan
Write-Host "  SYSTEM STARTED SUCCESSFULLY!" -ForegroundColor Green
Write-Host "  - Frontend & API (Nginx): http://localhost" -ForegroundColor White
Write-Host "  - MySQL:                  localhost:3306" -ForegroundColor White
Write-Host "  - Redis:                  localhost:6379" -ForegroundColor White
Write-Host "  - Kafka (external):       localhost:29092" -ForegroundColor White
Write-Host "========================================================" -ForegroundColor Cyan
