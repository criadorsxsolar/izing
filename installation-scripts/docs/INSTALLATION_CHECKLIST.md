# ✅ Checklist de Instalação - Izing

Imprima ou salve este checklist para acompanhar a instalação.

---

## 📋 PRÉ-INSTALAÇÃO

### Verificar Requisitos

- [ ] Windows 10/11 instalado
- [ ] PowerShell 5.1+ disponível
- [ ] Permissões de Administrador
- [ ] Conexão com internet estável
- [ ] Mínimo 2GB de espaço livre em H:\
- [ ] Mínimo 4GB de RAM disponível

### Software Necessário

- [ ] Node.js 18+ instalado
  - Comando: `node --version`
  - Download: https://nodejs.org/
  
- [ ] npm instalado
  - Comando: `npm --version`
  
- [ ] PostgreSQL 12+ OU Docker Desktop
  - PostgreSQL: https://www.postgresql.org/download/
  - Docker: https://www.docker.com/products/docker-desktop/
  
- [ ] Redis OU Docker Desktop
  - Redis: https://github.com/microsoftarchive/redis/releases
  - Docker: (mesmo link acima)

### Verificar Portas Livres

- [ ] Porta 3000 livre (Backend)
- [ ] Porta 3003 livre (Frontend)
- [ ] Porta 3100 livre (Proxy)
- [ ] Porta 5432 livre (PostgreSQL)
- [ ] Porta 6379 livre (Redis)

**Comando para verificar**: `netstat -ano | findstr :<PORTA>`

---

## 🚀 INSTALAÇÃO

### Preparação

- [ ] Código fonte em: `H:\izing_rafa\izing`
- [ ] Scripts em: `H:\izing_rafa\scripts`
- [ ] PowerShell aberto como Administrador
- [ ] Navegado até: `cd H:\izing_rafa\scripts`

### Execução do Instalador

- [ ] Executado: `.\install.ps1`
- [ ] Escolhida opção 1 (Instalação Completa)
- [ ] Aguardando conclusão (30-40 min)

### Fases da Instalação

#### Fase 1: Pré-requisitos (10%)
- [ ] Node.js verificado
- [ ] npm verificado
- [ ] PostgreSQL/Docker verificado
- [ ] Portas verificadas
- [ ] Espaço em disco verificado

#### Fase 2: Preparação (20%)
- [ ] Estrutura de pastas criada
- [ ] Diretório deploy criado

#### Fase 3: Cópia de Arquivos (30%)
- [ ] Backend copiado
- [ ] Frontend copiado
- [ ] Arquivos desnecessários excluídos

#### Fase 4: Banco de Dados (40%)
- [ ] PostgreSQL iniciado
- [ ] Redis iniciado
- [ ] Banco `izing_deploy` criado
- [ ] Conexões testadas

#### Fase 5: Backend (50%)
- [ ] Dependências instaladas
- [ ] Arquivo .env gerado
- [ ] TypeScript compilado
- [ ] Migrações executadas
- [ ] Seeds executados (opcional)

#### Fase 6: Frontend (70%)
- [ ] Dependências instaladas
- [ ] Arquivo .env gerado
- [ ] Build de produção concluído
- [ ] Pasta dist criada

#### Fase 7: Serviços (90%)
- [ ] PM2 instalado (se necessário)
- [ ] Backend iniciado
- [ ] Frontend iniciado
- [ ] Serviços rodando

#### Fase 8: Verificação (100%)
- [ ] Backend acessível
- [ ] Frontend acessível
- [ ] Relatório final gerado
- [ ] Instalação concluída

---

## ✅ PÓS-INSTALAÇÃO

### Verificação Básica

- [ ] Acessado: `http://localhost:3003`
- [ ] Página de login carregada
- [ ] Login realizado com sucesso
  - Email: `admin@izing.io`
  - Senha: `admin123`
- [ ] Dashboard acessível

### Verificação de Serviços

- [ ] Executado: `pm2 status`
- [ ] Backend (izing-backend) rodando
- [ ] Frontend (izing-frontend) rodando
- [ ] Ambos com status "online"

### Verificação de Banco de Dados

- [ ] PostgreSQL rodando (porta 5432)
- [ ] Redis rodando (porta 6379)
- [ ] Banco `izing_deploy` existe
- [ ] Tabelas criadas (Users, Tenants, etc)

### Verificação de Arquivos

- [ ] Existe: `H:\izing_rafa\deploy\backend\.env`
- [ ] Existe: `H:\izing_rafa\deploy\backend\node_modules`
- [ ] Existe: `H:\izing_rafa\deploy\backend\dist`
- [ ] Existe: `H:\izing_rafa\deploy\frontend\.env`
- [ ] Existe: `H:\izing_rafa\deploy\frontend\dist`
- [ ] Existe: `H:\izing_rafa\deploy\logs\install_*.log`

### Teste de Funcionalidades

- [ ] Criada nova conexão WhatsApp
- [ ] QR Code gerado
- [ ] QR Code escaneado
- [ ] Conexão estabelecida
- [ ] Status "CONNECTED"
- [ ] Mensagem de teste enviada
- [ ] Mensagem de teste recebida

---

## 🔧 CONFIGURAÇÃO ADICIONAL

### Usuários

- [ ] Usuário admin configurado
- [ ] Novos usuários criados (se necessário)
- [ ] Permissões configuradas

### Filas

- [ ] Filas de atendimento criadas
- [ ] Usuários atribuídos às filas
- [ ] Horários configurados

### Chatbot

- [ ] Fluxo de chatbot criado (opcional)
- [ ] Respostas automáticas configuradas
- [ ] Horário de funcionamento definido

### Integrações

- [ ] Facebook configurado (opcional)
- [ ] Instagram configurado (opcional)
- [ ] Telegram configurado (opcional)

---

## 📊 MONITORAMENTO

### Comandos Essenciais Testados

- [ ] `pm2 status` - Ver status
- [ ] `pm2 logs` - Ver logs
- [ ] `pm2 restart all` - Reiniciar
- [ ] `.\verify-installation.ps1` - Verificar

### Logs Verificados

- [ ] Log de instalação: `H:\izing_rafa\deploy\logs\install_*.log`
- [ ] Logs do backend: `pm2 logs izing-backend`
- [ ] Logs do frontend: `pm2 logs izing-frontend`
- [ ] Sem erros críticos nos logs

### Performance

- [ ] Uso de RAM aceitável (~300-400MB total)
- [ ] Uso de CPU normal (<10% em idle)
- [ ] Tempo de resposta da API rápido (<500ms)
- [ ] Frontend carrega rápido (<2s)

---

## 📚 DOCUMENTAÇÃO

### Documentos Lidos

- [ ] QUICK_START.md
- [ ] README.md (scripts)
- [ ] LOCALHOST_SETUP_GUIDE.md
- [ ] INSTALLATION_SUMMARY.md

### Backup

- [ ] Backup do banco criado
- [ ] Backup salvo em local seguro
- [ ] Procedimento de restore testado (opcional)

### Anotações

- [ ] Senhas anotadas em local seguro
- [ ] URLs anotadas
- [ ] Configurações personalizadas documentadas

---

## 🎯 FINALIZAÇÃO

### Checklist Final

- [ ] Sistema totalmente funcional
- [ ] Todos os testes passaram
- [ ] Documentação revisada
- [ ] Backup realizado
- [ ] Equipe treinada (se aplicável)
- [ ] Suporte configurado

### Próximos Passos

- [ ] Configurar backup automático
- [ ] Configurar monitoramento
- [ ] Planejar manutenção regular
- [ ] Documentar processos internos
- [ ] Treinar usuários finais

---

## ✅ ASSINATURAS

**Instalação realizada por**: ___________________________

**Data**: ___/___/______

**Hora de início**: ___:___

**Hora de término**: ___:___

**Tempo total**: _______ minutos

**Status final**: [ ] Sucesso  [ ] Parcial  [ ] Falhou

**Observações**:
_________________________________________________________________
_________________________________________________________________
_________________________________________________________________
_________________________________________________________________

---

## 🆘 EM CASO DE PROBLEMAS

### Contatos de Suporte

- **GitHub Issues**: https://github.com/ldurans/izing.io/issues
- **Grupo WhatsApp**: https://chat.whatsapp.com/IIReEheixAx27ZbneHpskP
- **Documentação**: H:\izing_rafa\scripts\README.md

### Rollback

Se necessário desfazer a instalação:

```powershell
cd H:\izing_rafa\scripts
.\rollback.ps1
```

**⚠️ ATENÇÃO**: Rollback deleta tudo! Faça backup antes!

---

**Versão do Checklist**: 1.0.0  
**Data**: 03/12/2025  
**Sistema**: Izing com Baileys
