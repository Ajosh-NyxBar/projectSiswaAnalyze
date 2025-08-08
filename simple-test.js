// Simple test to verify teacher student access
const API_BASE_URL = 'http://localhost:3001/api';

async function testTeacherStudentAccess() {
    console.log('🧪 Testing Teacher Student Access...\n');

    try {
        // Test 1: Login as admin
        console.log('1️⃣ Logging in as admin...');
        const adminResponse = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'admin', password: 'admin123' })
        });
        const adminData = await adminResponse.json();
        if (!adminData.success) throw new Error('Admin login failed');
        console.log('✅ Admin login successful');

        // Test 2: Get teacher1 info
        console.log('\n2️⃣ Getting teacher1 info...');
        const usersResponse = await fetch(`${API_BASE_URL}/users`, {
            headers: { 'Authorization': `Bearer ${adminData.data.token}` }
        });
        const usersData = await usersResponse.json();
        const teacher1 = usersData.data?.find(u => u.username === 'teacher1');
        if (!teacher1) throw new Error('teacher1 not found');
        console.log(`✅ teacher1 found - Assigned Class: ${teacher1.assigned_class}`);

        // Test 3: Add new student to teacher's class
        console.log('\n3️⃣ Adding new student...');
        const timestamp = Date.now().toString().slice(-4);
        const newStudent = {
            nis: `TEST${timestamp}`,
            nama: `Test Student ${timestamp}`,
            kelas: teacher1.assigned_class,
            tahunAjaran: '2024/2025'
        };

        const addResponse = await fetch(`${API_BASE_URL}/students`, {
            method: 'POST',
            headers: { 
                'Authorization': `Bearer ${adminData.data.token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(newStudent)
        });
        const addData = await addResponse.json();
        if (!addData.success) throw new Error('Failed to add student');
        console.log(`✅ Student added: ${newStudent.nama}`);

        // Test 4: Login as teacher
        console.log('\n4️⃣ Logging in as teacher...');
        const teacherResponse = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'teacher1', password: 'teacher123' })
        });
        const teacherData = await teacherResponse.json();
        if (!teacherData.success) throw new Error('Teacher login failed');
        console.log('✅ Teacher login successful');

        // Test 5: Get students as teacher
        console.log('\n5️⃣ Getting students as teacher...');
        const studentsResponse = await fetch(`${API_BASE_URL}/students`, {
            headers: { 'Authorization': `Bearer ${teacherData.data.token}` }
        });
        const studentsData = await studentsResponse.json();
        console.log(`✅ Found ${studentsData.data?.length || 0} students`);

        // Check if new student is visible
        const newStudentFound = studentsData.data?.find(s => s.nis === newStudent.nis);
        if (newStudentFound) {
            console.log(`✅ SUCCESS: New student ${newStudentFound.nama} is visible to teacher!`);
        } else {
            console.log('❌ FAILED: New student not visible to teacher');
        }

        console.log('\n🎉 Test completed!');

    } catch (error) {
        console.error('❌ Test failed:', error.message);
    }
}

// Run the test if we're in Node.js environment
if (typeof window === 'undefined') {
    // Node.js
    const fetch = (await import('node-fetch')).default;
    testTeacherStudentAccess();
} else {
    // Browser
    window.testTeacherStudentAccess = testTeacherStudentAccess;
}
