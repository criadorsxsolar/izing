# 🚀 Instalador Automatizado - Izing

Sistema completo de instalação automatizada do Izing para Windows usando PowerShell.

## 📁 Estrutura de Arquivos

```
installation-scripts/
├── README.md                          # Este arquivo
├── powershell/                        # Scripts PowerShell
│   ├── install.ps1                   # ⭐ Script principal (COMECE AQUI)
│   ├── setup-database.ps1            # Configuração do banco de dados
│   ├── setup-backend.ps1             # Setup do backend
│   ├── setup-frontend.ps1            # Setup do frontend
│   ├── start-services.ps1            # Iniciar serviços
│   ├── verify-installation.ps1       # Verificar instalação
│   └── rollback.ps1                  # Desfazer instalação
└── docs/                              # Documentação
    ├── QUICK_START.md                # ⭐ Guia rápido (5 minutos)
    ├── README.md                     # Documentação completa dos scripts
    ├── INSTALLATION_CHECKLIST.md     # Checklist para impressão
    ├── INSTALLATION_SUMMARY.md       # Resumo completo
    └── LOCALHOST_SETUP_GUIDE.md      # Guia manual detalhado
```

---

## ⚡ Início Rápido (3 Passos)

### 1️⃣ Abrir PowerShell como Administrador

- Pressione `Win + X`
- Selecione "Windows PowerShell (Admin)" ou "Terminal (Admin)"

### 2️⃣ Navegar até os Scripts

```powershell
cd H:\izing_rafa\izing\installation-scripts\powershell
```

### 3️⃣ Executar o Instalador

```powershell
.\install.ps1
```

**Escolha opção 1** no menu e aguarde 30-40 minutos!

---

## 📚 Documentação

### Para Começar

1. **[QUICK_START.md](docs/QUICK_START.md)** - Leia primeiro! Guia de 5 minutos
2. **[README.md](docs/README.md)** - Documentação completa de cada script
3. **[INSTALLATION_CHECKLIST.md](docs/INSTALLATION_CHECKLIST.md)** - Checklist para acompanhar

### Referência

4. **[INSTALLATION_SUMMARY.md](docs/INSTALLATION_SUMMARY.md)** - Resumo de tudo
5. **[LOCALHOST_SETUP_GUIDE.md](docs/LOCALHOST_SETUP_GUIDE.md)** - Guia manual (alternativa)

---

## 🎯 O que o Instalador Faz

✅ Verifica pré-requisitos (Node.js, PostgreSQL, Redis)  
✅ Cria estrutura em `H:\izing_rafa\deploy`  
✅ Copia arquivos de `H:\izing_rafa\izing`  
✅ Configura banco de dados  
✅ Instala dependências  
✅ Compila código  
✅ Executa migrações  
✅ Inicia serviços  
✅ Verifica instalação  

**Tempo total**: 30-40 minutos

---

## 📋 Pré-requisitos

Antes de executar, certifique-se de ter:

- ✅ **Windows 10/11** com PowerShell 5.1+
- ✅ **Node.js 18+** ([Download](https://nodejs.org/))
- ✅ **PostgreSQL 12+** OU **Docker Desktop**
- ✅ **Redis** OU **Docker Desktop**
- ✅ **Permissões de Administrador**
- ✅ **2GB de espaço livre** em H:\
- ✅ **4GB de RAM** disponível

### Verificar Instalações

```powershell
# Verificar Node.js
node --version    # Deve mostrar v18.x.x ou superior

# Verificar npm
npm --version     # Deve mostrar 9.x.x ou superior

# Verificar PostgreSQL (se instalado)
psql --version    # Deve mostrar PostgreSQL 12.x ou superior

# Verificar Docker (se usar Docker)
docker --version  # Deve mostrar Docker version 20.x ou superior
```

---

## 🎨 Scripts Disponíveis

### 1. install.ps1 ⭐ (Principal)

**Descrição**: Script orquestrador com menu interativo

**Uso**:
```powershell
.\install.ps1
```

**Opções do Menu**:
1. Instalação Completa (Recomendado) ⭐
2. Instalação Personalizada
3. Apenas Verificar Pré-requisitos
4. Apenas Configurar Banco de Dados
5. Apenas Setup Backend
6. Apenas Setup Frontend
7. Iniciar Serviços
8. Verificar Instalação
9. Sair

### 2. setup-database.ps1

**Descrição**: Configura PostgreSQL e Redis

**Uso**:
```powershell
# Padrão
.\setup-database.ps1

# Com Docker
.\setup-database.ps1 -UseDocker

# Senha personalizada
.\setup-database.ps1 -PostgresPassword "minhasenha"
```

### 3. setup-backend.ps1

**Descrição**: Configura o backend do Izing

**Uso**:
```powershell
.\setup-backend.ps1
```

**O que faz**:
- Instala dependências npm
- Gera arquivo .env
- Compila TypeScript
- Executa migrações
- Opcionalmente executa seeds

### 4. setup-frontend.ps1

**Descrição**: Configura o frontend do Izing

**Uso**:
```powershell
.\setup-frontend.ps1
```

**O que faz**:
- Instala dependências npm
- Gera arquivo .env
- Faz build de produção

### 5. start-services.ps1

**Descrição**: Inicia backend e frontend

**Uso**:
```powershell
.\start-services.ps1
```

**O que faz**:
- Instala PM2 (se necessário)
- Inicia backend (porta 3000)
- Inicia frontend (porta 3003)

### 6. verify-installation.ps1

**Descrição**: Verifica se tudo está funcionando

**Uso**:
```powershell
.\verify-installation.ps1
```

**Verifica**:
- PostgreSQL (porta 5432)
- Redis (porta 6379)
- Backend (porta 3000)
- Frontend (porta 3003)
- Arquivos necessários

### 7. rollback.ps1

**Descrição**: Desfaz a instalação

**Uso**:
```powershell
.\rollback.ps1
```

**⚠️ ATENÇÃO**: Esta ação não pode ser desfeita!

---

## 🔧 Comandos Úteis

### Gerenciamento de Serviços (PM2)

```powershell
# Ver status
pm2 status

# Ver logs em tempo real
pm2 logs

# Reiniciar serviços
pm2 restart all

# Parar serviços
pm2 stop all

# Remover serviços
pm2 delete all
```

### Verificação

```powershell
# Verificar instalação
.\verify-installation.ps1

# Ver logs de instalação
Get-Content H:\izing_rafa\deploy\logs\install_*.log -Tail 50

# Testar backend
curl http://localhost:3000

# Testar frontend
curl http://localhost:3003
```

---

## 🌐 Acessar o Sistema

Após a instalação:

- **Frontend**: http://localhost:3003
- **Backend API**: http://localhost:3000

**Login padrão** (se executou seeds):
- Email: `admin@izing.io`
- Senha: `admin123`

---

## 🔍 Solução de Problemas

### Erro: "Execution Policy"

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Erro: "Porta em uso"

```powershell
# Ver o que está usando a porta
netstat -ano | findstr :3000

# Matar o processo
taskkill /PID <PID> /F
```

### Erro: "Node.js não encontrado"

1. Baixe de [nodejs.org](https://nodejs.org/)
2. Instale versão LTS (18.x+)
3. Reinicie PowerShell

### Erro: "PostgreSQL não conecta"

```powershell
# Usar Docker
.\setup-database.ps1 -UseDocker
```

### Mais Soluções

Consulte [docs/README.md](docs/README.md) para troubleshooting completo.

---

## 📊 Estrutura Criada

Após a instalação:

```
H:\izing_rafa\
├── izing\                          # Código fonte (já existe)
│   └── installation-scripts\       # Scripts (esta pasta)
├── deploy\                         # Instalação (criado)
│   ├── backend\                   # Backend configurado
│   ├── frontend\                  # Frontend com build
│   ├── data\                      # Dados (WhatsApp, mídia)
│   └── logs\                      # Logs de instalação
└── backups\                       # Backups (se criados)
```

---

## ⏱️ Tempo Estimado

| Fase | Tempo |
|------|-------|
| Verificação de pré-requisitos | 2-3 min |
| Cópia de arquivos | 1-2 min |
| Configuração do banco | 3-5 min |
| Setup backend | 10-15 min |
| Setup frontend | 8-12 min |
| Inicialização | 2-3 min |
| **Total** | **30-40 min** |

---

## 📈 Recursos do Sistema

### Uso de Recursos

- **Espaço em disco**: ~1.5GB
- **RAM total**: ~250-350MB
  - Backend: ~100-150MB
  - Frontend: ~50MB
  - PostgreSQL: ~50-100MB
  - Redis: ~10-20MB

### Portas Utilizadas

| Serviço | Porta | Descrição |
|---------|-------|-----------|
| Backend | 3000 | API REST |
| Frontend | 3003 | Interface web |
| Proxy | 3100 | Proxy reverso |
| PostgreSQL | 5432 | Banco de dados |
| Redis | 6379 | Cache e filas |

---

## 🆘 Suporte

### Recursos de Ajuda

1. **Documentação**: [docs/](docs/)
2. **Logs**: `H:\izing_rafa\deploy\logs\`
3. **GitHub Issues**: [github.com/ldurans/izing.io/issues](https://github.com/ldurans/izing.io/issues)
4. **Grupo WhatsApp**: [Grupo IZING](https://chat.whatsapp.com/IIReEheixAx27ZbneHpskP)

### Ao Pedir Ajuda

Forneça:
- Versão do Windows
- Versão do Node.js (`node --version`)
- Logs de instalação
- Mensagem de erro completa
- Passos para reproduzir

---

## 🔄 Atualização

Para atualizar o sistema:

1. Faça backup do banco de dados
2. Pare os serviços: `pm2 stop all`
3. Atualize o código fonte em `H:\izing_rafa\izing`
4. Execute novamente: `.\install.ps1`

---

## ✅ Checklist Rápido

- [ ] PowerShell aberto como Administrador
- [ ] Navegado até: `cd H:\izing_rafa\izing\installation-scripts\powershell`
- [ ] Executado: `.\install.ps1`
- [ ] Escolhida opção 1
- [ ] Aguardado conclusão (30-40 min)
- [ ] Acessado: http://localhost:3003
- [ ] Login realizado com sucesso
- [ ] WhatsApp conectado

---

## 🎉 Pronto!

Agora você tem tudo para instalar o Izing automaticamente!

**Comece aqui**: [docs/QUICK_START.md](docs/QUICK_START.md)

**Ou execute diretamente**:
```powershell
cd H:\izing_rafa\izing\installation-scripts\powershell
.\install.ps1
```

---

**Versão**: 1.0.0  
**Data**: 03/12/2025  
**Sistema**: Izing com Baileys  
**Autor**: Sistema Automatizado
