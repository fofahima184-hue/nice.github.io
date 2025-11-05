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
import { Save, Upload } from 'lucide-react';

const SettingsFinal = ({ user }) => {
  const [settings, setSettings] = useState({});
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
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

  const handleSaveSetting = async (key, value) => {
    setSaving(true);
    try {
      await axios.put(`${API}/settings/${key}`, { key, value });
      toast.success('تم حفظ الإعدادات بنجاح');
      setSettings({ ...settings, [key]: value });
    } catch (error) {
      toast.error('فشل حفظ الإعدادات');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('حجم الملف يجب أن يكون أقل من 5MB');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    try {
      const response = await axios.post(`${API}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      await handleSaveSetting('logo_url', response.data.url);
      toast.success('تم رفع الشعار بنجاح');
    } catch (error) {
      toast.error('فشل رفع الشعار');
    } finally {
      setUploading(false);
    }
  };

  const handleColorChange = async () => {
    const colorsJson = JSON.stringify(colors);
    await handleSaveSetting('theme_colors', colorsJson);
  };

  const handleUpdateUser = async (userId, updates) => {
    try {
      await axios.put(`${API}/users/${userId}`, updates);
      toast.success('تم تحديث بيانات المستخدم');
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'فشل تحديث المستخدم');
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
        <div className="mb-8">
          <h1 className="text-4xl font-bold" style={{ color: '#1e40af' }}>الإعدادات</h1>
          <p className="text-gray-600 mt-2">إدارة إعدادات التطبيق والحساب</p>
        </div>

        <Tabs defaultValue="personal" className="space-y-6">
          <TabsList>
            <TabsTrigger value="personal">الإعدادات الشخصية</TabsTrigger>
            {user.role === 'admin' && (
              <>
                <TabsTrigger value="system">إعدادات النظام</TabsTrigger>
                <TabsTrigger value="users">إدارة المستخدمين</TabsTrigger>
              </>
            )}
          </TabsList>

          {/* Personal Settings */}
          <TabsContent value="personal">
            <div className="space-y-6">
              <Card className="card">
                <CardHeader>
                  <CardTitle>بيانات الشركة</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>اسم الشركة</Label>
                    <div className="flex gap-2">
                      <Input
                        defaultValue={settings.company_name || ''}
                        placeholder="شركة التخليص الجمركي"
                        style={{ direction: 'rtl' }}
                        onBlur={(e) => handleSaveSetting('company_name', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>شعار الشركة</Label>
                    <div className="flex gap-2 items-center">
                      {settings.logo_url && (
                        <img src={`${process.env.REACT_APP_BACKEND_URL}${settings.logo_url}`} alt="Logo" className="h-16 w-16 object-contain" />
                      )}
                      <input
                        type="file"
                        id="logo-upload"
                        className="hidden"
                        accept="image/*"
                        onChange={handleLogoUpload}
                      />
                      <Button
                        onClick={() => document.getElementById('logo-upload').click()}
                        disabled={uploading}
                        variant="outline"
                      >
                        <Upload className="ml-2 h-4 w-4" />
                        {uploading ? 'جاري الرفع...' : 'رفع شعار'}
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>رقم هاتف الشركة</Label>
                    <Input
                      defaultValue={settings.company_phone || ''}
                      placeholder="+249123456789"
                      style={{ direction: 'rtl' }}
                      onBlur={(e) => handleSaveSetting('company_phone', e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>عنوان الشركة</Label>
                    <Input
                      defaultValue={settings.company_address || ''}
                      placeholder="الخرطوم، السودان"
                      style={{ direction: 'rtl' }}
                      onBlur={(e) => handleSaveSetting('company_address', e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>العملة الافتراضية</Label>
                    <Input
                      defaultValue={settings.currency || 'SDG'}
                      placeholder="SDG"
                      style={{ direction: 'rtl' }}
                      onBlur={(e) => handleSaveSetting('currency', e.target.value)}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card className="card">
                <CardHeader>
                  <CardTitle>إعدادات الفاتورة</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>ترويسة الفاتورة</Label>
                    <Textarea
                      defaultValue={settings.invoice_header || ''}
                      placeholder="شركة التخليص الجمركي\nالخرطوم، السودان"
                      rows={3}
                      style={{ direction: 'rtl' }}
                      onBlur={(e) => handleSaveSetting('invoice_header', e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>تذييل الفاتورة</Label>
                    <Textarea
                      defaultValue={settings.invoice_footer || ''}
                      placeholder="شكراً لتعاملكم معنا"
                      rows={2}
                      style={{ direction: 'rtl' }}
                      onBlur={(e) => handleSaveSetting('invoice_footer', e.target.value)}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* System Settings (Admin Only) */}
          {user.role === 'admin' && (
            <TabsContent value="system">
              <div className="space-y-6">
                <Card className="card">
                  <CardHeader>
                    <CardTitle>قالب الواتساب</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>نص الرسالة</Label>
                      <p className="text-sm text-gray-600">
                        المتغيرات: {'{client_name}'}, {'{operation_code}'}, {'{total_amount}'}, {'{advance_payment}'}, {'{remaining}'}
                      </p>
                      <Textarea
                        defaultValue={
                          settings.whatsapp_template ||
                          'مرحباً {client_name}،\n\nرقم العملية: {operation_code}\nالمبلغ الإجمالي: {total_amount} SDG\nالدفعة المقدمة: {advance_payment} SDG\nالمتبقي: {remaining} SDG\n\nشكراً لتعاملكم معنا.'
                        }
                        rows={8}
                        style={{ direction: 'rtl' }}
                        onBlur={(e) => handleSaveSetting('whatsapp_template', e.target.value)}
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card className="card">
                  <CardHeader>
                    <CardTitle>ألوان الواجهة</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label>اللون الأساسي</Label>
                        <Input
                          type="color"
                          value={colors.primary}
                          onChange={(e) => setColors({ ...colors, primary: e.target.value })}
                          className="h-12"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>اللون الثانوي</Label>
                        <Input
                          type="color"
                          value={colors.secondary}
                          onChange={(e) => setColors({ ...colors, secondary: e.target.value })}
                          className="h-12"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>لون التمييز</Label>
                        <Input
                          type="color"
                          value={colors.accent}
                          onChange={(e) => setColors({ ...colors, accent: e.target.value })}
                          className="h-12"
                        />
                      </div>
                    </div>
                    <Button onClick={handleColorChange} className="btn-primary" disabled={saving}>
                      <Save className="ml-2 h-4 w-4" />
                      حفظ الألوان
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          )}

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
                            {u.is_super_admin && (
                              <span className="text-xs px-2 py-1 bg-red-100 text-red-800 rounded mt-1 inline-block">
                                مدير رئيسي
                              </span>
                            )}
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
                        {!u.is_super_admin && (
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <Label>النقاط</Label>
                              <Input
                                type="number"
                                defaultValue={u.points}
                                onBlur={(e) =>
                                  handleUpdateUser(u.id, { points: parseInt(e.target.value) || 0 })
                                }
                                style={{ direction: 'rtl' }}
                              />
                            </div>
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
                        )}
                      </div>
                    ))}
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

export default SettingsFinal;
