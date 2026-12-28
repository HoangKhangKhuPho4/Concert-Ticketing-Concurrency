<#
.SYNOPSIS
    Starts the TicketFlow Spring Boot Backend locally (loads .env, checks dependencies & port).
#>
$ErrorActionPreference = 'Stop'

# 1. Configure JAVA_HOME
if (-not $env:JAVA_HOME -or -not (Test-Path $env:JAVA_HOME)) {
    if (Test-Path 'C:\Program Files\Java\jdk-21') {
        $env:JAVA_HOME = 'C:\Program Files\Java\jdk-21'
    } else {
        Write-Error 'JDK 21 not found. Please install JDK 21 or set JAVA_HOME.'
    }
}

# 2. Load environment variables from .env (keeps secrets out of this script)
$envFile = Join-Path $PSScriptRoot '.env'
if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith('#') -and $line.Contains('=')) {
            $parts = $line.Split('=', 2)
            $key = $parts[0].Trim()
            $val = $parts[1].Trim().Trim('"').Trim("'")
            if ($key) {
                [System.Environment]::SetEnvironmentVariable($key, $val, 'Process')
            }
        }
    }
}

if (-not $env:FRONTEND_ORIGIN) {
    $env:FRONTEND_ORIGIN = 'http://localhost:5173'
}

$serverPort = if ($env:SERVER_PORT) { [int]$env:SERVER_PORT } else { 8080 }
$mysqlPort  = if ($env:MYSQL_PORT)  { [int]$env:MYSQL_PORT }  else { 3306 }
$redisPort  = if ($env:REDIS_PORT)  { [int]$env:REDIS_PORT }  else { 6379 }
$kafkaPort  = 29092

# 3. Locate Maven
$mvnCmd = $null
$cmd = Get-Command 'mvn' -ErrorAction SilentlyContinue
if ($cmd) {
    $mvnCmd = $cmd.Source
} else {
    foreach ($candidate in @(
        'C:\apache-maven-3.9.16\bin\mvn.cmd',
        (Join-Path $env:LOCALAPPDATA 'Programs\Apache\Maven\apache-maven-3.10.3\bin\mvn.cmd')
    )) {
        if (Test-Path $candidate) {
            $mvnCmd = $candidate
            break
        }
    }
}
if (-not $mvnCmd) {
    Write-Error 'Maven (mvn.cmd) not found. Please install Apache Maven or add it to PATH.'
}

# 4. Check if Backend port is already in use
$existing = Get-NetTCPConnection -LocalPort $serverPort -State Listen -ErrorAction SilentlyContinue
if ($existing) {
    $owningPid = $existing[0].OwningProcess
    Write-Host "[ERROR] Port $serverPort is already in use (PID: $owningPid)." -ForegroundColor Red
    Write-Host "Stop it first with: Stop-Process -Id $owningPid -Force" -ForegroundColor Yellow
    exit 1
}

# 5. Fast TCP check for MySQL, Redis, and Kafka
function Test-LocalPort([int]$Port) {
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $iar = $client.BeginConnect('127.0.0.1', $Port, $null, $null)
        $ok = $iar.AsyncWaitHandle.WaitOne(800, $false)
        if ($ok -and $client.Connected) {
            $client.EndConnect($iar)
            return $true
        }
        return $false
    } catch {
        return $false
    } finally {
        $client.Close()
    }
}

$missingInfra = @()
if (-not (Test-LocalPort $mysqlPort)) { $missingInfra += "MySQL ($mysqlPort)" }
if (-not (Test-LocalPort $redisPort)) { $missingInfra += "Redis ($redisPort)" }
if (-not (Test-LocalPort $kafkaPort)) { $missingInfra += "Kafka ($kafkaPort)" }

if ($missingInfra.Count -gt 0) {
    Write-Host "[ERROR] Required services are not reachable: $($missingInfra -join ', ')" -ForegroundColor Red
    Write-Host "Start them first with: docker compose up -d mysql redis kafka" -ForegroundColor Yellow
    exit 1
}

Write-Host "Starting TicketFlow Backend on http://localhost:$serverPort ..." -ForegroundColor Green
Write-Host "  - JAVA_HOME:       $env:JAVA_HOME" -ForegroundColor Cyan
Write-Host "  - Maven:           $mvnCmd" -ForegroundColor Cyan
Write-Host "  - FRONTEND_ORIGIN: $env:FRONTEND_ORIGIN" -ForegroundColor Cyan

$beDir = Join-Path $PSScriptRoot 'BE'
Push-Location $beDir
try {
    & $mvnCmd 'spring-boot:run'
}
finally {
    Pop-Location
}
