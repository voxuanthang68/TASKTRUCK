import React, { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Card, Typography, Spin, Avatar, Tag, Space, Button, Modal, Form, Input, Select, DatePicker, message, Popconfirm } from 'antd';
import dayjs from 'dayjs';
import { Plus, Clock, MessageSquare } from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';

const { Title, Text } = Typography;

const COLUMN_COLORS: any = {
  todo: '#94a3b8',
  in_progress: '#3b82f6',
  review: '#f59e0b',
  done: '#10b981'
};

const COLUMN_TITLES: any = {
  todo: 'CẦN LÀM',
  in_progress: 'ĐANG LÀM',
  review: 'ĐANG DUYỆT',
  done: 'HOÀN THÀNH'
};

const KanbanBoard: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();
  const [editingTask, setEditingTask] = useState<any | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm] = Form.useForm();
  const [boardData, setBoardData] = useState<any>({ todo: [], in_progress: [], review: [], done: [] });

  const { data, isLoading } = useQuery({
    queryKey: ['projectTasks', id],
    queryFn: async () => {
      const res = await api.get(`/tasks/project/${id}`);
      return res.data.data.kanban;
    }
  });

  const { data: projectData } = useQuery({
    queryKey: ['project', id],
    queryFn: async () => {
      const res = await api.get(`/projects/${id}`);
      return res.data.data.project;
    },
    enabled: !!id
  });

  useEffect(() => {
    if (data) {
      setBoardData(data);
    }
  }, [data]);

  const updateStatusMutation = useMutation({
    mutationFn: (args: { taskId: string, status: string, order: number }) => 
      api.put(`/tasks/${args.taskId}/status`, { status: args.status, order: args.order }),
  });

  const createTaskMutation = useMutation({
    mutationFn: (payload: any) => api.post('/tasks', payload)
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string, payload: any }) => api.put(`/tasks/${id}`, payload)
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/tasks/${id}`)
  });

  const openEditModal = (task: any) => {
    setEditingTask(task);
    editForm.setFieldsValue({
      title: task.title,
      description: task.description,
      priority: task.priority || 'medium',
      dueDate: task.dueDate ? dayjs(task.dueDate) : undefined,
      assignee: task.assignee?._id || null
    });
    setIsEditModalOpen(true);
  };

  const onDragEnd = (result: any) => {
    if (!result.destination) return;

    const { source, destination, draggableId } = result;

    if (source.droppableId === destination.droppableId && source.index === destination.index) {
      return;
    }

    const sourceCol = [...boardData[source.droppableId]];
    const destCol = source.droppableId === destination.droppableId ? sourceCol : [...boardData[destination.droppableId]];
    const [movedTask] = sourceCol.splice(source.index, 1);

    movedTask.status = destination.droppableId;
    destCol.splice(destination.index, 0, movedTask);

    const newBoard = {
      ...boardData,
      [source.droppableId]: sourceCol,
      [destination.droppableId]: destCol
    };

    setBoardData(newBoard);

    // Call API
    updateStatusMutation.mutate({
      taskId: draggableId,
      status: destination.droppableId,
      order: destination.index
    });
  };

  if (isLoading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 100 }}><Spin size="large" /></div>;

  return (
    <div style={{ height: 'calc(100vh - 120px)', display: 'flex', flexDirection: 'column' }}>
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <Button onClick={() => navigate(-1)}>Quay lại</Button>
          <Title level={3} style={{ margin: 0 }}>Kanban Board</Title>
        </div>
        <Button type="primary" icon={<Plus size={16} />} onClick={() => setIsModalOpen(true)}>Thêm Công Việc</Button>
      </div>

      <Modal
        title="Tạo Công Việc"
        open={isModalOpen}
        onCancel={() => { setIsModalOpen(false); form.resetFields(); }}
        onOk={() => form.submit()}
        okText="Tạo"
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical" initialValues={{ priority: 'medium' }} onFinish={async (values) => {
          try {
            const payload: any = {
              title: values.title,
              description: values.description || '',
              project: id,
              priority: values.priority || 'medium'
            };
            if (values.dueDate) payload.dueDate = values.dueDate.toISOString();
            if (values.assignee) payload.assignee = values.assignee;

            await createTaskMutation.mutateAsync(payload);
            message.success('Tạo công việc thành công');
            setIsModalOpen(false);
            form.resetFields();
            queryClient.invalidateQueries({ queryKey: ['projectTasks', id] });
          } catch (e: any) {
            message.error(e?.response?.data?.message || 'Tạo công việc thất bại');
          }
        }}>
          <Form.Item name="title" label="Tiêu đề" rules={[{ required: true, message: 'Nhập tiêu đề công việc' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="Mô tả">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="assignee" label="Giao cho">
            <Select placeholder="Chọn thành viên">
              {(projectData?.members || []).map((m: any) => (
                <Select.Option key={m.user._id} value={m.user._id}>{m.user.fullName}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="priority" label="Ưu tiên">
            <Select>
              <Select.Option value="low">Thấp</Select.Option>
              <Select.Option value="medium">Trung bình</Select.Option>
              <Select.Option value="high">Cao</Select.Option>
              <Select.Option value="critical">Cực kỳ</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="dueDate" label="Hạn hoàn thành">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Chỉnh sửa Công Việc"
        open={isEditModalOpen}
        onCancel={() => { setIsEditModalOpen(false); setEditingTask(null); editForm.resetFields(); }}
        onOk={() => editForm.submit()}
        okText="Lưu"
        cancelText="Hủy"
      >
        <Form form={editForm} layout="vertical" initialValues={{ priority: 'medium' }} onFinish={async (values) => {
          if (!editingTask) return;
          try {
            const payload: any = {
              title: values.title,
              description: values.description || '',
              priority: values.priority || 'medium'
            };
            if (values.dueDate) payload.dueDate = values.dueDate.toISOString();
            if (values.assignee) payload.assignee = values.assignee;

            await updateTaskMutation.mutateAsync({ id: editingTask._id, payload });
            message.success('Cập nhật công việc thành công');
            setIsEditModalOpen(false);
            setEditingTask(null);
            editForm.resetFields();
            queryClient.invalidateQueries({ queryKey: ['projectTasks', id] });
          } catch (e: any) {
            message.error(e?.response?.data?.message || 'Cập nhật thất bại');
          }
        }}>
          <Form.Item name="title" label="Tiêu đề" rules={[{ required: true, message: 'Nhập tiêu đề công việc' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="Mô tả">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="assignee" label="Giao cho">
            <Select placeholder="Chọn thành viên">
              {(projectData?.members || []).map((m: any) => (
                <Select.Option key={m.user._id} value={m.user._id}>{m.user.fullName}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="priority" label="Ưu tiên">
            <Select>
              <Select.Option value="low">Thấp</Select.Option>
              <Select.Option value="medium">Trung bình</Select.Option>
              <Select.Option value="high">Cao</Select.Option>
              <Select.Option value="critical">Cực kỳ</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="dueDate" label="Hạn hoàn thành">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
            <Popconfirm
              title="Bạn có chắc muốn xóa công việc này?"
              onConfirm={async () => {
                if (!editingTask) return;
                try {
                  await deleteTaskMutation.mutateAsync(editingTask._id);
                  message.success('Đã xóa công việc');
                  setIsEditModalOpen(false);
                  setEditingTask(null);
                  editForm.resetFields();
                  queryClient.invalidateQueries({ queryKey: ['projectTasks', id] });
                } catch (e: any) {
                  message.error(e?.response?.data?.message || 'Xóa thất bại');
                }
              }}
              okText="Xóa"
              cancelText="Hủy"
            >
              <Button danger> Xóa </Button>
            </Popconfirm>
          </div>
        </Form>
      </Modal>

      <DragDropContext onDragEnd={onDragEnd}>
        <div style={{ display: 'flex', gap: 24, flex: 1, overflowX: 'auto', paddingBottom: 16 }}>
          {Object.entries(boardData).map(([columnId, tasks]: [string, any]) => (
            <div key={columnId} style={{ minWidth: 320, width: 320, display: 'flex', flexDirection: 'column' }}>
              <div style={{ 
                padding: '12px 16px', 
                background: 'var(--card-bg)', 
                borderRadius: '8px 8px 0 0',
                borderTop: `4px solid ${COLUMN_COLORS[columnId]}`,
                borderBottom: '1px solid var(--border-color)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <Text strong style={{ color: 'var(--text-primary)' }}>{COLUMN_TITLES[columnId]}</Text>
                <Tag color={COLUMN_COLORS[columnId]} style={{ margin: 0, borderRadius: 10 }}>{tasks.length}</Tag>
              </div>

              <Droppable droppableId={columnId}>
                {(provided, snapshot) => (
                  <div
                    {...provided.droppableProps}
                    ref={provided.innerRef}
                    className="kanban-column-scroll"
                    style={{
                      background: snapshot.isDraggingOver ? 'rgba(79, 70, 229, 0.05)' : 'var(--card-bg)',
                      padding: 12,
                      borderRadius: '0 0 8px 8px',
                      flex: 1,
                      transition: 'background 0.2s ease',
                      border: '1px solid var(--border-color)',
                      borderTop: 'none'
                    }}
                  >
                    {tasks.map((task: any, index: number) => (
                      <Draggable key={task._id} draggableId={task._id} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            style={{
                              ...provided.draggableProps.style,
                              marginBottom: 12
                            }}
                          >
                            <Card 
                              size="small" 
                              bordered={false}
                              hoverable
                              className={snapshot.isDragging ? 'kanban-drag-clone' : ''}
                              style={{ 
                                borderRadius: 8,
                                border: '1px solid var(--border-color)',
                                cursor: 'pointer',
                                boxShadow: snapshot.isDragging ? '0 10px 15px -3px rgba(0,0,0,0.1)' : 'none'
                              }}
                              onClick={() => openEditModal(task)}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                                <Text type="secondary" style={{ fontSize: 12 }}>{task.taskCode}</Text>
                                {task.priority === 'high' || task.priority === 'critical' ? (
                                  <Tag color="error" style={{ margin: 0 }}>{task.priority.toUpperCase()}</Tag>
                                ) : (
                                  <Tag color="processing" style={{ margin: 0 }}>{task.priority.toUpperCase()}</Tag>
                                )}
                              </div>
                              
                              <Text strong style={{ display: 'block', marginBottom: 12 }}>{task.title}</Text>
                              
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Space size={16}>
                                  {task.dueDate && (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: task.isOverdue ? 'var(--error-color)' : 'var(--text-secondary)', fontSize: 12 }}>
                                      <Clock size={14} />
                                      <span>{new Date(task.dueDate).toLocaleDateString()}</span>
                                    </div>
                                  )}
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text-secondary)', fontSize: 12 }}>
                                    <MessageSquare size={14} />
                                    <span>{task.commentCount || 0}</span>
                                  </div>
                                </Space>
                                <Avatar size="small" src={task.assignee?.avatar || undefined}>{task.assignee?.fullName?.charAt(0) || 'U'}</Avatar>
                              </div>
                            </Card>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          ))}
        </div>
      </DragDropContext>
    </div>
  );
};

export default KanbanBoard;
