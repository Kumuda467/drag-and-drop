# FormCraft Pro - Drag & Drop Form Builder

A professional, feature-rich drag-and-drop form builder with backend database integration, authentication, and modern UI design.

## 🚀 Features

### Frontend Features
- **20+ Form Elements** - Text, email, password, number, textarea, select, checkbox, radio, date, time, file upload, color picker, range slider, URL, phone, search, hidden fields, and more
- **Drag & Drop Interface** - Intuitive form building with visual feedback
- **Real-time Preview** - See your form as users will see it
- **Theme Customization** - Default, Dark, and Neon themes
- **Responsive Design** - Works on desktop, tablet, and mobile
- **Grid Layout** - Form elements automatically arranged in rows
- **Professional Export** - Generate beautiful HTML and JSON exports

### Backend Features
- **User Authentication** - Secure login/register with JWT tokens
- **MySQL Database** - Persistent storage for users and forms
- **Form Management** - Save, load, update, and delete forms
- **Session Management** - Secure token-based authentication
- **Data Validation** - Server-side validation with Joi
- **Security Features** - Password hashing, rate limiting, CORS protection

## 📋 Prerequisites

Before you begin, ensure you have the following installed:
- **Node.js** (v14 or higher)
- **MySQL** (v8.0 or higher)
- **npm** or **yarn**

## 🛠 Installation

### 1. Clone or Download the Project
```bash
# If using git
git clone <repository-url>
cd formcraft-pro

# Or download and extract the ZIP file
```

### 2. Install Backend Dependencies
```bash
npm install
```

### 3. Database Setup

#### Create MySQL Database
```sql
CREATE DATABASE formcraft_pro;
```

#### Configure Environment Variables
1. Copy `env.example` to `.env`:
```bash
cp env.example .env
```

2. Edit `.env` with your database credentials:
```env
# Database Configuration
DB_HOST=localhost
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_NAME=formcraft_pro

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=24h

# Server Configuration
PORT=3000
NODE_ENV=development

# CORS Configuration
FRONTEND_URL=http://localhost:5500
```

#### Initialize Database Tables
```bash
npm run init-db
```

### 4. Start the Backend Server
```bash
# Development mode (with auto-restart)
npm run dev

# Production mode
npm start
```

The backend server will start on `http://localhost:3000`

### 5. Serve the Frontend
You can serve the frontend files in several ways:

#### Option A: Using Live Server (VS Code Extension)
1. Install the "Live Server" extension in VS Code
2. Right-click on `index.html` and select "Open with Live Server"
3. The frontend will open at `http://localhost:5500`

#### Option B: Using Python
```bash
# Python 3
python -m http.server 5500

# Python 2
python -m SimpleHTTPServer 5500
```

#### Option C: Using Node.js http-server
```bash
npx http-server -p 5500
```

#### Option D: Using PHP
```bash
php -S localhost:5500
```

## 🎯 Usage

### 1. Authentication
- **Register**: Create a new account with email and password
- **Login**: Sign in with your credentials
- **Remember Me**: Stay logged in across browser sessions

### 2. Form Building
- **Drag Elements**: Drag form elements from the left sidebar to the form builder area
- **Customize Properties**: Click elements to edit labels, placeholders, validation rules
- **Style Elements**: Use the styling tab to customize colors, borders, and spacing
- **Set Validation**: Add validation rules like min/max length, regex patterns

### 3. Form Management
- **Save Forms**: Click the Save button to store forms in the database
- **Preview**: See how your form will look to end users
- **Export**: Generate HTML or JSON files for deployment

### 4. Themes
- **Default**: Clean, professional design
- **Dark**: Dark mode for reduced eye strain
- **Neon**: Vibrant colors for creative forms

## 🗄 Database Schema

### Users Table
- `id` - Primary key
- `name` - User's full name
- `email` - Unique email address
- `password` - Hashed password
- `avatar_url` - Profile picture URL
- `is_active` - Account status
- `last_login` - Last login timestamp
- `created_at` - Account creation date
- `updated_at` - Last update date

### Forms Table
- `id` - Primary key
- `user_id` - Foreign key to users table
- `title` - Form title
- `description` - Form description
- `form_data` - JSON data of form elements
- `is_public` - Public visibility flag
- `is_active` - Form status
- `created_at` - Creation date
- `updated_at` - Last update date

### Form Submissions Table
- `id` - Primary key
- `form_id` - Foreign key to forms table
- `submission_data` - JSON data of form submission
- `ip_address` - Submitter's IP address
- `user_agent` - Browser information
- `submitted_at` - Submission timestamp

### User Sessions Table
- `id` - Primary key
- `user_id` - Foreign key to users table
- `token` - JWT token
- `expires_at` - Token expiration
- `created_at` - Session creation date

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile
- `PUT /api/auth/change-password` - Change password

### Forms
- `POST /api/forms` - Create new form
- `GET /api/forms` - Get user's forms
- `GET /api/forms/:id` - Get specific form
- `PUT /api/forms/:id` - Update form
- `DELETE /api/forms/:id` - Delete form
- `POST /api/forms/:id/duplicate` - Duplicate form
- `GET /api/forms/:id/export/html` - Export as HTML
- `GET /api/forms/:id/export/json` - Export as JSON
- `GET /api/forms/:id/submissions` - Get form submissions

### Users
- `GET /api/users/stats` - Get user statistics
- `GET /api/users/recent-forms` - Get recent forms
- `DELETE /api/users/account` - Deactivate account

## 🔒 Security Features

- **Password Hashing** - bcrypt with salt rounds
- **JWT Authentication** - Secure token-based auth
- **Rate Limiting** - Prevent brute force attacks
- **CORS Protection** - Cross-origin request security
- **Input Validation** - Server-side validation with Joi
- **SQL Injection Protection** - Parameterized queries
- **Session Management** - Secure session handling

## 🎨 Customization

### Adding New Form Elements
1. Add the element to the HTML palette in `index.html`
2. Update the `getDefaultLabel()` and `getDefaultPlaceholder()` methods in `script.js`
3. Add the element type to the `getElementHTML()` method
4. Update the backend form generation if needed

### Custom Themes
1. Add new CSS variables in `styles.css`
2. Create theme-specific styles using `[data-theme="your-theme"]`
3. Add theme button to the header
4. Update the theme switching logic in `script.js`

## 🐛 Troubleshooting

### Common Issues

#### Database Connection Error
- Verify MySQL is running
- Check database credentials in `.env`
- Ensure database `formcraft_pro` exists

#### CORS Error
- Update `FRONTEND_URL` in `.env` to match your frontend URL
- Ensure backend and frontend are running on different ports

#### Authentication Issues
- Check JWT_SECRET is set in `.env`
- Verify token is being sent in Authorization header
- Clear browser storage and re-login

#### Port Already in Use
- Change PORT in `.env` to a different port (e.g., 3001)
- Update FRONTEND_URL accordingly

## 📝 License

This project is licensed under the MIT License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📞 Support

For support and questions:
- Create an issue in the repository
- Check the troubleshooting section
- Review the API documentation

---

**FormCraft Pro** - Build beautiful forms with ease! 🚀


