import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useSearchParams } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import Layout from './components/Layout';
import Login from './pages/Login';
import StudentTimeline from './pages/StudentTimeline';
import Dashboard from './pages/Dashboard';
import ReportGenerator from './pages/ReportGenerator';
import ConsultationForm from './pages/ConsultationForm';
import StudentForm from './pages/StudentForm';
import TeacherAdmin from './pages/TeacherAdmin';
import SubjectConsultation from './pages/SubjectConsultation';
import HomeroomConsultation from './pages/HomeroomConsultation';
import StudentAdmin from './pages/StudentAdmin';
import api from './api';

// JWT 토큰이 유효한지 검사하는 Route 보호용 컴포넌트
function PrivateRoute({ children }) {
  const token = localStorage.getItem('access_token');
  return token ? children : <Navigate to="/login" replace />;
}

// 학생 조회 및 검색 컴포넌트 (백엔드 API 연동 실시간 렌더링)
function StudentList() {
  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';

  useEffect(() => {
    const fetchStudents = async () => {
      setLoading(true);
      try {
        const endpoint = query 
          ? `/api/students?limit=100&query=${encodeURIComponent(query)}` 
          : `/api/students?limit=100`;
        const response = await api.get(endpoint);
        setStudents(response.data.items);
        setTotal(response.data.total);
      } catch (err) {
        console.error(err);
        setError('백엔드 API 연결 또는 권한 검증에 실패했습니다. 로그인 세션을 확인해 주세요.');
      } finally {
        setLoading(false);
      }
    };
    fetchStudents();
  }, [query]);

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">학생 통합 조회 및 검색</h2>
          <p className="text-gray-500 mt-1 font-light">FastAPI 백엔드 서버로부터 실시간 학생 정보를 가져와 출력합니다.</p>
        </div>
        <Link
          to="/students/new"
          className="flex items-center space-x-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold shadow-sm hover:shadow-indigo-500/20 transition-all duration-200 active:scale-[0.98] shrink-0"
        >
          <span className="text-lg leading-none">+</span>
          <span>신규 학생 등록</span>
        </Link>
      </div>

      {loading ? (
        <div className="p-12 text-center text-gray-500 font-medium">데이터를 로드하는 중...</div>
      ) : error ? (
        <div className="p-6 bg-red-50 border border-red-200 text-red-700 rounded-xl">{error}</div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden animate-fade-in">
          <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
            <span className="font-bold text-gray-900">학생 정보 목록</span>
            <span className="text-xs bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded-full font-bold">
              총 {total}명 연결됨
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-gray-100/50 border-b border-gray-200 text-gray-500 font-bold">
                  <th className="p-4">이름</th>
                  <th className="p-4">지원 번호</th>
                  <th className="p-4">학번</th>
                  <th className="p-4">학적 상태</th>
                  <th className="p-4">학년/반</th>
                  <th className="p-4 text-center">액션</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {students.map((std) => (
                  <tr key={std.student_id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="p-4 font-bold text-gray-900">{std.name}</td>
                    <td className="p-4 text-gray-500">{std.applicant_no || '-'}</td>
                    <td className="p-4 text-gray-500">{std.student_no || '-'}</td>
                    <td className="p-4">
                      <span className={`inline-block px-2.5 py-0.5 text-xs font-bold rounded-full ${
                        std.status === 'ENROLLED' ? 'bg-green-100 text-green-700' :
                        std.status === 'APPLIED' ? 'bg-blue-100 text-blue-700' :
                        std.status === 'PASSED' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {std.status}
                      </span>
                    </td>
                    <td className="p-4 text-gray-600">
                      {std.grade ? `${std.grade}학년 ${std.class_room}반` : '미배정'}
                    </td>
                    <td className="p-4 text-center">
                      <Link
                        to={`/students/${std.student_id}`}
                        className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold shadow-sm hover:shadow-blue-500/10 transition-all duration-150 active:scale-95"
                      >
                        <BookOpen className="w-3.5 h-3.5 shrink-0" />
                        <span>타임라인 보기</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// 4. 임시 화면
function GenericMock({ title }) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
      <h2 className="text-2xl font-bold text-gray-900">{title} (Mockup)</h2>
      <p className="text-gray-500 mt-1 font-light">추후 Phase 단계에서 구현될 화면 템플릿입니다.</p>
    </div>
  );
}



export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 로그인 라우트 */}
        <Route path="/login" element={<Login />} />

        {/* 보호받는 공통 레이아웃 라우트 */}
        <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
          <Route index element={<Dashboard />} />
          <Route path="students" element={<StudentList />} />
          <Route path="students/new" element={<StudentForm />} />
          <Route path="students/:studentId" element={<StudentTimeline />} />
          <Route path="subject-consultation" element={<SubjectConsultation />} />
          <Route path="homeroom-consultation" element={<HomeroomConsultation />} />
          <Route path="student-admin" element={<StudentAdmin />} />
          
          <Route path="consultation/new" element={<ConsultationForm />} />
          <Route path="reports" element={<ReportGenerator />} />
          <Route path="admin" element={<TeacherAdmin />} />
        </Route>

        {/* 예외 처리 리다이렉션 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
