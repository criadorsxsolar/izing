# 📑 Índice - Instalador Automatizado Izing

Guia de navegação rápida para todos os arquivos do instalador.

---

## 🚀 COMECE AQUI

### Para Instalação Rápida

1. **[QUICK_START.md](docs/QUICK_START.md)** ⭐
   - Guia de 5 minutos
   - 3 passos simples
   - Instalação completa

### Para Entender o Sistema

2. **[README.md](README.md)** ⭐
   - Visão geral do instalador
   - Lista de todos os scripts
   - Comandos essenciais

---

## 📂 Estrutura de Arquivos

```
installation-scripts/
│
├── 📄 README.md                    ⭐ Comece aqui
├── 📄 INDEX.md                     📑 Este arquivo
│
├── 📁 powershell/                  💻 Scripts PowerShell
│   ├── install.ps1                ⭐ Script principal
│   ├── setup-database.ps1         🗄️ Configurar banco
│   ├── setup-backend.ps1          🔧 Configurar backend
│   ├── setup-frontend.ps1         🎨 Configurar frontend
│   ├── start-services.ps1         🚀 Iniciar serviços
│   ├── verify-installation.ps1    ✅ Verificar instalação
│   └── rollback.ps1               🔄 Desfazer instalação
│
└── 📁 docs/                        📚 Documentação
    ├── QUICK_START.md             ⚡ Guia rápido
    ├── README.md                  📖 Documentação completa
    ├── INSTALLATION_CHECKLIST.md  ✅ Checklist
    ├── INSTALLATION_SUMMARY.md    📊 Resumo completo
    └── LOCALHOST_SETUP_GUIDE.md   📘 Guia manual
```

---

## 📚 Documentação por Tipo

### 🎯 Guias de Início

| Arquivo | Descrição | Quando Usar |
|---------|-----------|-------------|
| **[QUICK_START.md](docs/QUICK_START.md)** | Guia rápido de 5 minutos | Primeira instalação |
| **[README.md](README.md)** | Visão geral do sistema | Entender o instalador |
| **[INSTALLATION_CHECKLIST.md](docs/INSTALLATION_CHECKLIST.md)** | Checklist para impressão | Acompanhar instalação |

### 📖 Referência Completa

| Arquivo | Descrição | Quando Usar |
|---------|-----------|-------------|
| **[docs/README.md](docs/README.md)** | Documentação completa dos scripts | Troubleshooting |
| **[INSTALLATION_SUMMARY.md](docs/INSTALLATION_SUMMARY.md)** | Resumo de tudo | Visão geral completa |
| **[LOCALHOST_SETUP_GUIDE.md](docs/LOCALHOST_SETUP_GUIDE.md)** | Guia manual detalhado | Instalação manual |

---

## 💻 Scripts PowerShell

### 🎯 Script Principal

**[install.ps1](powershell/install.ps1)** ⭐
- Script orquestrador com menu interativo
- 9 opções de instalação
- Verificação automática de pré-requisitos
- Barra de progresso e logging
- **Uso**: `.\install.ps1`

### 🔧 Scripts Individuais

**[setup-database.ps1](powershell/setup-database.ps1)** 🗄️
- Configura PostgreSQL e Redis
- Suporte a Docker
- Cria banco de dados
- **Uso**: `.\setup-database.ps1`

**[setup-backend.ps1](powershell/setup-backend.ps1)** 🔧
- Instala dependências do backend
- Gera arquivo .env
- Compila TypeScript
- Executa migrações
- **Uso**: `.\setup-backend.ps1`

**[setup-frontend.ps1](powershell/setup-frontend.ps1)** 🎨
- Instala dependências do frontend
- Gera arquivo .env
- Faz build de produção
- **Uso**: `.\setup-frontend.ps1`

**[start-services.ps1](powershell/start-services.ps1)** 🚀
- Inicia backend e frontend
- Configura PM2
- Gerencia serviços
- **Uso**: `.\start-services.ps1`

**[verify-installation.ps1](powershell/verify-installation.ps1)** ✅
- Verifica todos os componentes
- Testa conexões
- Gera relatório
- **Uso**: `.\verify-installation.ps1`

**[rollback.ps1](powershell/rollback.ps1)** 🔄
- Desfaz a instalação
- Remove serviços
- Limpa recursos
- **Uso**: `.\rollback.ps1`

---

## 🎓 Fluxo de Leitura Recomendado

### Para Iniciantes

1. **[README.md](README.md)** - Entenda o que é o instalador
2. **[QUICK_START.md](docs/QUICK_START.md)** - Siga o guia rápido
3. **[INSTALLATION_CHECKLIST.md](docs/INSTALLATION_CHECKLIST.md)** - Use durante instalação

### Para Usuários Avançados

1. **[docs/README.md](docs/README.md)** - Documentação completa
2. **[INSTALLATION_SUMMARY.md](docs/INSTALLATION_SUMMARY.md)** - Detalhes técnicos
3. **Scripts individuais** - Execute conforme necessário

### Para Troubleshooting

1. **[docs/README.md](docs/README.md)** - Seção de solução de problemas
2. **[LOCALHOST_SETUP_GUIDE.md](docs/LOCALHOST_SETUP_GUIDE.md)** - Instalação manual
3. **Logs**: `H:\izing_rafa\deploy\logs\`

---

## ⚡ Comandos Rápidos

### Instalação Completa

```powershell
cd H:\izing_rafa\izing\installation-scripts\powershell
.\install.ps1
# Escolha opção 1
```

### Instalação Passo a Passo

```powershell
cd H:\izing_rafa\izing\installation-scripts\powershell

# 1. Banco de dados
.\setup-database.ps1

# 2. Backend
.\setup-backend.ps1

# 3. Frontend
.\setup-frontend.ps1

# 4. Iniciar
.\start-services.ps1

# 5. Verificar
.\verify-installation.ps1
```

### Gerenciamento

```powershell
# Ver status
pm2 status

# Ver logs
pm2 logs

# Reiniciar
pm2 restart all

# Verificar
.\verify-installation.ps1

# Desfazer
.\rollback.ps1
```

---

## 📊 Comparação de Documentos

| Documento | Tamanho | Tempo de Leitura | Nível |
|-----------|---------|------------------|-------|
| **QUICK_START.md** | Curto | 5 min | Iniciante |
| **README.md** | Médio | 10 min | Iniciante |
| **INSTALLATION_CHECKLIST.md** | Médio | 15 min | Todos |
| **docs/README.md** | Longo | 30 min | Intermediário |
| **INSTALLATION_SUMMARY.md** | Longo | 30 min | Avançado |
| **LOCALHOST_SETUP_GUIDE.md** | Muito Longo | 45 min | Avançado |

---

## 🎯 Casos de Uso

### "Quero instalar rapidamente"
→ **[QUICK_START.md](docs/QUICK_START.md)**

### "Quero entender o que cada script faz"
→ **[README.md](README.md)**

### "Preciso de um checklist para acompanhar"
→ **[INSTALLATION_CHECKLIST.md](docs/INSTALLATION_CHECKLIST.md)**

### "Tenho um problema específico"
→ **[docs/README.md](docs/README.md)** (Seção de troubleshooting)

### "Quero instalar manualmente"
→ **[LOCALHOST_SETUP_GUIDE.md](docs/LOCALHOST_SETUP_GUIDE.md)**

### "Quero todos os detalhes técnicos"
→ **[INSTALLATION_SUMMARY.md](docs/INSTALLATION_SUMMARY.md)**

---

## 🔍 Busca Rápida

### Por Tópico

**Pré-requisitos**
- [README.md](README.md#-pré-requisitos)
- [QUICK_START.md](docs/QUICK_START.md)
- [LOCALHOST_SETUP_GUIDE.md](docs/LOCALHOST_SETUP_GUIDE.md#-pré-requisitos)

**Instalação**
- [QUICK_START.md](docs/QUICK_START.md#-instalação-em-5-minutos)
- [README.md](README.md#-início-rápido-3-passos)
- [docs/README.md](docs/README.md#-uso-rápido)

**Troubleshooting**
- [README.md](README.md#-solução-de-problemas)
- [docs/README.md](docs/README.md#-solução-de-problemas)
- [LOCALHOST_SETUP_GUIDE.md](docs/LOCALHOST_SETUP_GUIDE.md#-solução-de-problemas)

**Comandos**
- [README.md](README.md#-comandos-úteis)
- [QUICK_START.md](docs/QUICK_START.md#-comandos-essenciais)
- [docs/README.md](docs/README.md#comandos-úteis)

**Scripts**
- [README.md](README.md#-scripts-disponíveis)
- [docs/README.md](docs/README.md#-o-que-cada-script-faz)

---

## 📞 Suporte

### Recursos

1. **Documentação**: Arquivos nesta pasta
2. **Logs**: `H:\izing_rafa\deploy\logs\`
3. **GitHub**: [github.com/ldurans/izing.io/issues](https://github.com/ldurans/izing.io/issues)
4. **WhatsApp**: [Grupo IZING](https://chat.whatsapp.com/IIReEheixAx27ZbneHpskP)

### Ordem de Consulta

1. **Primeiro**: [QUICK_START.md](docs/QUICK_START.md)
2. **Depois**: [README.md](README.md)
3. **Se persistir**: [docs/README.md](docs/README.md)
4. **Última opção**: Suporte externo

---

## ✅ Checklist de Navegação

- [ ] Li o [README.md](README.md) principal
- [ ] Entendi a estrutura de arquivos
- [ ] Sei qual documentação usar
- [ ] Conheço os scripts disponíveis
- [ ] Sei onde buscar ajuda
- [ ] Pronto para instalar!

---

## 🎉 Pronto para Começar?

**Próximo passo**: [QUICK_START.md](docs/QUICK_START.md)

Ou execute diretamente:

```powershell
cd H:\izing_rafa\izing\installation-scripts\powershell
.\install.ps1
```

---

**Versão**: 1.0.0  
**Data**: 03/12/2025  
**Última atualização**: 03/12/2025
