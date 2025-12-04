const bcrypt = require('bcryptjs');

// Gerar hash para a senha "admin123"
const password = 'admin123';
const salt = bcrypt.genSaltSync(8);
const hash = bcrypt.hashSync(password, salt);

console.log('Senha:', password);
console.log('Hash:', hash);

// Verificar se o hash do seed está correto
const seedHash = '$2a$08$/wEAiCcLkfGcnzxCQprgYeFryP7MCOIbjcpRlWTPY/EQ/ON.gI0qS';
const isValid = bcrypt.compareSync(password, seedHash);

console.log('\nVerificando hash do seed:');
console.log('Hash do seed válido para "admin123"?', isValid);

// Testar outras senhas comuns
const commonPasswords = ['123456', 'admin', 'password', 'izing123'];
console.log('\nTestando senhas comuns contra o hash do seed:');
commonPasswords.forEach(pwd => {
  const valid = bcrypt.compareSync(pwd, seedHash);
  console.log(`"${pwd}":`, valid);
});
