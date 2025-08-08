// Test CORS from frontend
async function testCORS() {
  try {
    console.log('Testing CORS...');
    
    // Test preflight request (OPTIONS)
    const optionsResponse = await fetch('http://localhost:3001/api/analytics/dashboard', {
      method: 'OPTIONS',
      headers: {
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'Content-Type,Authorization',
        'Origin': 'http://localhost:5173'
      }
    });
    
    console.log('OPTIONS response status:', optionsResponse.status);
    console.log('OPTIONS response headers:', Object.fromEntries(optionsResponse.headers.entries()));
    
    // Test actual request
    const getResponse = await fetch('http://localhost:3001/api/analytics/dashboard', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test'
      }
    });
    
    console.log('GET response status:', getResponse.status);
    console.log('GET response headers:', Object.fromEntries(getResponse.headers.entries()));
    
  } catch (error) {
    console.error('CORS test error:', error);
  }
}

testCORS();
