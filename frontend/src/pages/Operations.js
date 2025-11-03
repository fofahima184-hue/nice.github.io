import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Navbar from '@/components/Navbar';
import { API } from '@/App';
import { Plus, Eye, MessageCircle, FileText } from 'lucide-react';

const Operations = ({ user }) => {
  const navigate = useNavigate();
  const [operations, setOperations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchOperations();
  }, []);

  const fetchOperations = async () => {
    try {
      const response = await axios.get(`${API}/operations`);
      setOperations(response.data);
    } catch (error) {
      toast.error('فشل تحميل العمليات');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusColors = {
      'جديدة': 'bg-blue-100 text-blue-800',
      'قيد التنفيذ': 'bg-yellow-100 text-yellow-800',
      'مكتملة': 'bg-green-100 text-green-800',
      'غير مكتملة': 'bg-red-100 text-red-800'
    };
    return <Badge className={statusColors[status] || ''}>{status}</Badge>;
  };

  const filteredOperations = operations.filter((op) => {
    if (filter === 'all') return true;
    return op.status === filter;
  });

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
            <h1 className="text-4xl font-bold" style={{ color: '#1e40af' }}>العمليات</h1>
            <p className="text-gray-600 mt-2">إدارة عمليات التخليص الجمركي</p>
          </div>
          <Button data-testid="new-operation-btn" onClick={() => navigate('/operations/new')} className="btn-gold">
            <Plus className="ml-2 h-5 w-5" />
            عملية جديدة
          </Button>
        </div>

        {/* Filters */}
        <div className="flex gap-2 mb-6 flex-wrap">
          <Button
            data-testid="filter-all-btn"
            variant={filter === 'all' ? 'default' : 'outline'}
            onClick={() => setFilter('all')}
            className={filter === 'all' ? 'btn-primary' : ''}
          >
            الكل ({operations.length})
          </Button>
          <Button
            data-testid="filter-new-btn"
            variant={filter === 'جديدة' ? 'default' : 'outline'}
            onClick={() => setFilter('جديدة')}
            style={filter === 'جديدة' ? { background: '#3b82f6', color: 'white' } : {}}
          >
            جديدة
          </Button>
          <Button
            data-testid="filter-in-progress-btn"
            variant={filter === 'قيد التنفيذ' ? 'default' : 'outline'}
            onClick={() => setFilter('قيد التنفيذ')}
            style={filter === 'قيد التنفيذ' ? { background: '#f59e0b', color: 'white' } : {}}
          >
            قيد التنفيذ
          </Button>
          <Button
            data-testid="filter-completed-btn"
            variant={filter === 'مكتملة' ? 'default' : 'outline'}
            onClick={() => setFilter('مكتملة')}
            style={filter === 'مكتملة' ? { background: '#15803d', color: 'white' } : {}}
          >
            مكتملة
          </Button>
          <Button
            data-testid="filter-incomplete-btn"
            variant={filter === 'غير مكتملة' ? 'default' : 'outline'}
            onClick={() => setFilter('غير مكتملة')}
            style={filter === 'غير مكتملة' ? { background: '#b91c1c', color: 'white' } : {}}
          >
            غير مكتملة
          </Button>
        </div>

        {/* Operations Grid */}
        {filteredOperations.length === 0 ? (
          <Card className="card p-12 text-center">
            <FileText className="h-16 w-16 mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold text-gray-600 mb-2">لا توجد عمليات</h3>
            <p className="text-gray-500">ابدأ بإضافة عملية جديدة</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredOperations.map((operation) => (
              <Card key={operation.id} className="card" data-testid={`operation-card-${operation.code}`}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-xl" style={{ color: '#1e40af' }}>
                        {operation.code}
                      </CardTitle>
                      <p className="text-sm text-gray-600 mt-1">
                        {operation.type} - {operation.channel}
                      </p>
                    </div>
                    {getStatusBadge(operation.status)}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">المبلغ الإجمالي:</span>
                      <span className="font-semibold">{operation.total_amount.toLocaleString()} SDG</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">صافي الربح:</span>
                      <span className="font-semibold" style={{ color: '#15803d' }}>
                        {operation.net_profit.toLocaleString()} SDG
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">التاريخ:</span>
                      <span>{new Date(operation.created_at).toLocaleDateString('ar-EG')}</span>
                    </div>
                    <div className="flex gap-2 mt-4">
                      <Button
                        data-testid={`view-operation-${operation.code}-btn`}
                        onClick={() => navigate(`/operations/${operation.id}`)}
                        className="flex-1 btn-primary"
                        size="sm"
                      >
                        <Eye className="ml-1 h-4 w-4" />
                        عرض
                      </Button>
                      <Button
                        data-testid={`invoice-operation-${operation.code}-btn`}
                        onClick={() => navigate(`/invoice/${operation.id}`)}
                        variant="outline"
                        size="sm"
                      >
                        <FileText className="ml-1 h-4 w-4" />
                        فاتورة
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Operations;
