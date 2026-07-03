import React from 'react';
import logo from '../../../lis_logo.png';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  FileText, 
  Settings, 
  LogOut, 
  Bell, 
  Search, 
  UserCheck, 
  BookOpen, 
  BookText,
  UserSquare2,
  FileDown,
  Moon, 
  Sun 
} from 'lucide-react';

export default function Layout() {
  const navigate = useNavigate();
  const userName = localStorage.getItem('user_name') || '교직원';
  const userRole = localStorage.getItem('user_role') || 'STAFF';

  const [searchTerm, setSearchTerm] = React.useState('');
  const [isDarkMode, setIsDarkMode] = React.useState(false);
  const [showNotifications, setShowNotifications] = React.useState(false);

  React.useEffect(() => {
    if (document.documentElement.classList.contains('dark')) {
      setIsDarkMode(true);
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user_role');
    localStorage.removeItem('user_name');
    localStorage.removeItem('login_id');
    navigate('/login');
  };

  // 역할별 한글 명칭 및 뱃지 스타일 정의
  const roleMeta = {
    ADMIN: { name: '시스템 관리자', style: 'bg-red-50 text-red-700 border-red-200' },
    ADMISSION: { name: '입학 상담원', style: 'bg-blue-50 text-blue-700 border-blue-200' },
    HOMEROOM: { name: '담임 교사', style: 'bg-green-50 text-green-700 border-green-200' },
    SUBJECT: { name: '교과 교사', style: 'bg-orange-50 text-orange-700 border-orange-200' },
    STAFF: { name: '교무 행정', style: 'bg-slate-100 text-slate-700 border-slate-200' }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/students?q=${encodeURIComponent(searchTerm)}`);
    } else {
      navigate(`/students`);
    }
  };

  const toggleDarkMode = () => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
    }
    setIsDarkMode(!isDarkMode);
  };

  const currentRole = roleMeta[userRole] || roleMeta.STAFF;

  const menuItems = [
    { path: '/', label: '운영 대시보드', icon: LayoutDashboard, roles: ['ADMIN'] },
    { path: '/students', label: '학생 검색 및 조회', icon: Users, roles: ['ADMIN', 'ADMISSION', 'HOMEROOM', 'SUBJECT', 'STAFF'] },
    { path: '/student-admin', label: '학생 데이터 관리', icon: FileDown, roles: ['ADMIN', 'STAFF'] },
    { path: '/subject-consultation', label: '교과 상담', icon: BookText, roles: ['ADMIN', 'STAFF', 'SUBJECT'] },
    { path: '/homeroom-consultation', label: '반담임 상담', icon: UserSquare2, roles: ['ADMIN', 'STAFF', 'HOMEROOM'] },
    { path: '/consultation/new', label: '상담 일지 작성', icon: BookOpen, roles: ['ADMIN', 'ADMISSION', 'HOMEROOM', 'SUBJECT', 'STAFF'] },
    { path: '/reports', label: '생기부 요약 보고서', icon: FileText, roles: ['ADMIN', 'HOMEROOM', 'SUBJECT'] },
    { path: '/admin', label: '교사 권한 관리', icon: Settings, roles: ['ADMIN'] }
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* 1. Left Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col h-full shrink-0">
        <div className="p-6 border-b border-gray-100 flex items-center space-x-3">
          <img src={logo} alt="LIS Logo" className="w-9 h-9 rounded-xl shadow-md" />
          <div>
            <h1 className="font-extrabold text-gray-900 leading-none tracking-tight">LIS Counseling</h1>
            <span className="text-[10px] text-gray-400 font-medium">SCHOOL INTEGRATED SYSTEM</span>
          </div>
        </div>

        {/* 네비게이션 메뉴 */}
        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            // 역할별 접근 제어 필터 (메뉴 숨김)
            if (!item.roles.includes(userRole)) return null;
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => 
                  `flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    isActive 
                      ? 'bg-blue-50 text-blue-600 shadow-sm' 
                      : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                  }`
                }
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* 교사 요약 및 로그아웃 영역 */}
        <div className="p-4 border-t border-gray-100 bg-gray-50/50">
          <div className="flex items-center space-x-3 p-2 bg-white border border-gray-100 rounded-xl shadow-sm mb-3">
            <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center text-gray-600 font-bold">
              {userName.substring(0, 2)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-gray-900 truncate leading-none">{userName}</p>
              <span className={`inline-block mt-1.5 px-2 py-0.5 text-[10px] font-bold rounded-md border ${currentRole.style}`}>
                {currentRole.name}
              </span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 border border-gray-200 hover:border-red-200 text-gray-500 hover:text-red-600 hover:bg-red-50/50 rounded-xl text-sm font-semibold transition-all duration-200 active:scale-[0.98]"
          >
            <LogOut className="w-4 h-4" />
            <span>로그아웃</span>
          </button>
        </div>
      </aside>

      {/* 2. Main Container */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between px-8 shrink-0 shadow-sm shadow-gray-100/40 dark:shadow-none">
          <form onSubmit={handleSearchSubmit} className="w-96 relative">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="학생 이름, 학번, 지원번호 검색..."
              className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-gray-900 dark:text-gray-100 transition-all duration-200"
            />
          </form>

          <div className="flex items-center space-x-4">
            {/* 다크모드 토글 */}
            <button 
              onClick={toggleDarkMode}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 rounded-xl transition-all duration-200"
            >
              {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 rounded-xl relative transition-all duration-200"
              >
                <Bell className="w-5 h-5" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden z-50">
                  <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
                    <h3 className="font-bold text-gray-900 dark:text-gray-100">알림</h3>
                    <span className="text-xs text-blue-600 dark:text-blue-400 font-medium cursor-pointer hover:underline">모두 읽음 처리</span>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    <div className="p-4 border-b border-gray-50 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors cursor-pointer">
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">새로운 상담 신청</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">김철수 학생의 새로운 교과 상담이 접수되었습니다.</p>
                      <span className="text-[10px] text-gray-400 dark:text-gray-500 mt-2 block">10분 전</span>
                    </div>
                    <div className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors cursor-pointer">
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">시스템 업데이트</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">학생 데이터 관리 메뉴에 CSV 일괄 처리 기능이 추가되었습니다.</p>
                      <span className="text-[10px] text-gray-400 dark:text-gray-500 mt-2 block">1시간 전</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="h-6 w-[1px] bg-gray-200 dark:bg-gray-700"></div>
            <div className="flex items-center space-x-2">
              <UserCheck className="w-5 h-5 text-gray-400" />
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">2026-07-03 학기 중</span>
            </div>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 overflow-y-auto bg-gray-50/60 dark:bg-gray-950">
          <div className="p-8 max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
