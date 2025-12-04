# ============================================================================
# IZING - VERIFICAR INSTALAÇÃO
# ============================================================================

$ErrorActionPreference = "Continue"

function Write-ColorOutput {
    param([string]$Message, [string]$Color = "White")
    $colors = @{"Success"="Green";"Error"="Red";"Warning"="Yellow";"Info"="Cyan";"Header"="Magenta"}
    $finalColor = if ($colors.ContainsKey($Color)) { $colors[$Color] } else { $Color }
    Write-Host $Message -ForegroundColor $finalColor
}

function Test-Endpoint {
    param([string]$Url, [string]$Name)
    
    try {
        $response = Invoke-WebRequest -Uri $Url -TimeoutSec 5 -UseBasicParsing
        if ($response.StatusCode -eq 200) {
            Write-ColorOutput "  ✅ $Name - OK" -Color "Success"
            return $true
        } else {
            Write-ColorOutput "  ❌ $Name - Status: $($response.StatusCode)" -Color "Error"
            return $false
        }
    } catch {
        Write-ColorOutput "  ❌ $Name - Não acessível" -Color "Error"
        return $false
    }
}

Write-ColorOutput "`n╔════════════════════════════════════════════════════════╗" -Color "Header"
Write-ColorOutput "║         VERIFICAÇÃO DA INSTALAÇÃO                      ║" -Color "Header"
Write-ColorOutput "╚════════════════════════════════════════════════════════╝`n" -Color "Header"

$results = @{
    "PostgreSQL" = $false
    "Redis" = $false
    "Backend" = $false
    "Frontend" = $false
}

# 1. Verificar PostgreSQL
Write-ColorOutput "🗄️  Verificando PostgreSQL..." -Color "Info"
try {
    $pgTest = Test-NetConnection -ComputerName localhost -Port 5432 -WarningAction SilentlyContinue -InformationLevel Quiet
    if ($pgTest) {
        Write-ColorOutput "  ✅ PostgreSQL - Porta 5432 aberta" -Color "Success"
        $results["PostgreSQL"] = $true
    } else {
        Write-ColorOutput "  ❌ PostgreSQL - Porta 5432 não acessível" -Color "Error"
    }
} catch {
    Write-ColorOutput "  ❌ PostgreSQL - Erro ao verificar" -Color "Error"
}

# 2. Verificar Redis
Write-ColorOutput "`n📦 Verificando Redis..." -Color "Info"
try {
    $redisTest = Test-NetConnection -ComputerName localhost -Port 6379 -WarningAction SilentlyContinue -InformationLevel Quiet
    if ($redisTest) {
        Write-ColorOutput "  ✅ Redis - Porta 6379 aberta" -Color "Success"
        $results["Redis"] = $true
    } else {
        Write-ColorOutput "  ❌ Redis - Porta 6379 não acessível" -Color "Error"
    }
} catch {
    Write-ColorOutput "  ❌ Redis - Erro ao verificar" -Color "Error"
}

# 3. Verificar Backend
Write-ColorOutput "`n🔌 Verificando Backend..." -Color "Info"
Start-Sleep -Seconds 2
$results["Backend"] = Test-Endpoint -Url "http://localhost:3000" -Name "Backend API"

# 4. Verificar Frontend
Write-ColorOutput "`n🌐 Verificando Frontend..." -Color "Info"
$results["Frontend"] = Test-Endpoint -Url "http://localhost:3003" -Name "Frontend"

# 5. Verificar arquivos
Write-ColorOutput "`n📁 Verificando arquivos..." -Color "Info"

$DEPLOY_DIR = "H:\izing_rafa\deploy"
$files = @(
    "$DEPLOY_DIR\backend\.env",
    "$DEPLOY_DIR\backend\node_modules",
    "$DEPLOY_DIR\frontend\.env",
    "$DEPLOY_DIR\frontend\dist"
)

foreach ($file in $files) {
    if (Test-Path $file) {
        $name = Split-Path $file -Leaf
        Write-ColorOutput "  ✅ $name existe" -Color "Success"
    } else {
        $name = Split-Path $file -Leaf
        Write-ColorOutput "  ❌ $name não encontrado" -Color "Error"
    }
}

# 6. Verificar PM2 (se instalado)
if (Get-Command pm2 -ErrorAction SilentlyContinue) {
    Write-ColorOutput "`n📊 Status PM2:" -Color "Info"
    pm2 status
}

# Relatório Final
Write-ColorOutput "`n╔════════════════════════════════════════════════════════╗" -Color "Header"
Write-ColorOutput "║              RELATÓRIO FINAL                           ║" -Color "Header"
Write-ColorOutput "╚════════════════════════════════════════════════════════╝`n" -Color "Header"

$allOk = $true
foreach ($key in $results.Keys) {
    $status = if ($results[$key]) { "✅ OK" } else { "❌ FALHOU"; $allOk = $false }
    Write-Host "  $key`: " -NoNewline
    if ($results[$key]) {
        Write-ColorOutput $status -Color "Success"
    } else {
        Write-ColorOutput $status -Color "Error"
    }
}

Write-Host ""

if ($allOk) {
    Write-ColorOutput "╔════════════════════════════════════════════════════════╗" -Color "Success"
    Write-ColorOutput "║          ✅ INSTALAÇÃO VERIFICADA COM SUCESSO!        ║" -Color "Success"
    Write-ColorOutput "╚════════════════════════════════════════════════════════╝" -Color "Success"
    Write-Host ""
    Write-ColorOutput "🌐 Acesse o sistema:" -Color "Info"
    Write-ColorOutput "   Frontend: http://localhost:3003" -Color "Info"
    Write-ColorOutput "   Backend API: http://localhost:3000" -Color "Info"
    Write-Host ""
    Write-ColorOutput "👤 Login padrão (se executou seeds):" -Color "Info"
    Write-ColorOutput "   Email: admin@izing.io" -Color "Info"
    Write-ColorOutput "   Senha: admin123" -Color "Info"
    Write-Host ""
} else {
    Write-ColorOutput "╔════════════════════════════════════════════════════════╗" -Color "Error"
    Write-ColorOutput "║        ⚠️  ALGUNS SERVIÇOS NÃO ESTÃO RODANDO         ║" -Color "Error"
    Write-ColorOutput "╚════════════════════════════════════════════════════════╝" -Color "Error"
    Write-Host ""
    Write-ColorOutput "💡 Sugestões:" -Color "Info"
    Write-Host "  1. Verifique os logs em: $DEPLOY_DIR\logs"
    Write-Host "  2. Execute: pm2 logs (se usando PM2)"
    Write-Host "  3. Tente reiniciar os serviços: .\start-services.ps1"
    Write-Host ""
}

exit 0
