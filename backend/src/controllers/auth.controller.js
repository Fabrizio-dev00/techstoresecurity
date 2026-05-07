const prisma = require('../utils/prisma');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const speakeasy = require('speakeasy');
const qrcode = require('qrcode');

const JWT_SECRET = process.env.JWT_SECRET || 'secret';

// Helpers
const validatePasswordStrength = (password) => {
  const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  return regex.test(password);
};

const register = async (req, res) => {
  try {
    const { email, password, nombre_completo, tienda_id } = req.body;

    if (!validatePasswordStrength(password)) {
      return res.status(400).json({ message: 'La contraseña debe tener al menos 8 caracteres, una mayúscula, un número y un carácter especial.' });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: 'El email ya está registrado' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        nombre_completo,
        tienda_id
      }
    });

    res.status(201).json({ message: 'Usuario registrado exitosamente', userId: user.id });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error en el servidor al registrar usuario' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email },
      include: { roles: { include: { role: true } } }
    });

    if (!user) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    if (!user.activo) {
      return res.status(403).json({ message: 'Cuenta desactivada' });
    }

    if (user.bloqueado_hasta && user.bloqueado_hasta > new Date()) {
      return res.status(403).json({ message: 'Cuenta bloqueada temporalmente por demasiados intentos fallidos' });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      const failedAttempts = user.intentos_fallidos + 1;
      let blockedUntil = null;
      if (failedAttempts >= 5) {
        blockedUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 minutos de bloqueo
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { intentos_fallidos: failedAttempts, bloqueado_hasta: blockedUntil }
      });

      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    // Reset failed attempts
    await prisma.user.update({
      where: { id: user.id },
      data: { intentos_fallidos: 0, bloqueado_hasta: null }
    });

    const userRoles = user.roles.map(ur => ur.role.nombre);

    if (user.mfa_habilitado) {
      // Return a temporary token just for MFA validation
      const tempToken = jwt.sign(
        { id: user.id, roles: userRoles, mfaPending: true, mfaVerified: false },
        JWT_SECRET,
        { expiresIn: '5m' }
      );
      return res.status(200).json({ message: 'MFA requerido', token: tempToken, mfaRequired: true });
    }

    // Normal Login without MFA
    const token = jwt.sign(
      { id: user.id, roles: userRoles, mfaVerified: true },
      JWT_SECRET,
      { expiresIn: '12h' }
    );

    res.status(200).json({ message: 'Login exitoso', token, mfaRequired: false, roles: userRoles });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error en el servidor al hacer login' });
  }
};

const setupMFA = async (req, res) => {
  try {
    const userId = req.userId; // Extraído por el verifyToken middleware
    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (user.mfa_habilitado) {
      return res.status(400).json({ message: 'MFA ya está habilitado' });
    }

    const secret = speakeasy.generateSecret({ name: `TechStore (${user.email})` });
    
    await prisma.user.update({
      where: { id: userId },
      data: { mfa_secret: secret.base32 }
    });

    qrcode.toDataURL(secret.otpauth_url, (err, data_url) => {
      if (err) throw err;
      res.json({ secret: secret.base32, qrCode: data_url });
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error configurando MFA' });
  }
};

const verifyMFA = async (req, res) => {
  try {
    const { token } = req.body;
    const userId = req.userId; 

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { roles: { include: { role: true } } }
    });

    const verified = speakeasy.totp.verify({
      secret: user.mfa_secret,
      encoding: 'base32',
      token: token,
      window: 6 // allows 3 minutes before or after
    });

    // Debug logging
    const expectedToken = speakeasy.totp({
      secret: user.mfa_secret,
      encoding: 'base32'
    });
    console.log('--- MFA Debug ---');
    console.log('Secret from DB:', user.mfa_secret);
    console.log('Token received:', token);
    console.log('Expected token now:', expectedToken);
    console.log('Verified:', verified);
    console.log('-----------------');

    if (verified) {
      // Activar MFA si era la primera configuración
      if (!user.mfa_habilitado) {
        await prisma.user.update({
          where: { id: userId },
          data: { mfa_habilitado: true }
        });
      }

      const userRoles = user.roles.map(ur => ur.role.nombre);
      const jwtToken = jwt.sign(
        { id: user.id, roles: userRoles, mfaVerified: true },
        JWT_SECRET,
        { expiresIn: '12h' }
      );

      return res.json({ message: 'MFA verificado correctamente', token: jwtToken, roles: userRoles });
    } else {
      return res.status(401).json({ message: 'Código MFA incorrecto' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error al verificar MFA' });
  }
};

module.exports = { register, login, setupMFA, verifyMFA };
