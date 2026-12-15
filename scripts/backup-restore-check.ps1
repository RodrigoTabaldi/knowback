param(
  [Parameter(Mandatory = $true)][string]$SourceDatabaseUrl,
  [Parameter(Mandatory = $true)][string]$VerifyDatabaseUrl
)

$ErrorActionPreference = 'Stop'
$dumpFile = Join-Path $env:TEMP "knowback-verify-$(Get-Date -Format 'yyyyMMddHHmmss').dump"

try {
  Write-Host "Creating backup dump..."
  pg_dump --format=custom --no-owner --no-privileges --dbname="$SourceDatabaseUrl" --file="$dumpFile"
  if ($LASTEXITCODE -ne 0) { throw "pg_dump failed" }

  Write-Host "Restoring into verification database..."
  pg_restore --clean --if-exists --no-owner --no-privileges --dbname="$VerifyDatabaseUrl" "$dumpFile"
  if ($LASTEXITCODE -ne 0) { throw "pg_restore failed" }

  Write-Host "Verifying core tables..."
  $count = psql "$VerifyDatabaseUrl" -t -A -c "select count(*) from information_schema.tables where table_schema = 'public';"
  if ([int]$count -lt 1) { throw "No tables found after restore" }

  Write-Host "Backup/restore verification succeeded ($count public tables)."
} finally {
  if (Test-Path $dumpFile) { Remove-Item $dumpFile -Force }
}
