/* ==========================================================================
   src/app.js - Cau hinh Express (tach rieng khoi server.js de test goi duoc ma khong mo cong)
   ========================================================================== */
const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// CORS_ORIGIN de trong = cho phep moi origin (tien khi chay Live Server o cong 5500)
const corsOrigin = process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*';
app.use(cors({ origin: corsOrigin }));
app.use(express.json({ limit: '100kb' }));

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
