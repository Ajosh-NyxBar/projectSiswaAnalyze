// Simple test to check authentication status
console.log('=== Authentication Test ===');

// Check localStorage
const userStr = localStorage.getItem('user');
console.log('User string from localStorage:', userStr);

if (userStr) {
    const user = JSON.parse(userStr);
    console.log('Parsed user object:', user);
    console.log('Has token:', !!user.token);
    console.log('Token preview:', user.token ? user.token.substring(0, 20) + '...' : 'NO TOKEN');
} else {
    console.log('No user found in localStorage');
}

// Test API call
fetch('http://localhost:3001/api/students', {
    method: 'GET',
    headers: {
        'Content-Type': 'application/json',
        'Authorization': userStr ? `Bearer ${JSON.parse(userStr).token}` : ''
    }
})
.then(response => {
    console.log('API Response status:', response.status);
    return response.json();
})
.then(data => {
    console.log('API Response data:', data);
})
.catch(error => {
    console.error('API Error:', error);
});
