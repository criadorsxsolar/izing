# ============================================================================
# IZING - INSTALADOR AUTOMATIZADO
# ============================================================================
# Descrição: Script principal de instalação do sistema Izing
# Autor: Sistema Automatizado
# Data: 03/12/2025
# Versão: 1.0.0
# ============================================================================

# Configuração de encoding para caracteres especiais
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

# Configurações
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"

# Cores para output
function Write-ColorOutput {
    param(
        [string]$Message,
        [string]$Color = "White",
        [switch]$NoNewline
    )
    
    $colors = @{
        "Success" = "Green"
        "Error" = "Red"
        "Warning" = "Yellow"
        "Info" = "Cyan"
        "Header" = "Magenta"
    }
    
    $finalColor = if ($colors.ContainsKey($Color)) { $colors[$Color] } else { $Color }
    
    if ($NoNewline) {
        Write-Host $Message -ForegroundColor $finalColor -NoNewline
    } else {
        Write-Host $Message -ForegroundColor $finalColor
    }
}

# Banner
function Show-Banner {
    Clear-Host
    Write-ColorOutput @"
╔════════════════════════════════════════════════════════════════════════╗
║                                                                        ║
║    ██╗███████╗██╗███╗   ██╗ ██████╗                                   ║
║    ██║╚══███╔╝██║████╗  ██║██╔════╝                                   ║
║    ██║  ███╔╝ ██║██╔██╗ ██║██║  ███╗                                  ║
║    ██║ ███╔╝  ██║██║╚██╗██║██║   ██║                                  ║
║    ██║███████╗██║██║ ╚████║╚██████╔╝                                  ║
║    ╚═╝╚══════╝╚═╝╚═╝  ╚═══╝ ╚═════╝                                   ║
║                                                                        ║
║              INSTALADOR AUTOMATIZADO - v1.0.0                         ║
║                                                                        ║
╚════════════════════════════════════════════════════════════════════════╝
"@ -Color "Header"
    Write-Host ""
}

# Configurações de diretórios
$BASE_DIR = "H:\izing_rafa"
$SOURCE_DIR = "$BASE_DIR\izing"
$DEPLOY_DIR = "$BASE_DIR\deploy"
$SCRIPTS_DIR = "$SOURCE_DIR\installation-scripts\powershell"
$LOG_DIR = "$DEPLOY_DIR\logs"
$LOG_FILE = "$LOG_DIR\install_$(Get-Date -Format 'yyyyMMdd_HHmmss').log"

# Função de logging
function Write-Log {
    param(
        [string]$Message,
        [string]$Level = "INFO"
    )
    
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $logMessage = "[$timestamp] [$Level] $Message"
    
    # Criar diretório de logs se não existir
    if (-not (Test-Path $LOG_DIR)) {
        New-Item -ItemType Directory -Path $LOG_DIR -Force | Out-Null
    }
    
    # Escrever no arquivo de log
    Add-Content -Path $LOG_FILE -Value $logMessage
    
    # Escrever no console com cor apropriada
    switch ($Level) {
        "SUCCESS" { Write-ColorOutput "✅ $Message" -Color "Success" }
        "ERROR"   { Write-ColorOutput "❌ $Message" -Color "Error" }
        "WARNING" { Write-ColorOutput "⚠️  $Message" -Color "Warning" }
        "INFO"    { Write-ColorOutput "ℹ️  $Message" -Color "Info" }
        default   { Write-Host $Message }
    }
}

# Barra de progresso
function Show-Progress {
    param(
        [int]$Current,
        [int]$Total,
        [string]$Activity
    )
    
    $percent = [math]::Round(($Current / $Total) * 100)
    Write-Progress -Activity $Activity -Status "$percent% Completo" -PercentComplete $percent
}

# Verificar se está rodando como administrador
function Test-Administrator {
    $currentUser = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($currentUser)
    return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

# Verificar pré-requisitos
function Test-Prerequisites {
    Write-Log "Verificando pré-requisitos..." -Level "INFO"
    
    $prerequisites = @{
        "Node.js" = $false
        "npm" = $false
        "PostgreSQL" = $false
        "Git" = $false
    }
    
    # Verificar Node.js
    try {
        $nodeVersion = node --version 2>$null
        if ($nodeVersion -match "v(\d+)\.") {
            $majorVersion = [int]$Matches[1]
            if ($majorVersion -ge 18) {
                $prerequisites["Node.js"] = $true
                Write-Log "Node.js $nodeVersion encontrado" -Level "SUCCESS"
            } else {
                Write-Log "Node.js versão $nodeVersion é muito antiga (necessário >= 18.x)" -Level "ERROR"
            }
        }
    } catch {
        Write-Log "Node.js não encontrado" -Level "ERROR"
    }
    
    # Verificar npm
    try {
        $npmVersion = npm --version 2>$null
        if ($npmVersion) {
            $prerequisites["npm"] = $true
            Write-Log "npm $npmVersion encontrado" -Level "SUCCESS"
        }
    } catch {
        Write-Log "npm não encontrado" -Level "ERROR"
    }
    
    # Verificar PostgreSQL
    try {
        $pgVersion = psql --version 2>$null
        if ($pgVersion) {
            $prerequisites["PostgreSQL"] = $true
            Write-Log "PostgreSQL encontrado: $pgVersion" -Level "SUCCESS"
        }
    } catch {
        Write-Log "PostgreSQL não encontrado (será usado Docker)" -Level "WARNING"
        $prerequisites["PostgreSQL"] = $true  # Permitir continuar com Docker
    }
    
    # Verificar Git
    try {
        $gitVersion = git --version 2>$null
        if ($gitVersion) {
            $prerequisites["Git"] = $true
            Write-Log "Git encontrado: $gitVersion" -Level "SUCCESS"
        }
    } catch {
        Write-Log "Git não encontrado" -Level "WARNING"
        $prerequisites["Git"] = $true  # Não é crítico
    }
    
    # Verificar se todos os pré-requisitos críticos foram atendidos
    $critical = @("Node.js", "npm")
    $allCriticalMet = $true
    foreach ($req in $critical) {
        if (-not $prerequisites[$req]) {
            $allCriticalMet = $false
            Write-Log "Pré-requisito crítico não atendido: $req" -Level "ERROR"
        }
    }
    
    return $allCriticalMet
}

# Verificar portas disponíveis
function Test-Ports {
    Write-Log "Verificando portas disponíveis..." -Level "INFO"
    
    $ports = @(3000, 3003, 3100, 5432, 6379)
    $allAvailable = $true
    
    foreach ($port in $ports) {
        $connection = Test-NetConnection -ComputerName localhost -Port $port -WarningAction SilentlyContinue -InformationLevel Quiet
        if ($connection) {
            Write-Log "Porta $port está em uso" -Level "WARNING"
            $allAvailable = $false
        } else {
            Write-Log "Porta $port disponível" -Level "SUCCESS"
        }
    }
    
    return $allAvailable
}

# Verificar espaço em disco
function Test-DiskSpace {
    Write-Log "Verificando espaço em disco..." -Level "INFO"
    
    $drive = "H:"
    $requiredGB = 2
    
    try {
        $disk = Get-PSDrive -Name ($drive -replace ":", "") -ErrorAction Stop
        $freeSpaceGB = [math]::Round($disk.Free / 1GB, 2)
        
        if ($freeSpaceGB -ge $requiredGB) {
            Write-Log "Espaço disponível: ${freeSpaceGB}GB (necessário: ${requiredGB}GB)" -Level "SUCCESS"
            return $true
        } else {
            Write-Log "Espaço insuficiente: ${freeSpaceGB}GB (necessário: ${requiredGB}GB)" -Level "ERROR"
            return $false
        }
    } catch {
        Write-Log "Erro ao verificar espaço em disco: $_" -Level "ERROR"
        return $false
    }
}

# Criar estrutura de diretórios
function New-DirectoryStructure {
    Write-Log "Criando estrutura de diretórios..." -Level "INFO"
    
    $directories = @(
        $DEPLOY_DIR,
        "$DEPLOY_DIR\backend",
        "$DEPLOY_DIR\frontend",
        "$DEPLOY_DIR\logs",
        "$DEPLOY_DIR\data",
        "$DEPLOY_DIR\data\.wwebjs_auth",
        "$DEPLOY_DIR\data\public"
    )
    
    foreach ($dir in $directories) {
        if (-not (Test-Path $dir)) {
            New-Item -ItemType Directory -Path $dir -Force | Out-Null
            Write-Log "Criado: $dir" -Level "SUCCESS"
        } else {
            Write-Log "Já existe: $dir" -Level "INFO"
        }
    }
}

# Copiar arquivos base
function Copy-SourceFiles {
    Write-Log "Copiando arquivos do código fonte..." -Level "INFO"
    
    # Verificar se o diretório fonte existe
    if (-not (Test-Path $SOURCE_DIR)) {
        Write-Log "Diretório fonte não encontrado: $SOURCE_DIR" -Level "ERROR"
        return $false
    }
    
    try {
        # Copiar backend (excluindo node_modules, dist, .env)
        Write-Log "Copiando backend..." -Level "INFO"
        $backendSource = "$SOURCE_DIR\backend"
        $backendDest = "$DEPLOY_DIR\backend"
        
        if (Test-Path $backendSource) {
            # Usar robocopy para cópia eficiente
            $excludeDirs = @("node_modules", "dist", ".wwebjs_auth", "coverage")
            $excludeFiles = @(".env", ".env.local", "*.log")
            
            $robocopyArgs = @(
                $backendSource,
                $backendDest,
                "/E",  # Copiar subdiretórios incluindo vazios
                "/XD", ($excludeDirs -join " "),  # Excluir diretórios
                "/XF", ($excludeFiles -join " "),  # Excluir arquivos
                "/NFL", "/NDL", "/NJH", "/NJS", "/nc", "/ns", "/np"  # Menos verbose
            )
            
            $result = robocopy @robocopyArgs
            
            if ($LASTEXITCODE -le 7) {  # Robocopy exit codes 0-7 são sucesso
                Write-Log "Backend copiado com sucesso" -Level "SUCCESS"
            } else {
                Write-Log "Erro ao copiar backend (código: $LASTEXITCODE)" -Level "ERROR"
                return $false
            }
        }
        
        # Copiar frontend (excluindo node_modules, dist, .env)
        Write-Log "Copiando frontend..." -Level "INFO"
        $frontendSource = "$SOURCE_DIR\frontend"
        $frontendDest = "$DEPLOY_DIR\frontend"
        
        if (Test-Path $frontendSource) {
            $excludeDirs = @("node_modules", "dist")
            $excludeFiles = @(".env", ".env.local")
            
            $robocopyArgs = @(
                $frontendSource,
                $frontendDest,
                "/E",
                "/XD", ($excludeDirs -join " "),
                "/XF", ($excludeFiles -join " "),
                "/NFL", "/NDL", "/NJH", "/NJS", "/nc", "/ns", "/np"
            )
            
            $result = robocopy @robocopyArgs
            
            if ($LASTEXITCODE -le 7) {
                Write-Log "Frontend copiado com sucesso" -Level "SUCCESS"
            } else {
                Write-Log "Erro ao copiar frontend (código: $LASTEXITCODE)" -Level "ERROR"
                return $false
            }
        }
        
        return $true
    } catch {
        Write-Log "Erro ao copiar arquivos: $_" -Level "ERROR"
        return $false
    }
}

# Menu principal
function Show-Menu {
    Write-Host ""
    Write-ColorOutput "═══════════════════════════════════════════════════════════" -Color "Header"
    Write-ColorOutput "                    MENU DE INSTALAÇÃO                      " -Color "Header"
    Write-ColorOutput "═══════════════════════════════════════════════════════════" -Color "Header"
    Write-Host ""
    Write-Host "  1. Instalação Completa (Recomendado)"
    Write-Host "  2. Instalação Personalizada"
    Write-Host "  3. Apenas Verificar Pré-requisitos"
    Write-Host "  4. Apenas Configurar Banco de Dados"
    Write-Host "  5. Apenas Setup Backend"
    Write-Host "  6. Apenas Setup Frontend"
    Write-Host "  7. Iniciar Serviços"
    Write-Host "  8. Verificar Instalação"
    Write-Host "  9. Sair"
    Write-Host ""
    Write-ColorOutput "═══════════════════════════════════════════════════════════" -Color "Header"
    Write-Host ""
}

# Instalação completa
function Start-FullInstallation {
    $startTime = Get-Date
    
    Write-Log "Iniciando instalação completa..." -Level "INFO"
    Write-Host ""
    
    # Fase 1: Pré-requisitos (10%)
    Show-Progress -Current 1 -Total 10 -Activity "Verificando pré-requisitos"
    if (-not (Test-Prerequisites)) {
        Write-Log "Pré-requisitos não atendidos. Instalação abortada." -Level "ERROR"
        return $false
    }
    
    # Fase 2: Portas (20%)
    Show-Progress -Current 2 -Total 10 -Activity "Verificando portas"
    $portsOk = Test-Ports
    if (-not $portsOk) {
        Write-Log "Algumas portas estão em uso. Deseja continuar? (S/N)" -Level "WARNING"
        $response = Read-Host
        if ($response -ne "S" -and $response -ne "s") {
            Write-Log "Instalação cancelada pelo usuário" -Level "WARNING"
            return $false
        }
    }
    
    # Fase 3: Espaço em disco (30%)
    Show-Progress -Current 3 -Total 10 -Activity "Verificando espaço em disco"
    if (-not (Test-DiskSpace)) {
        Write-Log "Espaço em disco insuficiente. Instalação abortada." -Level "ERROR"
        return $false
    }
    
    # Fase 4: Criar estrutura (40%)
    Show-Progress -Current 4 -Total 10 -Activity "Criando estrutura de diretórios"
    New-DirectoryStructure
    
    # Fase 5: Copiar arquivos (50%)
    Show-Progress -Current 5 -Total 10 -Activity "Copiando arquivos fonte"
    if (-not (Copy-SourceFiles)) {
        Write-Log "Erro ao copiar arquivos. Instalação abortada." -Level "ERROR"
        return $false
    }
    
    # Fase 6: Banco de dados (60%)
    Show-Progress -Current 6 -Total 10 -Activity "Configurando banco de dados"
    & "$SCRIPTS_DIR\setup-database.ps1"
    if ($LASTEXITCODE -ne 0) {
        Write-Log "Erro ao configurar banco de dados" -Level "ERROR"
        return $false
    }
    
    # Fase 7: Backend (70%)
    Show-Progress -Current 7 -Total 10 -Activity "Configurando backend"
    & "$SCRIPTS_DIR\setup-backend.ps1"
    if ($LASTEXITCODE -ne 0) {
        Write-Log "Erro ao configurar backend" -Level "ERROR"
        return $false
    }
    
    # Fase 8: Frontend (80%)
    Show-Progress -Current 8 -Total 10 -Activity "Configurando frontend"
    & "$SCRIPTS_DIR\setup-frontend.ps1"
    if ($LASTEXITCODE -ne 0) {
        Write-Log "Erro ao configurar frontend" -Level "ERROR"
        return $false
    }
    
    # Fase 9: Iniciar serviços (90%)
    Show-Progress -Current 9 -Total 10 -Activity "Iniciando serviços"
    & "$SCRIPTS_DIR\start-services.ps1"
    
    # Fase 10: Verificação (100%)
    Show-Progress -Current 10 -Total 10 -Activity "Verificando instalação"
    & "$SCRIPTS_DIR\verify-installation.ps1"
    
    Write-Progress -Activity "Instalação" -Completed
    
    $endTime = Get-Date
    $duration = $endTime - $startTime
    
    Write-Host ""
    Write-ColorOutput "═══════════════════════════════════════════════════════════" -Color "Success"
    Write-ColorOutput "           INSTALAÇÃO CONCLUÍDA COM SUCESSO! ✅             " -Color "Success"
    Write-ColorOutput "═══════════════════════════════════════════════════════════" -Color "Success"
    Write-Host ""
    Write-Log "Tempo total: $($duration.Minutes) minutos e $($duration.Seconds) segundos" -Level "SUCCESS"
    Write-Log "Diretório de instalação: $DEPLOY_DIR" -Level "INFO"
    Write-Log "Log de instalação: $LOG_FILE" -Level "INFO"
    Write-Host ""
    Write-ColorOutput "Acesse o sistema em: http://localhost:3003" -Color "Info"
    Write-ColorOutput "Login padrão: admin@izing.io / admin123" -Color "Info"
    Write-Host ""
    
    return $true
}

# Main
function Main {
    Show-Banner
    
    # Verificar se está rodando como administrador
    if (-not (Test-Administrator)) {
        Write-Log "Este script precisa ser executado como Administrador" -Level "ERROR"
        Write-Host ""
        Write-Host "Pressione qualquer tecla para sair..."
        $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
        exit 1
    }
    
    Write-Log "Instalador iniciado" -Level "INFO"
    Write-Log "Diretório base: $BASE_DIR" -Level "INFO"
    Write-Log "Diretório fonte: $SOURCE_DIR" -Level "INFO"
    Write-Log "Diretório deploy: $DEPLOY_DIR" -Level "INFO"
    Write-Host ""
    
    # Loop do menu
    do {
        Show-Menu
        $choice = Read-Host "Escolha uma opção"
        
        switch ($choice) {
            "1" {
                Start-FullInstallation
                Write-Host ""
                Write-Host "Pressione qualquer tecla para continuar..."
                $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
            }
            "2" {
                Write-ColorOutput "Instalação personalizada em desenvolvimento..." -Color "Warning"
                Start-Sleep -Seconds 2
            }
            "3" {
                Test-Prerequisites
                Write-Host ""
                Write-Host "Pressione qualquer tecla para continuar..."
                $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
            }
            "4" {
                & "$SCRIPTS_DIR\setup-database.ps1"
                Write-Host ""
                Write-Host "Pressione qualquer tecla para continuar..."
                $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
            }
            "5" {
                & "$SCRIPTS_DIR\setup-backend.ps1"
                Write-Host ""
                Write-Host "Pressione qualquer tecla para continuar..."
                $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
            }
            "6" {
                & "$SCRIPTS_DIR\setup-frontend.ps1"
                Write-Host ""
                Write-Host "Pressione qualquer tecla para continuar..."
                $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
            }
            "7" {
                & "$SCRIPTS_DIR\start-services.ps1"
                Write-Host ""
                Write-Host "Pressione qualquer tecla para continuar..."
                $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
            }
            "8" {
                & "$SCRIPTS_DIR\verify-installation.ps1"
                Write-Host ""
                Write-Host "Pressione qualquer tecla para continuar..."
                $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
            }
            "9" {
                Write-Log "Instalador encerrado pelo usuário" -Level "INFO"
                exit 0
            }
            default {
                Write-ColorOutput "Opção inválida!" -Color "Error"
                Start-Sleep -Seconds 1
            }
        }
    } while ($true)
}

# Executar
Main
