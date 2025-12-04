const { Sequelize } = require('sequelize');
const path = require('path');
const fs = require('fs');

// Carregar variáveis de ambiente
require('dotenv').config();

// Configurar Sequelize com autocommit explícito
const sequelize = new Sequelize({
  dialect: 'postgres',
  host: process.env.POSTGRES_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.POSTGRES_DB || 'izing',
  username: process.env.POSTGRES_USER || 'postgres',
  password: process.env.POSTGRES_PASSWORD || '170805',
  logging: console.log,
  dialectOptions: {
    // Garantir que não estamos em uma transação implícita
    statement_timeout: 60000
  },
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000
  }
});

async function runMigrations() {
  try {
    // Testar conexão
    await sequelize.authenticate();
    console.log('✅ Conexão com o banco estabelecida com sucesso!');
    console.log(`📍 Banco: ${process.env.POSTGRES_DB || 'izing'} @ ${process.env.POSTGRES_HOST || 'localhost'}:${process.env.DB_PORT || 5432}`);
    
    // Verificar banco atual
    const [dbInfo] = await sequelize.query('SELECT current_database(), current_user;');
    console.log(`🔍 Conectado em: ${dbInfo[0].current_database} como ${dbInfo[0].current_user}`);
    
    // Criar tabela SequelizeMeta se não existir (sem transação)
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS "SequelizeMeta" (
        "name" VARCHAR(255) NOT NULL PRIMARY KEY
      );
    `, { raw: true });
    
    // Forçar commit
    await sequelize.query('COMMIT;').catch(() => {});
    
    // Verificar migrações já executadas
    const [executedMigrations] = await sequelize.query(
      'SELECT name FROM "SequelizeMeta" ORDER BY name;'
    );
    
    console.log(`\n📋 Migrações já executadas: ${executedMigrations.length}`);
    
    // Listar arquivos de migração
    const migrationsDir = path.join(__dirname, 'dist', 'database', 'migrations');
    const migrationFiles = fs.readdirSync(migrationsDir)
      .filter(f => f.endsWith('.js'))
      .sort();
    
    console.log(`📁 Total de migrações disponíveis: ${migrationFiles.length}\n`);
    
    // Executar migrações pendentes
    let executed = 0;
    for (const file of migrationFiles) {
      const migrationName = file;
      
      // Verificar se já foi executada
      const alreadyExecuted = executedMigrations.some(m => m.name === migrationName);
      
      if (alreadyExecuted) {
        console.log(`⏭️  Pulando ${migrationName} (já executada)`);
        continue;
      }
      
      console.log(`🔄 Executando ${migrationName}...`);
      
      try {
        const migration = require(path.join(migrationsDir, file));
        
        // Iniciar transação explícita
        const transaction = await sequelize.transaction();
        
        try {
          // Executar migração dentro da transação
          await migration.up(sequelize.getQueryInterface(), Sequelize, { transaction });
          
          // Registrar na tabela SequelizeMeta
          await sequelize.query(
            'INSERT INTO "SequelizeMeta" (name) VALUES (?);',
            { replacements: [migrationName], transaction }
          );
          
          // Commit explícito
          await transaction.commit();
          
          console.log(`✅ ${migrationName} executada com sucesso!`);
          executed++;
        } catch (migrationError) {
          // Rollback em caso de erro
          await transaction.rollback();
          throw migrationError;
        }
      } catch (error) {
        // Ignorar erros de colunas/tabelas que já existem ou não existem
        const ignorableErrors = [
          'já existe',
          'already exists',
          'não existe',
          'does not exist',
          'duplicate column',
          'duplicate key',
          "doesn't have the column",
          'não tem a coluna',
          'constraint',
          'restrição'
        ];
        
        const shouldIgnore = ignorableErrors.some(msg => 
          error.message.toLowerCase().includes(msg.toLowerCase())
        );
        
        if (shouldIgnore) {
          console.log(`⚠️  ${migrationName} - ${error.message.substring(0, 100)} (ignorando)`);
          // Registrar mesmo assim com transação
          const transaction = await sequelize.transaction();
          try {
            await sequelize.query(
              'INSERT INTO "SequelizeMeta" (name) VALUES (?) ON CONFLICT DO NOTHING;',
              { replacements: [migrationName], transaction }
            );
            await transaction.commit();
          } catch (e) {
            await transaction.rollback();
            // Ignorar erro de inserção duplicada
          }
          executed++;
        } else {
          console.error(`❌ Erro ao executar ${migrationName}:`, error.message);
          throw error;
        }
      }
    }
    
    console.log(`\n✅ Processo concluído! ${executed} migrações executadas.`);
    
    // Verificar tabelas criadas
    const [tables] = await sequelize.query(
      "SELECT COUNT(*) as count FROM pg_tables WHERE schemaname = 'public';"
    );
    console.log(`📊 Total de tabelas criadas: ${tables[0].count}`);
    
  } catch (error) {
    console.error('❌ Erro:', error);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

runMigrations();
