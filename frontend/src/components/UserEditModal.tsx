import React, { useEffect } from 'react';
import { Modal, Form, Input, Select, message, Switch } from 'antd';
import { useQuery, useMutation } from '@tanstack/react-query';
import api from '../services/api';
import { useAuthStore } from '../store/authStore';

interface Props {
  userId: string | null;
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

const UserEditModal: React.FC<Props> = ({ userId, open, onClose, onSaved }) => {
  const [form] = Form.useForm();
  const currentUser = useAuthStore((s: any) => s.user);
  const isAdmin = currentUser?.role === 'admin';

  const { data } = useQuery({
    queryKey: ['user', userId],
    queryFn: async () => {
      const res = await api.get(`/users/${userId}`);
      return res.data.data.user;
    },
    enabled: open && !!userId
  });

  useEffect(() => {
    if (data) {
      form.setFieldsValue({
        fullName: data.fullName,
        phone: data.phone,
        position: data.position,
        role: data.role,
        department: data.department?._id,
        isActive: data.isActive
      });
    }
  }, [data]);

  const updateMutation = useMutation({
    mutationFn: (payload: any) => api.put(`/users/${userId}`, payload)
  });

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      const payload: any = {
        fullName: values.fullName,
        phone: values.phone,
        position: values.position
      };
      if (isAdmin) {
        if (values.role) payload.role = values.role;
        if (values.department) payload.department = values.department;
        if (values.isActive !== undefined) payload.isActive = values.isActive;
      }
      await updateMutation.mutateAsync(payload);
      message.success('Cập nhật người dùng thành công');
      onSaved && onSaved();
      onClose();
    } catch (e: any) {
      message.error(e?.response?.data?.message || 'Cập nhật thất bại');
    }
  };

  return (
    <Modal title="Chỉnh sửa người dùng" open={open} onOk={handleOk} onCancel={onClose} okText="Lưu">
      <Form form={form} layout="vertical">
        <Form.Item name="fullName" label="Tên" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="phone" label="SĐT">
          <Input />
        </Form.Item>
        <Form.Item name="position" label="Chức vụ">
          <Input />
        </Form.Item>
        {isAdmin && (
          <>
            <Form.Item name="role" label="Vai trò">
              <Select>
                <Select.Option value="admin">Admin</Select.Option>
                <Select.Option value="manager">Manager</Select.Option>
                <Select.Option value="employee">Employee</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item name="department" label="Phòng ban">
              <Input placeholder="Department ID (admin can set)" />
            </Form.Item>
            <Form.Item name="isActive" label="Hoạt động" valuePropName="checked">
              <Switch />
            </Form.Item>
          </>
        )}
      </Form>
    </Modal>
  );
};

export default UserEditModal;
