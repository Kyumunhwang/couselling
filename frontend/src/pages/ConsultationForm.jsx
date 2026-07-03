import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Users, Calendar, CheckSquare, XCircle, Tag, Shield, Clock } from 'lucide-react';
import api from '../api';

// 상담 일지 작성 페이지
export default function ConsultationForm() {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [selectedGrade, setSelectedGrade] = useState('');
  const [form, setForm] = useState({
    student_id: '',
    category: 'HOMEROOM',
    summary: '',
    content: '',
    tags: '',
    security_level: 3,
    consulted_at: new Date().toISOString().slice(0, 16), // YYYY-MM-DDTHH:mm
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // 1️⃣ 학생 목록 로드 (드롭다운용)
  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const resp = await api.get('/api/students?limit=1000');
        setStudents(resp.data.items);
      } catch (e) {
        console.error('학생 목록 조회 실패', e);
        setError('학생 목록을 불러오지 못했습니다.');
      }
    };
    fetchStudents();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/api/consultations', {
        student_id: Number(form.student_id),
        category: form.category,
        summary: form.summary,
        content: form.content,
        tags: form.tags,
        security_level: Number(form.security_level),
        consulted_at: form.consulted_at,
      });
      setSuccess(true);
      // 2초 뒤 리스트 페이지로 이동 (예: 학생 타임라인)
      setTimeout(() => navigate('/students'), 1500);
    } catch (e) {
      console.error('상담 일지 저장 오류', e);
      setError(e?.response?.data?.detail || '서버 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const filteredStudents = selectedGrade
    ? students.filter((s) => s.grade === Number(selectedGrade))
    : students;

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6 bg-white rounded-2xl shadow-sm border border-gray-200">
      <header className="flex items-center space-x-2">
        <BookOpen className="w-6 h-6 text-indigo-600" />
        <h2 className="text-2xl font-extrabold text-gray-900">새 상담 일지 작성</h2>
      </header>

      {error && (
        <div className="p-3 bg-red-50 text-red-600 rounded-xl flex items-center space-x-2">
          <XCircle className="w-5 h-5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 bg-green-50 text-green-600 rounded-xl flex items-center space-x-2">
          <CheckSquare className="w-5 h-5" />
          <span>상담 일지가 정상적으로 저장되었습니다. 학생 리스트로 이동합니다…</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4">
        {/* 학년 및 학생 선택 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">학년 선택</label>
            <select
              value={selectedGrade}
              onChange={(e) => {
                setSelectedGrade(e.target.value);
                setForm(prev => ({ ...prev, student_id: '' })); // 학년 변경 시 학생 선택 초기화
              }}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">전체 학년</option>
              <option value="1">1학년</option>
              <option value="2">2학년</option>
              <option value="3">3학년</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">학생 선택</label>
            <select
              name="student_id"
              value={form.student_id}
              onChange={handleChange}
              required
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">-- 학생을 선택하세요 --</option>
              {filteredStudents.map((s) => (
                <option key={s.student_id} value={s.student_id}>
                  {s.grade ? `${s.grade}학년 ` : ''}{s.class_room ? `${s.class_room}반 ` : ''}{s.name} ({s.student_no || '학번없음'})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 카테고리 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">카테고리</label>
          <select
            name="category"
            value={form.category}
            onChange={handleChange}
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="HOMEROOM">담임 교사</option>
            <option value="ADMISSION">입학 상담</option>
            <option value="SUBJECT">교과 교사</option>
            <option value="STAFF">교무 행정</option>
          </select>
        </div>

        {/* 상담 일시 */}
        <div className="flex items-center space-x-2">
          <Calendar className="w-5 h-5 text-gray-500" />
          <input
            type="datetime-local"
            name="consulted_at"
            value={form.consulted_at}
            onChange={handleChange}
            required
            className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* 요약 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">요약 (Summary)</label>
          <input
            type="text"
            name="summary"
            value={form.summary}
            onChange={handleChange}
            required
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* 내용 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">상담 내용 (Content)</label>
          <textarea
            name="content"
            rows={5}
            value={form.content}
            onChange={handleChange}
            required
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* 태그 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">태그 (쉼표 구분)</label>
          <input
            type="text"
            name="tags"
            value={form.tags}
            onChange={handleChange}
            placeholder="#학업,#진로"
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* 보안 레벨 */}
        <div className="flex items-center space-x-2">
          <Shield className="w-5 h-5 text-gray-500" />
          <label className="text-sm font-medium text-gray-700">보안 등급</label>
          <select
            name="security_level"
            value={form.security_level}
            onChange={handleChange}
            className="bg-gray-50 border border-gray-200 rounded-xl px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value={1}>1 (극비)</option>
            <option value={2}>2 (고위험)</option>
            <option value={3}>3 (일반)</option>
            <option value={4}>4 (공개)</option>
          </select>
        </div>

        {/* 제출 버튼 */}
        <div className="pt-4 flex justify-end space-x-3">
          <button
            type="button"
            onClick={() => navigate('/students')}
            className="px-5 py-2 text-sm font-medium text-gray-600 border border-gray-300 rounded-xl hover:bg-gray-50"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2 text-sm font-medium text-white bg-indigo-600 rounded-xl hover:bg-indigo-500 disabled:opacity-50"
          >
            {loading ? '저장 중…' : '상담 일지 저장'}
          </button>
        </div>
      </form>
    </div>
  );
}
