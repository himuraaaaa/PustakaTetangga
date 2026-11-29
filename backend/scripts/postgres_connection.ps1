function Get-PostgresDatabaseUrl {
    param(
        [string]$DatabaseUrl
    )

    if ($DatabaseUrl) {
        return $DatabaseUrl
    }
    if ($env:DATABASE_URL) {
        return $env:DATABASE_URL
    }

    $envFile = Join-Path $PSScriptRoot '..\.env'
    if (Test-Path -LiteralPath $envFile -PathType Leaf) {
        $line = Get-Content -LiteralPath $envFile |
            Where-Object { $_ -match '^\s*DATABASE_URL\s*=' } |
            Select-Object -First 1
        if ($line) {
            return ($line -replace '^\s*DATABASE_URL\s*=\s*', '').Trim().Trim('"').Trim("'")
        }
    }
    throw 'Set DATABASE_URL or pass -DatabaseUrl.'
}

function Set-PostgresConnectionFromUrl {
    param(
        [Parameter(Mandatory = $true)]
        [string]$DatabaseUrl
    )

    try {
        $uri = [System.Uri]::new($DatabaseUrl)
    }
    catch {
        throw 'Database URL must be a valid PostgreSQL URI.'
    }
    if ($uri.Scheme -notin @('postgres', 'postgresql') -or -not $uri.Host) {
        throw 'Database URL must use the postgres or postgresql scheme and include a host.'
    }

    $databaseName = [System.Uri]::UnescapeDataString($uri.AbsolutePath.TrimStart('/'))
    if (-not $databaseName) {
        throw 'Database URL must include a database name.'
    }

    foreach ($name in @('PGHOST', 'PGPORT', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'PGSSLMODE', 'PGCONNECT_TIMEOUT', 'PGAPPNAME')) {
        Remove-Item "Env:$name" -ErrorAction SilentlyContinue
    }
    $hostName = $uri.Host.TrimStart('[').TrimEnd(']')
    $env:PGHOST = $hostName
    $env:PGPORT = if ($uri.IsDefaultPort -or $uri.Port -lt 0) { '5432' } else { [string]$uri.Port }
    $env:PGDATABASE = $databaseName

    if ($uri.UserInfo) {
        $separator = $uri.UserInfo.IndexOf(':')
        if ($separator -lt 0) {
            $env:PGUSER = [System.Uri]::UnescapeDataString($uri.UserInfo)
        }
        else {
            $env:PGUSER = [System.Uri]::UnescapeDataString($uri.UserInfo.Substring(0, $separator))
            $env:PGPASSWORD = [System.Uri]::UnescapeDataString($uri.UserInfo.Substring($separator + 1))
        }
    }

    foreach ($part in $uri.Query.TrimStart('?').Split('&', [System.StringSplitOptions]::RemoveEmptyEntries)) {
        $pair = $part.Split('=', 2)
        $key = [System.Uri]::UnescapeDataString($pair[0])
        $value = ''
        if ($pair.Length -gt 1) {
            $value = [System.Uri]::UnescapeDataString($pair[1].Replace('+', ' '))
        }
        switch ($key) {
            'sslmode' { $env:PGSSLMODE = $value }
            'connect_timeout' { $env:PGCONNECT_TIMEOUT = $value }
            'application_name' { $env:PGAPPNAME = $value }
        }
    }

    return $databaseName
}
