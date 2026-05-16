import React, { useState, useEffect } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

function App() {
  const [url, setUrl] = useState('');
  const [shortUrl, setShortUrl] = useState('');
  const [error, setError] = useState('');
  const [rateLimitError, setRateLimitError] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const [urls, setUrls] = useState([]);
  const [selectedUrl, setSelectedUrl] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);

  // Countdown timer for rate limit
  useEffect(() => {
    let interval;
    if (countdown > 0) {
      interval = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    } else if (countdown === 0 && rateLimitError) {
      setRateLimitError(null);
    }
    return () => clearInterval(interval);
  }, [countdown, rateLimitError]);

  // Fetch all URLs on mount
  useEffect(() => {
    fetchUrls();
  }, []);

  const fetchUrls = async () => {
    try {
      const response = await fetch(`${API_URL}/api/urls`);
      const data = await response.json();
      setUrls(data);
    } catch (err) {
      setError('Failed to fetch URLs');
    }
  };

  const handleShorten = async (e) => {
    e.preventDefault();
    setError('');
    setShortUrl('');
    setRateLimitError(null);

    if (!url) {
      setError('Please enter a URL');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/shorten`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url }),
      });

      const data = await response.json();

      if (response.status === 429) {
        setRateLimitError(data.error);
        setCountdown(data.retry_after);
        setError('');
      } else if (response.ok) {
        setShortUrl(`${API_URL}${data.shortUrl}`);
        setUrl('');
        fetchUrls(); // Refresh the list
      } else {
        setError(data.error || 'Failed to shorten URL');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleUrlSelect = async (alias) => {
    setSelectedUrl(alias);
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/analytics/${alias}`);
      const data = await response.json();
      setAnalytics(data);
    } catch (err) {
      setError('Failed to fetch analytics');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (selectedUrl) {
      await handleUrlSelect(selectedUrl);
    }
  };

  const chartData = {
    labels: analytics ? analytics.map((a) => a.date) : [],
    datasets: [
      {
        label: 'Clicks',
        data: analytics ? analytics.map((a) => a.clicks) : [],
        borderColor: 'rgb(75, 192, 192)',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        tension: 0.1,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Clicks Over Last 7 Days',
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          stepSize: 1,
        },
      },
    },
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h1 style={{ textAlign: 'center', color: '#333' }}>URL Shortener with Analytics</h1>

      {/* URL Shortener Section */}
      <div style={{ backgroundColor: '#f5f5f5', padding: '20px', borderRadius: '8px', marginBottom: '20px' }}>
        <h2 style={{ color: '#333' }}>Shorten a URL</h2>
        <form onSubmit={handleShorten}>
          <div style={{ marginBottom: '15px' }}>
            <input
              type="url"
              placeholder="Enter your long URL here (e.g., https://example.com)"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={countdown > 0}
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '16px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                boxSizing: 'border-box',
              }}
            />
          </div>
          <button
            type="submit"
            disabled={loading || countdown > 0}
            style={{
              padding: '12px 24px',
              fontSize: '16px',
              backgroundColor: countdown > 0 ? '#ccc' : '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: countdown > 0 ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Shortening...' : countdown > 0 ? `Wait ${countdown}s` : 'Shorten URL'}
          </button>
        </form>

        {rateLimitError && (
          <div style={{ marginTop: '15px', padding: '10px', backgroundColor: '#fff3cd', borderRadius: '4px', color: '#856404' }}>
            <strong>Rate Limit Exceeded:</strong> {rateLimitError}. Please wait {countdown} seconds before trying again.
          </div>
        )}

        {error && !rateLimitError && (
          <div style={{ marginTop: '15px', padding: '10px', backgroundColor: '#f8d7da', borderRadius: '4px', color: '#721c24' }}>
            <strong>Error:</strong> {error}
          </div>
        )}

        {shortUrl && (
          <div style={{ marginTop: '15px', padding: '10px', backgroundColor: '#d4edda', borderRadius: '4px', color: '#155724' }}>
            <strong>Success!</strong> Your short URL is:{' '}
            <a href={shortUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#155724', fontWeight: 'bold' }}>
              {shortUrl}
            </a>
          </div>
        )}
      </div>

      {/* Analytics Dashboard Section */}
      <div style={{ backgroundColor: '#f5f5f5', padding: '20px', borderRadius: '8px' }}>
        <h2 style={{ color: '#333' }}>Analytics Dashboard</h2>
        
        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ color: '#555' }}>Select a URL to view analytics:</h3>
          <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #ddd', borderRadius: '4px', backgroundColor: 'white' }}>
            {urls.length === 0 ? (
              <p style={{ padding: '10px', color: '#777' }}>No URLs shortened yet.</p>
            ) : (
              urls.map((u) => (
                <div
                  key={u.alias}
                  onClick={() => handleUrlSelect(u.alias)}
                  style={{
                    padding: '10px',
                    cursor: 'pointer',
                    borderBottom: '1px solid #eee',
                    backgroundColor: selectedUrl === u.alias ? '#e3f2fd' : 'white',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = selectedUrl === u.alias ? '#e3f2fd' : '#f5f5f5'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = selectedUrl === u.alias ? '#e3f2fd' : 'white'}
                >
                  <strong>/{u.alias}</strong> - {u.originalUrl}
                </div>
              ))
            )}
          </div>
        </div>

        {selectedUrl && analytics && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <h3 style={{ color: '#555' }}>Analytics for /{selectedUrl}</h3>
              <button
                onClick={handleRefresh}
                disabled={loading}
                style={{
                  padding: '8px 16px',
                  fontSize: '14px',
                  backgroundColor: '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                }}
              >
                {loading ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
              <Line data={chartData} options={chartOptions} />
            </div>
          </div>
        )}

        {selectedUrl && loading && (
          <div style={{ textAlign: 'center', padding: '20px', color: '#666' }}>
            Loading analytics...
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
