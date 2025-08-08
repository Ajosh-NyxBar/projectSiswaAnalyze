import { execSync } from 'child_process';

const API_BASE_URL = 'http://localhost:3001/api';

// Helper function to make HTTP requests using curl
async function makeRequest(url, options = {}) {
  const { method = 'GET', headers = {}, body } = options;
  
  let curlCommand = `curl -s -X ${method}`;
  
  // Add headers
  Object.entries(headers).forEach(([key, value]) => {
    curlCommand += ` -H "${key}: ${value}"`;
  });
  
  // Add body for POST requests
  if (body && (method === 'POST' || method === 'PUT')) {
    curlCommand += ` -d '${body}'`;
  }
  
  curlCommand += ` "${url}"`;
  
  try {
    const result = execSync(curlCommand, { encoding: 'utf8' });
    return JSON.parse(result);
  } catch (error) {
    console.error('Request failed:', error.message);
    throw error;
  }
}

async function testTeacherStudents() {
  console.log('🧪 Testing Teacher Student Access...\n');

  try {
    // Test 1: Login as admin to get teacher data
    console.log('1️⃣ Logging in as admin...');
    const adminLoginData = await makeRequest(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        username: 'admin',
        password: 'admin123'
      })
    });
    if (!adminLoginData.success) {
      throw new Error('Admin login failed: ' + adminLoginData.error?.message);
    }

    console.log('✅ Admin login successful');
    const adminToken = adminLoginData.data.token;

    // Test 2: Check if teacher1 exists and their assigned class
    console.log('\n2️⃣ Checking teacher1 details...');
    const usersResponse = await fetch(`${API_BASE_URL}/users`, {
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      }
    });

    const usersData = await usersResponse.json();
    const teacher1 = usersData.data?.find(user => user.username === 'teacher1');
    
    if (!teacher1) {
      console.log('❌ teacher1 not found');
      return;
    }

    console.log(`✅ teacher1 found - Assigned Class: ${teacher1.assigned_class}`);
    const teacherClass = teacher1.assigned_class;

    // Test 3: Login as teacher1
    console.log('\n3️⃣ Logging in as teacher1...');
    const teacherLoginResponse = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        username: 'teacher1',
        password: 'teacher123'
      })
    });

    const teacherLoginData = await teacherLoginResponse.json();
    if (!teacherLoginData.success) {
      throw new Error('Teacher login failed: ' + teacherLoginData.error?.message);
    }

    console.log('✅ Teacher login successful');
    console.log(`✅ Teacher assigned class: ${teacherLoginData.data.user.assigned_class}`);
    const teacherToken = teacherLoginData.data.token;

    // Test 4: Get students as teacher (should only show assigned class)
    console.log('\n4️⃣ Getting students as teacher...');
    const teacherStudentsResponse = await fetch(`${API_BASE_URL}/students`, {
      headers: {
        'Authorization': `Bearer ${teacherToken}`,
        'Content-Type': 'application/json'
      }
    });

    const teacherStudentsData = await teacherStudentsResponse.json();
    console.log('✅ Teacher students response:', {
      success: teacherStudentsData.success,
      dataLength: teacherStudentsData.data?.length || 0,
      message: teacherStudentsData.message
    });

    if (teacherStudentsData.data && teacherStudentsData.data.length > 0) {
      console.log('👥 Students visible to teacher:');
      teacherStudentsData.data.forEach((student, index) => {
        console.log(`   ${index + 1}. ${student.nama} (${student.nis}) - Kelas: ${student.kelas}`);
      });

      // Check if all students are from the assigned class
      const wrongClassStudents = teacherStudentsData.data.filter(s => s.kelas !== teacherClass);
      if (wrongClassStudents.length === 0) {
        console.log('✅ All students are from the correct assigned class');
      } else {
        console.log('❌ Found students from wrong classes:', wrongClassStudents.map(s => s.kelas));
      }
    } else {
      console.log('📭 No students found for this teacher');
    }

    // Test 5: Add a new student to teacher's class (as admin first)
    console.log('\n5️⃣ Adding new student to teacher\'s class...');
    const timestamp = Date.now().toString().slice(-4);
    const newStudent = {
      nis: `TEST${timestamp}`,
      nama: `Test Student ${timestamp}`,
      kelas: teacherClass,
      tahunAjaran: '2024/2025'
    };

    const addStudentResponse = await fetch(`${API_BASE_URL}/students`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(newStudent)
    });

    const addStudentData = await addStudentResponse.json();
    if (addStudentData.success) {
      console.log(`✅ New student added: ${newStudent.nama} (${newStudent.nis}) to class ${newStudent.kelas}`);
    } else {
      console.log('❌ Failed to add student:', addStudentData.error?.message);
      return;
    }

    // Test 6: Check if teacher can see the new student
    console.log('\n6️⃣ Checking if teacher can see the new student...');
    const updatedStudentsResponse = await fetch(`${API_BASE_URL}/students`, {
      headers: {
        'Authorization': `Bearer ${teacherToken}`,
        'Content-Type': 'application/json'
      }
    });

    const updatedStudentsData = await updatedStudentsResponse.json();
    const newStudentVisible = updatedStudentsData.data?.find(s => s.nis === newStudent.nis);
    
    if (newStudentVisible) {
      console.log(`✅ SUCCESS: Teacher can see new student ${newStudentVisible.nama} (${newStudentVisible.nis})`);
    } else {
      console.log('❌ FAILED: Teacher cannot see the new student');
    }

    console.log('\n🎉 Test completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testTeacherStudents();
