/* ==========================================================================
   js/api.js - Module gọi API, quản lý phiên đăng nhập & phân quyền dùng chung
   ========================================================================== */

const API_BASE = 'http://localhost:3000/api';
const USE_MOCK = true;   // backend chưa có -> dùng dữ liệu giả; đổi false khi Dân xong API

/**
 * Bản đồ trang chủ mặc định theo từng vai trò (role)
 */
const ROLE_HOME = {
  CUSTOMER: 'index.html',
  RECEPTIONIST: 'staff-rooms.html',
  HOUSEKEEPING: 'housekeeping.html',
  ADMIN: 'admin-users.html',
};

/**
 * Lưu thông tin phiên đăng nhập vào localStorage
 * @param {string} token - JWT token từ backend
 * @param {object} user - Thông tin người dùng ({ id, full_name, email, role, status })
 */
function saveSession(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

/**
 * Lấy JWT token hiện tại từ localStorage
 * @returns {string|null}
 */
function getToken() {
  return localStorage.getItem('token');
}

/**
 * Lấy thông tin user hiện tại từ localStorage
 * @returns {object|null}
 */
function getUser() {
  const raw = localStorage.getItem('user');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (err) {
    // Dữ liệu bị lỗi định dạng thì xóa để tránh crash trang
    localStorage.removeItem('user');
    return null;
  }
}

/**
 * Đăng xuất: xóa token & user khỏi localStorage và chuyển về login.html
 * @param {boolean} redirect - Có chuyển hướng về login.html hay không (mặc định: true)
 */
function logout(redirect = true) {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  if (redirect && !window.location.pathname.endsWith('login.html')) {
    window.location.href = 'login.html';
  }
}

/**
 * Kiểm tra quyền truy cập ở đầu mỗi trang cần đăng nhập.
 * - Chưa đăng nhập -> chuyển về login.html
 * - Sai role -> chuyển về trang chủ của role hiện tại
 * @param {...string} roles - Danh sách role được phép truy cập trang
 * @returns {object|null} Thông tin user nếu hợp lệ
 */
function requireRole(...roles) {
  const token = getToken();
  const user = getUser();

  if (!token || !user || !user.role) {
    logout(false);
    window.location.href = 'login.html';
    return null;
  }

  if (roles.length > 0 && !roles.includes(user.role)) {
    window.location.href = ROLE_HOME[user.role] || 'login.html';
    return null;
  }

  return user;
}

/**
 * Hàm gọi API dùng chung bằng fetch API
 * @param {string} path - Đường dẫn endpoint (ví dụ: '/auth/login', '/rooms')
 * @param {object} options - { method, body }
 * @returns {Promise<any>} Dữ liệu JSON trả về từ server
 */
async function api(path, { method = 'GET', body } = {}) {
  const headers = {
    'Content-Type': 'application/json',
  };

  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const fetchOptions = {
    method: method.toUpperCase(),
    headers,
  };

  if (body !== undefined && fetchOptions.method !== 'GET' && fetchOptions.method !== 'HEAD') {
    fetchOptions.body = typeof body === 'string' ? body : JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, fetchOptions);
  } catch (networkError) {
    // Lỗi mạng (backend chưa chạy, mất kết nối, CORS...)
    throw new Error('Không kết nối được máy chủ');
  }

  let data = {};
  try {
    data = await res.json();
  } catch (_) {
    // Trường hợp server trả về body rỗng hoặc không phải JSON
    data = {};
  }

  // Hết hạn token hoặc chưa xác thực -> xóa phiên đăng nhập, chuyển về login.html
  if (res.status === 401) {
    const isOnLoginPage = window.location.pathname.endsWith('login.html');
    logout(!isOnLoginPage);
    throw new Error(data.message || 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');
  }

  if (!res.ok) {
    throw new Error(data.message || 'Lỗi máy chủ');
  }

  return data;
}

/* ==========================================================================
   DỮ LIỆU GIẢ LẬP (MOCK) KHI BACKEND CHƯA SẴN SÀNG (USE_MOCK = true)
   ========================================================================== */

const MOCK_DEFAULT_USERS = [
  {
    id: 1,
    full_name: 'Nguyễn Văn Khách',
    email: 'customer@test.com',
    phone: '0901000001',
    password: '123456',
    role: 'CUSTOMER',
    status: 'ACTIVE',
  },
  {
    id: 2,
    full_name: 'Trần Thị Lễ Tân',
    email: 'letan@test.com',
    phone: '0901000002',
    password: '123456',
    role: 'RECEPTIONIST',
    status: 'ACTIVE',
  },
  {
    id: 3,
    full_name: 'Lê Văn Dọn Phòng',
    email: 'donphong@test.com',
    phone: '0901000003',
    password: '123456',
    role: 'HOUSEKEEPING',
    status: 'ACTIVE',
  },
  {
    id: 4,
    full_name: 'Phạm Quản Trị',
    email: 'admin@test.com',
    phone: '0901000004',
    password: '123456',
    role: 'ADMIN',
    status: 'ACTIVE',
  },
  {
    id: 5,
    full_name: 'Hoàng Nhân Viên Mới',
    email: 'nhanvienmoi@test.com',
    phone: '0901000005',
    password: '123456',
    role: 'RECEPTIONIST',
    status: 'PENDING',
  },
];

const MOCK_USERS_STORAGE_KEY = 'qlks_mock_registered_users';
const MOCK_USER_OVERRIDES_KEY = 'qlks_mock_user_overrides';

function getMockUserOverrides() {
  try {
    return JSON.parse(localStorage.getItem(MOCK_USER_OVERRIDES_KEY) || '{}');
  } catch (_) {
    return {};
  }
}

function saveMockUserProfile(userId, changes) {
  const overrides = getMockUserOverrides();
  overrides[String(userId)] = { ...(overrides[String(userId)] || {}), ...changes };
  localStorage.setItem(MOCK_USER_OVERRIDES_KEY, JSON.stringify(overrides));
  return { ...getUser(), ...changes };
}

function getMockUsers() {
  let extraUsers = [];
  try {
    const raw = localStorage.getItem(MOCK_USERS_STORAGE_KEY);
    if (raw) extraUsers = JSON.parse(raw);
  } catch (_) {
    extraUsers = [];
  }
  const overrides = getMockUserOverrides();
  return [...MOCK_DEFAULT_USERS, ...extraUsers].map((user) => ({
    ...user,
    ...(overrides[String(user.id)] || {}),
  }));
}

const MOCK_ROOMS_STORAGE_KEY = 'qlks_mock_rooms';
function getMockRooms() {
  try {
    const stored = localStorage.getItem(MOCK_ROOMS_STORAGE_KEY);
    if (stored) {
      const rooms = JSON.parse(stored);
      if (Array.isArray(rooms)) return rooms;
    }
  } catch (_) { /* Reset invalid mock data to its defaults. */ }
  localStorage.setItem(MOCK_ROOMS_STORAGE_KEY, JSON.stringify(MOCK_DEFAULT_ROOMS));
  return MOCK_DEFAULT_ROOMS.map((room) => ({ ...room }));
}

function saveMockRooms(rooms) {
  localStorage.setItem(MOCK_ROOMS_STORAGE_KEY, JSON.stringify(rooms));
}

async function getRooms() {
  if (!USE_MOCK) return api('/rooms');
  await mockDelay(120);
  return getMockRooms();
}

async function updateRoomStatus(roomId, status, note = '') {
  if (!USE_MOCK) return api(`/rooms/${encodeURIComponent(roomId)}/status`, { method: 'PATCH', body: { status, ...(note ? { note } : {}) } });
  await mockDelay(120);
  const rooms = getMockRooms();
  const room = rooms.find((item) => String(item.id) === String(roomId));
  if (!room) throw new Error('Không tìm thấy phòng');
  room.status = status;
  if (note) room.note = note;
  saveMockRooms(rooms);
  return room;
}

function saveMockRegisteredUser(newUser) {
  let extraUsers = [];
  try {
    const raw = localStorage.getItem(MOCK_USERS_STORAGE_KEY);
    if (raw) extraUsers = JSON.parse(raw);
  } catch (_) {
    extraUsers = [];
  }
  extraUsers.push(newUser);
  localStorage.setItem(MOCK_USERS_STORAGE_KEY, JSON.stringify(extraUsers));
}

function mockDelay(ms = 300) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/* ==========================================================================
   HÀM XÁC THỰC (AUTH)
   ========================================================================== */

/**
 * Đăng nhập người dùng
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ token: string, user: { id: number, full_name: string, email: string, role: string, status: string } }>}
 */
async function login(email, password) {
  const normalizedEmail = String(email || '').trim().toLowerCase();

  if (USE_MOCK) {
    await mockDelay(300);
    const found = getMockUsers().find(
      (u) => u.email.toLowerCase() === normalizedEmail && u.password === password
    );

    if (!found) {
      throw new Error('Email hoặc mật khẩu không đúng');
    }

    // TODO: xác nhận format với Dân
    return {
      token: `mock-jwt-token-${found.id}-${Date.now()}`,
      user: {
        id: found.id,
        full_name: found.full_name,
        email: found.email,
        phone: found.phone,
        role: found.role,
        status: found.status,
      },
    };
  }

  // TODO: xác nhận format với Dân
  // Giả định response login: { token, user: { id, full_name, email, role, status } }
  return api('/auth/login', {
    method: 'POST',
    body: { email: normalizedEmail, password },
  });
}

/**
 * Đăng ký tài khoản mới (Khách hàng hoặc Nhân viên)
 * @param {{ full_name: string, email: string, phone: string, password: string, role: string }} data
 * @returns {Promise<object>}
 */
async function register(data) {
  const payload = {
    full_name: String(data.full_name || '').trim(),
    email: String(data.email || '').trim().toLowerCase(),
    phone: String(data.phone || '').trim(),
    password: data.password,
    role: data.role,
  };

  if (USE_MOCK) {
    await mockDelay(300);
    const existing = getMockUsers().find(
      (u) => u.email.toLowerCase() === payload.email
    );
    if (existing) {
      throw new Error('Email đã được sử dụng');
    }

    const status = payload.role === 'CUSTOMER' ? 'ACTIVE' : 'PENDING';
    const newUser = {
      id: Date.now(),
      ...payload,
      status,
    };
    saveMockRegisteredUser(newUser);

    // TODO: xác nhận format với Dân
    return {
      message:
        status === 'ACTIVE'
          ? 'Đăng ký thành công'
          : 'Đã gửi yêu cầu, vui lòng chờ duyệt',
      user: {
        id: newUser.id,
        full_name: newUser.full_name,
        email: newUser.email,
        phone: newUser.phone,
        role: newUser.role,
        status: newUser.status,
      },
    };
  }

  // TODO: xác nhận format với Dân
  // Giả định body gửi lên: { full_name, email, phone, password, role }
  return api('/auth/register', {
    method: 'POST',
    body: payload,
  });
}
