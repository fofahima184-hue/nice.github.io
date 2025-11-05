import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Navbar from '@/components/Navbar';
import { API } from '@/App';
import { Plus, Users, Phone, Mail, Building2, FileText } from 'lucide-react';

const ClientsEnhanced = ({ user }) => {
  const navigate = useNavigate();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddClient, setShowAddClient] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    trade_name: '',
    phone: '',
    email: '',
    address: '',
    commercial_register: '',
    tax_number: '',
    client_type: 'individual'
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
    } finally {
      setLoading(false);
    }
  };

  const handleAddClient = async (e) => {
    e.preventDefault();
    if (!formData.name) {
      toast.error('يرجى إدخال اسم العميل');
      return;
    }

    try {
      await axios.post(`${API}/clients`, formData);
      toast.success('تم إضافة العميل بنجاح');
      setFormData({
        name: '',
        trade_name: '',
        phone: '',
        email: '',
        address: '',
        commercial_register: '',
        tax_number: '',
        client_type: 'individual'
      });
      setShowAddClient(false);
      fetchClients(); // Refresh list
    } catch (error) {
      toast.error('فشل إضافة العميل');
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

  return (
    <div className="min-h-screen" style={{ background: '#f8fafc' }}>
      <Navbar user={user} />
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-bold" style={{ color: '#1e40af' }}>العملاء</h1>
            <p className="text-gray-600 mt-2">إدارة بيانات العملاء</p>
          </div>
          <Dialog open={showAddClient} onOpenChange={setShowAddClient}>
            <DialogTrigger asChild>
              <Button data-testid="add-client-btn" className="btn-gold">
                <Plus className="ml-2 h-5 w-5" />
                إضافة عميل
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>إضافة عميل جديد</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAddClient} className="space-y-4">
                {/* Client Type */}
                <div className="space-y-2">
                  <Label htmlFor="client_type">نوع العميل *</Label>
                  <Select
                    value={formData.client_type}
                    onValueChange={(value) => setFormData({ ...formData, client_type: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="individual">فرد</SelectItem>
                      <SelectItem value="company">شركة</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Name */}
                  <div className="space-y-2">
                    <Label htmlFor="name">الاسم *</Label>
                    <Input
                      data-testid="client-name-input"
                      id="name"
                      placeholder="ادخل اسم العميل"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                      style={{ direction: 'rtl' }}
                    />
                  </div>

                  {/* Trade Name */}
                  <div className="space-y-2">
                    <Label htmlFor="trade_name">الاسم التجاري</Label>
                    <Input
                      id="trade_name"
                      placeholder="الاسم التجاري للشركة"
                      value={formData.trade_name}
                      onChange={(e) => setFormData({ ...formData, trade_name: e.target.value })}
                      style={{ direction: 'rtl' }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Phone */}
                  <div className="space-y-2">
                    <Label htmlFor="phone">رقم الهاتف</Label>
                    <Input
                      data-testid="client-phone-input"
                      id="phone"
                      type="tel"
                      placeholder="0912345678 أو +249912345678"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      style={{ direction: 'rtl' }}
                    />
                    <p className="text-xs text-gray-500">سيتم تنسيقه تلقائياً إلى +249</p>
                  </div>

                  {/* Email */}
                  <div className="space-y-2">
                    <Label htmlFor="email">البريد الإلكتروني</Label>
                    <Input
                      data-testid="client-email-input"
                      id="email"
                      type="email"
                      placeholder="client@example.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      style={{ direction: 'rtl' }}
                    />
                  </div>
                </div>

                {/* Address */}
                <div className="space-y-2">
                  <Label htmlFor="address">العنوان</Label>
                  <Input
                    data-testid="client-address-input"
                    id="address"
                    placeholder="ادخل عنوان العميل"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    style={{ direction: 'rtl' }}
                  />
                </div>

                {formData.client_type === 'company' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Commercial Register */}
                    <div className="space-y-2">
                      <Label htmlFor="commercial_register">السجل التجاري</Label>
                      <Input
                        id="commercial_register"
                        placeholder="رقم السجل التجاري"
                        value={formData.commercial_register}
                        onChange={(e) =>
                          setFormData({ ...formData, commercial_register: e.target.value })
                        }
                        style={{ direction: 'rtl' }}
                      />
                    </div>

                    {/* Tax Number */}
                    <div className="space-y-2">
                      <Label htmlFor="tax_number">الرقم الضريبي</Label>
                      <Input
                        id="tax_number"
                        placeholder="الرقم الضريبي"
                        value={formData.tax_number}
                        onChange={(e) => setFormData({ ...formData, tax_number: e.target.value })}
                        style={{ direction: 'rtl' }}
                      />
                    </div>
                  </div>
                )}

                <Button data-testid="save-client-btn" type="submit" className="w-full btn-primary">
                  حفظ
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Clients Grid */}
        {clients.length === 0 ? (
          <Card className="card p-12 text-center">
            <Users className="h-16 w-16 mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold text-gray-600 mb-2">لا توجد عملاء</h3>
            <p className="text-gray-500">ابدأ بإضافة عميل جديد</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {clients.map((client) => (
              <Card key={client.id} className="card" data-testid={`client-card-${client.id}`}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="text-xl" style={{ color: '#1e40af' }}>
                        {client.name}
                      </CardTitle>
                      {client.trade_name && (
                        <p className="text-sm text-gray-600 mt-1">{client.trade_name}</p>
                      )}
                    </div>
                    <span
                      className="px-2 py-1 text-xs rounded-full"
                      style={{
                        background: client.client_type === 'company' ? '#dbeafe' : '#dcfce7',
                        color: client.client_type === 'company' ? '#1e40af' : '#15803d'
                      }}
                    >
                      {client.client_type === 'company' ? 'شركة' : 'فرد'}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {client.phone && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-gray-500" />
                      <span>{client.phone}</span>
                    </div>
                  )}
                  {client.email && (
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="h-4 w-4 text-gray-500" />
                      <span>{client.email}</span>
                    </div>
                  )}
                  {client.address && (
                    <div className="flex items-start gap-2 text-sm">
                      <Building2 className="h-4 w-4 text-gray-500 mt-1" />
                      <span>{client.address}</span>
                    </div>
                  )}
                  {client.commercial_register && (
                    <div className="flex items-center gap-2 text-sm">
                      <FileText className="h-4 w-4 text-gray-500" />
                      <span>س.ت: {client.commercial_register}</span>
                    </div>
                  )}
                  {client.tax_number && (
                    <div className="flex items-center gap-2 text-sm">
                      <FileText className="h-4 w-4 text-gray-500" />
                      <span>ض.ر: {client.tax_number}</span>
                    </div>
                  )}
                  <p className="text-xs text-gray-500 mt-4">
                    تاريخ الإضافة: {new Date(client.created_at).toLocaleDateString('ar-EG')}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ClientsEnhanced;
