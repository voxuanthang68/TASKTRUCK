import React from 'react';
import { Modal, Form, Input, Select, message, Spin } from 'antd';
import { useMutation, useQuery } from '@tanstack/react-query';
import api from '../services/api';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

const UserCreateModal: React.FC<Props> = ({ open, onClose, onCreated }) => {
  const [form] = Form.useForm();

  const createMutation = useMutation({
    mutationFn: (payload: any) => api.post('/users', payload)
  });

  const { data: departments, isLoading: loadingDepts } = useQuery({
    queryKey: ['departments'],
    queryFn: async () => {
      const res = await api.get('/departments');
      return res.data.data.departments;
    }
  });

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      await createMutation.mutateAsync(values);
      message.success('Tạo nhân viên thành công');
      onCreated && onCreated();
      onClose();
      form.resetFields();
    } catch (e: any) {
      message.error(e?.response?.data?.message || 'Tạo thất bại');
    }
  };

  return (
    <Modal title="Tạo nhân viên" open={open} onOk={handleOk} onCancel={onClose} okText="Tạo">
      <Form form={form} layout="vertical">
        <Form.Item name="fullName" label="Họ tên" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="email" label="Email" rules={[{ required: true }, { type: 'email' }]}>
          <Input />
        </Form.Item>
        <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, min: 6 }]}>
          <Input.Password />
        </Form.Item>
        <Form.Item name="role" label="Vai trò">
          <Select defaultValue="employee">
            <Select.Option value="admin">Admin</Select.Option>
            <Select.Option value="manager">Manager</Select.Option>
            <Select.Option value="employee">Employee</Select.Option>
          </Select>
        </Form.Item>
        <Form.Item name="department" label="Phòng ban">
          {loadingDepts ? (
            <Spin />
          ) : (
            <Select allowClear placeholder="Chọn phòng ban (tuỳ chọn)">
              {(departments || []).map((d: any) => (
                <Select.Option key={d._id} value={d._id}>{d.name}</Select.Option>
              ))}
            </Select>
          )}
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default UserCreateModal;
