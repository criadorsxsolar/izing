const { Sequelize } = require('sequelize');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const sequelize = new Sequelize({
  dialect: 'postgres',
  host: process.env.POSTGRES_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.POSTGRES_DB || 'izing',
  username: process.env.POSTGRES_USER || 'postgres',
  password: process.env.POSTGRES_PASSWORD || '170805',
  logging: false
});

async function updatePassword() {
  try {
    await sequelize.authenticate();
    console.log('✅ Conectado ao banco de dados');

    // Gerar novo hash para "admin123"
    const newPassword = 'admin123';
    const salt = bcrypt.genSaltSync(8);
    const newHash = bcrypt.hashSync(newPassword, salt);

    console.log(`\n🔐 Nova senha: ${newPassword}`);
    console.log(`🔑 Novo hash: ${newHash}`);

    // Atualizar senha no banco
    await sequelize.query(
      'UPDATE "Users" SET "passwordHash" = ? WHERE email = ?',
      { replacements: [newHash, 'admin@izing.io'] }
    );

    console.log('\n✅ Senha atualizada com sucesso!');
    console.log('\n📋 Credenciais de acesso:');
    console.log('   Email: admin@izing.io');
    console.log('   Senha: admin123');

  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    await sequelize.close();
  }
}

updatePassword();
