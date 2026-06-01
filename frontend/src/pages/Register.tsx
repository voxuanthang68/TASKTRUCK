import React, { useState } from 'react';
import { Button, Card, Form, Input, Typography, message } from 'antd';
import { ArrowLeft, Briefcase, Lock, Mail, Phone, User, UserPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const { Title, Text } = Typography;

type RegisterValues = {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone?: string;
  position?: string;
};

const Register: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm<RegisterValues>();
  const navigate = useNavigate();

  const onFinish = async (values: RegisterValues) => {
    try {
      setLoading(true);
      const payload = {
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        phone: values.phone,
        position: values.position,
      };

      const res = await api.post('/auth/register', payload);
      if (res.data.success) {
        message.success('Đăng ký thành công! Vui lòng đăng nhập.');
        form.resetFields();
        navigate('/login');
      }
    } catch (error: any) {
      message.error(error.response?.data?.message || 'Đăng ký thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: 'linear-gradient(135deg, #F8FAFC 0%, #DBEAFE 45%, #E0F2FE 100%)' }}>
      <Card style={{ width: 'min(460px, 100%)', borderRadius: 8, boxShadow: '0 20px 25px -5px rgba(15, 23, 42, 0.12), 0 10px 10px -5px rgba(15, 23, 42, 0.06)' }} className="glass-effect">
        <Button type="text" icon={<ArrowLeft size={17} />} onClick={() => navigate('/login')} style={{ paddingInline: 0, marginBottom: 16 }}>
          Đăng nhập
        </Button>

        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <Title level={2} style={{ margin: 0, color: 'var(--primary-color)' }}>Tạo tài khoản</Title>
          <Text type="secondary">TaskTruck</Text>
        </div>

        <Form form={form} layout="vertical" onFinish={onFinish} size="large">
          <Form.Item
            name="fullName"
            rules={[{ required: true, message: 'Vui lòng nhập họ tên!' }]}
          >
            <Input prefix={<User size={18} style={{ opacity: 0.5 }} />} placeholder="Họ tên" />
          </Form.Item>

          <Form.Item
            name="email"
            rules={[
              { required: true, message: 'Vui lòng nhập email!' },
              { type: 'email', message: 'Email không hợp lệ!' }
            ]}
          >
            <Input prefix={<Mail size={18} style={{ opacity: 0.5 }} />} placeholder="Email" />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu!' },
              { min: 6, message: 'Mật khẩu tối thiểu 6 ký tự!' }
            ]}
            hasFeedback
          >
            <Input.Password prefix={<Lock size={18} style={{ opacity: 0.5 }} />} placeholder="Mật khẩu" />
          </Form.Item>

          <Form.Item
            name="confirmPassword"
            dependencies={['password']}
            rules={[
              { required: true, message: 'Vui lòng nhập lại mật khẩu!' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('password') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('Mật khẩu nhập lại không khớp!'));
                },
              }),
            ]}
            hasFeedback
          >
            <Input.Password prefix={<Lock size={18} style={{ opacity: 0.5 }} />} placeholder="Nhập lại mật khẩu" />
          </Form.Item>

          <Form.Item name="phone">
            <Input prefix={<Phone size={18} style={{ opacity: 0.5 }} />} placeholder="Số điện thoại" />
          </Form.Item>

          <Form.Item name="position">
            <Input prefix={<Briefcase size={18} style={{ opacity: 0.5 }} />} placeholder="Vị trí công việc" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading} icon={<UserPlus size={18} />}>
              Đăng ký
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
};

export default Register;
