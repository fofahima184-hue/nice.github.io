import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Navbar from '@/components/Navbar';
import { API } from '@/App';
import { Save, Settings as SettingsIcon, Users, Palette } from 'lucide-react';

const SettingsEnhanced = ({ user }) => {
  const [settings, setSettings] = useState({});
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [colors, setColors] = useState({
    primary: '#1e40af',
    secondary: '#f59e0b',
    accent: '#3b82f6'
  });

  useEffect(() => {
    fetchSettings();
    if (user.role === 'admin') {
      fetchUsers();
    }
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await axios.get(`${API}/settings`);
      setSettings(response.data);
      
      // Load theme colors if exist
      if (response.data.theme_colors) {
        try {
          setColors(JSON.parse(response.data.theme_colors));
        } catch (e) {
          console.error('Failed to parse theme colors');
        }
      }
    } catch (error) {
      toast.error('فشل تحميل الإعدادات');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API}/users`);
      setUsers(response.data);
    } catch (error) {
      console.error('Failed to load users');
    }
  };

  const handleUpdate = async (key, value) => {
    setSaving(true);
    try {
      await axios.put(`${API}/settings/${key}`, { key, value });
      toast.success('تم حفظ الإعدادات');
      setSettings({ ...settings, [key]: value });
    } catch (error) {
      toast.error('فشل حفظ الإعدادات');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e, key) => {
    e.preventDefault();
    const value = e.target.elements[key].value;
    handleUpdate(key, value);
  };

  const handleColorChange = async () => {
    const colorsJson = JSON.stringify(colors);
    await handleUpdate('theme_colors', colorsJson);
  };

  const handleUpdateUser = async (userId, updates) => {
    try {
      await axios.put(`${API}/users/${userId}`, updates);
      toast.success('تم تحديث بيانات المستخدم');
      fetchUsers();
    } catch (error) {
      toast.error('فشل تحديث المستخدم');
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
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold" style={{ color: '#1e40af' }}>الإعدادات</h1>
          <p className="text-gray-600 mt-2">إدارة إعدادات التطبيق والحساب</p>
        </div>

        <Tabs defaultValue="personal" className="space-y-6">
          <TabsList>
            <TabsTrigger value="personal">الإعدادات الشخصية</TabsTrigger>
            <TabsTrigger value="invoice">الفواتير</TabsTrigger>
            <TabsTrigger value="whatsapp">الواتساب</TabsTrigger>
            {user.role === 'admin' && (
              <>
                <TabsTrigger value="users">المستخدمون</TabsTrigger>
                <TabsTrigger value="theme">الألوان</TabsTrigger>
              </>
            )}
          </TabsList>

          {/* Personal Settings */}
          <TabsContent value="personal">
            <Card className="card">
              <CardHeader>
                <CardTitle>بيانات الشركة</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={(e) => handleSubmit(e, 'company_name')} className="space-y-2">
                  <Label htmlFor="company_name">اسم الشركة</Label>
                  <div className="flex gap-2">
                    <Input
                      data-testid="company-name-input"
                      id="company_name"
                      name="company_name"
                      defaultValue={settings.company_name || user.company_name || ''}
                      placeholder="شركة التخليص الجمركي"
                      style={{ direction: 'rtl' }}
                    />
                    <Button type="submit" disabled={saving}>
                      <Save className="h-4 w-4" />
                    </Button>
                  </div>
                </form>

                <form onSubmit={(e) => handleSubmit(e, 'company_phone')} className="space-y-2">
                  <Label htmlFor="company_phone">رقم هاتف الشركة</Label>
                  <div className="flex gap-2">
                    <Input
                      id="company_phone"
                      name="company_phone"
                      defaultValue={settings.company_phone || ''}
                      placeholder="+249123456789"
                      style={{ direction: 'rtl' }}
                    />
                    <Button type="submit" disabled={saving}>
                      <Save className="h-4 w-4" />
                    </Button>
                  </div>
                </form>

                <form onSubmit={(e) => handleSubmit(e, 'company_address')} className="space-y-2">
                  <Label htmlFor="company_address">عنوان الشركة</Label>
                  <div className="flex gap-2">
                    <Input
                      id="company_address"
                      name="company_address"
                      defaultValue={settings.company_address || ''}
                      placeholder="الخرطوم، السودان"
                      style={{ direction: 'rtl' }}
                    />
                    <Button type="submit" disabled={saving}>
                      <Save className="h-4 w-4" />
                    </Button>
                  </div>
                </form>

                <form onSubmit={(e) => handleSubmit(e, 'currency')} className="space-y-2">
                  <Label htmlFor="currency">العملة</Label>
                  <div className="flex gap-2">
                    <Input
                      id="currency"
                      name="currency"
                      defaultValue={settings.currency || 'SDG'}
                      placeholder="SDG"
                      style={{ direction: 'rtl' }}
                    />
                    <Button type="submit" disabled={saving}>
                      <Save className="h-4 w-4" />
                    </Button>
                  </div>
                </form>

                <form onSubmit={(e) => handleSubmit(e, 'logo_url')} className="space-y-2">
                  <Label htmlFor="logo_url">رابط اللوغو</Label>
                  <div className="flex gap-2">
                    <Input
                      id="logo_url"
                      name="logo_url"
                      defaultValue={settings.logo_url || ''}
                      placeholder="https://example.com/logo.png"
                      style={{ direction: 'rtl' }}
                    />
                    <Button type="submit" disabled={saving}>
                      <Save className="h-4 w-4" />
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Invoice Settings */}
          <TabsContent value="invoice">
            <Card className="card">
              <CardHeader>
                <CardTitle>إعدادات الفاتورة</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={(e) => handleSubmit(e, 'invoice_header')} className="space-y-2">
                  <Label htmlFor="invoice_header">ترويسة الفاتورة</Label>
                  <div className="flex gap-2">
                    <Textarea
                      id="invoice_header"
                      name="invoice_header"
                      defaultValue={settings.invoice_header || ''}
                      placeholder="شركة التخليص الجمركي\nالخرطوم، السودان"
                      rows={3}
                      style={{ direction: 'rtl' }}
                    />
                    <Button type="submit" disabled={saving}>
                      <Save className="h-4 w-4" />
                    </Button>
                  </div>
                </form>

                <form onSubmit={(e) => handleSubmit(e, 'invoice_footer')} className="space-y-2">
                  <Label htmlFor="invoice_footer">تذييل الفاتورة</Label>
                  <div className="flex gap-2">
                    <Textarea
                      id="invoice_footer"
                      name="invoice_footer"
                      defaultValue={settings.invoice_footer || ''}
                      placeholder="شكراً لتعاملكم معنا"
                      rows={2}
                      style={{ direction: 'rtl' }}
                    />
                    <Button type="submit" disabled={saving}>
                      <Save className="h-4 w-4" />
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* WhatsApp Template */}
          <TabsContent value="whatsapp">
            <Card className="card">
              <CardHeader>
                <CardTitle>قالب رسالة الواتساب</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={(e) => handleSubmit(e, 'whatsapp_template')} className="space-y-2">
                  <Label htmlFor="whatsapp_template">نص الرسالة</Label>
                  <p className="text-sm text-gray-600">
                    المتغيرات المتاحة: {'{client_name}'}, {'{operation_code}'}, {'{total_amount}'}, {'{advance_payment}'}, {'{remaining}'}
                  </p>
                  <div className="flex gap-2">
                    <Textarea
                      id="whatsapp_template"
                      name="whatsapp_template"
                      defaultValue={
                        settings.whatsapp_template ||
                        'مرحباً {client_name}،\n\nرقم العملية: {operation_code}\nالمبلغ الإجمالي: {total_amount} SDG\nالدفعة المقدمة: {advance_payment} SDG\nالمتبقي: {remaining} SDG\n\nشكراً لتعاملكم معنا.'
                      }
                      rows={8}
                      style={{ direction: 'rtl' }}
                    />
                    <Button type="submit" disabled={saving}>
                      <Save className="h-4 w-4" />
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Users Management (Admin Only) */}
          {user.role === 'admin' && (
            <TabsContent value="users">
              <Card className="card">
                <CardHeader>
                  <CardTitle>إدارة المستخدمين</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {users.map((u) => (
                      <div key={u.id} className="p-4 border rounded-lg space-y-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-semibold">{u.name}</p>
                            <p className="text-sm text-gray-600">{u.email}</p>
                          </div>
                          <span
                            className="px-3 py-1 rounded-full text-sm"
                            style={{
                              background: u.role === 'admin' ? '#fef3c7' : '#dbeafe',
                              color: u.role === 'admin' ? '#d97706' : '#1e40af'
                            }}
                          >
                            {u.role === 'admin' ? 'مدير' : 'مستخدم'}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <Label>الاشتراك</Label>
                            <Select
                              value={u.subscription_type}
                              onValueChange={(value) =>
                                handleUpdateUser(u.id, { subscription_type: value })
                              }
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="free">مجاني</SelectItem>
                                <SelectItem value="basic">أساسي</SelectItem>
                                <SelectItem value="premium">مميز</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label>النقاط</Label>
                            <Input
                              type="number"
                              value={u.points}
                              onChange={(e) =>
                                handleUpdateUser(u.id, { points: parseInt(e.target.value) || 0 })
                              }
                              style={{ direction: 'rtl' }}
                            />
                          </div>
                          <div>
                            <Label>الدور</Label>
                            <Select
                              value={u.role}
                              onValueChange={(value) => handleUpdateUser(u.id, { role: value })}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="user">مستخدم</SelectItem>
                                <SelectItem value="admin">مدير</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Theme Colors (Admin Only) */}
          {user.role === 'admin' && (
            <TabsContent value="theme">
              <Card className="card">
                <CardHeader>
                  <CardTitle>ألوان الواجهة</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>اللون الأساسي</Label>
                      <div className="flex gap-2 items-center">
                        <Input
                          type="color"
                          value={colors.primary}
                          onChange={(e) => setColors({ ...colors, primary: e.target.value })}
                          className="h-12 w-full"
                        />
                        <Input
                          value={colors.primary}
                          onChange={(e) => setColors({ ...colors, primary: e.target.value })}
                          style={{ direction: 'ltr' }}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>اللون الثانوي</Label>
                      <div className="flex gap-2 items-center">
                        <Input
                          type="color"
                          value={colors.secondary}
                          onChange={(e) => setColors({ ...colors, secondary: e.target.value })}
                          className="h-12 w-full"
                        />
                        <Input
                          value={colors.secondary}
                          onChange={(e) => setColors({ ...colors, secondary: e.target.value })}
                          style={{ direction: 'ltr' }}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>لون التمييز</Label>
                      <div className="flex gap-2 items-center">
                        <Input
                          type="color"
                          value={colors.accent}
                          onChange={(e) => setColors({ ...colors, accent: e.target.value })}
                          className="h-12 w-full"
                        />
                        <Input
                          value={colors.accent}
                          onChange={(e) => setColors({ ...colors, accent: e.target.value })}
                          style={{ direction: 'ltr' }}
                        />
                      </div>
                    </div>
                  </div>
                  <Button onClick={handleColorChange} className="btn-primary" disabled={saving}>
                    <Save className="ml-2 h-4 w-4" />
                    حفظ الألوان
                  </Button>
                  <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-600 mb-2">معاينة الألوان:</p>
                    <div className="flex gap-3">
                      <div
                        className="h-16 w-16 rounded-lg"
                        style={{ background: colors.primary }}
                      />
                      <div
                        className="h-16 w-16 rounded-lg"
                        style={{ background: colors.secondary }}
                      />
                      <div
                        className="h-16 w-16 rounded-lg"
                        style={{ background: colors.accent }}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
};

export default SettingsEnhanced;
