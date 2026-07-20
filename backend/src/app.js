const cors = require('cors');
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const routes = require('./routes');
const { setupSwagger } = require('./docs/swagger');
const { errorHandler, notFound } = require('./middlewares/error.middleware');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300 }));

setupSwagger(app);
app.get('/health', (_req, res) => res.json({ success: true, message: 'BullCars API healthy', data: {} }));
app.use('/admin-panel', express.static(require('path').join(__dirname, 'public/admin')));
app.use('/api/v1', routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
