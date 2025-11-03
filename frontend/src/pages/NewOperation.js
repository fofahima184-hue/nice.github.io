import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Navbar from '@/components/Navbar';
import { API } from '@/App';
import { ArrowRight, Save } from 'lucide-react';

const NewOperation = ({ user }) => {
  const navigate = useNavigate();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    client_id: '',
    type: 'وارد',
    channel: 'ميناء',
    status: 'جديدة',
    total_amount: 0,
    cost: 0,
    other_expenses: 0,
    advance_payment: 0,
    notes: ''
  });

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    try {
      const response = await axios.get(`${API}/clients`);
      setClients(response.data);
    } catch (error) {
      toast.error('فشل تحميل العملاء');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.client_id) {
      toast.error('يرجى اختيار العميل');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/operations`, {
        ...formData,
        total_amount: parseFloat(formData.total_amount) || 0,
        cost: parseFloat(formData.cost) || 0,
        other_expenses: parseFloat(formData.other_expenses) || 0,
        advance_payment: parseFloat(formData.advance_payment) || 0
      });
      toast.success('تم إنشاء العملية بنجاح');
      navigate(`/operations/${response.data.id}`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'فشل إنشاء العملية');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ background: '#f8fafc' }}>
      <Navbar user={user} />
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button data-testid="back-btn" variant="ghost" onClick={() => navigate('/operations')}>
            <ArrowRight className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-4xl font-bold" style={{ color: '#1e40af' }}>عملية جديدة</h1>
            <p className="text-gray-600 mt-2">إضافة عملية تخليص جمركي</p>
          </div>
        </div>

        <Card className="card">
          <CardHeader>
            <CardTitle>بيانات العملية</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Client Selection */}
              <div className="space-y-2">
                <Label>العميل *</Label>
                <Select value={formData.client_id} onValueChange={(value) => setFormData({ ...formData, client_id: value })}>
                  <SelectTrigger data-testid="client-select">
                    <SelectValue placeholder="اختر العميل" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {clients.length === 0 && (
                  <p className="text-sm text-gray-600">
                    لم يتم إضافة عملاء بعد.{' '}
                    <span
                      className="text-blue-600 cursor-pointer underline"
                      onClick={() => navigate('/clients')}
                    >
                      أضف عميل جديد
                    </span>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Type */}
                <div className="space-y-2">
                  <Label>النوع *</Label>
                  <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
                    <SelectTrigger data-testid="type-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="وارد">وارد</SelectItem>
                      <SelectItem value="صادر">صادر</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Channel */}
                <div className="space-y-2">
                  <Label>القناة *</Label>
                  <Select value={formData.channel} onValueChange={(value) => setFormData({ ...formData, channel: value })}>
                    <SelectTrigger data-testid="channel-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ميناء">ميناء</SelectItem>
                      <SelectItem value="مطار">مطار</SelectItem>
                      <SelectItem value="بري">بري</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Total Amount */}
                <div className="space-y-2">
                  <Label htmlFor="total_amount">المبلغ الإجمالي (SDG)</Label>
                  <Input
                    data-testid="total-amount-input"
                    id="total_amount"
                    type="number"
                    step="0.01"
                    value={formData.total_amount}
                    onChange={(e) => setFormData({ ...formData, total_amount: e.target.value })}
                    style={{ direction: 'rtl' }}
                  />
                </div>

                {/* Cost */}
                <div className="space-y-2">
                  <Label htmlFor="cost">التكلفة (SDG)</Label>
                  <Input
                    data-testid="cost-input"
                    id="cost"
                    type="number"
                    step="0.01"
                    value={formData.cost}
                    onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                    style={{ direction: 'rtl' }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Other Expenses */}
                <div className="space-y-2">
                  <Label htmlFor="other_expenses">مصروفات أخرى (SDG)</Label>
                  <Input
                    data-testid="other-expenses-input"
                    id="other_expenses"
                    type="number"
                    step="0.01"
                    value={formData.other_expenses}
                    onChange={(e) => setFormData({ ...formData, other_expenses: e.target.value })}
                    style={{ direction: 'rtl' }}
                  />
                </div>

                {/* Advance Payment */}
                <div className="space-y-2">
                  <Label htmlFor="advance_payment">الدفعة المقدمة (SDG)</Label>
                  <Input
                    data-testid="advance-payment-input"
                    id="advance_payment"
                    type="number"
                    step="0.01"
                    value={formData.advance_payment}
                    onChange={(e) => setFormData({ ...formData, advance_payment: e.target.value })}
                    style={{ direction: 'rtl' }}
                  />
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <Label htmlFor="notes">ملاحظات</Label>
                <Textarea
                  data-testid="notes-input"
                  id="notes"
                  placeholder="أدخل أي ملاحظات إضافية"
                  rows={4}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  style={{ direction: 'rtl' }}
                />
              </div>

              {/* Net Profit Preview */}
              <div className="p-4 rounded-lg" style={{ background: '#dcfce7' }}>
                <div className="flex justify-between items-center">
                  <span className="font-semibold" style={{ color: '#15803d' }}>صافي الربح المتوقع:</span>
                  <span className="text-2xl font-bold" style={{ color: '#15803d' }}>
                    {(
                      parseFloat(formData.total_amount || 0) -
                      parseFloat(formData.cost || 0) -
                      parseFloat(formData.other_expenses || 0)
                    ).toLocaleString()} SDG
                  </span>
                </div>
              </div>

              {/* Submit Button */}
              <Button data-testid="save-operation-btn" type="submit" className="w-full btn-primary" disabled={loading}>
                <Save className="ml-2 h-5 w-5" />
                {loading ? 'جاري الحفظ...' : 'حفظ العملية'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default NewOperation;
