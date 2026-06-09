import React from 'react';
import { Table, Tag, Button, Progress, Space, Typography, Card, Spin, Modal, Form, Input, Select, DatePicker, message } from 'antd';
import { Eye, Plus } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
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

  const queryClient = useQueryClient();

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api.put(`/projects/${id}`, { status })
  });

  const [modalVisible, setModalVisible] = React.useState(false);
  const [form] = Form.useForm();

  const { data: depts } = useQuery({
    queryKey: ['departments'],
    queryFn: async () => {
      const res = await api.get('/departments');
      return res.data.data.departments;
    },
    enabled: modalVisible
  });

  const { data: users } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await api.get('/users');
      return res.data.data.users;
    },
    enabled: modalVisible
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
      render: (status: string, record: any) => {
        const colors: any = { planning: 'default', active: 'processing', on_hold: 'warning', completed: 'success', cancelled: 'error' };
        const texts: any = { planning: 'Kế hoạch', active: 'Đang chạy', on_hold: 'Tạm dừng', completed: 'Hoàn thành', cancelled: 'Đã hủy' };
        const options = [
          { label: 'Kế hoạch', value: 'planning' },
          { label: 'Đang chạy', value: 'active' },
          { label: 'Tạm dừng', value: 'on_hold' },
          { label: 'Hoàn thành', value: 'completed' },
          { label: 'Đã hủy', value: 'cancelled' }
        ];

        return (
          <Select
            value={status}
            style={{ minWidth: 140 }}
            options={options}
            onChange={async (val: string) => {
              try {
                await updateStatusMutation.mutateAsync({ id: record._id, status: val });
                message.success('Cập nhật trạng thái thành công');
                queryClient.invalidateQueries({ queryKey: ['projects'] });
              } catch (err: any) {
                message.error(err?.response?.data?.message || 'Cập nhật thất bại');
              }
            }}
          />
        );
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
          <Button type="primary" icon={<Plus size={16} />} onClick={() => setModalVisible(true)}>Tạo Dự Án</Button>
        )}
      </div>

      <Modal
        title="Tạo Dự Án"
        open={modalVisible}
        onCancel={() => { setModalVisible(false); form.resetFields(); }}
        onOk={async () => {
          try {
            const values = await form.validateFields();
            const payload: any = {
              name: values.name,
              key: values.key,
              description: values.description,
              priority: values.priority,
              department: values.department,
              members: values.members ? values.members.map((u: any) => ({ user: u, role: 'member' })) : []
            };
            await api.post('/projects', payload);
            message.success('Tạo dự án thành công');
            setModalVisible(false);
            form.resetFields();
            queryClient.invalidateQueries({ queryKey: ['projects'] });
          } catch (err: any) {
            console.error(err);
            message.error(err?.response?.data?.message || 'Tạo dự án thất bại');
          }
        }}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="Tên dự án" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="key" label="Mã dự án" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="Mô tả">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="priority" label="Độ ưu tiên" initialValue="medium">
            <Select>
              <Select.Option value="low">Low</Select.Option>
              <Select.Option value="medium">Medium</Select.Option>
              <Select.Option value="high">High</Select.Option>
              <Select.Option value="critical">Critical</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="department" label="Phòng ban">
            <Select loading={!depts} options={depts?.map((d: any) => ({ label: d.name, value: d._id }))} />
          </Form.Item>
          <Form.Item name="members" label="Thành viên">
            <Select mode="multiple" loading={!users} options={users?.map((u: any) => ({ label: u.fullName, value: u._id }))} />
          </Form.Item>
        </Form>
      </Modal>

      <Card bordered={false} style={{ borderRadius: 12 }} styles={{ body: { padding: 0 } as any }}>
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
