# ============================================================================
# IZING - SETUP DO BANCO DE DADOS
# ============================================================================
# Descrição: Configura PostgreSQL e Redis para o sistema Izing
# ============================================================================

param(
    [string]$PostgresPassword = "postgres",
    [string]$DatabaseName = "izing_deploy",
    [switch]$UseDocker = $false
)

$ErrorActionPreference = "Stop"

# Cores
function Write-ColorOutput {
    param([string]$Message, [string]$Color = "White")
    $colors = @{"Success"="Green";"Error"="Red";"Warning"="Yellow";"Info"="Cyan"}
    $finalColor = if ($colors.ContainsKey($Color)) { $colors[$Color] } else { $Color }
    Write-Host $Message -ForegroundColor $finalColor
}

Write-ColorOutput "`n╔════════════════════════════════════════════════════════╗" -Color "Info"
Write-ColorOutput "║        CONFIGURAÇÃO DO BANCO DE DADOS                  ║" -Color "Info"
Write-ColorOutput "╚════════════════════════════════════════════════════════╝`n" -Color "Info"

# Verificar se deve usar Docker
if ($UseDocker -or -not (Get-Command psql -ErrorAction SilentlyContinue)) {
    Write-ColorOutput "Usando Docker para PostgreSQL e Redis..." -Color "Info"
    
    # Verificar se Docker está instalado
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
        Write-ColorOutput "❌ Docker não encontrado. Instale o Docker Desktop." -Color "Error"
        exit 1
    }
    
    # Verificar se Docker está rodando
    try {
        docker ps | Out-Null
    } catch {
        Write-ColorOutput "❌ Docker não está rodando. Inicie o Docker Desktop." -Color "Error"
        exit 1
    }
    
    $DEPLOY_DIR = "H:\izing_rafa\deploy"
    $BACKEND_DIR = "$DEPLOY_DIR\backend"
    
    # Iniciar containers via docker-compose
    Write-ColorOutput "Iniciando containers PostgreSQL e Redis..." -Color "Info"
    
    Push-Location $BACKEND_DIR
    
    try {
        # Criar arquivo docker-compose se não existir
        if (-not (Test-Path "docker-compose.yml")) {
            Write-ColorOutput "Criando docker-compose.yml..." -Color "Info"
            
            $dockerCompose = @"
version: "3"

services:
  redis:
    container_name: "izing-redis"
    image: "redis:alpine"
    restart: always
    command: redis-server --appendonly yes --replica-read-only no
    ports:
      - "6379:6379"
    volumes:
      - "$DEPLOY_DIR\data\redis:/data"

  postgres:
    image: "bitnami/postgresql:14"
    restart: always
    container_name: "izing-postgres"
    environment:
      - POSTGRESQL_USERNAME=postgres
      - POSTGRESQL_PASSWORD=$PostgresPassword
      - POSTGRESQL_DATABASE=$DatabaseName
      - ALLOW_EMPTY_PASSWORD=no
    volumes:
      - "$DEPLOY_DIR\data\postgres:/bitnami/postgresql/data"
    ports:
      - "5432:5432"
"@
            
            $dockerCompose | Out-File -FilePath "docker-compose.yml" -Encoding UTF8
        }
        
        # Iniciar containers
        docker-compose up -d postgres redis
        
        if ($LASTEXITCODE -eq 0) {
            Write-ColorOutput "✅ Containers iniciados com sucesso" -Color "Success"
            
            # Aguardar PostgreSQL ficar pronto
            Write-ColorOutput "Aguardando PostgreSQL ficar pronto..." -Color "Info"
            Start-Sleep -Seconds 10
            
            # Verificar se containers estão rodando
            $postgresRunning = docker ps --filter "name=izing-postgres" --filter "status=running" -q
            $redisRunning = docker ps --filter "name=izing-redis" --filter "status=running" -q
            
            if ($postgresRunning -and $redisRunning) {
                Write-ColorOutput "✅ PostgreSQL e Redis rodando" -Color "Success"
            } else {
                Write-ColorOutput "❌ Erro ao iniciar containers" -Color "Error"
                docker-compose logs
                exit 1
            }
        } else {
            Write-ColorOutput "❌ Erro ao iniciar containers" -Color "Error"
            exit 1
        }
    } finally {
        Pop-Location
    }
    
} else {
    Write-ColorOutput "Usando PostgreSQL e Redis instalados localmente..." -Color "Info"
    
    # Verificar se PostgreSQL está rodando
    $pgService = Get-Service -Name "postgresql*" -ErrorAction SilentlyContinue
    if ($pgService -and $pgService.Status -ne "Running") {
        Write-ColorOutput "Iniciando serviço PostgreSQL..." -Color "Info"
        Start-Service $pgService.Name
    }
    
    # Verificar se Redis está rodando
    $redisService = Get-Service -Name "Redis" -ErrorAction SilentlyContinue
    if ($redisService -and $redisService.Status -ne "Running") {
        Write-ColorOutput "Iniciando serviço Redis..." -Color "Info"
        Start-Service $redisService.Name
    }
    
    # Criar banco de dados
    Write-ColorOutput "Criando banco de dados '$DatabaseName'..." -Color "Info"
    
    $env:PGPASSWORD = $PostgresPassword
    
    # Verificar se banco já existe
    $dbExists = psql -U postgres -h localhost -lqt | Select-String -Pattern $DatabaseName
    
    if (-not $dbExists) {
        $createDb = "CREATE DATABASE $DatabaseName;"
        $result = $createDb | psql -U postgres -h localhost 2>&1
        
        if ($LASTEXITCODE -eq 0) {
            Write-ColorOutput "✅ Banco de dados criado com sucesso" -Color "Success"
        } else {
            Write-ColorOutput "❌ Erro ao criar banco de dados: $result" -Color "Error"
            exit 1
        }
    } else {
        Write-ColorOutput "ℹ️  Banco de dados já existe" -Color "Info"
    }
    
    # Testar conexão
    $testQuery = "SELECT version();"
    $result = $testQuery | psql -U postgres -h localhost -d $DatabaseName 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-ColorOutput "✅ Conexão com PostgreSQL OK" -Color "Success"
    } else {
        Write-ColorOutput "❌ Erro ao conectar ao PostgreSQL: $result" -Color "Error"
        exit 1
    }
    
    # Testar Redis
    try {
        $redisTest = redis-cli ping 2>&1
        if ($redisTest -eq "PONG") {
            Write-ColorOutput "✅ Conexão com Redis OK" -Color "Success"
        } else {
            Write-ColorOutput "⚠️  Redis pode não estar respondendo corretamente" -Color "Warning"
        }
    } catch {
        Write-ColorOutput "⚠️  Não foi possível testar Redis" -Color "Warning"
    }
}

Write-ColorOutput "`n✅ Configuração do banco de dados concluída!`n" -Color "Success"
exit 0
