# Girls Model School - Backend

Backend API for the Girls Model School application, built with Node.js, Express, and MongoDB.

## Features

- User authentication and authorization (JWT)
- Role-based access control
- File uploads (images and documents)
- Search functionality
- Email notifications
- API documentation with Swagger
- Testing with Jest
- CI/CD with GitHub Actions

## Prerequisites

- Node.js 16.x or higher
- MongoDB 5.0 or higher
- npm or yarn

## Getting Started

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/girls-model-backend.git
   cd girls-model-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   - Copy `.env.example` to `.env`
   - Update the variables with your configuration

4. **Run the application**
   ```bash
   # Development
   npm run dev

   # Production
   npm start
   ```

5. **Access the API**
   - API Base URL: `http://localhost:5000/api/v1`
   - API Documentation: `http://localhost:5000/api-docs`

## Project Structure

```
girls-model-backend/
├── config/           # Configuration files
├── controllers/      # Route controllers
├── middleware/       # Custom middleware
├── models/           # Mongoose models
├── routes/           # API routes
├── tests/            # Test files
├── utils/            # Utility classes and functions
├── views/            # Email templates
├── .env.example      # Environment variables example
├── .eslintrc.js      # ESLint configuration
├── .gitignore        # Git ignore file
├── jest.config.js    # Jest configuration
├── package.json      # Project metadata and dependencies
└── server.js         # Application entry point
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register a new user
- `POST /api/v1/auth/login` - Login user
- `GET /api/v1/auth/me` - Get current user
- `POST /api/v1/auth/forgotpassword` - Forgot password
- `PUT /api/v1/auth/resetpassword/:resettoken` - Reset password

### Users
- `GET /api/v1/users` - Get all users (admin only)
- `GET /api/v1/users/:id` - Get user by ID
- `PUT /api/v1/users/:id` - Update user
- `DELETE /api/v1/users/:id` - Delete user

### Blogs
- `GET /api/v1/blogs` - Get all blogs
- `GET /api/v1/blogs/:id` - Get blog by ID
- `POST /api/v1/blogs` - Create new blog
- `PUT /api/v1/blogs/:id` - Update blog
- `DELETE /api/v1/blogs/:id` - Delete blog

### Facilities
- `GET /api/v1/facilities` - Get all facilities
- `GET /api/v1/facilities/:id` - Get facility by ID
- `POST /api/v1/facilities` - Create new facility (admin only)
- `PUT /api/v1/facilities/:id` - Update facility (admin only)
- `DELETE /api/v1/facilities/:id` - Delete facility (admin only)

### Search
- `GET /api/v1/search` - Global search
- `GET /api/v1/search/blogs` - Search blogs
- `GET /api/v1/search/facilities` - Search facilities
- `GET /api/v1/search/users` - Search users (admin only)

## Testing

Run tests with coverage:
```bash
npm test

# Watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

## Deployment

The application is set up with GitHub Actions for CI/CD. To deploy:

1. Push to the `main` branch to trigger the deployment workflow
2. The workflow will run tests and deploy to production if all tests pass

## Environment Variables

See `.env.example` for all required environment variables.

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
