# Scripts de Instalação Automatizada - Izing

Este diretório contém scripts PowerShell para instalação automatizada do sistema Izing.

## 📁 Estrutura de Scripts

```
scripts/
├── install.ps1              # Script principal (orquestrador)
├── setup-database.ps1       # Configuração do banco de dados
├── setup-backend.ps1        # Setup do backend
├── setup-frontend.ps1       # Setup do frontend
├── start-services.ps1       # Iniciar serviços
├── verify-installation.ps1  # Verificar instalação
└── README.md               # Este arquivo
```

## 🚀 Uso Rápido

### Instalação Completa (Recomendado)

```powershell
# 1. Abra o PowerShell como Administrador
# 2. Navegue até o diretório dos scripts
cd H:\izing_rafa\scripts

# 3. Execute o instalador principal
.\install.ps1

# 4. Escolha a opção 1 (Instalação Completa)
```

### Instalação Passo a Passo

Se preferir executar cada etapa manualmente:

```powershell
# 1. Configurar banco de dados
.\setup-database.ps1

# 2. Configurar backend
.\setup-backend.ps1

# 3. Configurar frontend
.\setup-frontend.ps1

# 4. Iniciar serviços
.\start-services.ps1

# 5. Verificar instalação
.\verify-installation.ps1
```

## 📋 Pré-requisitos

Antes de executar os scripts, certifique-se de ter:

- ✅ **Windows 10/11** com PowerShell 5.1+
- ✅ **Node.js 18+** instalado
- ✅ **npm** instalado
- ✅ **PostgreSQL 12+** OU **Docker Desktop**
- ✅ **Redis** OU **Docker Desktop**
- ✅ **Permissões de Administrador**

## 🎯 O que cada script faz

### 1. install.ps1 (Script Principal)

**Função**: Orquestrador principal que executa todos os outros scripts em sequência.

**Recursos**:
- Menu interativo
- Verificação de pré-requisitos
- Barra de progresso
- Logging detalhado
- Tratamento de erros
- Relatório final

**Uso**:
```powershell
.\install.ps1
```

**Opções do Menu**:
1. Instalação Completa (Recomendado)
2. Instalação Personalizada
3. Apenas Verificar Pré-requisitos
4. Apenas Configurar Banco de Dados
5. Apenas Setup Backend
6. Apenas Setup Frontend
7. Iniciar Serviços
8. Verificar Instalação
9. Sair

### 2. setup-database.ps1

**Função**: Configura PostgreSQL e Redis.

**O que faz**:
- Detecta se PostgreSQL/Redis estão instalados
- Opção de usar Docker se não estiverem instalados
- Cria o banco de dados `izing_deploy`
- Testa conexões

**Uso**:
```powershell
# Usar instalação local
.\setup-database.ps1

# Forçar uso do Docker
.\setup-database.ps1 -UseDocker

# Especificar senha do PostgreSQL
.\setup-database.ps1 -PostgresPassword "minhasenha"

# Especificar nome do banco
.\setup-database.ps1 -DatabaseName "meu_banco"
```

**Parâmetros**:
- `-PostgresPassword`: Senha do usuário postgres (padrão: "postgres")
- `-DatabaseName`: Nome do banco de dados (padrão: "izing_deploy")
- `-UseDocker`: Forçar uso do Docker

### 3. setup-backend.ps1

**Função**: Configura o backend do Izing.

**O que faz**:
- Instala dependências npm
- Gera arquivo `.env` com configurações
- Gera secrets JWT aleatórios
- Compila TypeScript
- Executa migrações do banco
- Opcionalmente executa seeds (dados de teste)

**Uso**:
```powershell
# Configuração padrão
.\setup-backend.ps1

# Especificar senha do PostgreSQL
.\setup-backend.ps1 -PostgresPassword "minhasenha"

# Especificar nome do banco
.\setup-backend.ps1 -DatabaseName "meu_banco"
```

**Parâmetros**:
- `-PostgresPassword`: Senha do PostgreSQL (padrão: "postgres")
- `-DatabaseName`: Nome do banco (padrão: "izing_deploy")

**Credenciais Padrão** (se executar seeds):
- Email: `admin@izing.io`
- Senha: `admin123`

### 4. setup-frontend.ps1

**Função**: Configura o frontend do Izing.

**O que faz**:
- Instala dependências npm
- Gera arquivo `.env` com URLs da API
- Faz build de produção (pasta `dist`)

**Uso**:
```powershell
.\setup-frontend.ps1
```

**Nota**: O build pode levar vários minutos dependendo do hardware.

### 5. start-services.ps1

**Função**: Inicia os serviços backend e frontend.

**O que faz**:
- Detecta se PM2 está instalado
- Oferece instalar PM2 se não estiver
- Inicia backend (porta 3000)
- Inicia frontend (porta 3003)
- Mostra status dos serviços

**Uso**:
```powershell
.\start-services.ps1
```

**Com PM2**:
- Serviços rodando em background
- Reiniciam automaticamente se caírem
- Logs centralizados

**Sem PM2**:
- Serviços rodando em janelas separadas
- Precisa manter as janelas abertas

**Comandos PM2 Úteis**:
```powershell
pm2 status          # Ver status
pm2 logs            # Ver logs em tempo real
pm2 restart all     # Reiniciar todos
pm2 stop all        # Parar todos
pm2 delete all      # Remover todos
```

### 6. verify-installation.ps1

**Função**: Verifica se a instalação foi bem-sucedida.

**O que verifica**:
- PostgreSQL (porta 5432)
- Redis (porta 6379)
- Backend API (porta 3000)
- Frontend (porta 3003)
- Arquivos necessários (.env, node_modules, dist)
- Status PM2 (se instalado)

**Uso**:
```powershell
.\verify-installation.ps1
```

**Saída**:
- ✅ Verde: Tudo OK
- ❌ Vermelho: Problema detectado
- ⚠️ Amarelo: Aviso

## 🔧 Solução de Problemas

### Erro: "Execution Policy"

Se receber erro sobre política de execução:

```powershell
# Permitir execução de scripts (como Administrador)
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser

# Ou temporariamente
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

### Erro: "Script não encontrado"

Certifique-se de estar no diretório correto:

```powershell
cd H:\izing_rafa\scripts
```

### Erro: "Permissões insuficientes"

Execute o PowerShell como Administrador:
1. Clique com botão direito no PowerShell
2. Selecione "Executar como Administrador"

### Erro: "Porta em uso"

Se alguma porta estiver em uso:

```powershell
# Verificar o que está usando a porta
netstat -ano | findstr :3000

# Matar o processo (substitua PID)
taskkill /PID <PID> /F
```

### Erro: "Node.js não encontrado"

Instale o Node.js:
1. Baixe de [nodejs.org](https://nodejs.org/)
2. Instale a versão LTS (18.x ou superior)
3. Reinicie o PowerShell

### Erro: "PostgreSQL não conecta"

Verifique se o serviço está rodando:

```powershell
# Ver serviços PostgreSQL
Get-Service -Name "postgresql*"

# Iniciar serviço
Start-Service postgresql-x64-14
```

Ou use Docker:

```powershell
.\setup-database.ps1 -UseDocker
```

### Erro: "npm install falha"

Tente com legacy-peer-deps:

```powershell
npm install --legacy-peer-deps
```

Ou limpe o cache:

```powershell
npm cache clean --force
npm install
```

## 📊 Estrutura de Diretórios Criada

Após a instalação, você terá:

```
H:\izing_rafa\
├── izing\                      # Código fonte (já existe)
├── deploy\                     # Instalação (criado)
│   ├── backend\
│   │   ├── src\
│   │   ├── node_modules\
│   │   ├── dist\
│   │   ├── .env
│   │   └── ...
│   ├── frontend\
│   │   ├── src\
│   │   ├── node_modules\
│   │   ├── dist\
│   │   ├── .env
│   │   └── ...
│   ├── data\
│   │   ├── .wwebjs_auth\      # Sessões WhatsApp
│   │   ├── public\            # Arquivos de mídia
│   │   ├── postgres\          # Dados PostgreSQL (se Docker)
│   │   └── redis\             # Dados Redis (se Docker)
│   └── logs\
│       └── install_*.log      # Logs de instalação
└── scripts\                    # Scripts (este diretório)
```

## 📝 Logs

Todos os logs de instalação são salvos em:

```
H:\izing_rafa\deploy\logs\install_YYYYMMDD_HHMMSS.log
```

Para ver o último log:

```powershell
Get-Content H:\izing_rafa\deploy\logs\install_*.log -Tail 50
```

## 🔄 Atualizações

Para atualizar o sistema:

1. Faça backup do banco de dados
2. Pare os serviços: `pm2 stop all`
3. Atualize o código fonte em `H:\izing_rafa\izing`
4. Execute novamente: `.\install.ps1`

## 🆘 Suporte

Se encontrar problemas:

1. **Verifique os logs**: `H:\izing_rafa\deploy\logs\`
2. **Execute verificação**: `.\verify-installation.ps1`
3. **Consulte documentação**: `H:\izing_rafa\izing\LOCALHOST_SETUP_GUIDE.md`
4. **Issues GitHub**: [github.com/ldurans/izing.io/issues](https://github.com/ldurans/izing.io/issues)
5. **Grupo WhatsApp**: [Grupo IZING](https://chat.whatsapp.com/IIReEheixAx27ZbneHpskP)

## ⚙️ Configurações Avançadas

### Mudar Portas

Edite o arquivo `.env` em `H:\izing_rafa\deploy\backend\`:

```bash
PORT=3001              # Porta do backend
FRONTEND_URL=http://localhost:3004  # Porta do frontend
```

### Usar Banco de Dados Remoto

Edite o arquivo `.env`:

```bash
POSTGRES_HOST=192.168.1.100
POSTGRES_PORT=5432
POSTGRES_USER=seu_usuario
POSTGRES_PASSWORD=sua_senha
POSTGRES_DB=seu_banco
```

### Configurar Redis Remoto

Edite o arquivo `.env`:

```bash
IO_REDIS_SERVER=192.168.1.100
IO_REDIS_PORT=6379
IO_REDIS_PASSWORD=sua_senha
```

## 📚 Recursos Adicionais

- [Guia de Setup Localhost](../LOCALHOST_SETUP_GUIDE.md)
- [Guia de Migração Baileys](../backend/BAILEYS_MIGRATION_GUIDE.md)
- [Documentação Oficial](https://github.com/ldurans/izing.io)

---

**Versão**: 1.0.0  
**Data**: 03/12/2025  
**Autor**: Sistema Automatizado Izing
