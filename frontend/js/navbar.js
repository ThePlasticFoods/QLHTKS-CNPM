/* ==========================================================================
   js/navbar.js - Tạo thanh điều hướng (Navbar) theo vai trò người dùng
   Phụ thuộc: js/api.js (sử dụng getToken, getUser, logout, ROLE_HOME)
   ========================================================================== */

/**
 * Cấu hình menu điều hướng theo từng vai trò (role)
 */
const NAVBAR_MENUS = {
  GUEST: [
    { label: 'Trang chủ', href: 'index.html', icon: 'bi-house-door' },
    { label: 'Đăng nhập', href: 'login.html', icon: 'bi-box-arrow-in-right' },
    { label: 'Đăng ký', href: 'register.html', icon: 'bi-person-plus' },
  ],
  CUSTOMER: [
    { label: 'Tìm phòng', href: 'index.html', icon: 'bi-search' },
    { label: 'Đơn của tôi', href: 'my-bookings.html', icon: 'bi-journal-check' },
    { label: 'Hồ sơ cá nhân', href: 'profile.html', icon: 'bi-person-vcard' },
  ],
  RECEPTIONIST: [
    { label: 'Sơ đồ phòng', href: 'staff-rooms.html', icon: 'bi-grid-3x3-gap' },
    { label: 'Check-in/out', href: 'staff-bookings.html', icon: 'bi-door-open' },
    { label: 'Hóa đơn', href: 'staff-invoice.html', icon: 'bi-receipt' },
    { label: 'Hồ sơ cá nhân', href: 'profile.html', icon: 'bi-person-vcard' },
  ],
  HOUSEKEEPING: [
    { label: 'Phòng chờ dọn', href: 'housekeeping.html', icon: 'bi-stars' },
    { label: 'Hồ sơ cá nhân', href: 'profile.html', icon: 'bi-person-vcard' },
  ],
  ADMIN: [
    { label: 'Duyệt nhân viên', href: 'admin-users.html', icon: 'bi-people' },
    { label: 'Báo cáo doanh thu', href: 'admin-report.html', icon: 'bi-bar-chart-line' },
    { label: 'Hồ sơ cá nhân', href: 'profile.html', icon: 'bi-person-vcard' },
  ],
};

/**
 * Nhãn hiển thị & màu badge cho từng vai trò
 */
const ROLE_BADGES = {
  CUSTOMER: { label: 'Khách hàng', className: 'bg-primary' },
  RECEPTIONIST: { label: 'Lễ tân', className: 'bg-info text-dark' },
  HOUSEKEEPING: { label: 'Dọn phòng', className: 'bg-warning text-dark' },
  ADMIN: { label: 'Quản trị viên', className: 'bg-danger' },
};

/**
 * Chống XSS khi render tên người dùng vào HTML
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Chèn Bootstrap Navbar vào phần tử <div id="navbar"></div> ở đầu trang.
 * Tự động nhận diện trang hiện tại để tô đậm menu đang mở.
 */
function renderNavbar() {
  const container = document.getElementById('navbar');
  if (!container) return;

  const token = getToken();
  const user = getUser();
  const isLoggedIn = Boolean(token && user && user.role);

  const roleKey = isLoggedIn && NAVBAR_MENUS[user.role] ? user.role : 'GUEST';
  const menuItems = NAVBAR_MENUS[roleKey];
  const brandHref = isLoggedIn ? (ROLE_HOME[user.role] || 'index.html') : 'index.html';

  // Lấy tên file hiện tại (ví dụ: 'login.html') để tô đậm mục tương ứng
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';

  const navLinksHtml = menuItems
    .map((item) => {
      const isActive = currentPath === item.href;
      return `
        <li class="nav-item">
          <a class="nav-link ${isActive ? 'active fw-bold' : ''}" href="${item.href}" ${isActive ? 'aria-current="page"' : ''}>
            <i class="bi ${item.icon} me-1"></i>${item.label}
          </a>
        </li>
      `;
    })
    .join('');

  let rightSectionHtml = '';
  if (isLoggedIn) {
    const roleMeta = ROLE_BADGES[user.role] || {
      label: user.role,
      className: 'bg-secondary',
    };

    rightSectionHtml = `
      <div class="d-flex align-items-center gap-2 mt-2 mt-lg-0">
        <span class="text-dark fw-medium small">
          <i class="bi bi-person-circle me-1 text-primary-custom"></i>${escapeHtml(user.full_name || user.email)}
        </span>
        <span class="badge ${roleMeta.className}">${roleMeta.label}</span>
        <button type="button" id="btnNavbarLogout" class="btn btn-outline-danger btn-sm ms-1">
          <i class="bi bi-box-arrow-right me-1"></i>Đăng xuất
        </button>
      </div>
    `;
  }

  container.innerHTML = `
    <nav class="navbar navbar-expand-lg navbar-qlks sticky-top">
      <div class="container">
        <a class="navbar-brand d-flex align-items-center" href="${brandHref}">
          <i class="bi bi-building me-2"></i>Hotel QLKS
        </a>
        <button
          class="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#qlksNavbarNav"
          aria-controls="qlksNavbarNav"
          aria-expanded="false"
          aria-label="Mở menu điều hướng"
        >
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="qlksNavbarNav">
          <ul class="navbar-nav me-auto mb-2 mb-lg-0 gap-lg-1">
            ${navLinksHtml}
          </ul>
          ${rightSectionHtml}
        </div>
      </div>
    </nav>
  `;

  const logoutBtn = document.getElementById('btnNavbarLogout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      logout(true);
    });
  }
}
