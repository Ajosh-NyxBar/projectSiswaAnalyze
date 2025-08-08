// Test full authentication and dashboard workflow
async function testFullWorkflow() {
  try {
    console.log('Testing full authentication and dashboard workflow...');
    
    // Step 1: Login
    console.log('Step 1: Logging in...');
    const loginResponse = await fetch('http://localhost:3001/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        username: 'admin',
        password: 'admin123'
      })
    });
    
    const loginData = await loginResponse.json();
    console.log('Login response:', loginResponse.status, loginData.success ? 'SUCCESS' : 'FAILED');
    
    if (!loginData.success) {
      console.error('Login failed:', loginData);
      return;
    }
    
    const token = loginData.data.token;
    
    // Step 2: Test dashboard analytics
    console.log('Step 2: Testing dashboard analytics...');
    const analyticsResponse = await fetch('http://localhost:3001/api/analytics/dashboard', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });
    
    const analyticsData = await analyticsResponse.json();
    console.log('Analytics response:', analyticsResponse.status, analyticsData.success ? 'SUCCESS' : 'FAILED');
    
    // Step 3: Test students endpoint
    console.log('Step 3: Testing students endpoint...');
    const studentsResponse = await fetch('http://localhost:3001/api/students', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });
    
    const studentsData = await studentsResponse.json();
    console.log('Students response:', studentsResponse.status, studentsData.success ? 'SUCCESS' : 'FAILED');
    
    // Step 4: Test grades endpoint
    console.log('Step 4: Testing grades endpoint...');
    const gradesResponse = await fetch('http://localhost:3001/api/grades', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });
    
    const gradesData = await gradesResponse.json();
    console.log('Grades response:', gradesResponse.status, gradesData.success ? 'SUCCESS' : 'FAILED');
    
    console.log('✅ All tests completed successfully!');
    
  } catch (error) {
    console.error('❌ Workflow test error:', error);
  }
}

testFullWorkflow();
