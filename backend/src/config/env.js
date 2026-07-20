const dotenv = require('dotenv');

dotenv.config({ path: `${process.cwd()}/backend/.env` });
dotenv.config();

module.exports = {
  port: process.env.PORT || 3000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/bullcars',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'change_this_access_secret',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'change_this_refresh_secret',
  jwtAccessExpires: process.env.JWT_ACCESS_EXPIRES || '15m',
  jwtRefreshExpires: process.env.JWT_REFRESH_EXPIRES || '7d',
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID,
    keySecret: process.env.RAZORPAY_KEY_SECRET
  },
  admin: {
    name: process.env.ADMIN_NAME || 'BullCars Admin',
    email: process.env.ADMIN_EMAIL || 'admin@bullcars.in',
    mobile: process.env.ADMIN_MOBILE || '9999999999',
    password: process.env.ADMIN_PASSWORD || 'Admin@12345'
  },
  email: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.SMTP_FROM || process.env.ADMIN_EMAIL || 'admin@bullcars.in',
    exposeOtp: process.env.EXPOSE_EMAIL_OTP === 'true' || process.env.NODE_ENV !== 'production'
  }
};
