require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Department = require('../models/Department');
const Project = require('../models/Project');
const Task = require('../models/Task');

const connectDB = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('MongoDB Connected for Seeding');
};

const seedData = async () => {
  try {
    await connectDB();

    // Clear existing data
    await Promise.all([
      User.deleteMany(),
      Department.deleteMany(),
      Project.deleteMany(),
      Task.deleteMany()
    ]);
    console.log('Cleared existing data');

    // 1. Tạo Users
    const users = await User.create([
      {
        fullName: 'System Admin',
        email: 'admin@tasktruck.com',
        password: 'password123',
        role: 'admin',
        position: 'Administrator',
        phone: '0901234567'
      },
      {
        fullName: 'Trần Manager',
        email: 'manager1@tasktruck.com',
        password: 'password123',
        role: 'manager',
        position: 'Project Manager',
        phone: '0912345678'
      },
      {
        fullName: 'Nguyễn Developer',
        email: 'employee1@tasktruck.com',
        password: 'password123',
        role: 'employee',
        position: 'Frontend Dev',
        phone: '0923456789'
      },
      {
        fullName: 'Lê Designer',
        email: 'employee2@tasktruck.com',
        password: 'password123',
        role: 'employee',
        position: 'UI/UX Designer'
      }
    ]);
    console.log('Users created');

    const [admin, manager, dev, designer] = users;

    // 2. Tạo Departments
    const deptIT = await Department.create({
      name: 'Phòng IT',
      description: 'Phòng Công nghệ phần mềm',
      manager: manager._id,
      members: [manager._id, dev._id, designer._id]
    });
    console.log('Departments created');

    // Update users with department
    await User.updateMany(
      { _id: { $in: [manager._id, dev._id, designer._id] } },
      { department: deptIT._id }
    );

    // 3. Tạo Project
    const project = await Project.create({
      name: 'TaskTruck Web App',
      key: 'TTW',
      description: 'Hệ thống quản lý công việc nội bộ',
      owner: manager._id,
      department: deptIT._id,
      status: 'active',
      priority: 'high',
      members: [
        { user: manager._id, role: 'leader' },
        { user: dev._id, role: 'member' },
        { user: designer._id, role: 'member' }
      ]
    });
    console.log('Projects created');

    // 4. Tạo Tasks
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);

    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 2);

    const tasks = [
      {
        title: 'Thiết kế giao diện UI/UX',
        description: 'Tạo mockup cho Dashboard và Kanban board',
        project: project._id,
        status: 'done',
        priority: 'high',
        assignee: designer._id,
        reporter: manager._id,
        dueDate: pastDate,
        completedDate: pastDate,
        estimatedHours: 40,
        actualHours: 35
      },
      {
        title: 'Lập trình Backend REST API',
        description: 'Xây dựng API với Express và MongoDB',
        project: project._id,
        status: 'in_progress',
        priority: 'critical',
        assignee: dev._id,
        reporter: manager._id,
        dueDate: nextWeek,
        estimatedHours: 80
      },
      {
        title: 'Lập trình Frontend',
        description: 'Ghép API vào React, xử lý Kanban drag drop',
        project: project._id,
        status: 'todo',
        priority: 'high',
        assignee: dev._id,
        reporter: manager._id,
        dueDate: nextWeek,
        estimatedHours: 60
      }
    ];

    for (const task of tasks) {
      await Task.create(task);
    }
    console.log('Tasks created');

    console.log('✅ Seed data completed successfully');
    process.exit();
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
};

seedData();
