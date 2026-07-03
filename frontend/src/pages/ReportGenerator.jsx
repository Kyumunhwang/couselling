import React, { useEffect, useState } from 'react';
import { 
  FileText, 
  User, 
  Calendar, 
  CheckSquare, 
  Square, 
  Copy, 
  Download, 
  Check, 
  AlertTriangle 
} from 'lucide-react';
import api from '../api';

export default function ReportGenerator() {
  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [semester, setSemester] = useState('2026-1');
  const [logs, setLogs] = useState([]);
  const [selectedLogIds, setSelectedLogIds] = useState(new Set());
  
  // 편집기 텍스트 상태
  const [mergedText, setMergedText] = useState('');
  const [copySuccess, setCopySuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // 1. 학생 리스트 로드
  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const response = await api.get('/api/students?limit=100');
        // 재학생 또는 합격자만 보고서 작성 대상
        const activeStudents = response.data.items.filter(s => s.status === 'ENROLLED' || s.status === 'PASSED');
        setStudents(activeStudents);
      } catch (err) {
        console.error('학생 조회 실패:', err);
      }
    };
    fetchStudents();
  }, []);

  // 2. 학생 선택 시 상담 이력 취합용 원장 로드
  useEffect(() => {
    if (!selectedStudentId) {
      setLogs([]);
      setMergedText('');
      setSelectedLogIds(new Set());
      return;
    }
    fetchStudentLogs();
  }, [selectedStudentId, semester]);

  const fetchStudentLogs = async () => {
    setLoadingLogs(true);
    try {
      const response = await api.get(`/api/students/${selectedStudentId}/timeline`);
      // 해당 학기에 기입된 상담 로그로 필터링 (간단히 년도 매칭으로 가동)
      const targetYear = semester.split('-')[0];
      const semesterLogs = response.data.timeline_logs.filter(log => {
        const logYear = new Date(log.consulted_at).getFullYear().toString();
        return logYear === targetYear;
      });
      setLogs(semesterLogs);
      
      // 초기화
      setSelectedLogIds(new Set());
      setMergedText('');
    } catch (err) {
      console.error('상담 목록 로드 실패:', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  // 3. 상담 로그 개별 체크박스 토글
  const toggleLogSelection = (logId) => {
    const next = new Set(selectedLogIds);
    if (next.has(logId)) {
      next.delete(logId);
    } else {
      next.add(logId);
    }
    setSelectedLogIds(next);
  };

  // 4. 선택한 상담 이력 취합 병합 로직
  const handleMergeLogs = () => {
    if (selectedLogIds.size === 0) {
      alert('취합할 상담 일지를 선택해 주세요.');
      return;
    }

    // 선택된 로그들의 summary와 tags를 종합하여 초안 병합 텍스트 구성
    const selectedLogs = logs.filter(log => selectedLogIds.has(log.log_id));
    
    // 생활기록부용 정제 문체 양식에 맞춰 교사가 편집하기 쉽게 요약 취합
    const merged = selectedLogs.map((log, idx) => {
      const date = new Date(log.consulted_at).toLocaleDateString();
      const tagStr = log.tags ? ` [태그: ${log.tags}]` : '';
      return `(${date}) ${log.summary}.${tagStr} - ${log.content.replace(/\*\*\*/g, '')}`;
    }).join('\n\n');

    // 1000자 한도 제어하며 설정
    setMergedText(merged.substring(0, 1000));
  };

  // 5. 실시간 에디터 편집 & 글자 수 1000자 제어 (초과 시 차단)
  const handleEditorChange = (e) => {
    const text = e.target.value;
    if (text.length <= 1000) {
      setMergedText(text);
    }
  };

  // 6. 클립보드 복사
  const handleCopyToClipboard = () => {
    if (!mergedText) return;
    navigator.clipboard.writeText(mergedText);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  // 7. CSV 다운로드 기능
  const handleDownloadCsv = () => {
    if (!mergedText) return;
    const selectedStudent = students.find(s => s.student_id === parseInt(selectedStudentId));
    const studentName = selectedStudent ? selectedStudent.name : '학생';

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF"
      + `"학생명","학기","생활기록부 반영 정제 내용"\n`
      + `"${studentName}","${semester}","${mergedText.replace(/"/g, '""')}"`;
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `생기부보고서_${studentName}_${semester}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const selectedStudent = students.find(s => s.student_id === parseInt(selectedStudentId));

  return (
    <div className="space-y-6">
      {/* 타이틀 바 */}
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center space-x-2">
            <FileText className="w-6 h-6 text-blue-600 shrink-0" />
            <span>생기부 연계형 요약 보고서 생성기</span>
          </h2>
          <p className="text-gray-500 mt-1 font-light">학기별 축적된 상담 일지를 수동으로 취합하여 생활기록부 반영 양식으로 편집 및 내보내기합니다.</p>
        </div>
      </div>

      {/* 2-Column Split View */}
      <div className="grid grid-cols-12 gap-6">
        
        {/* Left Column (col-span-4): Data Source Selection */}
        <section className="col-span-4 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
            <h3 className="font-extrabold text-gray-900 text-sm">작성 대상 설정</h3>
            
            {/* 학생 선택 */}
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">학생 선택</label>
              <div className="relative">
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="">학생을 선택하세요</option>
                  {students.map(s => (
                    <option key={s.student_id} value={s.student_id}>
                      {s.name} ({s.student_no ? `${s.grade}학년 ${s.class_room}반` : '미배정'})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 학기 선택 */}
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">대상 학기</label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
              >
                <option value="2026-1">2026학년도 1학기</option>
                <option value="2026-2">2026학년도 2학기</option>
              </select>
            </div>

            {selectedStudentId && (
              <button
                onClick={handleMergeLogs}
                disabled={selectedLogIds.size === 0}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs shadow-md hover:shadow-blue-500/25 active:scale-95 transition-all duration-200 flex items-center justify-center space-x-1.5 disabled:opacity-40"
              >
                <span>선택한 상담 일지 취합하기 ({selectedLogIds.size}건)</span>
              </button>
            )}
          </div>

          {/* 상담 이력 리스트 (체크박스 선택용) */}
          {selectedStudentId && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4 max-h-[450px] overflow-y-auto">
              <h3 className="font-extrabold text-gray-900 text-sm flex items-center justify-between">
                <span>학기 내 상담 일지 선택</span>
                <span className="text-[10px] text-gray-400 font-bold">총 {logs.length}건</span>
              </h3>

              {loadingLogs ? (
                <div className="text-center p-6 text-gray-400 text-xs font-medium">데이터 로드 중...</div>
              ) : logs.length > 0 ? (
                <div className="space-y-3">
                  {logs.map(log => {
                    const isSelected = selectedLogIds.has(log.log_id);
                    return (
                      <div
                        key={log.log_id}
                        onClick={() => toggleLogSelection(log.log_id)}
                        className={`p-3 border rounded-xl cursor-pointer transition-all duration-150 flex items-start space-x-3 select-none ${
                          isSelected 
                            ? 'bg-blue-50/50 border-blue-300' 
                            : 'bg-white border-gray-200 hover:bg-gray-50/60'
                        }`}
                      >
                        <div className="mt-0.5 shrink-0">
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-blue-600" />
                          ) : (
                            <Square className="w-4 h-4 text-gray-300" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between text-[10px] font-bold text-gray-400">
                            <span>{new Date(log.consulted_at).toLocaleDateString()}</span>
                            <span>{log.teacher_name} 교사</span>
                          </div>
                          <p className="text-xs font-bold text-gray-800 truncate mt-1">{log.summary}</p>
                          <p className="text-[10px] text-gray-500 mt-1 truncate">{log.content.replace(/\*\*\*/g, '')}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center p-6 text-gray-400 text-xs font-light">해당 학기에 등록된 상담 일지가 없습니다.</div>
              )}
            </div>
          )}
        </section>

        {/* Right Column (col-span-8): Text Editor & Export */}
        <section className="col-span-8">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 h-full flex flex-col min-h-[480px]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-gray-900 text-sm">생활기록부 반영 텍스트 정제</h3>
              {mergedText && (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleCopyToClipboard}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 border border-gray-200 hover:bg-gray-50 text-gray-600 rounded-lg text-xs font-bold active:scale-95 transition-all duration-150"
                  >
                    {copySuccess ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-green-600" />
                        <span className="text-green-600">복사 완료</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>텍스트 복사</span>
                      </>
                    )}
                  </button>
                  <button
                    onClick={handleDownloadCsv}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-500 text-white rounded-lg text-xs font-bold shadow-sm active:scale-95 transition-all duration-150"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>엑셀 다운로드</span>
                  </button>
                </div>
              )}
            </div>

            {selectedStudentId ? (
              <div className="flex-1 flex flex-col space-y-4">
                {/* 실시간 글자수 한도 경고 */}
                {mergedText.length >= 1000 && (
                  <div className="p-3 bg-orange-50 border border-orange-200 text-orange-700 rounded-xl text-xs font-bold flex items-center space-x-1.5 animate-pulse">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>글자 수 한도(1000자)에 도달하였습니다. 더 이상 입력할 수 없습니다.</span>
                  </div>
                )}

                {/* 대형 에디터 */}
                <div className="flex-1 flex flex-col relative min-h-[300px]">
                  <textarea
                    value={mergedText}
                    onChange={handleEditorChange}
                    placeholder="왼쪽에서 상담 일지를 선택한 후 '취합하기'를 누르거나, 여기에 생활기록부 내용을 직접 작성하세요..."
                    className="w-full flex-1 bg-gray-50/50 border border-gray-200 hover:border-gray-300 rounded-2xl p-5 text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all duration-200 resize-none"
                  />
                  
                  {/* 글자수 카운터 */}
                  <div className={`absolute bottom-3 right-4 text-xs font-bold px-2 py-0.5 rounded-md ${
                    mergedText.length >= 950 ? 'bg-red-50 text-red-600' : 'bg-gray-100 text-gray-500'
                  }`}>
                    {mergedText.length} / 1000 자
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-2xl p-12 text-gray-400">
                <FileText className="w-12 h-12 text-gray-300 mb-2 shrink-0" />
                <span className="text-sm font-medium">상담 요약을 작성할 대상 학생을 먼저 선택해 주세요.</span>
              </div>
            )}
          </div>
        </section>

      </div>
    </div>
  );
}
