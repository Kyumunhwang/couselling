import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, CheckCircle, XCircle, ArrowLeft, User, Calendar, Hash } from 'lucide-react';
import api from '../api';

export default function StudentForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    birth_date: '',
    applicant_no: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(null);

    try {
      const payload = {
        name: form.name.trim(),
        birth_date: form.birth_date,
      };
      if (form.applicant_no.trim()) {
        payload.applicant_no = form.applicant_no.trim();
      }

      const resp = await api.post('/api/students', payload);
      setSuccess(resp.data);

      // 3초 후 학생 목록으로 이동
      setTimeout(() => navigate('/students'), 2500);
    } catch (e) {
      console.error('학생 등록 오류', e);
      setError(e?.response?.data?.detail || '학생 등록 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setForm({ name: '', birth_date: '', applicant_no: '' });
    setError('');
    setSuccess(null);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
            <UserPlus className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold text-gray-900">신규 학생 등록</h2>
            <p className="text-sm text-gray-400 font-medium">새로운 학생 정보를 입력하여 시스템에 등록합니다.</p>
          </div>
        </div>
        <button
          onClick={() => navigate('/students')}
          className="flex items-center space-x-1.5 px-4 py-2 text-sm font-semibold text-gray-500 hover:text-gray-800 border border-gray-200 hover:border-gray-300 rounded-xl transition-all duration-200 hover:shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>학생 목록</span>
        </button>
      </div>

      {/* 에러 메시지 */}
      {error && (
        <div className="flex items-center space-x-2.5 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl animate-fade-in">
          <XCircle className="w-5 h-5 shrink-0" />
          <span className="text-sm font-medium">{error}</span>
        </div>
      )}

      {/* 성공 메시지 */}
      {success && (
        <div className="p-5 bg-green-50 border border-green-200 rounded-xl animate-fade-in">
          <div className="flex items-center space-x-2.5 mb-3">
            <CheckCircle className="w-5 h-5 text-green-600 shrink-0" />
            <span className="text-sm font-bold text-green-700">학생이 성공적으로 등록되었습니다!</span>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="bg-white p-3 rounded-lg border border-green-100">
              <span className="text-gray-400 text-xs font-medium">학생 ID</span>
              <p className="font-bold text-gray-900 mt-0.5">{success.student_id}</p>
            </div>
            <div className="bg-white p-3 rounded-lg border border-green-100">
              <span className="text-gray-400 text-xs font-medium">이름</span>
              <p className="font-bold text-gray-900 mt-0.5">{success.name}</p>
            </div>
            <div className="bg-white p-3 rounded-lg border border-green-100">
              <span className="text-gray-400 text-xs font-medium">학적 상태</span>
              <p className="font-bold text-gray-900 mt-0.5">
                <span className="inline-block px-2 py-0.5 text-xs bg-blue-100 text-blue-700 rounded-full font-bold">{success.status}</span>
              </p>
            </div>
            <div className="bg-white p-3 rounded-lg border border-green-100">
              <span className="text-gray-400 text-xs font-medium">지원 번호</span>
              <p className="font-bold text-gray-900 mt-0.5">{success.applicant_no || '-'}</p>
            </div>
          </div>
          <p className="text-xs text-green-500 mt-3 font-medium">잠시 후 학생 목록으로 이동합니다…</p>
        </div>
      )}

      {/* 등록 폼 */}
      {!success && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          {/* 폼 헤더 */}
          <div className="px-6 py-4 bg-gray-50/50 border-b border-gray-100">
            <span className="text-sm font-bold text-gray-700">학생 기본 정보</span>
            <span className="text-xs text-red-400 ml-2">* 필수 입력</span>
          </div>

          <div className="p-6 space-y-5">
            {/* 이름 */}
            <div>
              <label className="flex items-center space-x-1.5 text-sm font-semibold text-gray-700 mb-2">
                <User className="w-4 h-4 text-gray-400" />
                <span>학생 이름 <span className="text-red-400">*</span></span>
              </label>
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                placeholder="예: 홍길동"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium text-gray-900 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:bg-white transition-all duration-200"
              />
            </div>

            {/* 생년월일 */}
            <div>
              <label className="flex items-center space-x-1.5 text-sm font-semibold text-gray-700 mb-2">
                <Calendar className="w-4 h-4 text-gray-400" />
                <span>생년월일 <span className="text-red-400">*</span></span>
              </label>
              <input
                type="date"
                name="birth_date"
                value={form.birth_date}
                onChange={handleChange}
                required
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:bg-white transition-all duration-200"
              />
            </div>

            {/* 지원 번호 */}
            <div>
              <label className="flex items-center space-x-1.5 text-sm font-semibold text-gray-700 mb-2">
                <Hash className="w-4 h-4 text-gray-400" />
                <span>지원 번호 <span className="text-gray-300 text-xs">(선택)</span></span>
              </label>
              <input
                type="text"
                name="applicant_no"
                value={form.applicant_no}
                onChange={handleChange}
                placeholder="예: 2026-0042"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium text-gray-900 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:bg-white transition-all duration-200"
              />
            </div>
          </div>

          {/* 안내 메시지 */}
          <div className="mx-6 mb-5 p-3 bg-blue-50/70 border border-blue-100 rounded-xl">
            <p className="text-xs text-blue-600 font-medium leading-relaxed">
              💡 등록된 학생의 학적 상태는 <strong>APPLIED</strong>(지원)로 자동 설정됩니다.
              학번, 학년, 반 배정은 이후 학적 변경 기능을 통해 관리할 수 있습니다.
            </p>
          </div>

          {/* 버튼 영역 */}
          <div className="px-6 py-4 bg-gray-50/50 border-t border-gray-100 flex justify-end space-x-3">
            <button
              type="button"
              onClick={handleReset}
              className="px-5 py-2.5 text-sm font-semibold text-gray-500 border border-gray-200 rounded-xl hover:bg-gray-50 hover:text-gray-700 transition-all duration-200"
            >
              초기화
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 text-sm font-bold text-white bg-indigo-600 rounded-xl hover:bg-indigo-500 disabled:opacity-50 shadow-sm hover:shadow-indigo-500/20 transition-all duration-200 active:scale-[0.98]"
            >
              {loading ? (
                <span className="flex items-center space-x-2">
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" /></svg>
                  <span>등록 중…</span>
                </span>
              ) : '학생 등록'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
