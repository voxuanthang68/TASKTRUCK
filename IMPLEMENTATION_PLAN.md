# TaskTruck - Hệ Thống Quản Lý Công Việc Nội Bộ

## Tổng Quan

Xây dựng hệ thống web quản lý công việc nội bộ doanh nghiệp, hỗ trợ phân công nhiệm vụ, theo dõi tiến độ dự án, bình luận, upload tài liệu và thông báo realtime. Hệ thống có 3 phân quyền: **Admin**, **Manager**, **Employee**.

---

## CẦN XÁC NHẬN TỪ BẠN

### 1. UI Framework
**Đề xuất: Ant Design** — Vì cung cấp sẵn Table, Form, Kanban cards, DatePicker, Upload components chuyên nghiệp. Kết hợp custom CSS cho giao diện premium. **Bạn đồng ý?**

### 2. MongoDB
Bạn dùng **MongoDB Atlas** (cloud) hay **MongoDB local**? Cần connection string.

### 3. Cloudinary
Đã có tài khoản Cloudinary chưa? Nếu chưa sẽ dùng local upload trước.

### 4. Câu hỏi thêm
- Email thông báo hay chỉ realtime trong app?
- Ngôn ngữ UI: Tiếng Việt hay Tiếng Anh?
- Có cần seed data demo không?

---

## Kiến Trúc Hệ Thống

```
Frontend (React+Vite+AntD) ──Axios/React Query──► Backend (Express)
        │                                            │
        └──Socket.IO──────────────────────────────────┘
                                                     │
                                              MongoDB + Cloudinary
```

## 7 Data Models

### User
- fullName, email, password(bcrypt), avatar, phone
- role: admin | manager | employee
- department → Department, position, isActive, lastLogin

### Department
- name(unique), description, manager → User, members → [User], isActive

### Project
- name, key("PRJ-001"), description
- status: planning | active | on_hold | completed | cancelled
- priority: low | medium | high | critical
- startDate, endDate, progress(0-100%)
- owner → User, department → Department
- members: [{user, role(leader/member/viewer), joinedAt}]

### Task
- title, taskCode("PRJ-001-T1"), description
- project → Project
- status: todo | in_progress | review | done | cancelled
- priority: low | medium | high | critical
- assignee → User, reporter → User
- startDate, dueDate, completedDate
- estimatedHours, actualHours, labels
- parentTask → Task (subtask support)
- order (Kanban ordering)
- attachments → [Attachment], watchers → [User]

### Comment
- content, task → Task, author → User
- parentComment → Comment (reply thread)
- attachments → [Attachment], isEdited

### Attachment
- fileName, fileUrl, fileType, fileSize, publicId
- uploadedBy → User, task → Task, comment → Comment

### Notification
- recipient → User, sender → User
- type: task_assigned | task_updated | task_comment | project_invite | deadline_reminder
- title, message, relatedTask, relatedProject, isRead

---

## API Endpoints

### Auth (/api/auth)
| Method | Route | Desc | Access |
|--------|-------|------|--------|
| POST | /login | Đăng nhập | Public |
| POST | /register | Tạo user | Admin |
| POST | /refresh-token | Refresh JWT | Auth |
| POST | /logout | Đăng xuất | Auth |
| GET | /me | User hiện tại | Auth |
| PUT | /change-password | Đổi pass | Auth |

### Users (/api/users)
| Method | Route | Desc | Access |
|--------|-------|------|--------|
| GET | / | List users | Admin,Manager |
| GET | /:id | Detail | Auth |
| PUT | /:id | Update | Admin,Self |
| DELETE | /:id | Disable | Admin |
| PUT | /:id/avatar | Upload avatar | Self |

### Departments (/api/departments)
| Method | Route | Desc | Access |
|--------|-------|------|--------|
| GET | / | List | Auth |
| POST | / | Create | Admin |
| GET | /:id | Detail | Auth |
| PUT | /:id | Update | Admin |
| DELETE | /:id | Delete | Admin |
| POST | /:id/members | Add member | Admin,Manager |
| DELETE | /:id/members/:userId | Remove | Admin,Manager |

### Projects (/api/projects)
| Method | Route | Desc | Access |
|--------|-------|------|--------|
| GET | / | List | Auth |
| POST | / | Create | Admin,Manager |
| GET | /:id | Detail | Member |
| PUT | /:id | Update | Owner,Admin |
| DELETE | /:id | Delete | Admin |
| POST | /:id/members | Add member | Owner,Admin |
| GET | /:id/stats | Stats | Member |

### Tasks (/api/tasks)
| Method | Route | Desc | Access |
|--------|-------|------|--------|
| GET | / | List (filter) | Auth |
| POST | / | Create | Manager,Leader |
| GET | /:id | Detail | Member |
| PUT | /:id | Update | Assignee,Reporter |
| DELETE | /:id | Delete | Reporter,Admin |
| PUT | /:id/status | Kanban move | Assignee |
| GET | /my-tasks | My tasks | Auth |

### Comments (/api/comments)
| Method | Route | Desc | Access |
|--------|-------|------|--------|
| GET | /task/:taskId | List | Member |
| POST | /task/:taskId | Create | Member |
| PUT | /:id | Edit | Author |
| DELETE | /:id | Delete | Author,Admin |

### Reports (/api/reports)
| Method | Route | Desc | Access |
|--------|-------|------|--------|
| GET | /dashboard | Overview | Auth |
| GET | /project/:id | Project report | Manager,Admin |
| GET | /user/:id/performance | Performance | Manager,Self |
| GET | /overdue-tasks | Overdue | Manager,Admin |

---

## Frontend Pages

```
/login                    — Đăng nhập
/dashboard               — Dashboard tổng quan
/projects                — Danh sách dự án
/projects/:id            — Chi tiết dự án
/projects/:id/board      — Kanban board
/tasks                   — Task của tôi
/tasks/:id               — Chi tiết task
/departments             — Phòng ban
/users                   — Quản lý users (Admin)
/reports                 — Báo cáo
/profile                 — Trang cá nhân
/notifications           — Thông báo
```

## Frontend Stack
- **Zustand**: auth store, theme store, notification store, socket store
- **React Query**: all API data fetching & mutations
- **Ant Design**: UI components
- **@hello-pangea/dnd**: Kanban drag-drop
- **Recharts**: Dashboard charts
- **Socket.IO Client**: realtime notifications

## Design System
- Primary: #4F46E5 (Indigo)
- Dark/Light mode
- Glassmorphism cards
- Micro-animations
- Responsive sidebar

---

## 8 Build Phases

1. **Setup**: Monorepo, backend/frontend init, deps
2. **Models**: 7 Mongoose models
3. **API**: Controllers, routes, services
4. **Security**: Auth middleware, RBAC, upload, error handler
5. **Socket.IO**: Realtime notifications
6. **Frontend**: Layout → Auth → Dashboard → Kanban → Detail pages
7. **Reports**: Charts, analytics pages
8. **Seed & Polish**: Demo data, final UI polish

---

## Verification
- npm run dev both ends — no errors
- Test login with Admin/Manager/Employee roles
- Create project → tasks → Kanban drag → comment → upload
- Verify realtime notifications
- Test responsive mobile view
