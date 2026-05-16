const express = require('express');
const router = express.Router();
const Url = require('../models/Url');
const Click = require('../models/Click');
const rateLimitMiddleware = require('../middleware/rateLimiter');

// Generate 6-character alias
const generateAlias = (length = 6) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// POST /api/shorten - Create short URL
router.post('/shorten', rateLimitMiddleware, async (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    // Validate URL
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return res.status(400).json({ error: 'URL must start with http:// or https://' });
    }

    // Generate unique alias
    let alias = generateAlias();
    let existingUrl = await Url.findOne({ alias });

    while (existingUrl) {
      alias = generateAlias();
      existingUrl = await Url.findOne({ alias });
    }

    // Create new URL
    const newUrl = new Url({
      alias,
      originalUrl: url
    });

    await newUrl.save();

    res.status(201).json({
      alias,
      shortUrl: `/${alias}`,
      originalUrl: url
    });
  } catch (error) {
    console.error('Error shortening URL:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/urls - Get all URLs
router.get('/urls', async (req, res) => {
  try {
    const urls = await Url.find();
    // Sort manually since we're using in-memory storage
    urls.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(urls);
  } catch (error) {
    console.error('Error fetching URLs:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/analytics/:alias - Get analytics for a specific URL
router.get('/analytics/:alias', async (req, res) => {
  try {
    const { alias } = req.params;
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const clicks = await Click.aggregate([
      {
        $match: {
          alias: alias,
          clickedAt: { $gte: sevenDaysAgo }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$clickedAt' }
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    // Fill in missing days with 0 clicks
    const clickData = {};
    clicks.forEach(click => {
      clickData[click._id] = click.count;
    });

    const result = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(sevenDaysAgo);
      date.setDate(date.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      result.push({
        date: dateStr,
        clicks: clickData[dateStr] || 0
      });
    }

    res.json(result);
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /:alias - Redirect to original URL and track click
router.get('/:alias', async (req, res) => {
  try {
    const { alias } = req.params;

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

module.exports = router;
