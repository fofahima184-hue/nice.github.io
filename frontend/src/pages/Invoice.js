import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Navbar from '@/components/Navbar';
import { API } from '@/App';
import { ArrowRight, Printer, Download } from 'lucide-react';

const Invoice = ({ user }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [invoiceData, setInvoiceData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInvoiceData();
  }, [id]);

  const fetchInvoiceData = async () => {
    try {
      const response = await axios.get(`${API}/operations/${id}/invoice`);
      setInvoiceData(response.data);
    } catch (error) {
      toast.error('فشل تحميل بيانات الفاتورة');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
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

  if (!invoiceData) {
    return <div>لم يتم العثور على بيانات الفاتورة</div>;
  }

  const { operation, client, line_items, settings } = invoiceData;

  return (
    <div className="min-h-screen" style={{ background: '#f8fafc' }}>
      <div className="no-print">
        <Navbar user={user} />
      </div>
      
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Action Buttons - Hidden on print */}
        <div className="no-print flex items-center gap-4 mb-8">
          <Button data-testid="back-btn" variant="ghost" onClick={() => navigate(`/operations/${id}`)}>
            <ArrowRight className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold" style={{ color: '#1e40af' }}>فاتورة - {operation.code}</h1>
          </div>
          <Button data-testid="print-btn" onClick={handlePrint} className="btn-primary">
            <Printer className="ml-2 h-5 w-5" />
            طباعة
          </Button>
        </div>

        {/* Invoice Content */}
        <Card className="print-content p-8" data-testid="invoice-content">
          {/* Header with Logo */}
          <div className="text-center mb-8 pb-6 border-b-2" style={{ borderColor: '#1e40af' }}>
            {settings.logo_url && (
              <img
                src={settings.logo_url}
                alt="Logo"
                className="h-16 mx-auto mb-4"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
            )}
            <h1 className="text-3xl font-bold mb-2" style={{ color: '#1e40af' }}>
              {settings.company_name || 'دفتر المخلّص'}
            </h1>
            {settings.invoice_header && (
              <p className="text-sm text-gray-600 whitespace-pre-line">{settings.invoice_header}</p>
            )}
          </div>

          {/* Invoice Info */}
          <div className="grid grid-cols-2 gap-8 mb-8">
            <div>
              <h2 className="text-lg font-bold mb-3" style={{ color: '#1e40af' }}>بيانات العميل</h2>
              <div className="space-y-1">
                <p className="font-semibold">{client.name}</p>
                {client.phone && <p className="text-sm">الهاتف: {client.phone}</p>}
                {client.email && <p className="text-sm">البريد: {client.email}</p>}
                {client.address && <p className="text-sm">العنوان: {client.address}</p>}
              </div>
            </div>
            <div className="text-left">
              <h2 className="text-lg font-bold mb-3" style={{ color: '#1e40af' }}>بيانات الفاتورة</h2>
              <div className="space-y-1">
                <p><span className="font-semibold">رقم العملية:</span> {operation.code}</p>
                <p><span className="font-semibold">التاريخ:</span> {new Date(operation.created_at).toLocaleDateString('ar-EG')}</p>
                <p><span className="font-semibold">النوع:</span> {operation.type}</p>
                <p><span className="font-semibold">القناة:</span> {operation.channel}</p>
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          {line_items.length > 0 && (
            <div className="mb-8">
              <h2 className="text-lg font-bold mb-4" style={{ color: '#1e40af' }}>البنود التفصيلية</h2>
              <table className="w-full border-collapse">
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '2px solid #1e40af' }}>
                    <th className="p-3 text-right font-semibold">البند</th>
                    <th className="p-3 text-right font-semibold">المبلغ</th>
                  </tr>
                </thead>
                <tbody>
                  {line_items.map((item, index) => (
                    <tr key={index} style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <td className="p-3">{item.name}</td>
                      <td className="p-3">{item.amount.toLocaleString()} {settings.currency || 'SDG'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Financial Summary */}
          <div className="space-y-3 mb-8">
            <div className="flex justify-between items-center p-3" style={{ background: '#f8fafc' }}>
              <span className="font-semibold">المبلغ الإجمالي:</span>
              <span className="text-xl font-bold" style={{ color: '#1e40af' }}>
                {operation.total_amount.toLocaleString()} {settings.currency || 'SDG'}
              </span>
            </div>
            <div className="flex justify-between items-center p-3" style={{ background: '#f8fafc' }}>
              <span className="font-semibold">الدفعة المقدمة:</span>
              <span className="text-xl font-bold" style={{ color: '#15803d' }}>
                {operation.advance_payment.toLocaleString()} {settings.currency || 'SDG'}
              </span>
            </div>
            <div
              className="flex justify-between items-center p-4"
              style={{ background: 'linear-gradient(135deg, #1e40af 0%, #f59e0b 100%)', color: 'white' }}
            >
              <span className="text-xl font-bold">المتبقي:</span>
              <span className="text-2xl font-bold">
                {operation.remaining.toLocaleString()} {settings.currency || 'SDG'}
              </span>
            </div>
          </div>

          {/* Footer */}
          {settings.invoice_footer && (
            <div className="text-center pt-6 border-t" style={{ borderColor: '#e2e8f0' }}>
              <p className="text-gray-600 whitespace-pre-line">{settings.invoice_footer}</p>
            </div>
          )}

          {/* Signature Section */}
          <div className="grid grid-cols-2 gap-12 mt-12 pt-6">
            <div className="text-center">
              <div className="border-t-2 border-gray-400 pt-2 mt-12">
                <p className="font-semibold">توقيع المخلّص</p>
              </div>
            </div>
            <div className="text-center">
              <div className="border-t-2 border-gray-400 pt-2 mt-12">
                <p className="font-semibold">توقيع العميل</p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Invoice;
