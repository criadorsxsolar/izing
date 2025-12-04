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

async function checkUser() {
  try {
    await sequelize.authenticate();
    console.log('✅ Conectado ao banco de dados\n');

    // Buscar usuário
    const [users] = await sequelize.query(
      'SELECT id, name, email, "passwordHash", profile, "tenantId" FROM "Users" WHERE email = ?',
      { replacements: ['admin@izing.io'] }
    );

    if (users.length === 0) {
      console.log('❌ Usuário não encontrado!');
      return;
    }

    const user = users[0];
    console.log('📋 Dados do usuário:');
    console.log('   ID:', user.id);
    console.log('   Nome:', user.name);
    console.log('   Email:', user.email);
    console.log('   Profile:', user.profile);
    console.log('   TenantId:', user.tenantId);
    console.log('   Hash:', user.passwordHash);

    // Testar senhas
    const passwords = ['admin123', '123456', 'admin', 'password'];
    console.log('\n🔐 Testando senhas:');
    
    for (const pwd of passwords) {
      const isValid = bcrypt.compareSync(pwd, user.passwordHash);
      console.log(`   "${pwd}": ${isValid ? '✅ VÁLIDA' : '❌ inválida'}`);
    }

  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    await sequelize.close();
  }
}

checkUser();
