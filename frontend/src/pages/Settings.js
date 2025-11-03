import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Navbar from '@/components/Navbar';
import { API } from '@/App';
import { Save, Settings as SettingsIcon } from 'lucide-react';

const Settings = ({ user }) => {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await axios.get(`${API}/settings`);
      setSettings(response.data);
    } catch (error) {
      toast.error('فشل تحميل الإعدادات');
    } finally {
      setLoading(false);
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
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold" style={{ color: '#1e40af' }}>الإعدادات</h1>
          <p className="text-gray-600 mt-2">إعدادات التطبيق العامة</p>
        </div>

        <div className="space-y-6">
          {/* Company Info */}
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
                    defaultValue={settings.company_name || ''}
                    placeholder="شركة التخليص الجمركي"
                    style={{ direction: 'rtl' }}
                  />
                  <Button data-testid="save-company-name-btn" type="submit" disabled={saving}>
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
              </form>

              <form onSubmit={(e) => handleSubmit(e, 'currency')} className="space-y-2">
                <Label htmlFor="currency">العملة</Label>
                <div className="flex gap-2">
                  <Input
                    data-testid="currency-input"
                    id="currency"
                    name="currency"
                    defaultValue={settings.currency || 'SDG'}
                    placeholder="SDG"
                    style={{ direction: 'rtl' }}
                  />
                  <Button data-testid="save-currency-btn" type="submit" disabled={saving}>
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
              </form>

              <form onSubmit={(e) => handleSubmit(e, 'logo_url')} className="space-y-2">
                <Label htmlFor="logo_url">رابط اللوغو</Label>
                <div className="flex gap-2">
                  <Input
                    data-testid="logo-url-input"
                    id="logo_url"
                    name="logo_url"
                    defaultValue={settings.logo_url || ''}
                    placeholder="https://example.com/logo.png"
                    style={{ direction: 'rtl' }}
                  />
                  <Button data-testid="save-logo-url-btn" type="submit" disabled={saving}>
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Invoice Settings */}
          <Card className="card">
            <CardHeader>
              <CardTitle>إعدادات الفاتورة</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={(e) => handleSubmit(e, 'invoice_header')} className="space-y-2">
                <Label htmlFor="invoice_header">ترويسة الفاتورة</Label>
                <div className="flex gap-2">
                  <Textarea
                    data-testid="invoice-header-input"
                    id="invoice_header"
                    name="invoice_header"
                    defaultValue={settings.invoice_header || ''}
                    placeholder="شركة التخليص الجمركي\nالخرطوم، السودان"
                    rows={3}
                    style={{ direction: 'rtl' }}
                  />
                  <Button data-testid="save-invoice-header-btn" type="submit" disabled={saving}>
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
              </form>

              <form onSubmit={(e) => handleSubmit(e, 'invoice_footer')} className="space-y-2">
                <Label htmlFor="invoice_footer">تذييل الفاتورة</Label>
                <div className="flex gap-2">
                  <Textarea
                    data-testid="invoice-footer-input"
                    id="invoice_footer"
                    name="invoice_footer"
                    defaultValue={settings.invoice_footer || ''}
                    placeholder="شكراً لتعاملكم معنا"
                    rows={2}
                    style={{ direction: 'rtl' }}
                  />
                  <Button data-testid="save-invoice-footer-btn" type="submit" disabled={saving}>
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* WhatsApp Template */}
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
                    data-testid="whatsapp-template-input"
                    id="whatsapp_template"
                    name="whatsapp_template"
                    defaultValue={
                      settings.whatsapp_template ||
                      'مرحباً {client_name}،\n\nرقم العملية: {operation_code}\nالمبلغ الإجمالي: {total_amount} SDG\nالدفعة المقدمة: {advance_payment} SDG\nالمتبقي: {remaining} SDG\n\nشكراً لتعاملكم معنا.'
                    }
                    rows={8}
                    style={{ direction: 'rtl' }}
                  />
                  <Button data-testid="save-whatsapp-template-btn" type="submit" disabled={saving}>
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Settings;
