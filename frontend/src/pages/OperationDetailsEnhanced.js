import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import Navbar from '@/components/Navbar';
import { API } from '@/App';
import { ArrowRight, Plus, Trash2, FileText, MessageCircle, Edit, Upload, Download, X } from 'lucide-react';

const OperationDetailsEnhanced = ({ user }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [operation, setOperation] = useState(null);
  const [client, setClient] = useState(null);
  const [lineItems, setLineItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddItem, setShowAddItem] = useState(false);
  const [showEditAmounts, setShowEditAmounts] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [newItem, setNewItem] = useState({ name: '', amount: 0, cost: 0 });
  const [editAmounts, setEditAmounts] = useState({
    total_amount: 0,
    cost: 0,
    other_expenses: 0,
    advance_payment: 0
  });

  useEffect(() => {
    fetchOperation();
    fetchLineItems();
  }, [id]);

  const fetchOperation = async () => {
    try {
      const response = await axios.get(`${API}/operations/${id}`);
      setOperation(response.data);
      setEditAmounts({
        total_amount: response.data.total_amount,
        cost: response.data.cost,
        other_expenses: response.data.other_expenses,
        advance_payment: response.data.advance_payment
      });
      
      // Fetch client
      const clientResponse = await axios.get(`${API}/clients/${response.data.client_id}`);
      setClient(clientResponse.data);
    } catch (error) {
      toast.error('فشل تحميل بيانات العملية');
    } finally {
      setLoading(false);
    }
  };

  const fetchLineItems = async () => {
    try {
      const response = await axios.get(`${API}/operations/${id}/items`);
      setLineItems(response.data);
    } catch (error) {
      console.error('Failed to load line items');
    }
  };

  const handleAddLineItem = async () => {
    if (!newItem.name) {
      toast.error('يرجى إدخال اسم البند');
      return;
    }

    try {
      await axios.post(`${API}/operations/${id}/items`, {
        name: newItem.name,
        amount: parseFloat(newItem.amount) || 0,
        cost: parseFloat(newItem.cost) || 0
      });
      toast.success('تم إضافة البند');
      setNewItem({ name: '', amount: 0, cost: 0 });
      setShowAddItem(false);
      fetchLineItems();
      fetchOperation();
    } catch (error) {
      toast.error('فشل إضافة البند');
    }
  };

  const handleDeleteLineItem = async (itemId) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا البند؟')) return;

    try {
      await axios.delete(`${API}/operations/${id}/items/${itemId}`);
      toast.success('تم حذف البند');
      fetchLineItems();
      fetchOperation();
    } catch (error) {
      toast.error('فشل حذف البند');
    }
  };

  const handleUpdateStatus = async (newStatus) => {
    try {
      await axios.put(`${API}/operations/${id}/status`, { status: newStatus });
      toast.success('تم تحديث الحالة');
      fetchOperation();
    } catch (error) {
      toast.error('فشل تحديث الحالة');
    }
  };

  const handleUpdateAmounts = async () => {
    try {
      await axios.put(`${API}/operations/${id}`, editAmounts);
      toast.success('تم تحديث المبالغ');
      setShowEditAmounts(false);
      fetchOperation();
    } catch (error) {
      toast.error('فشل تحديث المبالغ');
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    try {
      await axios.post(`${API}/operations/${id}/upload-attachment`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('تم رفع المرفق');
      fetchOperation();
    } catch (error) {
      toast.error('فشل رفع المرفق');
    } finally {
      setUploading(false);
    }
  };

  const handleWhatsApp = async () => {
    try {
      const response = await axios.get(`${API}/operations/${id}/whatsapp-link`);
      window.open(response.data.whatsapp_link, '_blank');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'فشل إنشاء رابط واتساب');
    }
  };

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

  if (!operation) {
    return <div>لم يتم العثور على العملية</div>;
  }

  const getStatusBadge = (status) => {
    const statusColors = {
      'جديدة': 'bg-blue-100 text-blue-800',
      'قيد التنفيذ': 'bg-yellow-100 text-yellow-800',
      'مكتملة': 'bg-green-100 text-green-800',
      'غير مكتملة': 'bg-red-100 text-red-800'
    };
    return <Badge className={statusColors[status] || ''}>{status}</Badge>;
  };

  return (
    <div className="min-h-screen" style={{ background: '#f8fafc' }}>
      <Navbar user={user} />
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button data-testid="back-btn" variant="ghost" onClick={() => navigate('/operations')}>
            <ArrowRight className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <div className="flex items-center gap-4">
              <h1 className="text-4xl font-bold" style={{ color: '#1e40af' }}>{operation.code}</h1>
              {getStatusBadge(operation.status)}
            </div>
            <p className="text-gray-600 mt-2">{operation.type} - {operation.channel}</p>
          </div>
          <div className="flex gap-2">
            <Button data-testid="whatsapp-btn" onClick={handleWhatsApp} className="btn-gold">
              <MessageCircle className="ml-2 h-5 w-5" />
              واتساب
            </Button>
            <Button data-testid="invoice-btn" onClick={() => navigate(`/invoice/${id}`)} variant="outline">
              <FileText className="ml-2 h-5 w-5" />
              فاتورة
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Client Info */}
            <Card className="card">
              <CardHeader>
                <CardTitle>بيانات العميل</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">الاسم:</span>
                  <span className="font-semibold">{client?.name}</span>
                </div>
                {client?.phone && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">الهاتف:</span>
                    <span className="font-semibold">{client.phone}</span>
                  </div>
                )}
                {client?.email && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">البريد:</span>
                    <span className="font-semibold">{client.email}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Line Items */}
            <Card className="card">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>البنود التفصيلية</CardTitle>
                <Dialog open={showAddItem} onOpenChange={setShowAddItem}>
                  <DialogTrigger asChild>
                    <Button data-testid="add-line-item-btn" size="sm" className="btn-primary">
                      <Plus className="ml-1 h-4 w-4" />
                      إضافة بند
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>إضافة بند جديد</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>اسم البند</Label>
                        <Input
                          data-testid="item-name-input"
                          placeholder="مثل: رسوم الميناء"
                          value={newItem.name}
                          onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                          style={{ direction: 'rtl' }}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>المبلغ (SDG)</Label>
                        <Input
                          data-testid="item-amount-input"
                          type="number"
                          step="0.01"
                          value={newItem.amount}
                          onChange={(e) => setNewItem({ ...newItem, amount: e.target.value })}
                          style={{ direction: 'rtl' }}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>التكلفة (SDG)</Label>
                        <Input
                          data-testid="item-cost-input"
                          type="number"
                          step="0.01"
                          value={newItem.cost}
                          onChange={(e) => setNewItem({ ...newItem, cost: e.target.value })}
                          style={{ direction: 'rtl' }}
                        />
                      </div>
                      <Button data-testid="save-item-btn" onClick={handleAddLineItem} className="w-full btn-primary">
                        حفظ
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                {lineItems.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">لا توجد بنود بعد</p>
                ) : (
                  <div className="space-y-3">
                    {lineItems.map((item) => (
                      <div key={item.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                        <div className="flex-1">
                          <p className="font-semibold">{item.name}</p>
                          <p className="text-sm text-gray-600">
                            مبلغ: {item.amount.toLocaleString()} SDG | تكلفة: {item.cost.toLocaleString()} SDG
                          </p>
                        </div>
                        <Button
                          data-testid={`delete-item-${item.id}-btn`}
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteLineItem(item.id)}
                          className="text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Attachments */}
            <Card className="card">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>المرفقات</CardTitle>
                <div>
                  <input
                    type="file"
                    id="file-upload"
                    className="hidden"
                    onChange={handleFileUpload}
                    accept=".pdf,.jpg,.jpeg,.png"
                  />
                  <Button
                    data-testid="upload-attachment-btn"
                    size="sm"
                    onClick={() => document.getElementById('file-upload').click()}
                    disabled={uploading}
                    className="btn-primary"
                  >
                    <Upload className="ml-1 h-4 w-4" />
                    {uploading ? 'جاري الرفع...' : 'رفع مرفق'}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {!operation.attachments || operation.attachments.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">لا توجد مرفقات</p>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {operation.attachments.map((attachment, index) => (
                      <a
                        key={index}
                        href={`${process.env.REACT_APP_BACKEND_URL}${attachment}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg hover:bg-gray-100"
                      >
                        <Download className="h-4 w-4 text-gray-600" />
                        <span className="text-sm">مرفق {index + 1}</span>
                      </a>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Notes */}
            {operation.notes && (
              <Card className="card">
                <CardHeader>
                  <CardTitle>ملاحظات</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700">{operation.notes}</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Status Update */}
            <Card className="card">
              <CardHeader>
                <CardTitle>تحديث الحالة</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Select value={operation.status} onValueChange={handleUpdateStatus}>
                  <SelectTrigger data-testid="status-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="جديدة">جديدة</SelectItem>
                    <SelectItem value="قيد التنفيذ">قيد التنفيذ</SelectItem>
                    <SelectItem value="مكتملة">مكتملة</SelectItem>
                    <SelectItem value="غير مكتملة">غير مكتملة</SelectItem>
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            {/* Financial Summary */}
            <Card className="card">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>الملخص المالي</CardTitle>
                <Dialog open={showEditAmounts} onOpenChange={setShowEditAmounts}>
                  <DialogTrigger asChild>
                    <Button data-testid="edit-amounts-btn" size="sm" variant="outline">
                      <Edit className="h-4 w-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>تعديل المبالغ</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>الإجمالي (SDG)</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={editAmounts.total_amount}
                          onChange={(e) =>
                            setEditAmounts({ ...editAmounts, total_amount: parseFloat(e.target.value) })
                          }
                          style={{ direction: 'rtl' }}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>التكلفة (SDG)</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={editAmounts.cost}
                          onChange={(e) => setEditAmounts({ ...editAmounts, cost: parseFloat(e.target.value) })}
                          style={{ direction: 'rtl' }}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>مصروفات أخرى (SDG)</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={editAmounts.other_expenses}
                          onChange={(e) =>
                            setEditAmounts({ ...editAmounts, other_expenses: parseFloat(e.target.value) })
                          }
                          style={{ direction: 'rtl' }}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>الدفعة المقدمة (SDG)</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={editAmounts.advance_payment}
                          onChange={(e) =>
                            setEditAmounts({ ...editAmounts, advance_payment: parseFloat(e.target.value) })
                          }
                          style={{ direction: 'rtl' }}
                        />
                      </div>
                      <Button onClick={handleUpdateAmounts} className="w-full btn-primary">
                        حفظ التعديلات
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">الإجمالي:</span>
                  <span className="font-semibold">{operation.total_amount.toLocaleString()} SDG</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">التكلفة:</span>
                  <span className="font-semibold">{operation.cost.toLocaleString()} SDG</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">مصروفات أخرى:</span>
                  <span className="font-semibold">{operation.other_expenses.toLocaleString()} SDG</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">الدفعة المقدمة:</span>
                  <span className="font-semibold">{operation.advance_payment.toLocaleString()} SDG</span>
                </div>
                <hr />
                <div className="flex justify-between pt-2">
                  <span className="font-bold" style={{ color: '#15803d' }}>صافي الربح:</span>
                  <span className="text-xl font-bold" style={{ color: '#15803d' }}>
                    {operation.net_profit.toLocaleString()} SDG
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-bold" style={{ color: '#1e40af' }}>المتبقي:</span>
                  <span className="text-xl font-bold" style={{ color: '#1e40af' }}>
                    {(operation.total_amount - operation.advance_payment).toLocaleString()} SDG
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Metadata */}
            <Card className="card">
              <CardHeader>
                <CardTitle>معلومات إضافية</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">تاريخ الإنشاء:</span>
                  <span>{new Date(operation.created_at).toLocaleDateString('ar-EG')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">آخر تحديث:</span>
                  <span>{new Date(operation.updated_at).toLocaleDateString('ar-EG')}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OperationDetailsEnhanced;
