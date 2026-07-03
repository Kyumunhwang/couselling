import React, { useState, useEffect } from 'react';
import { BookOpen, Users, Filter, BookText } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api';

export default function SubjectConsultation() {
  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [teacherInfo, setTeacherInfo] = useState(null);

  const [filterSubject, setFilterSubject] = useState('');
  const [availableSubjects, setAvailableSubjects] = useState([]);

  const fetchStudents = async (subject = '') => {
    setLoading(true);
    try {
      let url = '/api/students?status=ENROLLED&limit=200';
      if (subject) url += `&subject_name=${encodeURIComponent(subject)}`;
      const stdResp = await api.get(url);
      setStudents(stdResp.data.items);
      setTotal(stdResp.data.total);
    } catch (err) {
      console.error(err);
      setError('학생 데이터를 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initData = async () => {
      try {
        const [meResp, subjResp] = await Promise.all([
          api.get('/api/auth/me'),
          api.get('/api/subjects')
        ]);
        
        const teacher = meResp.data;
        const allSubjects = subjResp.data.items || [];
        
        setTeacherInfo(teacher);
        
        let initialSubject = '';
        let displaySubjects = allSubjects;

        if (teacher.role === 'SUBJECT' && teacher.subject_name) {
          // 교과 교사는 자신이 담당하는 과목만 선택 가능하도록 제한하거나 기본값으로 설정
          displaySubjects = teacher.subject_name.split(',').map(s => s.trim()).filter(Boolean);
          if (displaySubjects.length > 0) {
            initialSubject = displaySubjects[0];
          }
        } else if (allSubjects.length > 0) {
          // ADMIN이나 STAFF 등은 전체 목록을 보되, 첫 번째 항목을 기본값으로 할 수도 있고 빈 값(전체)으로 둘 수도 있음
          // 요구사항: 선택할 수 있게 해야 함
          initialSubject = '';
        }

        setAvailableSubjects(displaySubjects);
        setFilterSubject(initialSubject);
        
        await fetchStudents(initialSubject);

      } catch (err) {
        console.error(err);
        setError('초기 데이터를 불러오는데 실패했습니다.');
        setLoading(false);
      }
    };
    initData();
  }, []);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchStudents(filterSubject);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <BookText className="w-6 h-6 text-orange-600" />
            <h2 className="text-2xl font-bold text-gray-900">교과 상담</h2>
          </div>
          <p className="text-gray-500 mt-1 font-light">
            {teacherInfo?.role === 'SUBJECT' 
              ? `담당 과목의 수강 학생 목록 및 상담 내역을 관리합니다.` 
              : '학교 전체 과목별 수강 학생 목록 및 상담 내역을 관리합니다.'}
          </p>
        </div>
        <div className="flex space-x-2">
          <Link
            to="/consultation/new"
            className="flex items-center space-x-1.5 px-4 py-2.5 bg-orange-600 hover:bg-orange-500 text-white rounded-xl text-sm font-bold shadow-sm hover:shadow-orange-500/20 transition-all duration-200 active:scale-[0.98]"
          >
            <span>교과 상담 작성</span>
          </Link>
        </div>
      </div>

      {/* 필터 바 */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex items-center space-x-4">
        <div className="flex items-center space-x-2 text-gray-500">
          <Filter className="w-4 h-4" />
          <span className="text-sm font-bold">과목 필터</span>
        </div>
        <form onSubmit={handleFilterSubmit} className="flex flex-1 items-center space-x-3">
          <select 
            value={filterSubject} 
            onChange={(e) => setFilterSubject(e.target.value)}
            className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            <option value="">-- 전체 과목 --</option>
            {availableSubjects.map((subj, idx) => (
              <option key={idx} value={subj}>{subj}</option>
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
            <span className="font-bold text-gray-900">
              {filterSubject ? `[${filterSubject}] 과목 수강생` : '전체 교과 수강생'}
            </span>
            <span className="text-xs bg-orange-50 text-orange-700 border border-orange-200 px-2.5 py-1 rounded-full font-bold">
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
                    <td className="p-4 text-center">
                      <Link
                        to={`/students/${std.student_id}`}
                        className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 bg-orange-100 hover:bg-orange-200 text-orange-700 rounded-lg text-xs font-bold transition-all duration-150 active:scale-95"
                      >
                        <BookOpen className="w-3.5 h-3.5 shrink-0" />
                        <span>타임라인 열람</span>
                      </Link>
                    </td>
                  </tr>
                ))}
                {students.length === 0 && (
                  <tr>
                    <td colSpan="4" className="p-8 text-center text-gray-500">해당 과목을 수강하는 학생이 없습니다.</td>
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
