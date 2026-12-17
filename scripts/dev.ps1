$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

function New-RandomBase64Key {
  $bytes = [byte[]]::new(32)
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try {
    $rng.GetBytes($bytes)
  } finally {
    $rng.Dispose()
  }
  return [Convert]::ToBase64String($bytes)
}

function Get-PnpmRunner {
  $pnpmCmd = Get-Command pnpm -ErrorAction SilentlyContinue
  if ($pnpmCmd) {
    return @{ File = $pnpmCmd.Source; PrefixArgs = @() }
  }
  $npxCmd = Get-Command npx.cmd -ErrorAction SilentlyContinue
  if ($npxCmd) {
    return @{ File = $npxCmd.Source; PrefixArgs = @('--yes', 'pnpm@10.28.2') }
  }
  throw 'Neither pnpm nor npx.cmd was found in PATH.'
}

function Invoke-Pnpm {
  param([Parameter(ValueFromRemainingArguments = $true)][string[]]$ArgsList)
  $runner = Get-PnpmRunner
  $allArgs = @($runner.PrefixArgs + $ArgsList)
  & $runner.File @allArgs
  if ($LASTEXITCODE -ne 0) {
    throw "pnpm command failed: $($ArgsList -join ' ')"
  }
}

$envFile = Join-Path $repoRoot '.env'
if (-not (Test-Path $envFile)) {
  Write-Host 'Creating local .env with generated identity keys...'
  $deliveryKey = New-RandomBase64Key
  $rateLimitKey = New-RandomBase64Key
  @(
    'DATABASE_URL=postgresql://knowback:knowback@localhost:5432/knowback'
    'PORT=3001'
    'IDENTITY_ENABLED=true'
    'WEB_ORIGIN=http://localhost:3000'
    'NEXT_PUBLIC_IDENTITY_ENABLED=true'
    'SMTP_URL=smtp://127.0.0.1:1025'
    'EMAIL_FROM=knowback@example.test'
    "IDENTITY_DELIVERY_KEY_BASE64=$deliveryKey"
    "IDENTITY_RATE_LIMIT_KEY_BASE64=$rateLimitKey"
  ) | Set-Content -Path $envFile -Encoding UTF8
}

Get-Content $envFile | ForEach-Object {
  $line = $_.Trim()
  if ($line -and -not $line.StartsWith('#')) {
    $idx = $line.IndexOf('=')
    if ($idx -gt 0) {
      $key = $line.Substring(0, $idx).Trim()
      $val = $line.Substring($idx + 1).Trim()
      [Environment]::SetEnvironmentVariable($key, $val, 'Process')
    }
  }
}

Write-Host 'Checking Docker daemon...'
docker info *> $null
if ($LASTEXITCODE -ne 0) {
  Write-Host 'Starting Docker Desktop...'
  docker desktop start | Out-Null
  $ready = $false
  for ($i = 0; $i -lt 30; $i++) {
    docker info *> $null
    if ($LASTEXITCODE -eq 0) { $ready = $true; break }
    Start-Sleep -Seconds 2
  }
  if (-not $ready) {
    throw 'Docker daemon did not become ready. Please open Docker Desktop and try again.'
  }
}

Write-Host 'Starting PostgreSQL and Mailpit...'
docker compose -f infrastructure/docker/compose.yml up -d postgres mailpit
if ($LASTEXITCODE -ne 0) { throw 'Failed to start Docker Compose services.' }

$pgReady = $false
for ($i = 0; $i -lt 20; $i++) {
  docker compose -f infrastructure/docker/compose.yml exec -T postgres pg_isready -U knowback *> $null
  if ($LASTEXITCODE -eq 0) { $pgReady = $true; break }
  Start-Sleep -Seconds 2
}
if (-not $pgReady) { throw 'PostgreSQL did not become ready in time.' }

if (-not (Test-Path (Join-Path $repoRoot 'node_modules'))) {
  Write-Host 'Installing dependencies...'
  Invoke-Pnpm install --frozen-lockfile
}

Write-Host 'Building API and running migrations...'
Invoke-Pnpm --filter @knowback/api build
Invoke-Pnpm --filter @knowback/api migration:up

$runner = Get-PnpmRunner
$webArgs = $runner.PrefixArgs + @('--filter', '@knowback/web', 'dev')

$procs = @()
try {
  Write-Host 'Starting API, email delivery worker, and Web...'
  $procs += Start-Process -FilePath 'node' -ArgumentList 'apps/api/dist/main.js' -WorkingDirectory $repoRoot -NoNewWindow -PassThru
  $procs += Start-Process -FilePath 'node' -ArgumentList 'apps/api/dist/identity-delivery-worker.js' -WorkingDirectory $repoRoot -NoNewWindow -PassThru
  [Environment]::SetEnvironmentVariable('PORT', '3000', 'Process')
  $procs += Start-Process -FilePath $runner.File -ArgumentList $webArgs -WorkingDirectory $repoRoot -NoNewWindow -PassThru

  Write-Host ''
  Write-Host 'KnowBack is running:'
  Write-Host '  Web:     http://localhost:3000'
  Write-Host '  API:     http://127.0.0.1:3001'
  Write-Host '  Swagger: http://127.0.0.1:3001/docs'
  Write-Host '  Mailpit: http://localhost:8025'
  Write-Host 'Press Ctrl+C to stop all services.'

  while ($true) {
    foreach ($p in $procs) {
      if ($p.HasExited) {
        throw "Process (PID $($p.Id)) exited unexpectedly with code $($p.ExitCode)."
      }
    }
    Start-Sleep -Seconds 2
  }
} finally {
  foreach ($p in $procs) {
    if ($p -and -not $p.HasExited) {
      Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
    }
  }
}
