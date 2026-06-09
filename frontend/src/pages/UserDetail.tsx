import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Card, Typography, Spin, Avatar, Button } from 'antd';
import api from '../services/api';

const { Title, Text } = Typography;

const UserDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: user, isLoading } = useQuery({
    queryKey: ['user', id],
    queryFn: async () => {
      const res = await api.get(`/users/${id}`);
      return res.data.data.user;
    },
    enabled: !!id
  });

  if (isLoading) return <div style={{ padding: 50, textAlign: 'center' }}><Spin /></div>;

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0 }}>{user?.fullName}</Title>
        <Button onClick={() => navigate('/users')}>Quay về</Button>
      </div>

      <Card bordered={false} style={{ borderRadius: 12 }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <Avatar src={user?.avatar || undefined} size={64}>{user?.fullName?.charAt(0)}</Avatar>
          <div>
            <div><Text strong>Email:</Text> <Text>{user?.email}</Text></div>
            <div><Text strong>Vai trò:</Text> <Text>{user?.role}</Text></div>
            <div><Text strong>Phòng ban:</Text> <Text>{user?.department?.name || '—'}</Text></div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default UserDetail;
