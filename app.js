// Enhanced element verification
function verifyAppReady() {
    try {
        const select = document.getElementById('stockSymbol');
        const button = document.getElementById('loadDataBtn');
        
        if (!select || !button) {
            console.warn('Required elements not ready');
            return false;
        }

        // Add robust event handling
        select.onchange = function() {
            console.log('Stock selected:', this.value);
            button.disabled = !this.value;
            this.style.border = this.value 
                ? '2px solid green' 
                : '1px solid red';
            
            // Visual feedback
            const feedback = document.getElementById('selectionFeedback') || 
                            document.createElement('div');
            feedback.id = 'selectionFeedback';
            feedback.textContent = this.value 
                ? `Selected: ${this.value}` 
                : 'No stock selected';
            feedback.style.color = this.value ? 'green' : 'red';
            document.body.appendChild(feedback);
        };

        // Initial state
        button.disabled = true;
        return true;
    } catch (error) {
        console.error('Initialization error:', error);
        return false;
    }
}

// Initialize with retries
function initializeWithRetry(attempt = 0) {
    if (verifyAppReady()) {
        console.log('App initialized successfully');
    } else if (attempt < 5) {
        console.log(`Retrying initialization (attempt ${attempt + 1})`);
        setTimeout(() => initializeWithRetry(attempt + 1), 300 * (attempt + 1));
    } else {
        console.error('Failed to initialize after multiple attempts');
    }
}

// Start initialization
document.addEventListener('DOMContentLoaded', initializeWithRetry);
window.addEventListener('load', initializeWithRetry);
setTimeout(initializeWithRetry, 1000); // Fallback

// Alpha Vantage API configuration
const API_KEY = 'BR9370W7M8OLU2WR';
const BASE_URL = 'https://www.alphavantage.co/query';

// Data cache with 1-hour expiration
const dataCache = new Map();
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour in milliseconds

// S&P 500 stock symbols (top 50 for demo)
const SP500_STOCKS = [
    'AAPL', 'MSFT', 'AMZN', 'GOOGL', 'META', 'TSLA', 'BRK.B', 'UNH', 'JNJ', 'V',
    'JPM', 'WMT', 'PG', 'NVDA', 'HD', 'MA', 'BAC', 'DIS', 'ADBE', 'PYPL',
    'NFLX', 'CMCSA', 'XOM', 'PFE', 'VZ', 'CSCO', 'KO', 'PEP', 'T', 'MRK',
    'ABT', 'AVGO', 'COST', 'CRM', 'DHR', 'MCD', 'NKE', 'TMO', 'ACN', 'LIN',
    'AMD', 'HON', 'PM', 'UNP', 'IBM', 'RTX', 'GS', 'CAT', 'SBUX', 'MMM'
];

let chart = null;

// Initialize the application
function verifyElements() {
    const elements = {
        select: document.getElementById('stockSymbol'),
        button: document.getElementById('loadDataBtn'),
        chart: document.getElementById('stockChart')
    };
    
    const missing = Object.entries(elements)
        .filter(([_, el]) => !el)
        .map(([name]) => name);
        
    if (missing.length) {
        console.error('Missing elements:', missing.join(', '));
        return false;
    }
    
    return elements;
}

function initializeApp() {
    const elements = verifyElements();
    if (!elements) {
        console.log('Retrying initialization in 200ms...');
        setTimeout(initializeApp, 200);
        return;
    }

    const { select, button } = elements;
    
    try {
        // Clear and populate dropdown
        select.innerHTML = '';
        const defaultOption = document.createElement('option');
        defaultOption.value = '';
        defaultOption.textContent = 'Select a stock...';
        select.appendChild(defaultOption);

        SP500_STOCKS.sort().forEach(symbol => {
            const option = document.createElement('option');
            option.value = symbol;
            option.textContent = symbol;
            select.appendChild(option);
        });

        // Safely add event listeners
        if (select && typeof select.addEventListener === 'function') {
            select.addEventListener('change', function() {
                if (button) {
                    button.disabled = !this.value;
                    select.style.border = this.value 
                        ? '2px solid #4CAF50' 
                        : '1px solid #ddd';
                }
            });
        }

        if (button && typeof button.addEventListener === 'function') {
            button.addEventListener('click', loadStockData);
        }
        
        // Initial state
        if (button) button.disabled = true;
        if (select) select.style.border = '1px solid #ddd';
        
        console.log('App initialized successfully');
    } catch (error) {
        console.error('Initialization error:', error);
        setTimeout(initializeApp, 300);
    }
}

// Safe initialization with multiple attempts
function safeInitialize() {
    try {
        initializeApp();
    } catch (error) {
        console.error('Initialization failed, retrying...', error);
        setTimeout(safeInitialize, 500);
    }
}

document.addEventListener('DOMContentLoaded', safeInitialize);
window.addEventListener('load', safeInitialize);
setTimeout(safeInitialize, 1000); // Final fallback

function populateStockDropdown() {
    console.log('Populating stock dropdown...');
    const select = document.getElementById('stockSymbol');
    
    // Clear existing options
    select.innerHTML = '<option value="">Select a stock...</option>';
    
    SP500_STOCKS.sort().forEach(symbol => {
        const option = document.createElement('option');
        option.value = symbol;
        option.textContent = symbol;
        select.appendChild(option);
    });
    
    console.log(`Added ${SP500_STOCKS.length} stocks to dropdown`);
    
    select.addEventListener('change', function() {
        console.log('Stock selected:', this.value);
        document.getElementById('loadDataBtn').disabled = !this.value;
    });
}

function setupEventListeners() {
    document.getElementById('loadDataBtn').addEventListener('click', loadStockData);
}

async function loadStockData() {
    try {
        const symbol = document.getElementById('stockSymbol').value;
        if (!symbol) {
            showError('Please select a stock first');
            return;
        }

        showLoading(true);
        hideError();
        
        // Visual feedback
        const button = document.getElementById('loadDataBtn');
        button.textContent = 'Loading...';
        button.style.backgroundColor = '#FFA500';

        const stockData = await getStockData(symbol);
        renderChart(stockData);
        updateCacheInfo();
    } catch (error) {
        showError(`Failed to load data: ${error.message}`);
        console.error('API Error:', error);
    } finally {
        showLoading(false);
        const button = document.getElementById('loadDataBtn');
        if (button) {
            button.textContent = 'Load Data';
            button.style.backgroundColor = '#3498db';
        }
    }
}

async function getStockData(symbol) {
    // Check cache first
    const cached = getFromCache(symbol);
    if (cached) {
        console.log('Using cached data for', symbol);
        return cached;
    }

    console.log('Fetching fresh data for', symbol);
    const url = `${BASE_URL}?function=TIME_SERIES_DAILY&symbol=${symbol}&apikey=${API_KEY}&outputsize=full`;

    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
    }

    const data = await response.json();
    
    if (data['Error Message'] || data['Note']) {
        throw new Error(data['Error Message'] || data['Note'] || 'API error occurred');
    }

    const timeSeries = data['Time Series (Daily)'];
    if (!timeSeries) {
        throw new Error('No time series data found');
    }

    // Process the data
    const processedData = processStockData(timeSeries, symbol);
    
    // Cache the processed data
    saveToCache(symbol, processedData);
    
    return processedData;
}

function processStockData(timeSeries, symbol) {
    const dates = [];
    const opens = [];
    const highs = [];
    const lows = [];
    const closes = [];
    const volumes = [];

    // Get data for the last year (approx 252 trading days)
    const entries = Object.entries(timeSeries);
    const oneYearData = entries.slice(0, 252).reverse(); // Most recent first

    oneYearData.forEach(([date, data]) => {
        dates.push(date);
        opens.push(parseFloat(data['1. open']));
        highs.push(parseFloat(data['2. high']));
        lows.push(parseFloat(data['3. low']));
        closes.push(parseFloat(data['4. close']));
        volumes.push(parseInt(data['5. volume']));
    });

    // Calculate 20-day and 5-day SMA
    const sma20 = calculateSMA(closes, 20);
    const sma5 = calculateSMA(closes, 5);
    
    // Detect cross events
    const crossEvents = detectCrossEvents(sma20, sma5, dates);

    return {
        symbol,
        dates,
        opens,
        highs,
        lows, 
        closes,
        volumes,
        sma20,
        sma5,
        crossEvents
    };
}

function calculateSMA(prices, period) {
    const sma = [];
    for (let i = period - 1; i < prices.length; i++) {
        const sum = prices.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
        sma.push(sum / period);
    }
    return sma;
}

function detectCrossEvents(sma20, sma5, dates) {
    const events = [];
    
    // We need to align the SMA arrays (sma20 starts at day 19, sma5 at day 4)
    const alignedSma20 = [...Array(15).fill(null), ...sma20]; // Pad to align with sma5
    const alignedSma5 = [...Array(19).fill(null), ...sma5]; // Pad to align with sma20
    
    // Find where they cross (starting from where both have values)
    for (let i = 19; i < Math.min(alignedSma20.length, alignedSma5.length); i++) {
        if (alignedSma20[i] === null || alignedSma5[i] === null) continue;
        if (alignedSma20[i-1] === null || alignedSma5[i-1] === null) continue;
        
        const prevDiff = alignedSma20[i-1] - alignedSma5[i-1];
        const currentDiff = alignedSma20[i] - alignedSma5[i];
        
        // Bullish cross: 20-day crosses above 5-day
        if (prevDiff <= 0 && currentDiff > 0) {
            events.push({
                type: 'bullish',
                date: dates[i],
                index: i,
                sma20: alignedSma20[i],
                sma5: alignedSma5[i]
            });
        }
        // Bearish cross: 20-day crosses below 5-day
        else if (prevDiff >= 0 && currentDiff < 0) {
            events.push({
                type: 'bearish',
                date: dates[i],
                index: i,
                sma20: alignedSma20[i],
                sma5: alignedSma5[i]
            });
        }
    }
    
    return events;
}

function updatePriceTable(data) {
    const tableBody = document.querySelector('#price-table tbody');
    tableBody.innerHTML = '';
    
    for (let i = 0; i < data.dates.length; i++) {
        const row = document.createElement('tr');
        
        // Highlight rows with cross events
        const crossEvent = data.crossEvents.find(event => event.index === i);
        if (crossEvent) {
            row.classList.add(crossEvent.type === 'bullish' ? 'bullish' : 'bearish');
        }
        
        row.innerHTML = `
            <td>${data.dates[i]}</td>
            <td>${data.opens[i].toFixed(2)}</td>
            <td>${data.highs[i].toFixed(2)}</td>
            <td>${data.lows[i].toFixed(2)}</td>
            <td>${data.closes[i].toFixed(2)}</td>
            <td>${data.sma20[i] ? data.sma20[i].toFixed(2) : '-'}</td>
            <td>${data.sma5[i] ? data.sma5[i].toFixed(2) : '-'}</td>
            <td>${crossEvent ? crossEvent.type : ''}</td>
        `;
        
        tableBody.appendChild(row);
    }
}

function renderChart(data) {
    const ctx = document.getElementById('stockChart').getContext('2d');
    
    // Destroy existing chart if it exists
    if (chart) {
        chart.destroy();
    }

    // Prepare chart data
    const chartData = {
        labels: data.dates,
        datasets: [
            {
                label: 'Closing Price',
                data: data.closes,
                borderColor: '#3498db',
                backgroundColor: 'rgba(52, 152, 219, 0.1)',
                borderWidth: 2,
                fill: false,
                tension: 0.1,
                pointStyle: false,
                pointRadius: 0,
                pointHoverRadius: 0
            },
            {
                label: '20-Day SMA',
                data: [...Array(19).fill(null), ...data.sma20], // Pad with nulls for alignment
                borderColor: '#e74c3c',
                backgroundColor: 'rgba(231, 76, 60, 0.1)',
                borderWidth: 2,
                borderDash: [5, 5],
                fill: false,
                tension: 0.1,
                pointStyle: false,
                pointRadius: 0,
                pointHoverRadius: 0
            },
            {
                label: '5-Day SMA',
                data: [...Array(4).fill(null), ...data.sma5], // Pad with nulls for alignment
                borderColor: '#27ae60',
                backgroundColor: 'rgba(39, 174, 96, 0.1)',
                borderWidth: 2,
                borderDash: [5, 5],
                fill: false,
                tension: 0.1,
                pointStyle: false,
                pointRadius: 0,
                pointHoverRadius: 0
            }
        ]
    };



    chart = new Chart(ctx, {
        type: 'line',
        data: chartData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: `${data.symbol} - 1 Year Price with 20 & 5-Day SMAs`,
                    font: { size: 16 }
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    callbacks: {
                        label: function(context) {
                            return `${context.dataset.label}: $${context.parsed.y.toFixed(2)}`;
                        }
                    }
                },
                legend: {
                    display: true,
                    position: 'top'
                },

            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'Date'
                    },
                    ticks: {
                        maxRotation: 45,
                        minRotation: 45
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Price ($)'
                    },
                    beginAtZero: false
                }
            },
            interaction: {
                intersect: false,
                mode: 'index'
            }
        }
    });
    
    // Update price table and display cross events
    updatePriceTable(data);
    displayCrossEventsInfo(data.crossEvents);
}

// Cache management functions
function getFromCache(symbol) {
    const cached = dataCache.get(symbol);
    if (!cached) return null;

    const now = Date.now();
    if (now - cached.timestamp > CACHE_DURATION) {
        dataCache.delete(symbol);
        return null;
    }

    return cached.data;
}

function saveToCache(symbol, data) {
    dataCache.set(symbol, {
        data: data,
        timestamp: Date.now()
    });
}

function updateCacheInfo() {
    const infoElement = document.getElementById('cacheInfo');
    infoElement.textContent = `Cache: ${dataCache.size} stock(s) cached | Total API calls saved: ${dataCache.size}`;
}

// UI helper functions
function showLoading(show) {
    document.getElementById('loading').style.display = show ? 'block' : 'none';
    document.getElementById('loadDataBtn').disabled = show;
}

function showError(message) {
    const errorElement = document.getElementById('error');
    errorElement.textContent = message;
    errorElement.style.display = 'block';
}

function hideError() {
    document.getElementById('error').style.display = 'none';
}

function displayCrossEventsInfo(events) {
    const infoContainer = document.createElement('div');
    infoContainer.style.marginTop = '20px';
    infoContainer.style.padding = '15px';
    infoContainer.style.background = '#f8f9fa';
    infoContainer.style.borderRadius = '8px';
    infoContainer.style.border = '1px solid #e9ecef';
    
    if (events.length === 0) {
        infoContainer.innerHTML = '<h3>📊 No significant cross events detected</h3>' +
                                 '<p>No 20-day/50-day SMA crosses found in the current data range.</p>';
    } else {
        let html = '<h3>📊 Cross Events Detected</h3>';
        
        events.forEach(event => {
            const emoji = event.type === 'bullish' ? '🐂' : '🐻';
            const color = event.type === 'bullish' ? '#27ae60' : '#e74c3c';
            html += `
                <div style="margin: 10px 0; padding: 10px; border-left: 4px solid ${color}; background: white;">
                    <strong>${emoji} ${event.type.toUpperCase()} CROSS</strong><br>
                    <small>Date: ${event.date}</small><br>
                    20SMA: $${event.sma20.toFixed(2)}<br>
                    5SMA: $${event.sma5.toFixed(2)}
                </div>
            `;
        });
        
        infoContainer.innerHTML = html;
    }
    
    // Remove existing info if any
    const existingInfo = document.getElementById('crossEventsInfo');
    if (existingInfo) {
        existingInfo.remove();
    }
    
    infoContainer.id = 'crossEventsInfo';
    document.querySelector('.container').appendChild(infoContainer);
}

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        calculateSMA,
        processStockData,
        getFromCache,
        saveToCache
    };
}