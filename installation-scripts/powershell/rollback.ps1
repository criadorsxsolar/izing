# ============================================================================
# IZING - ROLLBACK DA INSTALAÇÃO
# ============================================================================
# Descrição: Remove a instalação e limpa recursos
# ============================================================================

$ErrorActionPreference = "Stop"

function Write-ColorOutput {
    param([string]$Message, [string]$Color = "White")
    $colors = @{"Success"="Green";"Error"="Red";"Warning"="Yellow";"Info"="Cyan";"Header"="Magenta"}
    $finalColor = if ($colors.ContainsKey($Color)) { $colors[$Color] } else { $Color }
    Write-Host $Message -ForegroundColor $finalColor
}

Write-ColorOutput "`n╔════════════════════════════════════════════════════════╗" -Color "Warning"
Write-ColorOutput "║              ROLLBACK DA INSTALAÇÃO                    ║" -Color "Warning"
Write-ColorOutput "╚════════════════════════════════════════════════════════╝`n" -Color "Warning"

$DEPLOY_DIR = "H:\izing_rafa\deploy"

Write-ColorOutput "⚠️  ATENÇÃO: Este script irá:" -Color "Warning"
Write-Host "  1. Parar todos os serviços"
Write-Host "  2. Remover containers Docker (se existirem)"
Write-Host "  3. Deletar o diretório: $DEPLOY_DIR"
Write-Host "  4. Remover processos PM2"
Write-Host ""
Write-ColorOutput "❌ ESTA AÇÃO NÃO PODE SER DESFEITA!" -Color "Error"
Write-Host ""
Write-ColorOutput "Deseja continuar? Digite 'SIM' para confirmar: " -Color "Warning" -NoNewline
$confirmation = Read-Host

if ($confirmation -ne "SIM") {
    Write-ColorOutput "`n✅ Rollback cancelado. Nenhuma alteração foi feita." -Color "Success"
    exit 0
}

Write-ColorOutput "`n🔄 Iniciando rollback..." -Color "Info"

# 1. Parar serviços PM2
Write-ColorOutput "`n📊 Parando serviços PM2..." -Color "Info"
if (Get-Command pm2 -ErrorAction SilentlyContinue) {
    try {
        pm2 stop all 2>$null
        pm2 delete all 2>$null
        Write-ColorOutput "✅ Serviços PM2 removidos" -Color "Success"
    } catch {
        Write-ColorOutput "⚠️  Erro ao remover serviços PM2 (não crítico)" -Color "Warning"
    }
} else {
    Write-ColorOutput "ℹ️  PM2 não instalado" -Color "Info"
}

# 2. Parar containers Docker
Write-ColorOutput "`n🐳 Parando containers Docker..." -Color "Info"
if (Get-Command docker -ErrorAction SilentlyContinue) {
    try {
        docker stop izing-postgres izing-redis 2>$null
        docker rm izing-postgres izing-redis 2>$null
        Write-ColorOutput "✅ Containers Docker removidos" -Color "Success"
    } catch {
        Write-ColorOutput "ℹ️  Nenhum container Docker encontrado" -Color "Info"
    }
} else {
    Write-ColorOutput "ℹ️  Docker não instalado" -Color "Info"
}

# 3. Fazer backup antes de deletar (opcional)
Write-ColorOutput "`n💾 Deseja fazer backup do banco de dados antes de deletar? (S/N): " -Color "Info" -NoNewline
$backup = Read-Host

if ($backup -eq "S" -or $backup -eq "s") {
    $backupDir = "H:\izing_rafa\backups"
    $backupFile = "$backupDir\backup_$(Get-Date -Format 'yyyyMMdd_HHmmss').sql"
    
    if (-not (Test-Path $backupDir)) {
        New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
    }
    
    Write-ColorOutput "Fazendo backup..." -Color "Info"
    
    try {
        $env:PGPASSWORD = "postgres"
        pg_dump -U postgres -h localhost -d izing_deploy > $backupFile 2>$null
        
        if (Test-Path $backupFile) {
            $size = (Get-Item $backupFile).Length / 1MB
            Write-ColorOutput "✅ Backup salvo: $backupFile (${size:N2} MB)" -Color "Success"
        } else {
            Write-ColorOutput "⚠️  Backup não foi criado" -Color "Warning"
        }
    } catch {
        Write-ColorOutput "⚠️  Erro ao fazer backup: $_" -Color "Warning"
    }
}

# 4. Deletar diretório de deploy
Write-ColorOutput "`n🗑️  Deletando diretório de deploy..." -Color "Info"

if (Test-Path $DEPLOY_DIR) {
    try {
        Remove-Item -Path $DEPLOY_DIR -Recurse -Force
        Write-ColorOutput "✅ Diretório deletado: $DEPLOY_DIR" -Color "Success"
    } catch {
        Write-ColorOutput "❌ Erro ao deletar diretório: $_" -Color "Error"
        Write-ColorOutput "Tente deletar manualmente: $DEPLOY_DIR" -Color "Warning"
    }
} else {
    Write-ColorOutput "ℹ️  Diretório não existe: $DEPLOY_DIR" -Color "Info"
}

# 5. Limpar banco de dados (opcional)
Write-ColorOutput "`n🗄️  Deseja deletar o banco de dados 'izing_deploy'? (S/N): " -Color "Warning" -NoNewline
$dropDb = Read-Host

if ($dropDb -eq "S" -or $dropDb -eq "s") {
    try {
        $env:PGPASSWORD = "postgres"
        $dropQuery = "DROP DATABASE IF EXISTS izing_deploy;"
        $dropQuery | psql -U postgres -h localhost 2>$null
        
        if ($LASTEXITCODE -eq 0) {
            Write-ColorOutput "✅ Banco de dados deletado" -Color "Success"
        } else {
            Write-ColorOutput "⚠️  Erro ao deletar banco de dados" -Color "Warning"
        }
    } catch {
        Write-ColorOutput "⚠️  Erro ao deletar banco: $_" -Color "Warning"
    }
}

# Relatório Final
Write-ColorOutput "`n╔════════════════════════════════════════════════════════╗" -Color "Success"
Write-ColorOutput "║           ROLLBACK CONCLUÍDO                           ║" -Color "Success"
Write-ColorOutput "╚════════════════════════════════════════════════════════╝`n" -Color "Success"

Write-ColorOutput "✅ Ações realizadas:" -Color "Info"
Write-Host "  • Serviços PM2 removidos"
Write-Host "  • Containers Docker parados"
Write-Host "  • Diretório de deploy deletado"
if ($dropDb -eq "S" -or $dropDb -eq "s") {
    Write-Host "  • Banco de dados deletado"
}
if ($backup -eq "S" -or $backup -eq "s") {
    Write-Host "  • Backup criado em: H:\izing_rafa\backups"
}

Write-Host ""
Write-ColorOutput "💡 Para reinstalar, execute: .\install.ps1" -Color "Info"
Write-Host ""

exit 0
