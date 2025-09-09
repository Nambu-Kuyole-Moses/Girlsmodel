const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const { createServer } = require('http');
const { Server } = require('socket.io');
const app = require('../server');

let mongoServer;
let server;

// Set environment variables for testing
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRE = '1d';
process.env.JWT_COOKIE_EXPIRE = '30';
process.env.FILE_UPLOAD_PATH = '/tmp/test-uploads';

// Mock the email sending function
jest.mock('../utils/sendEmail', () => ({
  sendEmail: jest.fn().mockResolvedValue(true),
  Email: class {
    constructor(user, url) {
      this.sendWelcome = jest.fn().mockResolvedValue(true);
      this.sendPasswordReset = jest.fn().mockResolvedValue(true);
      this.sendVerification = jest.fn().mockResolvedValue(true);
    }
  },
}));

// Connect to the in-memory database before tests run
beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });
  
  // Create HTTP server and Socket.IO instance
  server = createServer(app);
  global.io = new Server(server);
  
  // Start the server on a random port
  await new Promise((resolve) => {
    server.listen(0, 'localhost', () => {
      global.agent = request.agent(server);
      resolve();
    });
  });
});

// Clear all test data after each test
afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
  jest.clearAllMocks();
});

// Disconnect and close the database and server after all tests
afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongoServer.stop();
  
  // Close the server
  await new Promise((resolve) => server.close(resolve));
  
  // Clean up any files that might have been uploaded during tests
  const fs = require('fs');
  const path = require('path');
  const uploadDir = path.join(process.cwd(), 'public', 'uploads');
  if (fs.existsSync(uploadDir)) {
    fs.rmSync(uploadDir, { recursive: true, force: true });
  }
});

// Global test helpers
global.loginTestUser = async (userData = {}) => {
  const User = require('../models/User');
  
  // Create a test user
  const user = await User.create({
    name: 'Test User',
    email: 'test@example.com',
    password: 'password123',
    role: 'user',
    ...userData,
  });
  
  // Log in the user and get the token
  const res = await request(server)
    .post('/api/v1/auth/login')
    .send({
      email: user.email,
      password: userData.password || 'password123',
    });
  
  return {
    user,
    token: res.body.token,
  };
};

// Import supertest after setting up the server
const request = require('supertest');
global.request = request;
