# Guia de Configuração - Izing em Localhost

Este guia detalha todos os passos necessários para rodar o sistema Izing em ambiente de desenvolvimento local (localhost).

## 📋 Índice

1. [Pré-requisitos](#pré-requisitos)
2. [Instalação de Dependências](#instalação-de-dependências)
3. [Configuração do Banco de Dados](#configuração-do-banco-de-dados)
4. [Configuração do Backend](#configuração-do-backend)
5. [Configuração do Frontend](#configuração-do-frontend)
6. [Iniciando o Sistema](#iniciando-o-sistema)
7. [Verificação da Instalação](#verificação-da-instalação)
8. [Solução de Problemas](#solução-de-problemas)

---

## 🔧 Pré-requisitos

### Software Necessário

| Software | Versão Mínima | Recomendado | Download |
|----------|---------------|-------------|----------|
| **Node.js** | 18.x | 20.x LTS | [nodejs.org](https://nodejs.org/) |
| **PostgreSQL** | 12.x | 14.x | [postgresql.org](https://www.postgresql.org/download/) |
| **Redis** | 6.x | 7.x | [redis.io](https://redis.io/download) |
| **Git** | 2.x | Última | [git-scm.com](https://git-scm.com/) |

### Recursos do Sistema

- **RAM**: Mínimo 2GB (4GB recomendado)
- **Disco**: Mínimo 2GB livres
- **CPU**: 2 cores (4 cores recomendado)

### Verificação de Instalação

```bash
# Verificar Node.js
node --version
# Deve mostrar: v18.x.x ou superior

# Verificar npm
npm --version
# Deve mostrar: 9.x.x ou superior

# Verificar PostgreSQL
psql --version
# Deve mostrar: psql (PostgreSQL) 12.x ou superior

# Verificar Redis (se instalado localmente)
redis-cli --version
# Deve mostrar: redis-cli 6.x.x ou superior

# Verificar Git
git --version
# Deve mostrar: git version 2.x.x
```

---

## 📦 Instalação de Dependências

### 1. Clonar o Repositório

```bash
# Clone o repositório
git clone https://github.com/ldurans/izing.io.git

# Entre no diretório
cd izing.io
```

### 2. Instalar Dependências do Backend

```bash
# Entre no diretório do backend
cd backend

# Instale as dependências
npm install

# Aguarde a instalação (pode levar alguns minutos)
```

**Pacotes principais instalados:**
- `@whiskeysockets/baileys` - Biblioteca WhatsApp
- `express` - Framework web
- `sequelize` - ORM para banco de dados
- `socket.io` - Comunicação em tempo real
- `bull` - Gerenciamento de filas
- `pino` - Logger

### 3. Instalar Dependências do Frontend

```bash
# Volte para o diretório raiz
cd ..

# Entre no diretório do frontend
cd frontend

# Instale as dependências
npm install

# Aguarde a instalação
```

---

## 🗄️ Configuração do Banco de Dados

### Opção 1: Usando Docker (Recomendado)

Esta é a forma mais fácil, pois configura PostgreSQL e Redis automaticamente.

```bash
# No diretório backend
cd backend

# Inicie os containers
docker-compose up -d postgres redis

# Verifique se os containers estão rodando
docker ps
```

Você deve ver:
- Container `pg` (PostgreSQL) na porta 5432
- Container `redis` na porta 6379

### Opção 2: Instalação Manual

#### PostgreSQL

**Windows:**
1. Baixe o instalador do [PostgreSQL](https://www.postgresql.org/download/windows/)
2. Execute o instalador
3. Durante a instalação:
   - Defina a senha do usuário `postgres`
   - Mantenha a porta padrão `5432`
   - Instale o pgAdmin (opcional, mas útil)

**Linux (Ubuntu/Debian):**
```bash
# Instale o PostgreSQL
sudo apt update
sudo apt install postgresql postgresql-contrib

# Inicie o serviço
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Configure a senha do usuário postgres
sudo -u postgres psql
ALTER USER postgres PASSWORD 'postgres';
\q
```

**macOS:**
```bash
# Usando Homebrew
brew install postgresql@14

# Inicie o serviço
brew services start postgresql@14
```

#### Redis

**Windows:**
- Baixe o Redis para Windows: [GitHub - microsoftarchive/redis](https://github.com/microsoftarchive/redis/releases)
- Ou use Docker: `docker run -d -p 6379:6379 redis:alpine`

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install redis-server

# Inicie o serviço
sudo systemctl start redis-server
sudo systemctl enable redis-server
```

**macOS:**
```bash
brew install redis
brew services start redis
```

### Criar o Banco de Dados

```bash
# Conecte ao PostgreSQL
psql -U postgres -h localhost

# Crie o banco de dados
CREATE DATABASE izing;

# Saia do psql
\q
```

Ou usando pgAdmin (interface gráfica):
1. Abra o pgAdmin
2. Conecte ao servidor local
3. Clique com botão direito em "Databases"
4. Selecione "Create" > "Database"
5. Nome: `izing`
6. Clique em "Save"

---

## ⚙️ Configuração do Backend

### 1. Configurar Variáveis de Ambiente

```bash
# No diretório backend
cd backend

# Copie o arquivo de exemplo
cp .env.example .env

# Edite o arquivo .env
# Windows: notepad .env
# Linux/Mac: nano .env ou vim .env
```

### 2. Configuração do .env

Edite o arquivo `.env` com as seguintes configurações:

```bash
# Ambiente
NODE_ENV=dev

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
POSTGRES_PASSWORD=postgres
POSTGRES_DB=izing

# Chaves JWT (mantenha as padrões ou gere novas)
JWT_SECRET=DPHmNRZWZ4isLF9vXkMv1QabvpcA80Rc
JWT_REFRESH_SECRET=EMPehEbrAdi7s8fGSeYzqGQbV5wrjH4i

# Redis
IO_REDIS_SERVER=localhost
IO_REDIS_PORT=6379
IO_REDIS_DB_SESSION=2
#IO_REDIS_PASSWORD=

# Tempos de randomização (em milissegundos)
MIN_SLEEP_BUSINESS_HOURS=10000
MAX_SLEEP_BUSINESS_HOURS=20000
MIN_SLEEP_AUTO_REPLY=4000
MAX_SLEEP_AUTO_REPLY=6000
MIN_SLEEP_INTERVAL=2000
MAX_SLEEP_INTERVAL=5000

# RabbitMQ (opcional - comente se não usar)
# RABBITMQ_DEFAULT_USER=admin
# RABBITMQ_DEFAULT_PASS=123456
# AMQP_URL='amqp://admin:123456@localhost:5672?connection_attempts=5&retry_delay=5'

# Facebook (opcional)
# VUE_FACEBOOK_APP_ID=seu_app_id
# FACEBOOK_APP_SECRET_KEY=sua_secret_key

# Admin
ADMIN_DOMAIN=localhost
```

**Notas Importantes:**

- **Se usar Docker**: Mantenha `POSTGRES_HOST=host.docker.internal` e `IO_REDIS_SERVER=izing-redis`
- **Se instalação manual**: Use `POSTGRES_HOST=localhost` e `IO_REDIS_SERVER=localhost`
- **Senha do PostgreSQL**: Ajuste `POSTGRES_PASSWORD` se você definiu uma senha diferente
- **Portas**: Certifique-se de que as portas 3000, 3003, 3100, 5432 e 6379 estão livres

### 3. Executar Migrações do Banco de Dados

```bash
# No diretório backend
cd backend

# Execute as migrações
npx sequelize db:migrate

# Você deve ver mensagens como:
# == 20210101000000-create-users: migrating =======
# == 20210101000000-create-users: migrated (0.123s)
```

Se houver erro de conexão:
- Verifique se o PostgreSQL está rodando
- Confirme as credenciais no `.env`
- Teste a conexão: `psql -U postgres -h localhost -d izing`

### 4. (Opcional) Popular com Dados de Teste

```bash
# Execute os seeds
npx sequelize db:seed:all

# Isso criará:
# - Usuário admin padrão
# - Configurações iniciais
# - Dados de exemplo
```

**Credenciais padrão após seed:**
- Email: `admin@izing.io`
- Senha: `admin123`

---

## 🎨 Configuração do Frontend

### 1. Configurar Variáveis de Ambiente

```bash
# No diretório frontend
cd frontend

# Crie o arquivo .env
# Windows: type nul > .env
# Linux/Mac: touch .env
```

### 2. Editar .env do Frontend

```bash
# Edite o arquivo .env
# Windows: notepad .env
# Linux/Mac: nano .env
```

Adicione:

```bash
# URL da API
VUE_APP_BACKEND_URL=http://localhost:3000

# URL do Socket.IO
VUE_APP_SOCKET_URL=http://localhost:3000

# Facebook (opcional)
VUE_FACEBOOK_APP_ID=
```

### 3. Build do Frontend (Opcional para Dev)

Para desenvolvimento, você pode usar o modo dev (hot-reload):

```bash
# No diretório frontend
npm run dev
```

Ou fazer o build para produção:

```bash
npm run build
```

---

## 🚀 Iniciando o Sistema

### Método 1: Desenvolvimento (Recomendado para testes)

#### Terminal 1 - Backend

```bash
cd backend

# Modo desenvolvimento (com hot-reload)
npm run dev:server

# Ou modo normal
npm start
```

Você deve ver:
```
Server started on port: 3000
Database connected successfully
Redis connected successfully
```

#### Terminal 2 - Frontend

```bash
cd frontend

# Modo desenvolvimento
npm run dev
```

Você deve ver:
```
App running at:
- Local:   http://localhost:3003
- Network: http://192.168.x.x:3003
```

### Método 2: Usando Docker (Tudo junto)

```bash
# No diretório backend
cd backend

# Inicie todos os serviços
docker-compose up -d

# Verifique os logs
docker-compose logs -f api
```

### Método 3: Produção com PM2

```bash
# Instale o PM2 globalmente
npm install -g pm2

# No diretório backend
cd backend

# Inicie o backend com PM2
pm2 start ecosystem.config.js

# Verifique o status
pm2 status

# Veja os logs
pm2 logs
```

---

## ✅ Verificação da Instalação

### 1. Verificar Backend

Abra o navegador e acesse:

```
http://localhost:3000
```

Você deve ver uma resposta JSON ou página de status.

Teste a API:
```bash
curl http://localhost:3000/api/health
```

### 2. Verificar Frontend

Abra o navegador e acesse:

```
http://localhost:3003
```

Você deve ver a tela de login do Izing.

### 3. Verificar Banco de Dados

```bash
# Conecte ao banco
psql -U postgres -h localhost -d izing

# Liste as tabelas
\dt

# Você deve ver tabelas como:
# - Users
# - Tenants
# - Whatsapps
# - Messages
# - Contacts
# etc.

# Saia
\q
```

### 4. Verificar Redis

```bash
# Conecte ao Redis
redis-cli

# Teste
PING
# Deve retornar: PONG

# Saia
exit
```

### 5. Fazer Login

1. Acesse `http://localhost:3003`
2. Use as credenciais:
   - **Email**: `admin@izing.io`
   - **Senha**: `admin123` (se executou os seeds)
3. Você deve ser redirecionado para o dashboard

### 6. Conectar WhatsApp

1. No dashboard, vá para "Conexões" ou "WhatsApp"
2. Clique em "Adicionar Conexão"
3. Preencha os dados:
   - Nome: `Meu WhatsApp`
   - Status: Ativo
4. Clique em "Salvar"
5. Um QR Code será gerado
6. Abra o WhatsApp no celular
7. Vá em "Dispositivos Conectados" > "Conectar Dispositivo"
8. Escaneie o QR Code
9. Aguarde a conexão (status mudará para "CONNECTED")

---

## 🔧 Solução de Problemas

### Problema: Backend não inicia

**Erro: `EADDRINUSE: address already in use :::3000`**

Solução:
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:3000 | xargs kill -9
```

**Erro: `Unable to connect to the database`**

Soluções:
1. Verifique se o PostgreSQL está rodando:
   ```bash
   # Windows
   sc query postgresql-x64-14
   
   # Linux
   sudo systemctl status postgresql
   
   # Mac
   brew services list
   ```

2. Teste a conexão manualmente:
   ```bash
   psql -U postgres -h localhost -d izing
   ```

3. Verifique as credenciais no `.env`

4. Verifique se o banco `izing` existe:
   ```bash
   psql -U postgres -h localhost -l
   ```

### Problema: Frontend não carrega

**Erro: `Network Error` ou `Cannot connect to backend`**

Soluções:
1. Verifique se o backend está rodando em `http://localhost:3000`
2. Verifique o arquivo `.env` do frontend
3. Limpe o cache do navegador (Ctrl+Shift+Delete)
4. Tente em modo anônimo/privado

**Erro: `Module not found`**

Solução:
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
```

### Problema: WhatsApp não conecta

**QR Code não aparece**

Soluções:
1. Verifique os logs do backend:
   ```bash
   # Se usando PM2
   pm2 logs
   
   # Se rodando direto
   # Veja o terminal onde o backend está rodando
   ```

2. Verifique se a sessão foi criada:
   ```bash
   ls -la backend/.wwebjs_auth/
   ```

3. Limpe a sessão e tente novamente:
   ```bash
   rm -rf backend/.wwebjs_auth/session-wbot-*
   ```

**Erro: `Session closed` ou `Connection lost`**

Soluções:
1. Verifique se o multi-dispositivo está ativado no WhatsApp
2. Desconecte outros dispositivos do WhatsApp
3. Limpe a sessão e reconecte
4. Verifique os logs para erros específicos

### Problema: Redis não conecta

**Erro: `Redis connection refused`**

Soluções:
1. Verifique se o Redis está rodando:
   ```bash
   # Windows (se instalado como serviço)
   sc query Redis
   
   # Linux
   sudo systemctl status redis-server
   
   # Mac
   brew services list
   
   # Teste direto
   redis-cli ping
   ```

2. Inicie o Redis:
   ```bash
   # Windows
   redis-server
   
   # Linux
   sudo systemctl start redis-server
   
   # Mac
   brew services start redis
   
   # Docker
   docker run -d -p 6379:6379 redis:alpine
   ```

### Problema: Migrações falham

**Erro: `Migration failed`**

Soluções:
1. Verifique se o banco existe:
   ```bash
   psql -U postgres -h localhost -l | grep izing
   ```

2. Recrie o banco:
   ```bash
   psql -U postgres -h localhost
   DROP DATABASE IF EXISTS izing;
   CREATE DATABASE izing;
   \q
   ```

3. Execute as migrações novamente:
   ```bash
   cd backend
   npx sequelize db:migrate
   ```

4. Se persistir, verifique os logs de erro e a versão do Sequelize

### Problema: Porta em uso

**Erro: `Port 3000/3003 is already in use`**

Soluções:
1. Encontre o processo usando a porta:
   ```bash
   # Windows
   netstat -ano | findstr :3000
   
   # Linux/Mac
   lsof -ti:3000
   ```

2. Mate o processo:
   ```bash
   # Windows
   taskkill /PID <PID> /F
   
   # Linux/Mac
   kill -9 <PID>
   ```

3. Ou mude a porta no `.env`:
   ```bash
   PORT=3001
   ```

### Logs e Debugging

**Ver logs do backend:**
```bash
# Se usando PM2
pm2 logs api

# Logs em arquivo
tail -f backend/logs/app.log

# Logs do Docker
docker-compose logs -f api
```

**Ver logs do PostgreSQL:**
```bash
# Linux
sudo tail -f /var/log/postgresql/postgresql-14-main.log

# Docker
docker logs pg
```

**Ver logs do Redis:**
```bash
# Docker
docker logs redis
```

**Modo debug do Node.js:**
```bash
cd backend
NODE_ENV=dev DEBUG=* npm run dev:server
```

---

## 📚 Recursos Adicionais

### Documentação

- [Guia de Migração Baileys](backend/BAILEYS_MIGRATION_GUIDE.md)
- [Verificação de Setup Baileys](backend/BAILEYS_SETUP_VERIFICATION.md)
- [Implementação de Contatos](backend/CONTACT_SYNC_IMPLEMENTATION.md)
- [Implementação de Grupos](backend/GROUP_CHAT_IMPLEMENTATION.md)

### Comandos Úteis

```bash
# Verificar status dos serviços (PM2)
pm2 status

# Reiniciar backend
pm2 restart api

# Ver logs em tempo real
pm2 logs --lines 100

# Parar todos os serviços
pm2 stop all

# Backup do banco de dados
pg_dump -U postgres -d izing > backup_$(date +%Y%m%d).sql

# Restaurar backup
psql -U postgres -d izing < backup_20231203.sql

# Limpar cache do npm
npm cache clean --force

# Atualizar dependências
npm update

# Verificar vulnerabilidades
npm audit

# Corrigir vulnerabilidades
npm audit fix
```

### Estrutura de Diretórios

```
izing.io/
├── backend/
│   ├── src/
│   │   ├── app/           # Configuração da aplicação
│   │   ├── config/        # Configurações
│   │   ├── controllers/   # Controladores
│   │   ├── database/      # Migrações e seeds
│   │   ├── helpers/       # Funções auxiliares
│   │   ├── libs/          # Bibliotecas (wbot, socket, etc)
│   │   ├── middleware/    # Middlewares
│   │   ├── models/        # Modelos do banco
│   │   ├── routes/        # Rotas da API
│   │   ├── services/      # Lógica de negócio
│   │   └── utils/         # Utilitários
│   ├── .env               # Variáveis de ambiente
│   ├── package.json       # Dependências
│   └── tsconfig.json      # Config TypeScript
├── frontend/
│   ├── src/
│   │   ├── assets/        # Imagens, fontes, etc
│   │   ├── boot/          # Plugins Quasar
│   │   ├── components/    # Componentes Vue
│   │   ├── css/           # Estilos
│   │   ├── layouts/       # Layouts
│   │   ├── pages/         # Páginas
│   │   ├── router/        # Rotas
│   │   ├── service/       # Serviços API
│   │   └── store/         # Vuex store
│   ├── .env               # Variáveis de ambiente
│   └── package.json       # Dependências
└── README.md              # Documentação principal
```

### Portas Utilizadas

| Serviço | Porta | Descrição |
|---------|-------|-----------|
| Backend API | 3000 | API REST principal |
| Frontend | 3003 | Interface web |
| Proxy | 3100 | Proxy reverso |
| PostgreSQL | 5432 | Banco de dados |
| Redis | 6379 | Cache e filas |
| RabbitMQ | 5672 | Message broker (opcional) |
| RabbitMQ Management | 15672 | Interface web RabbitMQ (opcional) |

---

## 🎯 Próximos Passos

Após configurar o ambiente local:

1. **Explore o Sistema**
   - Navegue pelas diferentes seções
   - Teste o envio de mensagens
   - Configure filas e departamentos

2. **Conecte Canais**
   - WhatsApp (via Baileys)
   - Facebook Messenger (opcional)
   - Instagram (opcional)
   - Telegram (opcional)

3. **Configure Chatbots**
   - Crie fluxos de atendimento
   - Configure respostas automáticas
   - Defina horários de funcionamento

4. **Personalize**
   - Ajuste as configurações
   - Customize a interface
   - Configure integrações

5. **Desenvolva**
   - Crie novos recursos
   - Contribua com o projeto
   - Reporte bugs e sugestões

---

## 🆘 Suporte

Se você encontrar problemas não listados aqui:

1. **Verifique os logs** - A maioria dos erros está documentada nos logs
2. **Consulte a documentação** - Leia os arquivos `.md` na pasta `backend/`
3. **Issues no GitHub** - [github.com/ldurans/izing.io/issues](https://github.com/ldurans/izing.io/issues)
4. **Grupo WhatsApp** - [Grupo IZING](https://chat.whatsapp.com/IIReEheixAx27ZbneHpskP)
5. **Comunidade** - Participe das discussões e ajude outros usuários

---

## ✅ Checklist de Instalação

Use este checklist para garantir que tudo está configurado:

- [ ] Node.js 18+ instalado
- [ ] PostgreSQL 12+ instalado e rodando
- [ ] Redis instalado e rodando
- [ ] Repositório clonado
- [ ] Dependências do backend instaladas (`npm install`)
- [ ] Dependências do frontend instaladas (`npm install`)
- [ ] Banco de dados `izing` criado
- [ ] Arquivo `.env` do backend configurado
- [ ] Arquivo `.env` do frontend configurado
- [ ] Migrações executadas (`npx sequelize db:migrate`)
- [ ] Seeds executados (opcional - `npx sequelize db:seed:all`)
- [ ] Backend iniciado e rodando na porta 3000
- [ ] Frontend iniciado e rodando na porta 3003
- [ ] Login realizado com sucesso
- [ ] WhatsApp conectado via QR code
- [ ] Mensagem de teste enviada e recebida

---

**Parabéns! 🎉** Se você chegou até aqui e marcou todos os itens, seu ambiente Izing está pronto para uso!

---

*Última atualização: 03/12/2025*  
*Versão do Izing: 1.9.0 com Baileys*
