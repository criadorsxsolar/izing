# ============================================================================
# IZING - SETUP DO BACKEND
# ============================================================================

param(
    [string]$PostgresPassword = "postgres",
    [string]$DatabaseName = "izing_deploy"
)

$ErrorActionPreference = "Stop"

function Write-ColorOutput {
    param([string]$Message, [string]$Color = "White")
    $colors = @{"Success"="Green";"Error"="Red";"Warning"="Yellow";"Info"="Cyan"}
    $finalColor = if ($colors.ContainsKey($Color)) { $colors[$Color] } else { $Color }
    Write-Host $Message -ForegroundColor $finalColor
}

Write-ColorOutput "`n╔════════════════════════════════════════════════════════╗" -Color "Info"
Write-ColorOutput "║           CONFIGURAÇÃO DO BACKEND                      ║" -Color "Info"
Write-ColorOutput "╚════════════════════════════════════════════════════════╝`n" -Color "Info"

$DEPLOY_DIR = "H:\izing_rafa\deploy"
$BACKEND_DIR = "$DEPLOY_DIR\backend"

# Navegar para o diretório do backend
Push-Location $BACKEND_DIR

try {
    # 1. Instalar dependências
    Write-ColorOutput "📦 Instalando dependências do backend..." -Color "Info"
    npm install --legacy-peer-deps
    
    if ($LASTEXITCODE -ne 0) {
        Write-ColorOutput "❌ Erro ao instalar dependências" -Color "Error"
        exit 1
    }
    Write-ColorOutput "✅ Dependências instaladas" -Color "Success"
    
    # 2. Gerar arquivo .env
    Write-ColorOutput "`n⚙️  Gerando arquivo .env..." -Color "Info"
    
    # Gerar secrets aleatórios
    $jwtSecret = -join ((65..90) + (97..122) + (48..57) | Get-Random -Count 32 | ForEach-Object {[char]$_})
    $jwtRefreshSecret = -join ((65..90) + (97..122) + (48..57) | Get-Random -Count 32 | ForEach-Object {[char]$_})
    
    $envContent = @"
# Ambiente
NODE_ENV=production

# URLs
BACKEND_URL=http://localhost:3000
FRONTEND_URL=http://localhost:3003
PROXY_PORT=3100
PORT=3000

# Banco de Dados PostgreSQL
DB_DIALECT=postgres
DB_PORT=5432
POSTGRES_HOST=localhost
POSTGRES_USER=postgres
POSTGRES_PASSWORD=$PostgresPassword
POSTGRES_DB=$DatabaseName

# Chaves JWT
JWT_SECRET=$jwtSecret
JWT_REFRESH_SECRET=$jwtRefreshSecret

# Redis
IO_REDIS_SERVER=localhost
IO_REDIS_PORT=6379
IO_REDIS_DB_SESSION=2

# Tempos de randomização (em milissegundos)
MIN_SLEEP_BUSINESS_HOURS=10000
MAX_SLEEP_BUSINESS_HOURS=20000
MIN_SLEEP_AUTO_REPLY=4000
MAX_SLEEP_AUTO_REPLY=6000
MIN_SLEEP_INTERVAL=2000
MAX_SLEEP_INTERVAL=5000

# Admin
ADMIN_DOMAIN=localhost
"@
    
    $envContent | Out-File -FilePath ".env" -Encoding UTF8
    Write-ColorOutput "✅ Arquivo .env criado" -Color "Success"
    
    # 3. Compilar TypeScript
    Write-ColorOutput "`n🔨 Compilando TypeScript..." -Color "Info"
    npm run build
    
    if ($LASTEXITCODE -ne 0) {
        Write-ColorOutput "⚠️  Erro ao compilar (continuando...)" -Color "Warning"
    } else {
        Write-ColorOutput "✅ TypeScript compilado" -Color "Success"
    }
    
    # 4. Executar migrações
    Write-ColorOutput "`n🗄️  Executando migrações do banco de dados..." -Color "Info"
    npx sequelize db:migrate
    
    if ($LASTEXITCODE -ne 0) {
        Write-ColorOutput "❌ Erro ao executar migrações" -Color "Error"
        exit 1
    }
    Write-ColorOutput "✅ Migrações executadas" -Color "Success"
    
    # 5. Executar seeds (opcional)
    Write-ColorOutput "`n🌱 Deseja popular o banco com dados de teste? (S/N)" -Color "Info"
    $response = Read-Host
    
    if ($response -eq "S" -or $response -eq "s") {
        Write-ColorOutput "Executando seeds..." -Color "Info"
        npx sequelize db:seed:all
        
        if ($LASTEXITCODE -eq 0) {
            Write-ColorOutput "✅ Seeds executados" -Color "Success"
            Write-ColorOutput "`nCredenciais padrão:" -Color "Info"
            Write-ColorOutput "  Email: admin@izing.io" -Color "Info"
            Write-ColorOutput "  Senha: admin123" -Color "Info"
        } else {
            Write-ColorOutput "⚠️  Erro ao executar seeds (não crítico)" -Color "Warning"
        }
    }
    
    Write-ColorOutput "`n✅ Configuração do backend concluída!`n" -Color "Success"
    
} catch {
    Write-ColorOutput "❌ Erro durante setup do backend: $_" -Color "Error"
    exit 1
} finally {
    Pop-Location
}

exit 0
