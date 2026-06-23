# Todo App - Full Stack Application

A modern full-stack todo application built with **React** (frontend), **Node.js/Express** (backend), and **MongoDB** (database).

## 🚀 Features

- ✅ Create, read, update, and delete todos
- ✅ Mark todos as completed
- ✅ Add descriptions to todos
- ✅ Real-time UI updates
- ✅ Beautiful, responsive design
- ✅ RESTful API backend

## 📋 Tech Stack

### Frontend
- **React 18** - UI library
- **Vite** - Build tool & dev server
- **Axios** - HTTP client
- **CSS3** - Styling with responsive design

### Backend
- **Node.js** - Runtime
- **Express.js** - Web framework
- **MongoDB** - NoSQL database
- **Nodemon** - Auto-reload during development

## 🛠️ Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- MongoDB (running locally or cloud instance)

## 📦 Installation

### 1. Install Backend Dependencies

```bash
cd backend
npm install
```

### 2. Install Frontend Dependencies

```bash
cd frontend
npm install
```

## ⚙️ Configuration

### Backend Setup

Create a `.env` file in the `backend` directory:

```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/todo_app
```

For cloud MongoDB (e.g., MongoDB Atlas):
```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/todo_app
```

## 🚀 Running the Application

### Terminal 1: Start the Backend

```bash
cd backend
npm run dev
```

The backend will run on `http://localhost:5000`

### Terminal 2: Start the Frontend

```bash
cd frontend
npm run dev
```

The frontend will run on `http://localhost:3000`

## 📡 API Endpoints

### GET /api/todos
Fetch all todos

### POST /api/todos
Create a new todo
```json
{
  "title": "Buy groceries",
  "description": "Milk, eggs, bread"
}
```

### PUT /api/todos/:id
Update a todo
```json
{
  "title": "Updated title",
  "completed": true
}
```

### DELETE /api/todos/:id
Delete a todo

## 📁 Project Structure

```
todo-app/
├── backend/
│   ├── server.js          # Express server & routes
│   ├── package.json       # Backend dependencies
│   ├── .env               # Environment variables
│   └── .gitignore
├── frontend/
│   ├── src/
│   │   ├── main.jsx       # React entry point
│   │   ├── App.jsx        # Main component
│   │   ├── App.css        # Styling
│   │   ├── api.js         # API service
│   │   └── index.css      # Global styles
│   ├── index.html         # HTML template
│   ├── vite.config.js     # Vite configuration
│   ├── package.json       # Frontend dependencies
│   └── .gitignore
└── README.md
```

## 🎨 Usage

1. **Add a Todo**: Enter a title and optional description, then click "Add Todo"
2. **Mark Complete**: Check the checkbox to mark a todo as done
3. **Delete**: Click the delete button to remove a todo
4. **View Stats**: See total todos and completed count at the bottom

## 🔧 Development

### Backend Development
- Server runs with `nodemon` for auto-reload
- Changes to `server.js` automatically restart the server

### Frontend Development
- Vite provides fast hot module reloading
- Changes are reflected instantly in the browser

## 📝 Building for Production

### Frontend Build

```bash
cd frontend
npm run build
```

This creates an optimized `dist/` folder ready for deployment.

## 🌐 Deployment

### Deploy Backend
- Use services like Heroku, Railway, or DigitalOcean
- Set environment variables on the hosting platform

### Deploy Frontend
- Use services like Vercel, Netlify, or GitHub Pages
- Update the API URL in `src/api.js` to point to your deployed backend

## 📚 Learning Resources

- [React Documentation](https://react.dev)
- [Express.js Documentation](https://expressjs.com)
- [MongoDB Documentation](https://docs.mongodb.com)
- [Vite Documentation](https://vitejs.dev)

## 💡 Future Enhancements

- User authentication & authorization
- Todo categories/tags
- Due dates & reminders
- Search functionality
- Dark mode
- Local storage for offline support
- Todo priorities
- Recurring todos

## 📄 License

MIT License - feel free to use this project for learning or as a starting point for your own applications.

---

**Happy coding! 🚀**
