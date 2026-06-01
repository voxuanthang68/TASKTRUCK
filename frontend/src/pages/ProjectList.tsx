import React from 'react';
import { Table, Tag, Button, Progress, Space, Typography, Card, Spin } from 'antd';
import { Eye, Plus } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuthStore } from '../store/authStore';

const { Title } = Typography;

const ProjectList: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const { data, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const res = await api.get('/projects');
      return res.data.data.projects;
    }
  });

  const columns = [
    { title: 'Mã', dataIndex: 'key', key: 'key', width: 100 },
    { 
      title: 'Tên Dự Án', 
      dataIndex: 'name', 
      key: 'name',
      render: (text: string, record: any) => (
        <a onClick={() => navigate(`/projects/${record._id}/board`)} style={{ fontWeight: 500 }}>{text}</a>
      )
    },
    { 
      title: 'Tiến Độ', 
      dataIndex: 'progress', 
      key: 'progress',
      render: (val: number) => <Progress percent={val} size="small" />
    },
    { 
      title: 'Trạng Thái', 
      dataIndex: 'status', 
      key: 'status',
      render: (status: string) => {
        const colors: any = { planning: 'default', active: 'processing', on_hold: 'warning', completed: 'success', cancelled: 'error' };
        const texts: any = { planning: 'Kế hoạch', active: 'Đang chạy', on_hold: 'Tạm dừng', completed: 'Hoàn thành', cancelled: 'Đã hủy' };
        return <Tag color={colors[status]}>{texts[status]}</Tag>;
      }
    },
    { 
      title: 'Phòng Ban', 
      dataIndex: ['department', 'name'], 
      key: 'department' 
    },
    {
      title: 'Thao Tác',
      key: 'action',
      render: (_: any, record: any) => (
        <Space size="middle">
          <Button type="text" icon={<Eye size={16} />} onClick={() => navigate(`/projects/${record._id}/board`)}>
            Kanban
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0 }}>Danh Sách Dự Án</Title>
        {(user?.role === 'admin' || user?.role === 'manager') && (
          <Button type="primary" icon={<Plus size={16} />}>Tạo Dự Án</Button>
        )}
      </div>

      <Card bordered={false} style={{ borderRadius: 12 }} bodyStyle={{ padding: 0 }}>
        {isLoading ? (
          <div style={{ padding: 50, textAlign: 'center' }}><Spin /></div>
        ) : (
          <Table 
            columns={columns} 
            dataSource={data} 
            rowKey="_id"
            pagination={{ pageSize: 10 }}
          />
        )}
      </Card>
    </div>
  );
};

export default ProjectList;
