# ============================================================================
# IZING - INICIAR SERVIÇOS
# ============================================================================

$ErrorActionPreference = "Stop"

function Write-ColorOutput {
    param([string]$Message, [string]$Color = "White")
    $colors = @{"Success"="Green";"Error"="Red";"Warning"="Yellow";"Info"="Cyan"}
    $finalColor = if ($colors.ContainsKey($Color)) { $colors[$Color] } else { $Color }
    Write-Host $Message -ForegroundColor $finalColor
}

Write-ColorOutput "`n╔════════════════════════════════════════════════════════╗" -Color "Info"
Write-ColorOutput "║            INICIANDO SERVIÇOS                          ║" -Color "Info"
Write-ColorOutput "╚════════════════════════════════════════════════════════╝`n" -Color "Info"

$DEPLOY_DIR = "H:\izing_rafa\deploy"
$BACKEND_DIR = "$DEPLOY_DIR\backend"
$FRONTEND_DIR = "$DEPLOY_DIR\frontend"

# Verificar se PM2 está instalado
$pm2Installed = Get-Command pm2 -ErrorAction SilentlyContinue

if (-not $pm2Installed) {
    Write-ColorOutput "PM2 não encontrado. Deseja instalar? (S/N)" -Color "Warning"
    $response = Read-Host
    
    if ($response -eq "S" -or $response -eq "s") {
        Write-ColorOutput "Instalando PM2 globalmente..." -Color "Info"
        npm install -g pm2
        
        if ($LASTEXITCODE -eq 0) {
            Write-ColorOutput "✅ PM2 instalado" -Color "Success"
        } else {
            Write-ColorOutput "❌ Erro ao instalar PM2" -Color "Error"
            Write-ColorOutput "Iniciando serviços manualmente..." -Color "Info"
        }
    }
}

# Iniciar Backend
Write-ColorOutput "`n🚀 Iniciando backend..." -Color "Info"

Push-Location $BACKEND_DIR

try {
    if (Get-Command pm2 -ErrorAction SilentlyContinue) {
        # Usar PM2
        pm2 delete izing-backend -s 2>$null
        pm2 start npm --name "izing-backend" -- start
        
        if ($LASTEXITCODE -eq 0) {
            Write-ColorOutput "✅ Backend iniciado com PM2" -Color "Success"
            pm2 save
        } else {
            Write-ColorOutput "❌ Erro ao iniciar backend com PM2" -Color "Error"
        }
    } else {
        # Iniciar manualmente em background
        Write-ColorOutput "Iniciando backend em modo desenvolvimento..." -Color "Info"
        Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$BACKEND_DIR'; npm start" -WindowStyle Normal
        Write-ColorOutput "✅ Backend iniciado em nova janela" -Color "Success"
    }
} finally {
    Pop-Location
}

Start-Sleep -Seconds 3

# Iniciar Frontend (servir dist)
Write-ColorOutput "`n🚀 Iniciando frontend..." -Color "Info"

Push-Location $FRONTEND_DIR

try {
    # Verificar se http-server está instalado
    $httpServerInstalled = Get-Command http-server -ErrorAction SilentlyContinue
    
    if (-not $httpServerInstalled) {
        Write-ColorOutput "Instalando http-server..." -Color "Info"
        npm install -g http-server
    }
    
    if (Test-Path "dist") {
        if (Get-Command pm2 -ErrorAction SilentlyContinue) {
            # Usar PM2
            pm2 delete izing-frontend -s 2>$null
            pm2 start http-server --name "izing-frontend" -- dist -p 3003 -c-1
            
            if ($LASTEXITCODE -eq 0) {
                Write-ColorOutput "✅ Frontend iniciado com PM2" -Color "Success"
                pm2 save
            } else {
                Write-ColorOutput "❌ Erro ao iniciar frontend com PM2" -Color "Error"
            }
        } else {
            # Iniciar manualmente
            Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$FRONTEND_DIR\dist'; http-server -p 3003 -c-1" -WindowStyle Normal
            Write-ColorOutput "✅ Frontend iniciado em nova janela" -Color "Success"
        }
    } else {
        Write-ColorOutput "❌ Pasta dist não encontrada. Execute setup-frontend.ps1 primeiro" -Color "Error"
    }
} finally {
    Pop-Location
}

# Mostrar status
Write-ColorOutput "`n📊 Status dos serviços:" -Color "Info"

if (Get-Command pm2 -ErrorAction SilentlyContinue) {
    pm2 status
    
    Write-ColorOutput "`n💡 Comandos úteis do PM2:" -Color "Info"
    Write-Host "  pm2 status          - Ver status dos serviços"
    Write-Host "  pm2 logs            - Ver logs em tempo real"
    Write-Host "  pm2 restart all     - Reiniciar todos os serviços"
    Write-Host "  pm2 stop all        - Parar todos os serviços"
    Write-Host "  pm2 delete all      - Remover todos os serviços"
} else {
    Write-ColorOutput "Serviços iniciados em janelas separadas" -Color "Info"
}

Write-ColorOutput "`n✅ Serviços iniciados!`n" -Color "Success"
Write-ColorOutput "🌐 Frontend: http://localhost:3003" -Color "Info"
Write-ColorOutput "🔌 Backend API: http://localhost:3000" -Color "Info"
Write-Host ""

exit 0
