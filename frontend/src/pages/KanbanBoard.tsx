import React, { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Card, Typography, Spin, Avatar, Tag, Space, Button } from 'antd';
import { Plus, Clock, MessageSquare } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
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
  const [boardData, setBoardData] = useState<any>({ todo: [], in_progress: [], review: [], done: [] });

  const { data, isLoading } = useQuery({
    queryKey: ['projectTasks', id],
    queryFn: async () => {
      const res = await api.get(`/tasks/project/${id}`);
      return res.data.data.kanban;
    }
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
        <Title level={3} style={{ margin: 0 }}>Kanban Board</Title>
        <Button type="primary" icon={<Plus size={16} />}>Thêm Công Việc</Button>
      </div>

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
                                cursor: 'grab',
                                boxShadow: snapshot.isDragging ? '0 10px 15px -3px rgba(0,0,0,0.1)' : 'none'
                              }}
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
                                <Avatar size="small" src={task.assignee?.avatar}>{task.assignee?.fullName?.charAt(0) || 'U'}</Avatar>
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
