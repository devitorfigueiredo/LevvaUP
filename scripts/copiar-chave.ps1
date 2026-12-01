# Copia o valor de uma variável do .env.local para a área de transferência, sem mostrar na tela.
# Uso: powershell -File scripts\copiar-chave.ps1 NOME_DA_VARIAVEL
param([Parameter(Mandatory = $true)][string]$Nome)
$linha = Get-Content (Join-Path $PSScriptRoot "..\.env.local") | Where-Object { $_ -like "$Nome=*" } | Select-Object -First 1
if (-not $linha) { Write-Host "Variável $Nome não encontrada no .env.local."; exit 1 }
Set-Clipboard -Value $linha.Substring($Nome.Length + 1)
Write-Host "$Nome copiada. Cole no campo da Hostinger (Ctrl+V)."
