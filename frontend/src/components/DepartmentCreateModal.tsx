import React from 'react';
import { Modal, Form, Input, Select, message } from 'antd';
import { useMutation, useQuery } from '@tanstack/react-query';
import api from '../services/api';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

const DepartmentCreateModal: React.FC<Props> = ({ open, onClose, onCreated }) => {
  const [form] = Form.useForm();

  const createMutation = useMutation({
    mutationFn: (payload: any) => api.post('/departments', payload)
  });

  const { data: usersData } = useQuery({
    queryKey: ['users-for-dept'],
    queryFn: async () => {
      const res = await api.get('/users');
      return res.data.data.users;
    },
    enabled: open
  });

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      await createMutation.mutateAsync(values);
      message.success('Tạo phòng ban thành công');
      onCreated && onCreated();
      onClose();
      form.resetFields();
    } catch (e: any) {
      message.error(e?.response?.data?.message || 'Tạo thất bại');
    }
  };

  return (
    <Modal title="Tạo phòng ban" open={open} onOk={handleOk} onCancel={onClose} okText="Tạo">
      <Form form={form} layout="vertical">
        <Form.Item name="name" label="Tên" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="description" label="Mô tả">
          <Input.TextArea rows={3} />
        </Form.Item>
        <Form.Item name="manager" label="Quản lý (tùy chọn)">
          <Select allowClear placeholder="Chọn quản lý" options={(usersData || []).map((u: any) => ({ label: u.fullName, value: u._id }))} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default DepartmentCreateModal;
