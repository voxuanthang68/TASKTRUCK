import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, Typography, Spin, Avatar, List, Button, Select, message, Space } from 'antd';
import api from '../services/api';
import { useState } from 'react';

const { Title, Text } = Typography;

const DepartmentDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: dept, isLoading } = useQuery({
    queryKey: ['department', id],
    queryFn: async () => {
      const res = await api.get(`/departments/${id}`);
      return res.data.data.department;
    },
    enabled: !!id
  });

  const { data: users } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await api.get('/users');
      return res.data.data.users;
    },
    enabled: !!id
  });

  const [updatingManager, setUpdatingManager] = useState(false);

  const updateDeptMutation = useMutation({
    mutationFn: (payload: any) => api.put(`/departments/${id}`, payload)
  });

  const addMemberMutation = useMutation({
    mutationFn: (userId: string) => api.post(`/departments/${id}/members`, { userId })
  });

  const removeMemberMutation = useMutation({
    mutationFn: (userId: string) => api.delete(`/departments/${id}/members/${userId}`)
  });

  if (isLoading) return <div style={{ padding: 50, textAlign: 'center' }}><Spin /></div>;

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0 }}>{dept?.name}</Title>
        <Space>
          <Button onClick={() => navigate('/departments')}>Quay về</Button>
        </Space>
      </div>

      <Card bordered={false} style={{ borderRadius: 12, marginBottom: 16 }}>
        <Text strong>Mô tả:</Text>
        <div style={{ marginTop: 8 }}>{dept?.description || '—'}</div>
        <div style={{ marginTop: 12 }}>
          <Text strong>Quản lý:</Text>
          <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
            <Select
              style={{ minWidth: 260 }}
              placeholder="Chọn quản lý"
              value={dept?.manager?._id || undefined}
              options={(users || []).map((u: any) => ({ label: u.fullName, value: u._id }))}
              onChange={async (val: any) => {
                try {
                  setUpdatingManager(true);
                  await updateDeptMutation.mutateAsync({ manager: val });
                  message.success('Cập nhật quản lý thành công');
                  queryClient.invalidateQueries({ queryKey: ['department', id] });
                } catch (e: any) {
                  message.error(e?.response?.data?.message || 'Cập nhật thất bại');
                } finally {
                  setUpdatingManager(false);
                }
              }}
            />
          </div>
        </div>
      </Card>

      <Card bordered={false} style={{ borderRadius: 12 }} title={`Thành viên (${dept?.members?.length || 0})`}>
        <List
          dataSource={dept?.members || []}
          renderItem={(m: any) => (
            <List.Item>
              <List.Item.Meta
                avatar={<Avatar src={m.avatar || undefined}>{m.fullName?.charAt(0)}</Avatar>}
                title={m.fullName}
                description={m.role || m.position || ''}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <Button type="default" onClick={() => {
                  // open user edit modal via navigation to Users and opening modal would be complex; instead navigate to user detail for now
                  window.location.href = `/users/${m._id}`;
                }}>Chi tiết</Button>
                <Button danger onClick={async () => {
                try {
                  await removeMemberMutation.mutateAsync(m._id);
                  message.success('Đã xóa thành viên');
                  queryClient.invalidateQueries({ queryKey: ['department', id] });
                } catch (e: any) {
                  message.error(e?.response?.data?.message || 'Xóa thất bại');
                }
                }}>Xóa</Button>
              </div>
            </List.Item>
          )}
        />

        <div style={{ marginTop: 16 }}>
          <Text strong>Thêm thành viên:</Text>
          <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
            <Select style={{ minWidth: 260 }} placeholder="Chọn người" options={(users || []).map((u: any) => ({ label: u.fullName, value: u._id }))} onSelect={async (val: any) => {
              try {
                await addMemberMutation.mutateAsync(val);
                message.success('Đã thêm thành viên');
                queryClient.invalidateQueries({ queryKey: ['department', id] });
              } catch (e: any) {
                message.error(e?.response?.data?.message || 'Thêm thất bại');
              }
            }} />
          </div>
        </div>
      </Card>
    </div>
  );
};

export default DepartmentDetail;
