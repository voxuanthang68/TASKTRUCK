import React, { useState } from 'react';
import { Form, Input, Button, Card, Typography, message, Modal } from 'antd';
import { KeyRound, Lock, LogIn, Mail, UserPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import api from '../services/api';

const { Title, Text } = Typography;

type LoginValues = {
  email: string;
  password: string;
};

type ForgotPasswordValues = {
  email: string;
};

const Login: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotForm] = Form.useForm<ForgotPasswordValues>();
  const navigate = useNavigate();
  const setAuth = useAuthStore(state => state.setAuth);

  const onFinish = async (values: LoginValues) => {
    try {
      setLoading(true);
      const res = await api.post('/auth/login', values);
      if (res.data.success) {
        message.success('Đăng nhập thành công!');
        setAuth(res.data.data.user, res.data.data.accessToken);
        navigate('/dashboard');
      }
    } catch (error: any) {
      message.error(error.response?.data?.message || 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    await forgotForm.validateFields();
    message.info('Yêu cầu đặt lại mật khẩu đã được ghi nhận. Vui lòng liên hệ quản trị viên để được cấp mật khẩu mới.');
    forgotForm.resetFields();
    setForgotOpen(false);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: 'linear-gradient(135deg, #F8FAFC 0%, #DBEAFE 45%, #E0F2FE 100%)' }}>
      <Card style={{ width: 'min(420px, 100%)', borderRadius: 8, boxShadow: '0 20px 25px -5px rgba(15, 23, 42, 0.12), 0 10px 10px -5px rgba(15, 23, 42, 0.06)' }} className="glass-effect">
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Title level={2} style={{ margin: 0, color: 'var(--primary-color)' }}>TaskTruck</Title>
          <Text type="secondary">Hệ thống quản lý công việc nội bộ</Text>
        </div>

        <Form layout="vertical" onFinish={onFinish} size="large">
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
            rules={[{ required: true, message: 'Vui lòng nhập mật khẩu!' }]}
          >
            <Input.Password prefix={<Lock size={18} style={{ opacity: 0.5 }} />} placeholder="Mật khẩu" />
          </Form.Item>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: -12, marginBottom: 18 }}>
            <Button type="link" size="small" icon={<KeyRound size={15} />} onClick={() => setForgotOpen(true)}>
              Quên mật khẩu?
            </Button>
          </div>

          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading} icon={<LogIn size={18} />}>
              Đăng nhập
            </Button>
          </Form.Item>
        </Form>

        <div style={{ textAlign: 'center', marginTop: 8 }}>
          <Text type="secondary">Chưa có tài khoản?</Text>
          <Button type="link" icon={<UserPlus size={16} />} onClick={() => navigate('/register')}>
            Đăng ký
          </Button>
        </div>
      </Card>

      <Modal
        title="Quên mật khẩu"
        open={forgotOpen}
        okText="Gửi yêu cầu"
        cancelText="Hủy"
        onOk={handleForgotPassword}
        onCancel={() => setForgotOpen(false)}
        destroyOnHidden
      >
        <Form form={forgotForm} layout="vertical" size="large">
          <Form.Item
            name="email"
            label="Email tài khoản"
            rules={[
              { required: true, message: 'Vui lòng nhập email!' },
              { type: 'email', message: 'Email không hợp lệ!' }
            ]}
          >
            <Input prefix={<Mail size={18} style={{ opacity: 0.5 }} />} placeholder="Email" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Login;
