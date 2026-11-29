param(
    [Parameter(Mandatory = $true)]
    [string]$BackupFile,
    [Parameter(Mandatory = $true)]
    [string]$TargetDatabaseUrl,
    [Parameter(Mandatory = $true)]
    [string]$ConfirmTargetDatabase
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'postgres_connection.ps1')

$backupPath = [System.IO.Path]::GetFullPath($BackupFile)
if (-not (Test-Path -LiteralPath $backupPath -PathType Leaf)) {
    throw "Backup file not found: $backupPath"
}
$databaseName = Set-PostgresConnectionFromUrl -DatabaseUrl $TargetDatabaseUrl
if ($databaseName -cne $ConfirmTargetDatabase) {
    throw "Target database '$databaseName' does not match -ConfirmTargetDatabase."
}

$pgRestore = Get-Command pg_restore -ErrorAction Stop
$psql = Get-Command psql -ErrorAction Stop
& $pgRestore.Source --list $backupPath | Out-Null
if ($LASTEXITCODE -ne 0) {
    throw 'Backup archive is invalid or unreadable.'
}

$emptyDatabaseQuery = @'
SELECT
    (SELECT count(*) FROM pg_class c
     JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname !~ '^pg_' AND n.nspname <> 'information_schema'
       AND c.relkind IN ('r', 'p', 'v', 'm', 'S', 'f')) +
    (SELECT count(*) FROM pg_namespace
     WHERE nspname !~ '^pg_' AND nspname NOT IN ('information_schema', 'public'));
'@
$objectCount = & $psql.Source --no-psqlrc --tuples-only --no-align --dbname $env:PGDATABASE --command $emptyDatabaseQuery
if ($LASTEXITCODE -ne 0) {
    throw 'Could not verify that the restore target is empty.'
}
$objectCount = [int]("$objectCount".Trim())
if ($objectCount -ne 0) {
    throw "Restore target '$databaseName' is not empty; restore into a new empty database."
}

& $pgRestore.Source --single-transaction --exit-on-error --no-owner --no-acl --dbname $env:PGDATABASE $backupPath
if ($LASTEXITCODE -ne 0) {
    throw "pg_restore failed with exit code $LASTEXITCODE."
}

Write-Output "Restore completed into '$databaseName'."
