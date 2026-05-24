const http = require('http');

const request = (method, path, headers, body) => {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          body: JSON.parse(data)
        });
      });
    });

    req.on('error', reject);
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
};

const runTests = async () => {
  console.log('--- STARTING DAY 2 TESTS ---');

  // 1. Signup Alice
  let signupRes;
  try {
    signupRes = await request('POST', '/api/auth/signup', {}, {
      name: 'Alice Day Two',
      email: `alice.day2_${Date.now()}@devpulse.com`,
      password: 'securePassword123',
      role: 'contributor'
    });
    console.log('Signup Res:', signupRes.statusCode, signupRes.body.message);
  } catch (err) {
    console.log('Signup failed or user already exists.');
  }

  // 2. Login Alice
  const loginRes = await request('POST', '/api/auth/login', {}, {
    email: signupRes.body.data.email,
    password: 'securePassword123'
  });
  console.log('Login Res:', loginRes.statusCode, loginRes.body.message);
  const token = loginRes.body.data.token;

  // 3. Create issue without token -> expect 401
  const createNoToken = await request('POST', '/api/issues', {}, {
    title: 'Bug report 1',
    description: 'This is a description that is at least twenty characters long.',
    type: 'bug'
  });
  console.log('Create (No Token):', createNoToken.statusCode, createNoToken.body.message);

  // 4. Create issue with invalid token -> expect 401
  const createInvalidToken = await request('POST', '/api/issues', {
    'Authorization': 'Bearer invalidtoken'
  }, {
    title: 'Bug report 1',
    description: 'This is a description that is at least twenty characters long.',
    type: 'bug'
  });
  console.log('Create (Invalid Token):', createInvalidToken.statusCode, createInvalidToken.body.message);

  // 5. Create issue with missing title -> expect 400
  const createNoTitle = await request('POST', '/api/issues', {
    'Authorization': `Bearer ${token}`
  }, {
    description: 'This is a description that is at least twenty characters long.',
    type: 'bug'
  });
  console.log('Create (No Title):', createNoTitle.statusCode, createNoTitle.body.message);

  // 6. Create issue with short description -> expect 400
  const createShortDesc = await request('POST', '/api/issues', {
    'Authorization': `Bearer ${token}`
  }, {
    title: 'Valid Title Here',
    description: 'Short',
    type: 'bug'
  });
  console.log('Create (Short Desc):', createShortDesc.statusCode, createShortDesc.body.message);

  // 7. Create issue with invalid type -> expect 400
  const createInvalidType = await request('POST', '/api/issues', {
    'Authorization': `Bearer ${token}`
  }, {
    title: 'Valid Title Here',
    description: 'This is a description that is at least twenty characters long.',
    type: 'invalid_type'
  });
  console.log('Create (Invalid Type):', createInvalidType.statusCode, createInvalidType.body.message);

  // 8. Create issue success (Bug)
  const createBugSuccess = await request('POST', '/api/issues', {
    'Authorization': `Bearer ${token}`
  }, {
    title: 'Database connection timeout under load',
    description: 'Pool exhausts after 50+ concurrent queries, causing 500 errors',
    type: 'bug'
  });
  console.log('Create Bug Success:', createBugSuccess.statusCode, createBugSuccess.body.message, createBugSuccess.body.data);

  // 9. Create another issue success (Feature Request)
  const createFeatureSuccess = await request('POST', '/api/issues', {
    'Authorization': `Bearer ${token}`
  }, {
    title: 'Add light/dark mode theme toggle',
    description: 'Users want to switch between sleek dark mode and high-contrast light mode UI.',
    type: 'feature_request'
  });
  console.log('Create Feature Success:', createFeatureSuccess.statusCode, createFeatureSuccess.body.message, createFeatureSuccess.body.data);

  // 10. GET all issues
  const getAllRes = await request('GET', '/api/issues', {}, null);
  console.log('GET All Issues Status:', getAllRes.statusCode);
  console.log('GET All Issues Data (first element):', JSON.stringify(getAllRes.body.data[0], null, 2));

  // 11. GET issues filtered by type=bug
  const getBugsRes = await request('GET', '/api/issues?type=bug', {}, null);
  console.log('GET Bugs Filtered count:', getBugsRes.body.data.length);

  // 12. GET issues sorted by oldest
  const getOldestRes = await request('GET', '/api/issues?sort=oldest', {}, null);
  console.log('GET Oldest Sorted (First Issue ID):', getOldestRes.body.data[0].id);
};

runTests().catch(console.error);
