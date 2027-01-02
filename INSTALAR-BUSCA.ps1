$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$utf8 = New-Object System.Text.UTF8Encoding($false)
$files = @('.github/workflows/deploy-hostgator.yml','.github/workflows/publicar-site.yml')
$changes = @{}
foreach ($file in $files) {
    if (!(Test-Path -LiteralPath $file)) { throw "Arquivo ausente: $file. Extraia o ZIP na raiz do repositorio." }
    $path = (Resolve-Path -LiteralPath $file).Path
    $content = [IO.File]::ReadAllText($path)
    if ($content.Contains('python scripts/build-ws-search.py')) { continue }
    $pattern = '(?m)^([ \t]*)- (?:name:[^\r\n]*\r?\n[ \t]+)?run: python scripts/(?:seo-pos-build|build-open-graph)\.py[ \t]*\r?$'
    $matches = [regex]::Matches($content, $pattern)
    if ($matches.Count -eq 0) { throw "Etapa de build nao encontrada em $file. Nenhum workflow foi alterado." }
    $m = $matches[$matches.Count-1]
    $eol = if ($content.Contains("`r`n")) { "`r`n" } else { "`n" }
    $insert = $eol + $m.Groups[1].Value + '- name: Gerar busca global WS' + $eol + $m.Groups[1].Value + '  run: python scripts/build-ws-search.py'
    $end = $m.Index + $m.Length
    if ($m.Value.EndsWith("`r")) { $end-- }
    $changes[$path] = $content.Insert($end, $insert)
}
foreach ($path in $changes.Keys) { [IO.File]::WriteAllText($path,$changes[$path],$utf8) }
Write-Host 'WS Busca v1.0.0 integrada. Abra GitHub Desktop, revise, commit e push.' -ForegroundColor Green
