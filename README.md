[![Grupo do WhatsApp](https://img.shields.io/badge/WhatsApp-Grupo%20IZING-brightgreen.svg)](https://chat.whatsapp.com/IIReEheixAx27ZbneHpskP)

# Izing

Um sistema para gestão de atendimento multicanais centralizado.


**IMPORTANTE**: não garantimos que a utilização desta ferramenta não irá gerar bloqueio nas contas utilizadas. São bots que em sua maioria utilizam APIs secundarias para comunicação com os fornecedores dos serviços. Use com responsabilidade!

<br/>

## Screenshots

![Doação](screenshots/Bot.gif)
<br/>

![Doação](screenshots/dashboard.gif)
<br/>

![Doação](screenshots/izing.gif)
___

<br/>

## Principais funcionalidades

- Multíplos canais de atendimento ✅
- Multíplos usuários simultâneos por canais de atendimento ✅
- Iniciar conversa com contatos existentes (whatsapp) ✅
- Construção de Chatbot interativo ✅
- Enviar e receber mensagens ✅
- Enviar e receber mídias diversas (imagens/áudio/documentos) ✅
- Multiempresas (abordagem de base compartilhada)

<br/>

## Tecnologia WhatsApp

O Izing agora utiliza **Baileys** (@whiskeysockets/baileys) como biblioteca para integração com WhatsApp, substituindo a implementação anterior baseada em Puppeteer (whatsapp-web.js).

### Benefícios do Baileys

- **Melhor Performance**: Redução de 70-80% no uso de memória por sessão
- **Maior Estabilidade**: Conexão direta via WebSocket, sem dependência de navegador
- **Mais Rápido**: 50% mais rápido na conexão inicial e 30% mais rápido no processamento de mensagens
- **Menor Uso de CPU**: Sem overhead de renderização de navegador
- **Manutenção Ativa**: Atualizações regulares para mudanças no protocolo do WhatsApp

### Requisitos do Sistema

- **Node.js**: >= 18.x
- **Memória RAM**: Mínimo 512MB por sessão WhatsApp (vs 2GB anteriormente)
- **Banco de Dados**: PostgreSQL 12+
- **Sem necessidade de Chromium/Chrome**: Baileys não requer navegador

### Migração de whatsapp-web.js para Baileys

Se você está atualizando de uma versão anterior que usava whatsapp-web.js, consulte o [Guia de Migração Baileys](backend/BAILEYS_MIGRATION_GUIDE.md) para instruções detalhadas.

**Nota Importante**: A migração para Baileys requer que todos os números WhatsApp sejam re-autenticados (escaneamento de QR code). Planeje uma janela de manutenção adequada.

<br/>

## Instalando

### Requisitos

Antes de instalar, certifique-se de ter:

- **Node.js** 18.x ou superior
- **PostgreSQL** 12 ou superior
- **Redis** (para filas de mensagens)
- **Nginx** (recomendado para proxy reverso)
- Mínimo **512MB RAM** por sessão WhatsApp
- Mínimo **1GB** de espaço em disco

### Instalação Rápida

```bash
# Clone o repositório
git clone https://github.com/ldurans/izing.io.git
cd izing.io

# Instale as dependências do backend
cd backend
npm install

# Configure as variáveis de ambiente
cp .env.example .env
# Edite o .env com suas configurações

# Execute as migrações do banco de dados
npx sequelize db:migrate

# Inicie o backend
npm start

# Em outro terminal, instale e inicie o frontend
cd ../frontend
npm install
npm run build
```

### Vídeos e Tutoriais

-  [Como Instalar o IZING - Método 2023](https://www.youtube.com/watch?v=0j1v6m4Nk74&t=379s)

### Documentação Adicional

- [Guia de Migração Baileys](backend/BAILEYS_MIGRATION_GUIDE.md) - Para usuários atualizando de versões anteriores
- [Configuração de Sessões WhatsApp](backend/BAILEYS_SETUP_VERIFICATION.md) - Verificação da configuração Baileys

<br/>

## Atualizando

Izing é um trabalho em progresso e estamos frequentemente adicionando novas funcionalidades e correções de bugs.

### Processo de Atualização

```bash
# Pare a aplicação
pm2 stop all  # ou seu método de gerenciamento de processos

# Faça backup do banco de dados
pg_dump -U seu_usuario -d seu_banco > backup_$(date +%Y%m%d).sql

# Atualize o código
git pull origin main

# Atualize as dependências
cd backend
npm install

# Execute novas migrações (se houver)
npx sequelize db:migrate

# Reinicie a aplicação
pm2 restart all
```

<br/>

**IMPORTANTE**: 
- Verifique sempre o `.env.example` e ajuste o seu `.env` antes de atualizar, uma vez que algumas novas variáveis podem ser adicionadas
- Consulte o [CHANGELOG.md](CHANGELOG.md) para ver as mudanças em cada versão
- Para atualizações que envolvem mudanças no WhatsApp (como a migração para Baileys), consulte o [Guia de Migração](backend/BAILEYS_MIGRATION_GUIDE.md)

### Dependências Principais

**Backend:**
- `@whiskeysockets/baileys` - Biblioteca WhatsApp (substituiu whatsapp-web.js)
- `express` - Framework web
- `sequelize` - ORM para banco de dados
- `socket.io` - Comunicação em tempo real
- `bull` - Gerenciamento de filas
- `pino` - Logger estruturado

**Frontend:**
- `quasar` - Framework Vue.js
- `vue` - Framework JavaScript reativo
- `axios` - Cliente HTTP

<br/>

## Solução de Problemas

### Problemas Comuns

**Sessão WhatsApp não conecta:**
- Verifique se o QR code foi escaneado corretamente
- Certifique-se de que o multi-dispositivo está ativado no WhatsApp
- Verifique os logs em `backend/logs/app.log`
- Consulte o [Guia de Migração](backend/BAILEYS_MIGRATION_GUIDE.md#troubleshooting)

**Mensagens não estão sendo enviadas:**
- Verifique o status da sessão no painel admin
- Confirme que o número está no formato correto
- Verifique se há erros nos logs

**Alto uso de memória:**
- Com Baileys, cada sessão usa ~50-100MB (vs 300-500MB anteriormente)
- Se o uso ainda estiver alto, verifique o número de sessões ativas
- Considere aumentar a RAM do servidor se necessário

**Erros de autenticação:**
- Limpe o diretório de autenticação: `rm -rf backend/.wwebjs_auth/session-wbot-{id}/*`
- Tente conectar novamente escaneando o QR code
- Verifique se o WhatsApp está atualizado no celular

Para mais detalhes, consulte a [seção de troubleshooting do guia de migração](backend/BAILEYS_MIGRATION_GUIDE.md#troubleshooting).

<br/>

## FIQUE ATENTO

A utilização desta ferramenta é feita por sua conta e risco. O código é aberto e todos podem contribuir.

**IMPORTANTE sobre WhatsApp**: Este projeto utiliza a biblioteca Baileys para conexão com WhatsApp via protocolo WebSocket. Não garantimos que a utilização desta ferramenta não irá gerar bloqueio nas contas utilizadas. Use com responsabilidade e siga as diretrizes do WhatsApp para uso de APIs não oficiais.

Este projeto não é afiliado, associado, autorizado, endossado por, ou de qualquer forma oficialmente ligado à WhatsApp, ou a qualquer uma das suas filiais ou afiliadas. O website oficial da WhatsApp pode ser encontrado em <https://whatsapp.com>. "WhatsApp", bem como nomes, marcas, emblemas e imagens relacionadas são marcas registadas dos seus respectivos proprietários.

--------------------------
<br/>

## Contribuindo

Contribuições são bem-vindas! Se você encontrou um bug ou tem uma sugestão de melhoria:

1. Faça um fork do projeto
2. Crie uma branch para sua feature (`git checkout -b feature/MinhaFeature`)
3. Commit suas mudanças (`git commit -m 'Adiciona MinhaFeature'`)
4. Push para a branch (`git push origin feature/MinhaFeature`)
5. Abra um Pull Request

### Diretrizes de Contribuição

- Siga os padrões de código existentes
- Adicione testes para novas funcionalidades
- Atualize a documentação conforme necessário
- Certifique-se de que todos os testes passam antes de submeter

<br/>

## Suporte

- **Documentação**: Consulte os arquivos de documentação na pasta `backend/`
- **Issues**: [GitHub Issues](https://github.com/ldurans/izing.io/issues)
- **Grupo WhatsApp**: [Grupo IZING](https://chat.whatsapp.com/IIReEheixAx27ZbneHpskP)
- **Comunidade**: Participe das discussões e ajude outros usuários

<br/>

#### Curtiu? Apoie o projeto!! Com sua doação, será possível continuar com as atualizações. Segue QR code (PIX)  

[<img src="donate.jpeg" height="150" width="200"/>](donate.jpeg)

--------------------------
<br/>

## **Licença e seus requerimentos**

Izing é open-source, licenciado com base na licença GNU Affero General Public License Version 3 [(AGPLv3)](https://www.gnu.org/licenses/agpl-3.0.pt-br.html). O objetivo da licença AGPL é maximizar a liberdade do usuário e incentivar as empresas a contribuir com o código aberto.

Você pode usar o izing em sua própria estrutura, desde que não seja para fins de comercialização.
Você pode fazer um fork do projeto para realizar suas alterações, implementar os recursos desejados, mas deverá abrir o código para a comunidade, conforme previsto pela licença. 

Uma vez que você deseje utilizar o izing para fins comerciais, todas as suas alterações, seu código fonte, precisa ser aberto (open source) para acesso pela comunidade, conforme licença. Bem como, deverá de forma clara, evidenciar aos seus usuários/clientes em menção de destaque ao projeto oficial (https://izing.io). Também é requerido a menção que você fornece uma versão alterada do izing e, em algum lugar do seu site, deverá fornecer o link para o repositório do seu projeto, permitindo que todos possam verificar as mudanças realizadas.

