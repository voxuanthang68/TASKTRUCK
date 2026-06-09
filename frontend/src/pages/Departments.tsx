import React from 'react';
import { Table, Tag, Button, Space, Typography, Card, Spin, message } from 'antd';
import { useState } from 'react';
import DepartmentCreateModal from '../components/DepartmentCreateModal';
import { useQueryClient } from '@tanstack/react-query';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const { Title } = Typography;

const Departments: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['departments'],
    queryFn: async () => {
      const res = await api.get('/departments');
      return res.data.data.departments;
    }
  });

  if (isLoading) return <div style={{ padding: 50, textAlign: 'center' }}><Spin /></div>;
  if (error) return <div style={{ padding: 50, textAlign: 'center' }}>Lỗi tải phòng ban</div>;

  const columns = [
    { title: 'Tên', dataIndex: 'name', key: 'name' },
    { title: 'Quản lý', dataIndex: ['manager', 'fullName'], key: 'manager' },
    { title: 'Số thành viên', dataIndex: 'memberCount', key: 'memberCount' },
    { title: 'Hành động', key: 'action', render: (_: any, record: any) => (
      <Space>
        <Button type="link" onClick={() => navigate(`/departments/${record._id}`)}>Chi tiết</Button>
      </Space>
    ) }
  ];

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0 }}>Phòng Ban</Title>
        <Button type="primary" onClick={() => setCreateOpen(true)}>Tạo phòng ban</Button>
      </div>
      <Card bordered={false} style={{ borderRadius: 12 }}>
        <Table columns={columns} dataSource={data} rowKey="_id" />
      </Card>

      <DepartmentCreateModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={() => queryClient.invalidateQueries({ queryKey: ['departments'] })} />
    </div>
  );
};

export default Departments;
