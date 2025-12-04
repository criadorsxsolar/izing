# 🚀 Guia Rápido de Instalação - Izing

## ⚡ Instalação em 5 Minutos

### Passo 1: Abrir PowerShell como Administrador

1. Pressione `Win + X`
2. Selecione "Windows PowerShell (Admin)" ou "Terminal (Admin)"

### Passo 2: Navegar até os Scripts

```powershell
cd H:\izing_rafa\scripts
```

### Passo 3: Executar o Instalador

```powershell
.\install.ps1
```

### Passo 4: Escolher Opção 1

No menu, digite `1` e pressione Enter para "Instalação Completa"

### Passo 5: Aguardar

O instalador irá:
- ✅ Verificar pré-requisitos
- ✅ Criar estrutura de pastas
- ✅ Copiar arquivos
- ✅ Configurar banco de dados
- ✅ Instalar dependências
- ✅ Fazer build
- ✅ Iniciar serviços

**Tempo estimado**: 30-40 minutos

### Passo 6: Acessar o Sistema

Abra o navegador e acesse:

```
http://localhost:3003
```

**Login padrão**:
- Email: `admin@izing.io`
- Senha: `admin123`

---

## 🎯 Comandos Essenciais

### Ver Status dos Serviços

```powershell
pm2 status
```

### Ver Logs em Tempo Real

```powershell
pm2 logs
```

### Reiniciar Serviços

```powershell
pm2 restart all
```

### Parar Serviços

```powershell
pm2 stop all
```

### Verificar Instalação

```powershell
cd H:\izing_rafa\scripts
.\verify-installation.ps1
```

---

## 🔧 Solução Rápida de Problemas

### Erro: "Execution Policy"

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Porta em Uso

```powershell
# Ver o que está usando a porta 3000
netstat -ano | findstr :3000

# Matar o processo (substitua <PID>)
taskkill /PID <PID> /F
```

### Serviço não Inicia

```powershell
# Reiniciar tudo
cd H:\izing_rafa\scripts
.\start-services.ps1
```

### Banco de Dados não Conecta

```powershell
# Reconfigurar banco
cd H:\izing_rafa\scripts
.\setup-database.ps1 -UseDocker
```

---

## 📱 Conectar WhatsApp

1. Acesse o sistema: `http://localhost:3003`
2. Faça login
3. Vá em "Conexões" ou "WhatsApp"
4. Clique em "Adicionar Conexão"
5. Preencha o nome
6. Clique em "Salvar"
7. Escaneie o QR Code com seu WhatsApp
8. Aguarde a conexão

---

## 🆘 Precisa de Ajuda?

### Logs de Instalação

```powershell
# Ver último log
Get-Content H:\izing_rafa\deploy\logs\install_*.log -Tail 50
```

### Logs dos Serviços

```powershell
# Backend
pm2 logs izing-backend

# Frontend
pm2 logs izing-frontend
```

### Documentação Completa

- [README dos Scripts](README.md)
- [Guia de Setup Localhost](../LOCALHOST_SETUP_GUIDE.md)
- [Guia de Migração Baileys](../backend/BAILEYS_MIGRATION_GUIDE.md)

### Suporte

- **Issues**: [github.com/ldurans/izing.io/issues](https://github.com/ldurans/izing.io/issues)
- **Grupo WhatsApp**: [Grupo IZING](https://chat.whatsapp.com/IIReEheixAx27ZbneHpskP)

---

## ✅ Checklist Pós-Instalação

- [ ] Sistema acessível em `http://localhost:3003`
- [ ] Login realizado com sucesso
- [ ] Backend respondendo em `http://localhost:3000`
- [ ] PostgreSQL rodando (porta 5432)
- [ ] Redis rodando (porta 6379)
- [ ] PM2 mostrando serviços ativos
- [ ] WhatsApp conectado via QR code
- [ ] Mensagem de teste enviada e recebida

---

**Pronto! Seu sistema Izing está rodando! 🎉**
