require('dotenv').config();

module.exports = {
  jwtSecret: process.env.JWT_SECRET || 'agro_conecta_secret_key_2026_cauca',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'agro_conecta_refresh_secret_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
};
