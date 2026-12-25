<#
.SYNOPSIS
    Automated Apache Kafka Setup & Test Script for Windows (KRaft Mode)
.DESCRIPTION
    This script automatically downloads, extracts, configures, formats storage,
    and provides test commands for Apache Kafka 3.x in KRaft mode on Windows.
#>

$ErrorActionPreference = "Stop"

$KafkaVersion = "3.8.0"
$ScalaVersion = "2.13"
$DownloadUrl = "https://archive.apache.org/dist/kafka/$KafkaVersion/kafka_$ScalaVersion-$KafkaVersion.tgz"
$InstallDir = "C:\kafka"

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host " APACHE KAFKA KRAFT SETUP & TEST FOR WINDOWS      " -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

# 1. Check Java (via PATH or JAVA_HOME)
Write-Host "[1/5] Checking Java runtime..." -ForegroundColor Yellow
$javaCmd = "java"
try {
    $null = & $javaCmd -version 2>&1
    Write-Host "Java found in PATH." -ForegroundColor Green
} catch {
    if ($env:JAVA_HOME -and (Test-Path "$env:JAVA_HOME\bin\java.exe")) {
        $javaCmd = "$env:JAVA_HOME\bin\java.exe"
        $env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
        Write-Host "Java found via JAVA_HOME: $javaCmd" -ForegroundColor Green
    } else {
        Write-Error "Java (JDK 11+) is required but not found in PATH or JAVA_HOME."
        exit 1
    }
}

# 2. Download and Extract Kafka if not present
if (!(Test-Path "$InstallDir\bin\windows")) {
    Write-Host "[2/5] Kafka installation directory ($InstallDir) not found. Downloading..." -ForegroundColor Yellow
    $archiveName = "kafka.tgz"
    $archivePath = "$PSScriptRoot\$archiveName"

    if (!(Test-Path $archivePath)) {
        Write-Host "Downloading Kafka $KafkaVersion from Apache Archive..." -ForegroundColor Cyan
        [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
        Invoke-WebRequest -Uri $DownloadUrl -OutFile $archivePath
    }

    Write-Host "Extracting Kafka to $InstallDir..." -ForegroundColor Yellow
    if (!(Test-Path $InstallDir)) {
        New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null
    }

    $tempExtractDir = "$PSScriptRoot\kafka_extracted"
    if (Test-Path $tempExtractDir) { Remove-Item -Recurse -Force $tempExtractDir }
    New-Item -ItemType Directory -Force -Path $tempExtractDir | Out-Null

    tar -xzf $archivePath -C $tempExtractDir
    $extractedFolder = Get-ChildItem -Path $tempExtractDir | Select-Object -First 1
    
    if ($extractedFolder) {
        Copy-Item -Recurse -Force "$($extractedFolder.FullName)\*" $InstallDir
    }
    Remove-Item -Recurse -Force $tempExtractDir
    Remove-Item -Force $archivePath -ErrorAction SilentlyContinue

    Write-Host "Kafka extracted successfully to $InstallDir" -ForegroundColor Green
} else {
    Write-Host "[2/5] Found existing Kafka installation at $InstallDir" -ForegroundColor Green
}

# 3. KRaft Storage Formatting
$BinDir = "$InstallDir\bin\windows"
$ConfigPath = "$InstallDir\config\kraft\server.properties"

if (!(Test-Path "$BinDir\kafka-storage.bat")) {
    Write-Error "Kafka binaries not found at $BinDir. Please check $InstallDir structure."
    exit 1
}

Write-Host "[3/5] Initializing KRaft Cluster ID & Formatting Storage..." -ForegroundColor Yellow
Push-Location $InstallDir
try {
    $ClusterId = & ".\bin\windows\kafka-storage.bat" random-uuid
    Write-Host "Generated Cluster ID: $ClusterId" -ForegroundColor Green

    Write-Host "Formatting storage..." -ForegroundColor Yellow
    & ".\bin\windows\kafka-storage.bat" format -t $ClusterId -c ".\config\kraft\server.properties" --ignore-formatted
    Write-Host "Storage formatted successfully!" -ForegroundColor Green
} finally {
    Pop-Location
}

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host " SETUP COMPLETED SUCCESSFULLY!                    " -ForegroundColor Green
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "To start Kafka server, run:" -ForegroundColor Yellow
Write-Host "  cd $InstallDir" -ForegroundColor White
Write-Host "  .\bin\windows\kafka-server-start.bat .\config\kraft\server.properties" -ForegroundColor White
Write-Host ""
Write-Host "To test produce/consume events in new terminals:" -ForegroundColor Yellow
Write-Host "  1. Create Topic: .\bin\windows\kafka-topics.bat --create --topic ticket-events --bootstrap-server localhost:9092 --partitions 1 --replication-factor 1" -ForegroundColor White
Write-Host "  2. Producer:     .\bin\windows\kafka-console-producer.bat --topic ticket-events --bootstrap-server localhost:9092" -ForegroundColor White
Write-Host "  3. Consumer:     .\bin\windows\kafka-console-consumer.bat --topic ticket-events --from-beginning --bootstrap-server localhost:9092" -ForegroundColor White



