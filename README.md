URL shortener and Rate Limiter: A full-stack web application that allows users to shorten long URLs and track their usage with detailed analytics.

## Features

- **URL Shortening**: Convert long URLs into short 6-character aliases
- **Redirection & Tracking**: Redirect users to original URLs while tracking click counts with timestamps
- **Custom Rate Limiter**: Logic-based rate limiting (5 URLs per minute per IP) without external libraries
- **Analytics Dashboard**: Visualize click data over the last 7 days using Chart.js
- **Real-time Updates**: Refresh analytics without page reload

## Tech Stack

- **Backend**: Node.js, Express, MongoDB
- **Frontend**: React, Chart.js
- **Database**: MongoDB Atlas

## Installation & Setup

### Prerequisites

- Node.js (v14 or higher)
- MongoDB Atlas account (or local MongoDB instance)
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
- The `.env` file is already configured with your MongoDB connection string
- Ensure the MongoDB URI is correct for your setup

4. Start the backend server:
```bash
npm start
```

The backend will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the React development server:
```bash
npm start
```

The frontend will run on `http://localhost:3000`

## Rate Limiter Implementation

The rate limiter is implemented as a custom in-memory solution using a Fixed Window algorithm. It tracks requests per IP address within a 60-second window, allowing a maximum of 5 URL shortening requests per minute. When the limit is exceeded, the system returns a 429 status code with a `retry_after` field indicating the number of seconds until the user can make another request.

Specifically, the implementation avoids asynchronous semaphore overhead by using a simple JavaScript Map to store request timestamps and counts, with periodic cleanup to remove stale entries. This approach provides efficient rate limiting without the complexity of external libraries or database-backed solutions.

## Project Structure

```
url-shortener/
├── backend/
│   ├── config/
│   │   └── db.js              # MongoDB connection
│   ├── models/
│   │   ├── Url.js             # URL schema
│   │   └── Click.js           # Click tracking schema
│   ├── middleware/
│   │   └── rateLimiter.js     # Custom rate limiter
│   ├── routes/
│   │   └── urlRoutes.js       # API endpoints
│   ├── .env                   # Environment variables
│   ├── package.json
│   └── server.js              # Express server
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── App.js             # Main React component
│   │   └── index.js           # React entry point
│   ├── .env                   # React environment variables
│   └── package.json
└── README.md
```

## Usage

1. Open the frontend at `http://localhost:3000`
2. Enter a long URL in the input field
3. Click "Shorten URL" to generate a short alias
4. Use the short URL to redirect to the original URL
5. Select a URL from the analytics dashboard to view click data
6. Click "Refresh" to update the analytics chart

## Error Handling

- **400 Bad Request**: Invalid URL format or missing URL parameter
- **404 Not Found**: Short URL alias does not exist
- **429 Too Many Requests**: Rate limit exceeded (includes retry_after countdown)
- **500 Internal Server Error**: Server-side errors

