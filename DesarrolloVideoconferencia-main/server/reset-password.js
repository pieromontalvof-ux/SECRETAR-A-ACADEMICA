import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from './prisma.js';

const [,, email, newPassword] = process.argv;

if (!email) {
  console.error('Uso: node server/reset-password.js <email> <newPassword>');
  process.exit(1);
}

const password = newPassword || 'NewPass123!';

(async () => {
  try {
    const profile = await prisma.profile.findUnique({ where: { email } });
    if (!profile) {
      console.error('Perfil no encontrado para:', email);
      process.exit(2);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await prisma.profile.update({ where: { id: profile.id }, data: { passwordHash } });

    console.log('Contraseña actualizada para:', email);
    console.log('Nueva contraseña:', password);
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message || err);
    process.exit(1);
  }
})();
