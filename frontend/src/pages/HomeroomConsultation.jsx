import React, { useState, useEffect } from 'react';
import { BookOpen, Users, Filter, UserSquare2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api';

export default function HomeroomConsultation() {
  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [teacherInfo, setTeacherInfo] = useState(null);

  const [filterGrade, setFilterGrade] = useState('');
  const [filterClass, setFilterClass] = useState('');

  const fetchData = async (grade = '', classRoom = '') => {
    setLoading(true);
    try {
      let url = '/api/students?limit=200';
      if (grade) url += `&grade=${grade}`;
      if (classRoom) url += `&class_room=${classRoom}`;

      const stdResp = await api.get(url);
      setStudents(stdResp.data.items);
      setTotal(stdResp.data.total);
    } catch (err) {
      console.error(err);
      setError('데이터를 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initData = async () => {
      try {
        const meResp = await api.get('/api/auth/me');
        const teacher = meResp.data;
        setTeacherInfo(teacher);

        // 담임교사이면 자동으로 자신의 학년/반을 필터로 설정
        let initGrade = '';
        let initClass = '';
        if (teacher.role === 'HOMEROOM') {
          if (teacher.assigned_grade) initGrade = String(teacher.assigned_grade);
          if (teacher.assigned_class) initClass = String(teacher.assigned_class);
          setFilterGrade(initGrade);
          setFilterClass(initClass);
        }

        await fetchData(initGrade, initClass);
      } catch (e) {
        console.error(e);
        setError('로그인 세션을 확인해 주세요.');
        setLoading(false);
      }
    };
    initData();
  }, []);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchData(filterGrade, filterClass);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <UserSquare2 className="w-6 h-6 text-green-600" />
            <h2 className="text-2xl font-bold text-gray-900">반담임 상담</h2>
          </div>
          <p className="text-gray-500 mt-1 font-light">
            {teacherInfo?.role === 'HOMEROOM' && teacherInfo?.assigned_grade 
              ? `[${teacherInfo.assigned_grade}학년 ${teacherInfo.assigned_class}반] 학생 구성 및 상담 이력입니다.` 
              : '특정 학년/반의 학생 구성 및 상담 이력을 조회합니다.'}
          </p>
        </div>
        <div className="flex space-x-2">
          <Link
            to="/consultation/new"
            className="flex items-center space-x-1.5 px-4 py-2.5 bg-green-600 hover:bg-green-500 text-white rounded-xl text-sm font-bold shadow-sm hover:shadow-green-500/20 transition-all duration-200 active:scale-[0.98]"
          >
            <span>담임 상담 작성</span>
          </Link>
        </div>
      </div>

      {/* 필터 바: 관리자 및 행정직원에게 유용 */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex items-center space-x-4">
        <div className="flex items-center space-x-2 text-gray-500">
          <Filter className="w-4 h-4" />
          <span className="text-sm font-bold">검색 필터</span>
        </div>
        <form onSubmit={handleFilterSubmit} className="flex flex-1 items-center space-x-3">
          <select 
            value={filterGrade} 
            onChange={(e) => setFilterGrade(e.target.value)}
            className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            <option value="">전체 학년</option>
            <option value="1">1학년</option>
            <option value="2">2학년</option>
            <option value="3">3학년</option>
          </select>
          <select 
            value={filterClass} 
            onChange={(e) => setFilterClass(e.target.value)}
            className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            <option value="">전체 반</option>
            {[...Array(10)].map((_, i) => (
              <option key={i+1} value={i+1}>{i+1}반</option>
            ))}
          </select>
          <button type="submit" className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-bold rounded-xl transition-colors">
            조회
          </button>
        </form>
      </div>

      {loading && students.length === 0 ? (
        <div className="p-12 text-center text-gray-500 font-medium">데이터를 로드하는 중...</div>
      ) : error ? (
        <div className="p-6 bg-red-50 border border-red-200 text-red-700 rounded-xl">{error}</div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden animate-fade-in">
          <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
            <span className="font-bold text-gray-900">학급 학생 목록</span>
            <span className="text-xs bg-green-50 text-green-700 border border-green-200 px-2.5 py-1 rounded-full font-bold">
              총 {total}명
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-gray-100/50 border-b border-gray-200 text-gray-500 font-bold">
                  <th className="p-4">이름</th>
                  <th className="p-4">학번</th>
                  <th className="p-4">학년/반</th>
                  <th className="p-4">학적 상태</th>
                  <th className="p-4 text-center">상담 이력</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {students.map((std) => (
                  <tr key={std.student_id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="p-4 font-bold text-gray-900">{std.name}</td>
                    <td className="p-4 text-gray-500">{std.student_no || '-'}</td>
                    <td className="p-4 text-gray-600">
                      {std.grade ? `${std.grade}학년 ${std.class_room}반` : '미배정'}
                    </td>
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
                    <td className="p-4 text-center">
                      <Link
                        to={`/students/${std.student_id}`}
                        className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 bg-green-100 hover:bg-green-200 text-green-700 rounded-lg text-xs font-bold transition-all duration-150 active:scale-95"
                      >
                        <BookOpen className="w-3.5 h-3.5 shrink-0" />
                        <span>타임라인 열람</span>
                      </Link>
                    </td>
                  </tr>
                ))}
                {students.length === 0 && (
                  <tr>
                    <td colSpan="5" className="p-8 text-center text-gray-500">조회된 학생이 없습니다.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
