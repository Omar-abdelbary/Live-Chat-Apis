# Social Media Backend API

A robust Node.js backend for a social media application (Facebook clone) with real-time features, built using Express.js, MongoDB, and Socket.io.

## 🚀 Features

### Core Functionality
- **User Authentication**: JWT-based authentication with access and refresh tokens
- **Profile Management**: User profiles with profile pictures, bio, and friend system
- **Posts**: Create, read, update, and delete posts with media support (images/videos)
- **Comments**: Nested commenting system with full CRUD operations
- **Likes**: Like/unlike posts and comments
- **Stories**: Temporary posts that expire after 24 hours
- **Real-time Chat**: Direct messaging with typing indicators and read receipts
- **Notifications**: Real-time notifications for likes, comments, messages, and friend requests
- **Friend System**: Send, accept, and reject friend requests

### Technical Features
- Clean Architecture (Controllers, Services, Models, Routes)
- File uploads to Cloudinary
- Email notifications via Nodemailer
- Real-time communication with Socket.io
- Input validation and sanitization
- Error handling middleware
- MongoDB with Mongoose ODM
- Password hashing with bcrypt
- Security headers with Helmet

## 📋 Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or Atlas)
- Cloudinary account (for file uploads)
- Gmail account with App Password (for emails)

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   cd apis-live-chat
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Copy `.env.example` to `.env`:
   ```bash
   copy .env.example .env
   ```

   Update the `.env` file with your configuration:
   ```env
   # Server
   NODE_ENV=development
   PORT=5000

   # Database
   MONGODB_URI=mongodb://localhost:27017/social-media-db

   # JWT Secrets (generate strong random strings)
   JWT_ACCESS_SECRET=your_access_token_secret
   JWT_REFRESH_SECRET=your_refresh_token_secret

   # Cloudinary
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret

   # Email (Gmail)
   EMAIL_USER=omarabdelbary124@gmail.com
   EMAIL_PASSWORD=your_gmail_app_password

   # Frontend URL
   FRONTEND_URL=http://localhost:3000
   ```

4. **Start the server**
   
   Development mode (with auto-restart):
   ```bash
   npm run dev
   ```

   Production mode:
   ```bash
   npm start
   ```

## 📡 API Endpoints

### Authentication (`/api/auth`)
- `POST /register` - Register new user (multipart/form-data for profile picture)
- `POST /login` - Login user
- `POST /refresh` - Refresh access token
- `POST /forgot-password` - Send password reset email
- `POST /reset-password/:token` - Reset password
- `POST /logout` - Logout user (requires auth)

### Users (`/api/users`)
- `GET /profile` - Get current user profile (requires auth)
- `PUT /profile` - Update profile (requires auth)
- `PUT /profile-picture` - Update profile picture (requires auth)
- `GET /search?q=query` - Search users (requires auth)
- `GET /:id` - Get user by ID (requires auth)
- `POST /:id/friend-request` - Send friend request (requires auth)
- `POST /friend-request/:requestId/accept` - Accept friend request (requires auth)
- `DELETE /friend-request/:requestId` - Reject friend request (requires auth)

### Posts (`/api/posts`)
- `POST /` - Create post (multipart/form-data for media) (requires auth)
- `GET /feed` - Get personalized feed (requires auth)
- `GET /user/:userId` - Get user's posts (requires auth)
- `GET /:id` - Get single post (requires auth)
- `PUT /:id` - Update post (owner only) (requires auth)
- `DELETE /:id` - Delete post (owner only) (requires auth)
- `POST /:id/like` - Like/unlike post (requires auth)
- `POST /:id/share` - Share post (requires auth)

### Comments (`/api/posts`)
- `POST /:postId/comments` - Create comment (requires auth)
- `GET /:postId/comments` - Get post comments (requires auth)
- `PUT /comments/:id` - Update comment (owner only) (requires auth)
- `DELETE /comments/:id` - Delete comment (owner only) (requires auth)

### Stories (`/api/stories`)
- `POST /` - Create story (multipart/form-data for media) (requires auth)
- `GET /` - Get active stories from friends (requires auth)
- `GET /:id` - Get single story (requires auth)
- `POST /:id/view` - View story (requires auth)
- `DELETE /:id` - Delete story (owner only) (requires auth)

### Chat (`/api/chat`)
- `GET /conversations` - Get all conversations (requires auth)
- `GET /conversations/:userId` - Get conversation with user (requires auth)
- `POST /messages` - Send message (requires auth)
- `PUT /messages/:id/read` - Mark message as read (requires auth)
- `PUT /conversations/:userId/read` - Mark conversation as read (requires auth)
- `DELETE /messages/:id` - Delete message (requires auth)
- `GET /unread-count` - Get unread messages count (requires auth)

### Notifications (`/api/notifications`)
- `GET /` - Get notifications (requires auth)
- `GET /unread-count` - Get unread count (requires auth)
- `PUT /read-all` - Mark all as read (requires auth)
- `PUT /:id/read` - Mark notification as read (requires auth)
- `DELETE /:id` - Delete notification (requires auth)

## 🔌 Socket.io Events

### Client → Server
- `join_conversation` - Join a conversation room
- `send_message` - Send a message
- `typing` - Send typing indicator
- `message_read` - Mark message as read

### Server → Client
- `new_message` - Receive new message
- `message_sent` - Message send confirmation
- `user_typing` - User is typing
- `message_read_receipt` - Message read confirmation
- `new_notification` - Receive new notification
- `user_online` - User came online
- `user_offline` - User went offline

### Socket.io Authentication
Connect with JWT token:
```javascript
const socket = io('http://localhost:5000', {
  auth: {
    token: 'your_jwt_access_token'
  }
});
```

## 🗂️ Project Structure

```
apis-live-chat/
├── src/
│   ├── config/           # Configuration files
│   │   ├── database.js   # MongoDB connection
│   │   ├── cloudinary.js # Cloudinary setup
│   │   └── email.js      # Nodemailer setup
│   ├── models/           # Mongoose schemas
│   │   ├── User.js
│   │   ├── Post.js
│   │   ├── Comment.js
│   │   ├── Story.js
│   │   ├── Message.js
│   │   └── Notification.js
│   ├── controllers/      # Request handlers
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── postController.js
│   │   ├── storyController.js
│   │   ├── chatController.js
│   │   └── notificationController.js
│   ├── services/         # Business logic
│   │   ├── authService.js
│   │   ├── postService.js
│   │   ├── storyService.js
│   │   ├── chatService.js
│   │   └── notificationService.js
│   ├── middleware/       # Custom middleware
│   │   ├── auth.js
│   │   ├── upload.js
│   │   ├── errorHandler.js
│   │   └── validation.js
│   ├── routes/           # API routes
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── postRoutes.js
│   │   ├── storyRoutes.js
│   │   ├── chatRoutes.js
│   │   └── notificationRoutes.js
│   ├── utils/            # Utility functions
│   │   ├── jwt.js
│   │   ├── emailTemplates.js
│   │   └── validators.js
│   ├── socket/           # Socket.io handlers
│   │   ├── chatHandler.js
│   │   └── notificationHandler.js
│   ├── app.js            # Express app setup
│   └── server.js         # Server entry point
├── .env.example          # Environment variables template
├── .gitignore
├── package.json
└── README.md
```

## 🔐 Authentication

All protected routes require a JWT access token in the Authorization header:

```
Authorization: Bearer <your_access_token>
```

### Token Refresh Flow
1. Login to receive `accessToken` (15 min expiry) and `refreshToken` (7 days expiry)
2. Use `accessToken` for API requests
3. When `accessToken` expires, use `refreshToken` to get a new `accessToken`
4. Store `refreshToken` securely (httpOnly cookie recommended)

## 📧 Email Configuration

To enable password reset emails:

1. Enable 2-Factor Authentication on your Gmail account
2. Generate an App Password:
   - Go to Google Account → Security → 2-Step Verification → App passwords
   - Select "Mail" and "Other (Custom name)"
   - Copy the generated password
3. Add to `.env` as `EMAIL_PASSWORD`

## ☁️ Cloudinary Setup

1. Create a free account at [cloudinary.com](https://cloudinary.com)
2. Get your credentials from the Dashboard
3. Add to `.env`:
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`

## 🧪 Testing

### Using Thunder Client / Postman

1. **Register a user**
   ```
   POST http://localhost:5000/api/auth/register
   Content-Type: multipart/form-data
   
   firstName: John
   lastName: Doe
   email: john@example.com
   password: Password123
   profilePicture: [file]
   ```

2. **Login**
   ```
   POST http://localhost:5000/api/auth/login
   Content-Type: application/json
   
   {
     "email": "john@example.com",
     "password": "Password123"
   }
   ```

3. **Use the returned `accessToken` for subsequent requests**

### Socket.io Testing

Use a Socket.io client library or tool like [Socket.io Client Tool](https://amritb.github.io/socketio-client-tool/)

## 🛡️ Security Features

- Password hashing with bcrypt
- JWT token authentication
- Input validation and sanitization
- Helmet security headers
- CORS configuration
- File upload validation
- MongoDB injection prevention
- XSS protection

## 📝 Business Logic Rules

- Users can only edit/delete their own posts and comments
- Stories automatically expire after 24 hours (TTL index)
- Friend requests must be accepted before users become friends
- Real-time notifications are sent for:
  - New messages
  - Post likes
  - Post comments
  - Friend requests
  - Friend request acceptances
- Users can only see posts from themselves and their friends in the feed
- Users can only see stories from themselves and their friends

## 🐛 Error Handling

All errors return a consistent format:

```json
{
  "success": false,
  "message": "Error message",
  "errors": [] // Optional validation errors
}
```

## 🤝 Contributing

This is a demonstration project. Feel free to fork and modify for your needs.

## 📄 License

ISC

## 👨‍💻 Author

Social Media Backend API

---

**Note**: Remember to keep your `.env` file secure and never commit it to version control!
