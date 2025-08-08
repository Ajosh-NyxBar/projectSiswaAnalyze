import fetch from 'node-fetch';

async function testCreateStudent() {
  try {
    // First login to get token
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
    
    if (!loginData.success) {
      console.error('❌ Login failed:', loginData);
      return;
    }

    console.log('✅ Login successful');
    const token = loginData.data.token;

    // Test create student
    console.log('\nStep 2: Testing create student...');
    const timestamp = Date.now();
    const studentData = {
      nis: `2024${timestamp.toString().slice(-3)}`, // Use timestamp for unique NIS
      nama: 'Test Student New',
      kelas: 'X-A', 
      tahunAjaran: '2024/2025'
    };

    console.log('Student data to send:', studentData);

    const createStudentResponse = await fetch('http://localhost:3001/api/students', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(studentData)
    });

    const createStudentResult = await createStudentResponse.json();
    console.log('Create student response status:', createStudentResponse.status);
    console.log('Create student response:', createStudentResult);

    if (createStudentResult.success) {
      console.log('✅ Student created successfully!');
      
      // Get the student ID (might need to fetch it)
      console.log('\nStep 2.5: Getting created student...');
      const getStudentResponse = await fetch('http://localhost:3001/api/students', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      const getStudentResult = await getStudentResponse.json();
      const testStudent = getStudentResult.data.find(s => s.nis === studentData.nis);
      
      if (!testStudent) {
        console.log('❌ Could not find created student');
        return;
      }
      
      console.log('Found created student:', testStudent);
      
      // Test create grade for the new student
      console.log('\nStep 3: Testing create grade...');
      const gradeData = {
        siswaId: testStudent.id,
        mataPelajaran: 'Matematika',
        semester: '1',
        tahunAjaran: '2024/2025',
        nilaiAngka: 85.5
      };

      console.log('Grade data to send:', gradeData);

      const createGradeResponse = await fetch('http://localhost:3001/api/grades', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(gradeData)
      });

      const createGradeResult = await createGradeResponse.json();
      console.log('Create grade response status:', createGradeResponse.status);
      console.log('Create grade response:', createGradeResult);

      if (createGradeResult.success) {
        console.log('✅ Grade created successfully!');
      } else {
        console.log('❌ Grade creation failed');
      }
    } else {
      console.log('❌ Student creation failed');
    }

  } catch (error) {
    console.error('❌ Test error:', error);
  }
}

testCreateStudent();
