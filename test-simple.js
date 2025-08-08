// Simple test script
const API_BASE_URL = 'http://localhost:3001/api';

async function testTeacherData() {
  try {
    console.log('🧪 Testing teacher login and student data...\n');

    // 1. Login as teacher1
    console.log('1️⃣ Login as teacher1...');
    const loginResponse = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        username: 'teacher1',
        password: 'teacher123'
      })
    });

    const loginData = await loginResponse.json();
    if (!loginData.success) {
      throw new Error('Login failed: ' + loginData.error?.message);
    }

    console.log('✅ Login successful');
    console.log('📋 User data:', JSON.stringify(loginData.data.user, null, 2));
    console.log('🎫 Token available:', !!loginData.data.token);
    console.log('🏫 Assigned class:', loginData.data.user.assigned_class);

    const token = loginData.data.token;

    // 2. Get students data
    console.log('\n2️⃣ Getting students data...');
    const studentsResponse = await fetch(`${API_BASE_URL}/students`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    const studentsData = await studentsResponse.json();
    console.log('✅ Students response:', studentsData.success);
    console.log('📊 Total students:', studentsData.data?.length || 0);

    if (studentsData.data && studentsData.data.length > 0) {
      console.log('\n👥 Students details:');
      studentsData.data.forEach((student, index) => {
        console.log(`   ${index + 1}. ${student.nama} (${student.nis}) - Kelas: ${student.kelas}`);
      });

      // Check X-A students specifically
      const xaStudents = studentsData.data.filter(s => s.kelas === 'X-A');
      console.log(`\n🎯 Students in X-A: ${xaStudents.length}`);
      xaStudents.forEach((student, index) => {
        console.log(`   ${index + 1}. ${student.nama} (${student.nis})`);
      });
    } else {
      console.log('❌ No students found!');
    }

    // 3. Get all students as admin for comparison
    console.log('\n3️⃣ Getting all students as admin...');
    const adminLoginResponse = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        username: 'admin',
        password: 'admin123'
      })
    });

    const adminLoginData = await adminLoginResponse.json();
    if (adminLoginData.success) {
      const adminToken = adminLoginData.data.token;
      
      const allStudentsResponse = await fetch(`${API_BASE_URL}/students`, {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
          'Content-Type': 'application/json'
        }
      });

      const allStudentsData = await allStudentsResponse.json();
      console.log('📊 Total students (admin view):', allStudentsData.data?.length || 0);
      
      if (allStudentsData.data) {
        const xaStudentsAdmin = allStudentsData.data.filter(s => s.kelas === 'X-A');
        console.log(`🎯 X-A students (admin view): ${xaStudentsAdmin.length}`);
        
        console.log('\n📋 All class distribution:');
        const classCounts = {};
        allStudentsData.data.forEach(s => {
          classCounts[s.kelas] = (classCounts[s.kelas] || 0) + 1;
        });
        Object.entries(classCounts).forEach(([kelas, count]) => {
          console.log(`   ${kelas}: ${count} students`);
        });
      }
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testTeacherData();
