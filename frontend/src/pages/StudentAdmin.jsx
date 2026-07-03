import React, { useState, useEffect, useRef } from 'react';
import { Users, FileDown, FileUp, Edit2, Trash2, Plus, Download, UploadCloud, X, Save } from 'lucide-react';
import api from '../api';

export default function StudentAdmin() {
  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // 모달 제어 상태
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  
  // 필터 상태
  const [statusFilter, setStatusFilter] = useState('ALL');
  
  // 파일 업로드 관련
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  // 폼 상태
  const [formData, setFormData] = useState({
    name: '',
    birth_date: '',
    applicant_no: '',
    student_no: '',
    status: 'APPLIED',
    grade: '',
    class_room: '',
    subjects: ''
  });

  const fetchStudents = async () => {
    setLoading(true);
    try {
      // 관리용 화면이므로 전체 학생을 불러오도록 limit를 넉넉하게
      const resp = await api.get('/api/students?limit=500');
      setStudents(resp.data.items);
      setTotal(resp.data.total);
    } catch (err) {
      console.error(err);
      setError('학생 데이터를 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const openAddModal = () => {
    setEditingStudent(null);
    setFormData({
      name: '',
      birth_date: '',
      applicant_no: '',
      student_no: '',
      status: 'APPLIED',
      grade: '',
      class_room: '',
      subjects: ''
    });
    setIsModalOpen(true);
  };

  const openEditModal = (student) => {
    setEditingStudent(student);
    setFormData({
      name: student.name || '',
      birth_date: student.birth_date || '',
      applicant_no: student.applicant_no || '',
      student_no: student.student_no || '',
      status: student.status || 'APPLIED',
      grade: student.grade?.toString() || '',
      class_room: student.class_room?.toString() || '',
      subjects: (student.subjects || []).map(s => s.subject_name).join(', ')
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        grade: formData.grade ? parseInt(formData.grade, 10) : null,
        class_room: formData.class_room ? parseInt(formData.class_room, 10) : null,
        subjects: formData.subjects.split(',').map(s => s.trim()).filter(Boolean)
      };

      if (editingStudent) {
        // 수정 (Update)
        await api.put(`/api/students/${editingStudent.student_id}`, payload);
        alert('성공적으로 수정되었습니다.');
      } else {
        // 추가 (Create + Update)
        const createResp = await api.post('/api/students', {
          name: payload.name,
          birth_date: payload.birth_date,
          applicant_no: payload.applicant_no || null
        });
        await api.put(`/api/students/${createResp.data.student_id}`, payload);
        alert('성공적으로 등록되었습니다.');
      }
      closeModal();
      fetchStudents();
    } catch (err) {
      console.error(err);
      alert('저장 중 오류가 발생했습니다: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`정말 "${name}" 학생을 삭제하시겠습니까?\n연관된 모든 상담 기록이 함께 삭제되며 복구할 수 없습니다.`)) return;
    try {
      await api.delete(`/api/students/${id}`);
      alert('삭제되었습니다.');
      fetchStudents();
    } catch (err) {
      console.error(err);
      alert('삭제 실패: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await api.get('/api/students/template/csv', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'student_template.csv');
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      alert('템플릿 다운로드 실패');
    }
  };

  const handleFileUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!window.confirm(`선택한 파일(${file.name})을 업로드하여 데이터를 일괄 반영하시겠습니까?`)) {
      e.target.value = '';
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    try {
      const response = await api.post('/api/students/upload/csv', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      alert(`업로드 성공! 반영된 학생 수: ${response.data.success_count}명`);
      if (response.data.errors && response.data.errors.length > 0) {
        alert('일부 에러 발생:\n' + response.data.errors.join('\n'));
      }
      fetchStudents();
    } catch (err) {
      console.error(err);
      alert('업로드 실패: ' + (err.response?.data?.detail || err.message));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Users className="w-6 h-6 text-indigo-600" />
            <h2 className="text-2xl font-bold text-gray-900">학생 데이터 관리</h2>
          </div>
          <p className="text-gray-500 mt-1 font-light">학생의 기본 정보 추가, 수정, 삭제 및 CSV 일괄 처리를 수행합니다.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleDownloadTemplate}
            className="flex items-center space-x-1.5 px-4 py-2.5 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-xl text-sm font-bold shadow-sm transition-all duration-200"
          >
            <Download className="w-4 h-4" />
            <span>CSV 템플릿 다운로드</span>
          </button>

          <input 
            type="file" 
            accept=".csv" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            className="hidden" 
          />
          <button
            onClick={handleFileUploadClick}
            disabled={uploading}
            className="flex items-center space-x-1.5 px-4 py-2.5 bg-green-600 hover:bg-green-500 disabled:bg-green-400 text-white rounded-xl text-sm font-bold shadow-sm hover:shadow-green-500/20 transition-all duration-200"
          >
            <UploadCloud className="w-4 h-4" />
            <span>{uploading ? '업로드 중...' : 'CSV 업로드'}</span>
          </button>

          <button
            onClick={openAddModal}
            className="flex items-center space-x-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold shadow-sm hover:shadow-indigo-500/20 transition-all duration-200"
          >
            <Plus className="w-4 h-4" />
            <span>신규 등록</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-gray-500 font-medium">데이터를 로드하는 중...</div>
      ) : error ? (
        <div className="p-6 bg-red-50 border border-red-200 text-red-700 rounded-xl">{error}</div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden animate-fade-in">
           <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row justify-between items-start md:items-center bg-gray-50/50 gap-4">
            <div className="flex items-center space-x-3">
              <span className="font-bold text-gray-900">전체 학생 목록</span>
              <span className="text-xs bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-1 rounded-full font-bold">
                총 {total}명
              </span>
            </div>
            
            <div className="flex space-x-1 bg-white p-1 rounded-lg border border-gray-200 shadow-sm text-sm">
              <button 
                onClick={() => setStatusFilter('ALL')} 
                className={`px-3 py-1.5 rounded-md font-bold transition-all ${statusFilter === 'ALL' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-500 hover:bg-gray-50'}`}
              >
                전체보기
              </button>
              <button 
                onClick={() => setStatusFilter('ENROLLED')} 
                className={`px-3 py-1.5 rounded-md font-bold transition-all ${statusFilter === 'ENROLLED' ? 'bg-green-50 text-green-700' : 'text-gray-500 hover:bg-gray-50'}`}
              >
                재학생
              </button>
              <button 
                onClick={() => setStatusFilter('DROPPED')} 
                className={`px-3 py-1.5 rounded-md font-bold transition-all ${statusFilter === 'DROPPED' ? 'bg-red-50 text-red-700' : 'text-gray-500 hover:bg-gray-50'}`}
              >
                자퇴/제적
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-gray-100/50 border-b border-gray-200 text-gray-500 font-bold whitespace-nowrap">
                  <th className="p-4">이름</th>
                  <th className="p-4">생년월일</th>
                  <th className="p-4">학번</th>
                  <th className="p-4">학년/반</th>
                  <th className="p-4">상태</th>
                  <th className="p-4">교과</th>
                  <th className="p-4 text-center">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {(statusFilter === 'ALL' ? students : students.filter(s => s.status === statusFilter)).map((std) => (
                  <tr key={std.student_id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="p-4 font-bold text-gray-900">{std.name}</td>
                    <td className="p-4 text-gray-500">{std.birth_date}</td>
                    <td className="p-4 text-gray-500">{std.student_no || '-'}</td>
                    <td className="p-4 text-gray-600">
                      {std.grade ? `${std.grade}학년 ${std.class_room}반` : '-'}
                    </td>
                    <td className="p-4">
                      <span className={`inline-block px-2 py-0.5 text-xs font-bold rounded-md border ${
                        std.status === 'ENROLLED' ? 'bg-green-50 text-green-700 border-green-200' :
                        std.status === 'APPLIED' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                        std.status === 'DROPPED' ? 'bg-red-50 text-red-700 border-red-200' :
                        'bg-gray-50 text-gray-700 border-gray-200'
                      }`}>
                        {std.status}
                      </span>
                    </td>
                    <td className="p-4 text-gray-500 text-xs">
                      {std.subjects && std.subjects.length > 0 
                        ? std.subjects.map(s => s.subject_name).join(', ') 
                        : '-'}
                    </td>
                    <td className="p-4 text-center space-x-2">
                      <button onClick={() => openEditModal(std)} className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(std.student_id, std.name)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {students.length === 0 && (
                  <tr>
                    <td colSpan="7" className="p-8 text-center text-gray-500">등록된 학생이 없습니다.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 추가/수정 모달 */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h3 className="text-xl font-bold text-gray-900 flex items-center">
                {editingStudent ? <Edit2 className="w-5 h-5 mr-2 text-indigo-600" /> : <Plus className="w-5 h-5 mr-2 text-indigo-600" />}
                {editingStudent ? '학생 정보 수정' : '신규 학생 등록'}
              </h3>
              <button onClick={closeModal} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">이름 *</label>
                  <input type="text" name="name" value={formData.name} onChange={handleFormChange} required className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-colors" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">생년월일 *</label>
                  <input type="date" name="birth_date" value={formData.birth_date} onChange={handleFormChange} required className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-colors" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">학번</label>
                  <input type="text" name="student_no" value={formData.student_no} onChange={handleFormChange} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-colors" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">지원번호</label>
                  <input type="text" name="applicant_no" value={formData.applicant_no} onChange={handleFormChange} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-colors" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">상태</label>
                  <select name="status" value={formData.status} onChange={handleFormChange} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-colors">
                    <option value="APPLIED">지원 (APPLIED)</option>
                    <option value="PASSED">합격 (PASSED)</option>
                    <option value="ENROLLED">재학 (ENROLLED)</option>
                    <option value="DROPPED">자퇴/취소 (DROPPED)</option>
                  </select>
                </div>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">학년</label>
                    <input type="number" name="grade" value={formData.grade} onChange={handleFormChange} min="1" max="6" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-colors" />
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">반</label>
                    <input type="number" name="class_room" value={formData.class_room} onChange={handleFormChange} min="1" max="20" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-colors" />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">수강 교과목 (쉼표로 구분)</label>
                <input type="text" name="subjects" value={formData.subjects} onChange={handleFormChange} placeholder="예: 수학, 영어, 정보(컴퓨터)" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-colors" />
              </div>

              <div className="pt-6 border-t border-gray-100 flex justify-end space-x-3">
                <button type="button" onClick={closeModal} className="px-5 py-2.5 text-sm font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors">
                  취소
                </button>
                <button type="submit" className="flex items-center space-x-1.5 px-6 py-2.5 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-sm hover:shadow-indigo-500/20 transition-all active:scale-[0.98]">
                  <Save className="w-4 h-4" />
                  <span>저장</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
