import React from 'react';
import { Row, Col, Card, Statistic, Table, Typography, Spin } from 'antd';
import { CheckCircle, Clock, AlertTriangle, FileText } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

const { Title } = Typography;

const Dashboard: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const res = await api.get('/reports/dashboard');
      return res.data.data;
    }
  });

  if (isLoading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 100 }}><Spin size="large" /></div>;

  const stats = data?.stats;
  const tasksByStatus = [
    { name: 'To Do', value: stats?.tasksByStatus.todo || 0, color: '#94a3b8' },
    { name: 'In Progress', value: stats?.tasksByStatus.in_progress || 0, color: '#3b82f6' },
    { name: 'Review', value: stats?.tasksByStatus.review || 0, color: '#f59e0b' },
    { name: 'Done', value: stats?.tasksByStatus.done || 0, color: '#10b981' },
  ].filter(i => i.value > 0);

  return (
    <div style={{ padding: 24 }}>
      <Title level={3} style={{ marginBottom: 24 }}>Dashboard Tổng Quan</Title>
      
      <Row gutter={[24, 24]}>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} style={{ borderRadius: 12 }}>
            <Statistic title="Tổng Dự Án" value={stats?.totalProjects} prefix={<FileText size={20} style={{ marginRight: 8, color: 'var(--primary-color)' }} />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} style={{ borderRadius: 12 }}>
            <Statistic title="Công Việc Hoàn Thành" value={stats?.tasksByStatus.done} prefix={<CheckCircle size={20} style={{ marginRight: 8, color: '#10b981' }} />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} style={{ borderRadius: 12 }}>
            <Statistic title="Công Việc Quá Hạn" value={stats?.overdueTasks} styles={{ value: { color: '#ef4444' } as any }} prefix={<AlertTriangle size={20} style={{ marginRight: 8, color: '#ef4444' }} />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} style={{ borderRadius: 12 }}>
            <Statistic title="Đang Thực Hiện" value={stats?.tasksByStatus.in_progress} prefix={<Clock size={20} style={{ marginRight: 8, color: '#3b82f6' }} />} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
        <Col xs={24} lg={12}>
          <Card title="Trạng Thái Công Việc" bordered={false} style={{ borderRadius: 12, height: '100%' }}>
            <div style={{ height: 300 }}>
              {tasksByStatus.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={tasksByStatus} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                      {tasksByStatus.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center' }}>Chưa có dữ liệu</div>
              )}
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="Công Việc Sắp Đến Hạn" bordered={false} style={{ borderRadius: 12, height: '100%' }}>
            <Table 
              dataSource={data?.upcomingTasks || []} 
              rowKey="_id"
              pagination={false}
              size="small"
              columns={[
                { title: 'Task', dataIndex: 'title', key: 'title', ellipsis: true },
                { title: 'Dự án', dataIndex: ['project', 'name'], key: 'project', ellipsis: true },
                { title: 'Deadline', dataIndex: 'dueDate', key: 'dueDate', render: (val) => new Date(val).toLocaleDateString() },
              ]}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
