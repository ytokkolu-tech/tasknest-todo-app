import axios from 'axios';

const API_URL = '/api';
const SESSION_KEY = 'tasknest_session';

function getSessionUser() {
  try {
    const value = localStorage.getItem(SESSION_KEY);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

function getUserId() {
  const user = getSessionUser();
  return user?._id || '';
}

function getErrorMessage(error) {
  return (
    error.response?.data?.error ||
    error.response?.data?.message ||
    error.message ||
    'Something went wrong'
  );
}

async function request(callback) {
  try {
    const response = await callback();
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
}

function authHeaders() {
  return {
    headers: {
      'x-user-id': getUserId()
    }
  };
}

export const authAPI = {
  async register(userData) {
    const data = await request(() => axios.post(`${API_URL}/auth/register`, userData));
    return data.user;
  },

  async login(credentials) {
    const data = await request(() => axios.post(`${API_URL}/auth/login`, credentials));
    return data.user;
  },

  async me() {
    const data = await request(() => axios.get(`${API_URL}/auth/me`, authHeaders()));
    return data.user;
  }
};

export const todoAPI = {
  async getTodos() {
    const data = await request(() => axios.get(`${API_URL}/todos`, authHeaders()));
    return Array.isArray(data) ? data : [];
  },

  async createTodo(todo) {
    return request(() => axios.post(`${API_URL}/todos`, todo, authHeaders()));
  },

  async updateTodo(id, todo) {
    return request(() => axios.put(`${API_URL}/todos/${id}`, todo, authHeaders()));
  },

  async deleteTodo(id) {
    return request(() => axios.delete(`${API_URL}/todos/${id}`, authHeaders()));
  },

  async clearCompleted() {
    return request(() => axios.delete(`${API_URL}/todos/completed/all`, authHeaders()));
  },

  async markAllComplete() {
    return request(() => axios.patch(`${API_URL}/todos/complete/all`, {}, authHeaders()));
  }
};