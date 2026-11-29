param(
    [string]$DatabaseUrl,
    [string]$OutputDirectory = (Join-Path $PSScriptRoot '..\backups')
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'postgres_connection.ps1')

$DatabaseUrl = Get-PostgresDatabaseUrl -DatabaseUrl $DatabaseUrl
$databaseName = Set-PostgresConnectionFromUrl -DatabaseUrl $DatabaseUrl
$pgDump = Get-Command pg_dump -ErrorAction Stop
$pgRestore = Get-Command pg_restore -ErrorAction Stop
$directory = [System.IO.Path]::GetFullPath($OutputDirectory)
New-Item -ItemType Directory -Force -Path $directory | Out-Null

$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
$backupFile = Join-Path $directory "$databaseName-$timestamp.dump"
if (Test-Path -LiteralPath $backupFile) {
    throw "Backup file already exists: $backupFile"
}

& $pgDump.Source --format=custom --no-owner --no-acl --file $backupFile --dbname $env:PGDATABASE
if ($LASTEXITCODE -ne 0) {
    Remove-Item -LiteralPath $backupFile -ErrorAction SilentlyContinue
    throw "pg_dump failed with exit code $LASTEXITCODE."
}
if (-not (Test-Path -LiteralPath $backupFile) -or (Get-Item -LiteralPath $backupFile).Length -eq 0) {
    Remove-Item -LiteralPath $backupFile -ErrorAction SilentlyContinue
    throw 'pg_dump completed without creating a non-empty backup.'
}

& $pgRestore.Source --list $backupFile | Out-Null
if ($LASTEXITCODE -ne 0) {
    Remove-Item -LiteralPath $backupFile -ErrorAction SilentlyContinue
    throw 'The generated backup could not be read by pg_restore.'
}

Write-Output ([System.IO.Path]::GetFullPath($backupFile))
