# Serveur HTTP local pour Chango (PowerShell 5.1)
# Lance sur http://localhost:8123

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add('http://localhost:8123/')
$listener.Prefixes.Add('http://127.0.0.1:8123/')
$listener.Start()

$root = $PSScriptRoot
Write-Host "Serveur Chango démarré sur http://localhost:8123/" -ForegroundColor Green
Write-Host "Racine : $root" -ForegroundColor Gray
Write-Host "Appuyez sur Ctrl+C pour arrêter." -ForegroundColor Gray

try {
    while ($true) {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response

        $url = $request.Url.AbsolutePath
        if ($url -eq '/') { $url = '/index.html' }

        $filePath = Join-Path $root $url
        # Sécurité : éviter les traversées de répertoire
        $resolved = (Resolve-Path $filePath -ErrorAction SilentlyContinue)
        if (-not $resolved -or -not (Test-Path $resolved -PathType Leaf)) {
            # Fallback vers index.html pour le SPA / PWA
            $filePath = Join-Path $root 'index.html'
        } else {
            $filePath = $resolved.Path
        }

        try {
            $bytes = [System.IO.File]::ReadAllBytes($filePath)

            $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
            switch ($ext) {
                '.html' { $response.ContentType = 'text/html; charset=utf-8' }
                '.css'  { $response.ContentType = 'text/css; charset=utf-8' }
                '.js'   { $response.ContentType = 'application/javascript; charset=utf-8' }
                '.json' { $response.ContentType = 'application/json; charset=utf-8' }
                '.webmanifest' { $response.ContentType = 'application/manifest+json; charset=utf-8' }
                '.woff2' { $response.ContentType = 'font/woff2' }
                '.png'   { $response.ContentType = 'image/png' }
                '.svg'   { $response.ContentType = 'image/svg+xml' }
                default  { $response.ContentType = 'application/octet-stream' }
            }

            # Cache-control : HTML/CSS/JS revalidés à chaque fois (jeu en dev),
            # médias binaires (polices, images) cachés longtemps.
            if ($ext -in @('.woff2', '.png', '.svg', '.jpg')) {
                $response.Headers.Add('Cache-Control', 'public, max-age=31536000, immutable')
            } else {
                $response.Headers.Add('Cache-Control', 'no-cache')
            }

            $response.ContentEncoding = [System.Text.UTF8Encoding]::UTF8
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
        } catch {
            $response.StatusCode = 404
            $response.StatusDescription = 'Not Found'
            $body = [System.Text.Encoding]::UTF8.GetBytes('<h1>404 — Chango introuvable</h1>')
            $response.OutputStream.Write($body, 0, $body.Length)
        } finally {
            $response.OutputStream.Close()
        }
    }
} catch {
    Write-Host "Serveur arrêté." -ForegroundColor Yellow
} finally {
    $listener.Stop()
    $listener.Close()
}
