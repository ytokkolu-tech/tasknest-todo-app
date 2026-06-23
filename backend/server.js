import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import crypto from 'crypto';
import { MongoClient, ObjectId } from 'mongodb';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/todo_app';
const DB_NAME = 'todo_app';

app.use(cors());
app.use(express.json());

let db;

async function connectDB() {
  try {
    const client = await MongoClient.connect(MONGODB_URI);
    db = client.db(DB_NAME);

    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    await db.collection('todos').createIndex({ userId: 1, createdAt: -1 });

    console.log('Connected to MongoDB');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
}

function hashPassword(password, salt) {
  return crypto
    .createHash('sha256')
    .update(password + salt)
    .digest('hex');
}

function createPasswordHash(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);

  return { salt, passwordHash };
}

function removePassword(user) {
  if (!user) return null;

  const { passwordHash, salt, ...safeUser } = user;
  return safeUser;
}

function getObjectId(id) {
  if (!ObjectId.isValid(id)) return null;
  return new ObjectId(id);
}

async function requireUser(req, res, next) {
  try {
    const userId = req.headers['x-user-id'];
    const objectId = getObjectId(userId);

    if (!objectId) {
      return res.status(401).json({ error: 'User not logged in' });
    }

    const user = await db.collection('users').findOne({ _id: objectId });

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    req.userId = objectId;
    req.user = user;

    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
}

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Backend is running'
  });
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '').trim();

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }

    if (password.length < 4) {
      return res.status(400).json({ error: 'Password must be at least 4 characters' });
    }

    const existingUser = await db.collection('users').findOne({ email });

    if (existingUser) {
      return res.status(409).json({ error: 'User already exists. Please login.' });
    }

    const { salt, passwordHash } = createPasswordHash(password);

    const newUser = {
      name,
      email,
      passwordHash,
      salt,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const result = await db.collection('users').insertOne(newUser);

    res.status(201).json({
      user: removePassword({
        _id: result.insertedId,
        ...newUser
      })
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Failed to register user' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '').trim();

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await db.collection('users').findOne({ email });

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const enteredHash = hashPassword(password, user.salt);

    if (enteredHash !== user.passwordHash) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    res.json({
      user: removePassword(user)
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Failed to login' });
  }
});

app.get('/api/auth/me', requireUser, async (req, res) => {
  res.json({
    user: removePassword(req.user)
  });
});

app.get('/api/todos', requireUser, async (req, res) => {
  try {
    const todos = await db
      .collection('todos')
      .find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .toArray();

    res.json(todos);
  } catch (error) {
    console.error('Fetch todos error:', error);
    res.status(500).json({ error: 'Failed to fetch todos' });
  }
});

app.post('/api/todos', requireUser, async (req, res) => {
  try {
    const title = String(req.body.title || '').trim();
    const description = String(req.body.description || '').trim();
    const category = req.body.category || 'Study';
    const priority = req.body.priority || 'Medium';
    const dueDate = req.body.dueDate || null;

    if (!title) {
      return res.status(400).json({ error: 'Task title is required' });
    }

    const newTodo = {
      userId: req.userId,
      title,
      description,
      category,
      priority,
      dueDate,
      completed: false,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const result = await db.collection('todos').insertOne(newTodo);

    res.status(201).json({
      _id: result.insertedId,
      ...newTodo
    });
  } catch (error) {
    console.error('Create todo error:', error);
    res.status(500).json({ error: 'Failed to create todo' });
  }
});

app.put('/api/todos/:id', requireUser, async (req, res) => {
  try {
    const todoId = getObjectId(req.params.id);

    if (!todoId) {
      return res.status(400).json({ error: 'Invalid todo ID' });
    }

    const updates = {};

    if (req.body.title !== undefined) {
      const title = String(req.body.title || '').trim();

      if (!title) {
        return res.status(400).json({ error: 'Task title cannot be empty' });
      }

      updates.title = title;
    }

    if (req.body.description !== undefined) {
      updates.description = String(req.body.description || '').trim();
    }

    if (req.body.category !== undefined) {
      updates.category = req.body.category || 'Study';
    }

    if (req.body.priority !== undefined) {
      updates.priority = req.body.priority || 'Medium';
    }

    if (req.body.dueDate !== undefined) {
      updates.dueDate = req.body.dueDate || null;
    }

    if (req.body.completed !== undefined) {
      updates.completed = Boolean(req.body.completed);
    }

    updates.updatedAt = new Date();

    await db.collection('todos').updateOne(
      {
        _id: todoId,
        userId: req.userId
      },
      {
        $set: updates
      }
    );

    const updatedTodo = await db.collection('todos').findOne({
      _id: todoId,
      userId: req.userId
    });

    if (!updatedTodo) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    res.json(updatedTodo);
  } catch (error) {
    console.error('Update todo error:', error);
    res.status(500).json({ error: 'Failed to update todo' });
  }
});

app.patch('/api/todos/complete/all', requireUser, async (req, res) => {
  try {
    const result = await db.collection('todos').updateMany(
      {
        userId: req.userId,
        completed: false
      },
      {
        $set: {
          completed: true,
          updatedAt: new Date()
        }
      }
    );

    res.json({
      message: 'All todos marked complete',
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('Mark all complete error:', error);
    res.status(500).json({ error: 'Failed to mark all todos complete' });
  }
});

app.delete('/api/todos/completed/all', requireUser, async (req, res) => {
  try {
    const result = await db.collection('todos').deleteMany({
      userId: req.userId,
      completed: true
    });

    res.json({
      message: 'Completed todos deleted',
      deletedCount: result.deletedCount
    });
  } catch (error) {
    console.error('Clear completed error:', error);
    res.status(500).json({ error: 'Failed to clear completed todos' });
  }
});

app.delete('/api/todos/:id', requireUser, async (req, res) => {
  try {
    const todoId = getObjectId(req.params.id);

    if (!todoId) {
      return res.status(400).json({ error: 'Invalid todo ID' });
    }

    const result = await db.collection('todos').deleteOne({
      _id: todoId,
      userId: req.userId
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    res.json({
      message: 'Todo deleted successfully'
    });
  } catch (error) {
    console.error('Delete todo error:', error);
    res.status(500).json({ error: 'Failed to delete todo' });
  }
});

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
});