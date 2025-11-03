import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Navbar from '@/components/Navbar';
import { API } from '@/App';
import { Plus, FileText, Clock, CheckCircle, XCircle, TrendingUp, DollarSign } from 'lucide-react';

const Dashboard = ({ user }) => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/dashboard/stats`);
      setStats(response.data);
    } catch (error) {
      toast.error('فشل تحميل الإحصائيات');
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon: Icon, color, testId }) => (
    <Card data-testid={testId} className="card">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-gray-600">{title}</CardTitle>
        <Icon className="h-5 w-5" style={{ color }} />
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold" style={{ color }}>{value}</div>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="min-h-screen">
        <Navbar user={user} />
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">جاري التحميل...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: '#f8fafc' }}>
      <Navbar user={user} />
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-bold" style={{ color: '#1e40af' }}>مرحباً، {user.name}</h1>
            <p className="text-gray-600 mt-2">لوحة التحكم - دفتر المخلّص</p>
          </div>
          <Button data-testid="new-operation-btn" onClick={() => navigate('/operations/new')} className="btn-gold">
            <Plus className="ml-2 h-5 w-5" />
            عملية جديدة
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            testId="stat-new-operations"
            title="عمليات جديدة"
            value={stats?.new_operations || 0}
            icon={FileText}
            color="#3b82f6"
          />
          <StatCard
            testId="stat-in-progress-operations"
            title="قيد التنفيذ"
            value={stats?.in_progress_operations || 0}
            icon={Clock}
            color="#f59e0b"
          />
          <StatCard
            testId="stat-completed-operations"
            title="مكتملة"
            value={stats?.completed_operations || 0}
            icon={CheckCircle}
            color="#15803d"
          />
          <StatCard
            testId="stat-incomplete-operations"
            title="غير مكتملة"
            value={stats?.incomplete_operations || 0}
            icon={XCircle}
            color="#b91c1c"
          />
        </div>

        {/* Financial Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card className="card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-xl font-bold">صافي الربح الشهري</CardTitle>
              <TrendingUp className="h-6 w-6" style={{ color: '#15803d' }} />
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold" style={{ color: '#15803d' }}>
                {stats?.monthly_profit?.toLocaleString() || 0} SDG
              </div>
              <p className="text-sm text-gray-600 mt-2">للشهر الحالي</p>
            </CardContent>
          </Card>

          <Card className="card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-xl font-bold">إجمالي الإيرادات الشهرية</CardTitle>
              <DollarSign className="h-6 w-6" style={{ color: '#1e40af' }} />
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold" style={{ color: '#1e40af' }}>
                {stats?.monthly_revenue?.toLocaleString() || 0} SDG
              </div>
              <p className="text-sm text-gray-600 mt-2">للشهر الحالي</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="card">
          <CardHeader>
            <CardTitle>إجراءات سريعة</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Button data-testid="view-all-operations-btn" onClick={() => navigate('/operations')} variant="outline" className="w-full">
                عرض كل العمليات
              </Button>
              <Button data-testid="view-clients-btn" onClick={() => navigate('/clients')} variant="outline" className="w-full">
                إدارة العملاء
              </Button>
              {user.role === 'admin' && (
                <Button data-testid="view-settings-btn" onClick={() => navigate('/settings')} variant="outline" className="w-full">
                  الإعدادات
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
