# S&P 500 Stock Analyzer

A web application that displays S&P 500 stock data with 20-day Simple Moving Average (SMA) using Alpha Vantage API.

## Features

- Dropdown selection of 50 popular S&P 500 stocks
- 1-year historical closing price data
- 20-day Simple Moving Average calculation
- Data caching to reduce API calls (1-hour cache duration)
- Interactive Chart.js visualization
- Responsive design

## Setup

1. **Get Alpha Vantage API Key**:
   - Visit https://www.alphavantage.co/support/#api-key
   - Register for a free API key
   - Free tier allows 5 API requests per minute and 500 requests per day

2. **Configure API Key**:
   - Open `app.js`
   - Replace `'Your API Key'` with your actual Alpha Vantage API key:
   ```javascript
   const API_KEY = 'YOUR_ACTUAL_API_KEY_HERE';
   ```

3. **Run the Application**:
   - Open `index.html` in a web browser
   - Or serve it using a local web server

## Usage

1. Select a stock symbol from the dropdown
2. Click "Load Data" to fetch and display the data
3. View the chart showing:
   - Blue line: Daily closing prices
   - Red dashed line: 20-day Simple Moving Average
4. The application caches data for 1 hour to minimize API calls

## API Notes

- Free tier limitations: 5 requests per minute, 500 requests per day
- Data is cached locally for 1 hour
- If you exceed rate limits, you'll see API error messages

## File Structure

- `index.html` - Main HTML file with UI
- `app.js` - JavaScript with API integration, caching, and chart rendering
- `README.md` - This documentation file

## Technical Details

- Uses Alpha Vantage TIME_SERIES_DAILY endpoint
- Implements 20-day SMA calculation
- Local storage caching with expiration
- Chart.js for interactive charts
- Responsive Bootstrap-inspired design