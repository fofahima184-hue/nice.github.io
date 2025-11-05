import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Home, FileText, Users, Settings, LogOut, UserCircle } from 'lucide-react';
import { toast } from 'sonner';

const Navbar = ({ user }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    toast.success('تم تسجيل الخروج بنجاح');
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  const NavButton = ({ path, icon: Icon, label, testId }) => (
    <Button
      data-testid={testId}
      variant={isActive(path) ? 'default' : 'ghost'}
      onClick={() => navigate(path)}
      className="flex items-center gap-2"
      style={isActive(path) ? { background: '#1e40af', color: 'white' } : {}}
    >
      <Icon className="h-4 w-4" />
      <span className="hidden sm:inline">{label}</span>
    </Button>
  );

  return (
    <nav className="bg-white shadow-md sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4 max-w-7xl">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #1e40af 0%, #f59e0b 100%)' }}>
              <FileText className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold" style={{ color: '#1e40af' }}>دفتر المخلّص</h1>
              <p className="text-xs text-gray-600">
                {user.name} ({user.role === 'admin' ? 'مدير' : 'مستخدم'})
              </p>
            </div>
          </div>

          {/* Navigation */}
          <div className="flex items-center gap-2">
            <NavButton testId="nav-home-btn" path="/" icon={Home} label="الرئيسية" />
            <NavButton testId="nav-operations-btn" path="/operations" icon={FileText} label="العمليات" />
            <NavButton testId="nav-clients-btn" path="/clients" icon={Users} label="العملاء" />
            {user.role === 'admin' && (
              <NavButton testId="nav-users-btn" path="/users" icon={UserCircle} label="المستخدمون" />
            )}
            <NavButton testId="nav-settings-btn" path="/settings" icon={Settings} label="الإعدادات" />
            <Button data-testid="nav-logout-btn" variant="ghost" onClick={handleLogout} className="flex items-center gap-2 text-red-600">
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">خروج</span>
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
