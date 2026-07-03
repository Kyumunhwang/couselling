import React, { useEffect, useState } from 'react';
import {
  Settings, UserPlus, Edit3, Trash2, Key, CheckCircle, XCircle,
  Shield, ChevronDown, ChevronUp, X, Save, Users
} from 'lucide-react';
import api from '../api';

const ROLES = [
  { value: 'ADMIN',     label: '시스템 관리자', color: 'bg-red-100 text-red-700 border-red-200' },
  { value: 'ADMISSION', label: '입학 상담원',   color: 'bg-blue-100 text-blue-700 border-blue-200' },
  { value: 'HOMEROOM',  label: '담임 교사',     color: 'bg-green-100 text-green-700 border-green-200' },
  { value: 'SUBJECT',   label: '교과 교사',     color: 'bg-orange-100 text-orange-700 border-orange-200' },
  { value: 'STAFF',     label: '교무 행정',     color: 'bg-slate-100 text-slate-700 border-slate-200' },
];

function getRoleMeta(role) {
  return ROLES.find((r) => r.value === role) || { value: role, label: role, color: 'bg-gray-100 text-gray-700 border-gray-200' };
}

// --------------- 모달: 신규 교사 등록 ---------------
function CreateModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    login_id: '', password: '', name: '', role: 'STAFF',
    assigned_grade: '', assigned_class: '', subject_name: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const payload = { ...form };
      payload.assigned_grade = form.assigned_grade ? Number(form.assigned_grade) : null;
      payload.assigned_class = form.assigned_class ? Number(form.assigned_class) : null;
      payload.subject_name = form.subject_name || null;
      await api.post('/api/teachers', payload);
      onCreated();
    } catch (e) {
      setError(e?.response?.data?.detail || '교사 등록에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden animate-fade-in" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 bg-indigo-50 border-b border-indigo-100">
          <div className="flex items-center space-x-2">
            <UserPlus className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-gray-900">신규 교사 등록</h3>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-indigo-100 rounded-lg transition-colors"><X className="w-5 h-5 text-gray-500" /></button>
        </div>

        {error && <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 text-red-600 text-sm font-medium rounded-xl flex items-center space-x-2"><XCircle className="w-4 h-4 shrink-0" /><span>{error}</span></div>}

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">로그인 ID <span className="text-red-400">*</span></label>
              <input name="login_id" value={form.login_id} onChange={handleChange} required placeholder="예: teacher01"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">비밀번호 <span className="text-red-400">*</span></label>
              <input name="password" type="password" value={form.password} onChange={handleChange} required placeholder="초기 비밀번호"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">이름 <span className="text-red-400">*</span></label>
              <input name="name" value={form.name} onChange={handleChange} required placeholder="예: 홍길동"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">역할 <span className="text-red-400">*</span></label>
              <select name="role" value={form.role} onChange={handleChange}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none">
                {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>
          </div>
          {(form.role === 'HOMEROOM') && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">담당 학년</label>
                <input name="assigned_grade" type="number" min="1" max="6" value={form.assigned_grade} onChange={handleChange} placeholder="예: 2"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">담당 반</label>
                <input name="assigned_class" type="number" min="1" max="20" value={form.assigned_class} onChange={handleChange} placeholder="예: 3"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
              </div>
            </div>
          )}
          {(form.role === 'SUBJECT') && (
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">담당 과목</label>
              <input name="subject_name" value={form.subject_name} onChange={handleChange} placeholder="예: 정보(컴퓨터)"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
            </div>
          )}
          <div className="flex justify-end space-x-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-semibold text-gray-500 border border-gray-200 rounded-xl hover:bg-gray-50">취소</button>
            <button type="submit" disabled={loading}
              className="px-5 py-2 text-sm font-bold text-white bg-indigo-600 rounded-xl hover:bg-indigo-500 disabled:opacity-50 shadow-sm transition-all active:scale-[0.98]">
              {loading ? '등록 중…' : '교사 등록'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// --------------- 모달: 비밀번호 변경 ---------------
function PasswordModal({ teacher, onClose, onChanged }) {
  const [pw, setPw] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (pw.length < 4) { setError('비밀번호는 4자 이상이어야 합니다.'); return; }
    setLoading(true);
    setError('');
    try {
      await api.patch(`/api/teachers/${teacher.teacher_id}/password`, { new_password: pw });
      onChanged();
    } catch (e) {
      setError(e?.response?.data?.detail || '비밀번호 변경에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden animate-fade-in" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 bg-amber-50 border-b border-amber-100">
          <div className="flex items-center space-x-2">
            <Key className="w-5 h-5 text-amber-600" />
            <h3 className="font-bold text-gray-900">비밀번호 변경</h3>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-amber-100 rounded-lg transition-colors"><X className="w-5 h-5 text-gray-500" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-sm text-gray-500"><strong className="text-gray-900">{teacher.name}</strong> ({teacher.login_id}) 의 비밀번호를 변경합니다.</p>
          {error && <div className="p-2 bg-red-50 border border-red-200 text-red-600 text-xs font-medium rounded-lg">{error}</div>}
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} required placeholder="새 비밀번호 입력" autoFocus
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none" />
          <div className="flex justify-end space-x-3">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-semibold text-gray-500 border border-gray-200 rounded-xl hover:bg-gray-50">취소</button>
            <button type="submit" disabled={loading}
              className="px-5 py-2 text-sm font-bold text-white bg-amber-500 rounded-xl hover:bg-amber-400 disabled:opacity-50 shadow-sm transition-all active:scale-[0.98]">
              {loading ? '변경 중…' : '비밀번호 변경'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// --------------- 인라인 편집 행 ---------------
function EditableRow({ teacher, onSave, onCancel }) {
  const [form, setForm] = useState({
    name: teacher.name,
    role: teacher.role,
    assigned_grade: teacher.assigned_grade || '',
    assigned_class: teacher.assigned_class || '',
    subject_name: teacher.subject_name || '',
    is_active: teacher.is_active,
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const payload = {
        name: form.name,
        role: form.role,
        assigned_grade: form.assigned_grade ? Number(form.assigned_grade) : null,
        assigned_class: form.assigned_class ? Number(form.assigned_class) : null,
        subject_name: form.subject_name || null,
        is_active: form.is_active,
      };
      await api.patch(`/api/teachers/${teacher.teacher_id}`, payload);
      onSave();
    } catch (e) {
      alert(e?.response?.data?.detail || '수정에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <tr className="bg-indigo-50/40 border-y-2 border-indigo-200">
      <td className="p-3 text-sm font-bold text-gray-400">{teacher.teacher_id}</td>
      <td className="p-3 text-sm text-gray-400">{teacher.login_id}</td>
      <td className="p-3">
        <input name="name" value={form.name} onChange={handleChange}
          className="w-full bg-white border border-gray-200 rounded-lg px-2 py-1 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
      </td>
      <td className="p-3">
        <select name="role" value={form.role} onChange={handleChange}
          className="bg-white border border-gray-200 rounded-lg px-2 py-1 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none">
          {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </td>
      <td className="p-3">
        <div className="flex space-x-1">
          <input name="assigned_grade" type="number" min="1" max="6" value={form.assigned_grade} onChange={handleChange} placeholder="학년"
            className="w-14 bg-white border border-gray-200 rounded-lg px-2 py-1 text-sm focus:outline-none" />
          <input name="assigned_class" type="number" min="1" max="20" value={form.assigned_class} onChange={handleChange} placeholder="반"
            className="w-14 bg-white border border-gray-200 rounded-lg px-2 py-1 text-sm focus:outline-none" />
        </div>
      </td>
      <td className="p-3">
        <input name="subject_name" value={form.subject_name} onChange={handleChange} placeholder="과목"
          className="w-full bg-white border border-gray-200 rounded-lg px-2 py-1 text-sm focus:outline-none" />
      </td>
      <td className="p-3 text-center">
        <input name="is_active" type="checkbox" checked={form.is_active} onChange={handleChange}
          className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
      </td>
      <td className="p-3">
        <div className="flex items-center space-x-1">
          <button onClick={handleSubmit} disabled={loading}
            className="p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 transition-colors disabled:opacity-50" title="저장">
            <Save className="w-3.5 h-3.5" />
          </button>
          <button onClick={onCancel} className="p-1.5 bg-gray-200 text-gray-600 rounded-lg hover:bg-gray-300 transition-colors" title="취소">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </td>
    </tr>
  );
}

// =============== 메인 페이지 컴포넌트 ===============
export default function TeacherAdmin() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [pwTeacher, setPwTeacher] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetchTeachers = async () => {
    try {
      const resp = await api.get('/api/teachers');
      setTeachers(resp.data);
      setError('');
    } catch (e) {
      setError(e?.response?.data?.detail || '교사 목록 조회에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTeachers(); }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleDelete = async (t) => {
    try {
      const resp = await api.delete(`/api/teachers/${t.teacher_id}`);
      showToast(resp.data.message);
      setDeleteConfirm(null);
      fetchTeachers();
    } catch (e) {
      alert(e?.response?.data?.detail || '삭제에 실패했습니다.');
    }
  };

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
            <Settings className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold text-gray-900">교사 권한 관리</h2>
            <p className="text-sm text-gray-400 font-medium">교사 계정 등록·수정·삭제 및 비밀번호 관리</p>
          </div>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="flex items-center space-x-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold shadow-sm hover:shadow-indigo-500/20 transition-all active:scale-[0.98]">
          <UserPlus className="w-4 h-4" />
          <span>신규 교사 등록</span>
        </button>
      </div>

      {/* 토스트 메시지 */}
      {toast && (
        <div className="flex items-center space-x-2 p-3 bg-green-50 border border-green-200 text-green-700 rounded-xl text-sm font-medium animate-fade-in">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* 에러 */}
      {error && (
        <div className="flex items-center space-x-2 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-medium">
          <XCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 통계 카드 */}
      {!loading && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center shadow-sm">
            <p className="text-2xl font-extrabold text-gray-900">{teachers.length}</p>
            <p className="text-xs text-gray-400 font-medium mt-1">전체</p>
          </div>
          {ROLES.map((r) => {
            const count = teachers.filter((t) => t.role === r.value).length;
            return (
              <div key={r.value} className="bg-white rounded-xl border border-gray-200 p-4 text-center shadow-sm">
                <p className="text-2xl font-extrabold text-gray-900">{count}</p>
                <p className="text-xs text-gray-400 font-medium mt-1">{r.label}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* 테이블 */}
      {loading ? (
        <div className="p-12 text-center text-gray-400 font-medium">데이터를 로드하는 중…</div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold text-xs uppercase tracking-wider">
                  <th className="p-3 w-12">ID</th>
                  <th className="p-3">로그인 ID</th>
                  <th className="p-3">이름</th>
                  <th className="p-3">역할</th>
                  <th className="p-3">학년/반</th>
                  <th className="p-3">과목</th>
                  <th className="p-3 text-center w-16">상태</th>
                  <th className="p-3 text-center w-36">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {teachers.map((t) =>
                  editingId === t.teacher_id ? (
                    <EditableRow
                      key={t.teacher_id}
                      teacher={t}
                      onSave={() => { setEditingId(null); fetchTeachers(); showToast(`${t.name} 교사 정보가 수정되었습니다.`); }}
                      onCancel={() => setEditingId(null)}
                    />
                  ) : (
                    <tr key={t.teacher_id} className={`hover:bg-gray-50/50 transition-colors ${!t.is_active ? 'opacity-50 bg-gray-50' : ''}`}>
                      <td className="p-3 text-gray-400 font-bold">{t.teacher_id}</td>
                      <td className="p-3 font-medium text-gray-700">{t.login_id}</td>
                      <td className="p-3 font-bold text-gray-900">{t.name}</td>
                      <td className="p-3">
                        <span className={`inline-block px-2.5 py-0.5 text-xs font-bold rounded-full border ${getRoleMeta(t.role).color}`}>
                          {getRoleMeta(t.role).label}
                        </span>
                      </td>
                      <td className="p-3 text-gray-500">
                        {t.assigned_grade ? `${t.assigned_grade}학년 ${t.assigned_class}반` : '-'}
                      </td>
                      <td className="p-3 text-gray-500">{t.subject_name || '-'}</td>
                      <td className="p-3 text-center">
                        {t.is_active ? (
                          <span className="inline-block w-2.5 h-2.5 rounded-full bg-green-400" title="활성"></span>
                        ) : (
                          <span className="inline-block w-2.5 h-2.5 rounded-full bg-gray-300" title="비활성"></span>
                        )}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center justify-center space-x-1">
                          <button onClick={() => setEditingId(t.teacher_id)} title="수정"
                            className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all">
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button onClick={() => setPwTeacher(t)} title="비밀번호 변경"
                            className="p-1.5 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all">
                            <Key className="w-4 h-4" />
                          </button>
                          <button onClick={() => setDeleteConfirm(t)} title="삭제"
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 삭제 확인 다이얼로그 */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => setDeleteConfirm(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 space-y-4 animate-fade-in" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center space-x-2 text-red-600">
              <Trash2 className="w-5 h-5" />
              <h3 className="font-bold text-gray-900">교사 삭제 확인</h3>
            </div>
            <p className="text-sm text-gray-600">
              <strong>{deleteConfirm.name}</strong> ({deleteConfirm.login_id}) 교사를 정말 삭제하시겠습니까?
            </p>
            <p className="text-xs text-gray-400">상담 기록이 있는 교사는 삭제 대신 비활성화 처리됩니다.</p>
            <div className="flex justify-end space-x-3">
              <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 text-sm font-semibold text-gray-500 border border-gray-200 rounded-xl hover:bg-gray-50">취소</button>
              <button onClick={() => handleDelete(deleteConfirm)}
                className="px-5 py-2 text-sm font-bold text-white bg-red-600 rounded-xl hover:bg-red-500 shadow-sm transition-all active:scale-[0.98]">삭제</button>
            </div>
          </div>
        </div>
      )}

      {/* 모달 */}
      {showCreate && <CreateModal onClose={() => setShowCreate(false)} onCreated={() => { setShowCreate(false); fetchTeachers(); showToast('신규 교사가 등록되었습니다.'); }} />}
      {pwTeacher && <PasswordModal teacher={pwTeacher} onClose={() => setPwTeacher(null)} onChanged={() => { setPwTeacher(null); showToast('비밀번호가 변경되었습니다.'); }} />}
    </div>
  );
}
