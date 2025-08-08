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
    console.log('Login successful');

    if (!loginData.success) {
      console.error('Login failed');
      return;
    }

    const token = loginData.data.token;

    // Test students endpoint
    console.log('Testing students endpoint...');
    const studentsResponse = await fetch('http://localhost:3001/api/students', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const studentsData = await studentsResponse.json();
    console.log('Students response status:', studentsResponse.status);
    console.log('Students response:', studentsData);

    // Test grades endpoint
    console.log('Testing grades endpoint...');
    const gradesResponse = await fetch('http://localhost:3001/api/grades', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const gradesData = await gradesResponse.json();
    console.log('Grades response status:', gradesResponse.status);
    console.log('Grades response:', gradesData);

  } catch (error) {
    console.error('Test error:', error);
  }
}

testStudentsEndpoint();
