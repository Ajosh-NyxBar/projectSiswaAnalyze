import fetch from 'node-fetch';

async function testStudentsEndpoint() {
  try {
    // First login to get token
    console.log('Logging in...');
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
    
    if (!loginData.success) {
      console.error('Login failed');
      return;
    }

    const token = loginData.data.token;

    // Now test students endpoint
    console.log('Testing students endpoint...');
    const studentsResponse = await fetch('http://localhost:3001/api/students', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const studentsData = await studentsResponse.json();
    console.log('Students response:', studentsData);

  } catch (error) {
    console.error('Test error:', error);
  }
}

testStudentsEndpoint();
