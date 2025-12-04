# ============================================================================
# IZING - SETUP DO FRONTEND
# ============================================================================

$ErrorActionPreference = "Stop"

function Write-ColorOutput {
    param([string]$Message, [string]$Color = "White")
    $colors = @{"Success"="Green";"Error"="Red";"Warning"="Yellow";"Info"="Cyan"}
    $finalColor = if ($colors.ContainsKey($Color)) { $colors[$Color] } else { $Color }
    Write-Host $Message -ForegroundColor $finalColor
}

Write-ColorOutput "`n╔════════════════════════════════════════════════════════╗" -Color "Info"
Write-ColorOutput "║           CONFIGURAÇÃO DO FRONTEND                     ║" -Color "Info"
Write-ColorOutput "╚════════════════════════════════════════════════════════╝`n" -Color "Info"

$DEPLOY_DIR = "H:\izing_rafa\deploy"
$FRONTEND_DIR = "$DEPLOY_DIR\frontend"

# Navegar para o diretório do frontend
Push-Location $FRONTEND_DIR

try {
    # 1. Instalar dependências
    Write-ColorOutput "📦 Instalando dependências do frontend..." -Color "Info"
    Write-ColorOutput "   (Isso pode levar alguns minutos...)" -Color "Info"
    
    npm install --legacy-peer-deps
    
    if ($LASTEXITCODE -ne 0) {
        Write-ColorOutput "❌ Erro ao instalar dependências" -Color "Error"
        exit 1
    }
    Write-ColorOutput "✅ Dependências instaladas" -Color "Success"
    
    # 2. Gerar arquivo .env
    Write-ColorOutput "`n⚙️  Gerando arquivo .env..." -Color "Info"
    
    $envContent = @"
# URL da API Backend
VUE_APP_BACKEND_URL=http://localhost:3000

# URL do Socket.IO
VUE_APP_SOCKET_URL=http://localhost:3000

# Facebook (opcional)
VUE_FACEBOOK_APP_ID=
"@
    
    $envContent | Out-File -FilePath ".env" -Encoding UTF8
    Write-ColorOutput "✅ Arquivo .env criado" -Color "Success"
    
    # 3. Build de produção
    Write-ColorOutput "`n🔨 Fazendo build de produção..." -Color "Info"
    Write-ColorOutput "   (Isso pode levar vários minutos...)" -Color "Info"
    
    npm run build
    
    if ($LASTEXITCODE -ne 0) {
        Write-ColorOutput "❌ Erro ao fazer build" -Color "Error"
        exit 1
    }
    Write-ColorOutput "✅ Build concluído" -Color "Success"
    
    # 4. Verificar se dist foi criado
    if (Test-Path "dist") {
        $distSize = (Get-ChildItem -Path "dist" -Recurse | Measure-Object -Property Length -Sum).Sum / 1MB
        Write-ColorOutput "✅ Pasta dist criada (${distSize:N2} MB)" -Color "Success"
    } else {
        Write-ColorOutput "⚠️  Pasta dist não foi criada" -Color "Warning"
    }
    
    Write-ColorOutput "`n✅ Configuração do frontend concluída!`n" -Color "Success"
    
} catch {
    Write-ColorOutput "❌ Erro durante setup do frontend: $_" -Color "Error"
    exit 1
} finally {
    Pop-Location
}

exit 0
