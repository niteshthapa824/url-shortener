require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const urlRoutes = require('./routes/urlRoutes');

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api', urlRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK' });
});

// Redirect route (without /api prefix for short URLs)
app.get('/:alias', async (req, res) => {
  try {
    const { alias } = req.params;
    const Url = require('./models/Url');
    const Click = require('./models/Click');

    const urlDoc = await Url.findOne({ alias });

    if (!urlDoc) {
      return res.status(404).json({ error: 'URL not found' });
    }

    // Track click
    const click = new Click({ alias });
    await click.save();

    // Redirect
    res.redirect(urlDoc.originalUrl);
  } catch (error) {
    console.error('Error redirecting:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
