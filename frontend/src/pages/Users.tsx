import React from 'react';
import { Table, Button, Card, Spin, Typography } from 'antd';
import UserEditModal from '../components/UserEditModal';
import UserCreateModal from '../components/UserCreateModal';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const { Title } = Typography;

const Users: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await api.get('/users');
      return res.data.data.users;
    }
  });

  if (isLoading) return <div style={{ padding: 50, textAlign: 'center' }}><Spin /></div>;

  const columns = [
    { title: 'Tên', dataIndex: 'fullName', key: 'fullName' },
    { title: 'Email', dataIndex: 'email', key: 'email' },
    { title: 'Vai trò', dataIndex: 'role', key: 'role' },
    { title: 'Phòng ban', dataIndex: ['department', 'name'], key: 'department' },
    { title: 'Hành động', key: 'action', render: (_: any, record: any) => (
      <>
        <Button type="link" onClick={() => navigate(`/users/${record._id}`)}>Chi tiết</Button>
        <Button type="link" onClick={() => { setEditingUserId(record._id); setEditOpen(true); }}>Chỉnh sửa</Button>
      </>
    ) }
  ];

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0 }}>Nhân Viên</Title>
        <div>
          <Button style={{ marginRight: 8 }} onClick={() => queryClient.invalidateQueries({ queryKey: ['users'] })}>Làm mới</Button>
          <Button type="primary" onClick={() => setCreateOpen(true)}>Tạo nhân viên</Button>
        </div>
      </div>
      <Card bordered={false} style={{ borderRadius: 12 }}>
        <Table columns={columns} dataSource={data} rowKey="_id" />
      </Card>

      <UserEditModal userId={editingUserId} open={editOpen} onClose={() => setEditOpen(false)} onSaved={() => queryClient.invalidateQueries({ queryKey: ['users'] })} />
      <UserCreateModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={() => queryClient.invalidateQueries({ queryKey: ['users'] })} />
    </div>
  );
};

export default Users;
