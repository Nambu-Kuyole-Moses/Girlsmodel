const User = require('../models/User');
const jwt = require('jsonwebtoken');

// Test suite for authentication routes
describe('Authentication API', () => {
  // Test user data
  const testUser = {
    name: 'Test User',
    email: 'test@example.com',
    password: 'password123',
  };

  // Test user login data
  const loginData = {
    email: 'test@example.com',
    password: 'password123',
  };

  // Test registration
  describe('POST /api/v1/auth/register', () => {
    it('should register a new user', async () => {
      const res = await request(server)
        .post('/api/v1/auth/register')
        .send(testUser);

      expect(res.statusCode).toEqual(201);
      expect(res.body).toHaveProperty('success', true);
      expect(res.body).toHaveProperty('token');
      expect(res.body.data).toHaveProperty('name', testUser.name);
      expect(res.body.data).toHaveProperty('email', testUser.email);
      expect(res.body.data).not.toHaveProperty('password');
    });

    it('should return 400 if required fields are missing', async () => {
      const res = await request(server)
        .post('/api/v1/auth/register')
        .send({ name: 'Incomplete User' });

      expect(res.statusCode).toEqual(400);
      expect(res.body.success).toBe(false);
    });

    it('should not register a user with duplicate email', async () => {
      // First registration
      await request(server)
        .post('/api/v1/auth/register')
        .send(testUser);

      // Second registration with same email
      const res = await request(server)
        .post('/api/v1/auth/register')
        .send(testUser);

      expect(res.statusCode).toEqual(400);
      expect(res.body.success).toBe(false);
    });
  });

  // Test login
  describe('POST /api/v1/auth/login', () => {
    beforeEach(async () => {
      // Register a user before each test
      await request(server)
        .post('/api/v1/auth/register')
        .send(testUser);
    });

    it('should log in an existing user', async () => {
      const res = await request(server)
        .post('/api/v1/auth/login')
        .send(loginData);

      expect(res.statusCode).toEqual(200);
      expect(res.body).toHaveProperty('success', true);
      expect(res.body).toHaveProperty('token');
      expect(res.body.data).toHaveProperty('name', testUser.name);
      expect(res.body.data).toHaveProperty('email', testUser.email);
    });

    it('should return 401 for invalid credentials', async () => {
      const res = await request(server)
        .post('/api/v1/auth/login')
        .send({
          email: 'test@example.com',
          password: 'wrongpassword',
        });

      expect(res.statusCode).toEqual(401);
      expect(res.body.success).toBe(false);
    });
  });

  // Test get current user
  describe('GET /api/v1/auth/me', () => {
    let token;

    beforeEach(async () => {
      // Register and login a user
      await request(server)
        .post('/api/v1/auth/register')
        .send(testUser);

      const loginRes = await request(server)
        .post('/api/v1/auth/login')
        .send(loginData);

      token = loginRes.body.token;
    });

    it('should return current user data with valid token', async () => {
      const res = await request(server)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toEqual(200);
      expect(res.body).toHaveProperty('success', true);
      expect(res.body.data).toHaveProperty('name', testUser.name);
      expect(res.body.data).toHaveProperty('email', testUser.email);
      expect(res.body.data).not.toHaveProperty('password');
    });

    it('should return 401 without token', async () => {
      const res = await request(server)
        .get('/api/v1/auth/me');

      expect(res.statusCode).toEqual(401);
      expect(res.body.success).toBe(false);
    });
  });

  // Test forgot password
  describe('POST /api/v1/auth/forgotpassword', () => {
    beforeEach(async () => {
      await request(server)
        .post('/api/v1/auth/register')
        .send(testUser);
    });

    it('should return 200 and send reset email for valid email', async () => {
      const res = await request(server)
        .post('/api/v1/auth/forgotpassword')
        .send({ email: testUser.email });

      expect(res.statusCode).toEqual(200);
      expect(res.body).toHaveProperty('success', true);
      expect(res.body).toHaveProperty('message', 'Email sent');
    });

    it('should return 404 for non-existent email', async () => {
      const res = await request(server)
        .post('/api/v1/auth/forgotpassword')
        .send({ email: 'nonexistent@example.com' });

      expect(res.statusCode).toEqual(404);
      expect(res.body.success).toBe(false);
    });
  });
});
