import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Pin, 
  Calendar, 
  Tag, 
  Lock, 
  Unlock, 
  AlertTriangle, 
  Check, 
  Save, 
  FileEdit,
  Clock,
  Send
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  LineChart, 
  Line 
} from 'recharts';
import api from '../api';

export default function StudentTimeline() {
  const { studentId } = useParams();
  const navigate = useNavigate();
  
  // 상태 변수들
  const [profile, setProfile] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // 정렬 및 필터 상태
  const [sortOrder, setSortOrder] = useState('desc'); // desc: 최신순, asc: 과거순
  const [categoryFilter, setCategoryFilter] = useState({
    ADMISSION: true,
    HOMEROOM: true,
    SUBJECT: true,
    STAFF: true
  });

  // 상담 작성 폼 상태
  const [category, setCategory] = useState('HOMEROOM');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [securityLevel, setSecurityLevel] = useState(3); // 1: 민감, 2: 내부, 3: 일반
  const [tagsInput, setTagsInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formSuccess, setFormSuccess] = useState(false);

  // 임시저장 상태
  const [autoSaveStatus, setAutoSaveStatus] = useState('');
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const autoSaveTimerRef = useRef(null);

  // 역할별 명칭 및 색상 매핑
  const categoryMeta = {
    ADMISSION: { label: '입학', bg: 'bg-blue-50 border-blue-100 text-blue-800', badgeBg: 'bg-blue-500' },
    HOMEROOM: { label: '담임', bg: 'bg-green-50 border-green-100 text-green-800', badgeBg: 'bg-green-500' },
    SUBJECT: { label: '교과', bg: 'bg-orange-50 border-orange-100 text-orange-800', badgeBg: 'bg-orange-500' },
    STAFF: { label: '행정', bg: 'bg-gray-100 border-gray-200 text-gray-800', badgeBg: 'bg-gray-500' }
  };

  // 1. 컴포넌트 마운트 및 데이터 로드
  useEffect(() => {
    fetchTimeline();
    checkForRestoreDraft();

    // 30초 주기 자동 저장 타이머 셋업
    autoSaveTimerRef.current = setInterval(() => {
      triggerAutoSave();
    }, 30000);

    return () => {
      if (autoSaveTimerRef.current) {
        clearInterval(autoSaveTimerRef.current);
      }
    };
  }, [studentId]);

  const fetchTimeline = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get(`/api/students/${studentId}/timeline`);
      setProfile(response.data.student_profile);
      setLogs(response.data.timeline_logs);
    } catch (err) {
      console.error(err);
      if (err.response && err.response.data && err.response.data.detail) {
        setError(err.response.data.detail);
      } else {
        setError('타임라인 정보를 가져오는 중 에러가 발생했습니다.');
      }
    } finally {
      setLoading(false);
    }
  };

  // 2. 임시저장(Auto-save) 복구 검증
  const checkForRestoreDraft = () => {
    const draftKey = `counselling_draft_student_${studentId}`;
    const savedDraft = localStorage.getItem(draftKey);
    if (savedDraft) {
      setShowRestoreModal(true);
    }
  };

  const restoreDraft = () => {
    const draftKey = `counselling_draft_student_${studentId}`;
    const savedDraft = localStorage.getItem(draftKey);
    if (savedDraft) {
      const draft = JSON.parse(savedDraft);
      setCategory(draft.category || 'HOMEROOM');
      setSummary(draft.summary || '');
      setContent(draft.content || '');
      setSecurityLevel(draft.security_level || 3);
      setTagsInput(draft.tagsInput || '');
      setAutoSaveStatus('임시 저장본이 복구되었습니다.');
    }
    setShowRestoreModal(false);
  };

  const discardDraft = () => {
    const draftKey = `counselling_draft_student_${studentId}`;
    localStorage.removeItem(draftKey);
    setShowRestoreModal(false);
  };

  // 3. 로컬스토리지 자동 임시저장 실행
  const triggerAutoSave = () => {
    // 본문이나 제목이 비어있으면 저장 안 함
    if (!summary.trim() && !content.trim()) return;

    const draftKey = `counselling_draft_student_${studentId}`;
    const draftData = {
      category,
      summary,
      content,
      security_level: securityLevel,
      tagsInput,
      timestamp: new Date().toISOString()
    };
    localStorage.setItem(draftKey, JSON.stringify(draftData));
    
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    setAutoSaveStatus(`방금 전 자동 저장됨 (${timeStr})`);
  };

  // 4. 상담 기록 작성 제출
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!summary.trim() || !content.trim()) {
      alert('상담 요약과 내용을 입력해 주세요.');
      return;
    }

    setSubmitting(true);
    setFormSuccess(false);

    try {
      await api.post('/api/consultations', {
        student_id: parseInt(studentId),
        category,
        summary,
        content,
        security_level: securityLevel,
        tags: tagsInput,
        consulted_at: new Date().toISOString()
      });

      setFormSuccess(true);
      setSummary('');
      setContent('');
      setTagsInput('');
      setSecurityLevel(3);
      
      // 작성 성공 시 로컬스토리지 임시저장 데이터 삭제
      const draftKey = `counselling_draft_student_${studentId}`;
      localStorage.removeItem(draftKey);
      setAutoSaveStatus('');

      // 목록 갱신
      fetchTimeline();

      setTimeout(() => {
        setFormSuccess(false);
      }, 3000);
    } catch (err) {
      console.error(err);
      alert('상담 저장에 실패했습니다. 다시 시도해 주세요.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-gray-500 font-medium">타임라인 데이터를 로드하는 중...</div>;
  }

  if (error) {
    return (
      <div className="space-y-6">
        <Link to="/students" className="flex items-center space-x-2 text-sm font-bold text-gray-500 hover:text-gray-900 mb-4">
          <ArrowLeft className="w-4 h-4" />
          <span>목록으로 돌아가기</span>
        </Link>
        <div className="p-6 bg-red-50 border border-red-200 text-red-700 rounded-2xl">
          <h3 className="font-bold text-lg">접근 차단됨</h3>
          <p className="mt-2 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  // 5. 정렬 및 필터 처리
  // - security_level == 1 인 Pinned 로그 분리 및 최상단 고정 노출 (Pinned Post 룰)
  const pinnedLogs = logs.filter(log => log.security_level === 1);
  const normalLogs = logs.filter(log => log.security_level !== 1);

  // 카테고리 필터 적용
  const filterAndSort = (items) => {
    return items
      .filter(log => categoryFilter[log.category])
      .sort((a, b) => {
        const dateA = new Date(a.consulted_at);
        const dateB = new Date(b.consulted_at);
        return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
      });
  };

  const displayPinnedLogs = filterAndSort(pinnedLogs);
  const displayNormalLogs = filterAndSort(normalLogs);

  // 출결율 도넛 차트 데이터 구성
  const attendancePieData = [
    { name: '출결일', value: profile.attendance_rate },
    { name: '결석일', value: 100 - profile.attendance_rate }
  ];
  const COLORS = ['#3B82F6', '#E2E8F0'];

  // 정서 평가 스파크라인 데이터 구성
  const sparklineData = profile.emotion_sparkline.map((val, idx) => ({ index: idx, val }));

  return (
    <div className="space-y-6">
      {/* 뒤로가기 버튼 */}
      <Link to="/students" className="inline-flex items-center space-x-2 text-sm font-bold text-gray-500 hover:text-gray-900 transition-colors">
        <ArrowLeft className="w-4 h-4" />
        <span>학생 목록으로 돌아가기</span>
      </Link>

      {/* 3-Column Grid Layout */}
      <div className="grid grid-cols-12 gap-6">
        
        {/* Left Column (col-span-3): Student Profile Card */}
        <section className="col-span-3 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col items-center text-center">
            {/* 프로필 이미지/아바타 */}
            <div className="w-20 h-20 rounded-full bg-blue-600/10 text-blue-600 font-extrabold text-3xl flex items-center justify-center shadow-inner mb-4">
              {profile.name.substring(0, 2)}
            </div>
            
            <h2 className="text-xl font-extrabold text-gray-900">{profile.name}</h2>
            <span className="text-xs text-gray-400 font-medium mt-1">
              {profile.student_no ? `학번: ${profile.student_no}` : `지원번호: ${profile.applicant_no}`}
            </span>

            {/* 학적 상태 뱃지 */}
            <span className={`inline-block mt-3 px-3 py-1 text-xs font-bold rounded-full ${
              profile.status === 'ENROLLED' ? 'bg-green-50 text-green-700 border border-green-200' :
              profile.status === 'APPLIED' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
              profile.status === 'PASSED' ? 'bg-yellow-50 text-yellow-700 border border-yellow-200' :
              'bg-gray-100 text-gray-700 border border-gray-200'
            }`}>
              {profile.status === 'ENROLLED' ? '재학생' :
               profile.status === 'APPLIED' ? '입학상담원' :
               profile.status === 'PASSED' ? '합격자' : '휴학/퇴학'}
            </span>

            <div className="w-full border-t border-gray-100 my-6"></div>

            {/* Mini Charts: 출결/정서 평가 */}
            <div className="w-full space-y-6 text-left">
              {profile.status === 'ENROLLED' && (
                <div>
                  <h4 className="text-xs font-bold text-gray-400 tracking-wider mb-2">출결 변동 현황</h4>
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={attendancePieData}
                            innerRadius={20}
                            outerRadius={28}
                            dataKey="value"
                            startAngle={90}
                            endAngle={-270}
                          >
                            {attendancePieData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div>
                      <span className="text-lg font-extrabold text-gray-900 leading-none">{profile.attendance_rate}%</span>
                      <p className="text-[10px] text-gray-400 font-medium">최근 1개 학기 누적 출결율</p>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <h4 className="text-xs font-bold text-gray-400 tracking-wider mb-2">정서 진단 자가 평가 추이</h4>
                <div className="h-10 bg-gray-50/50 border border-gray-100 rounded-xl p-2 flex items-center justify-between">
                  <div className="w-2/3 h-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={sparklineData}>
                        <Line type="monotone" dataKey="val" stroke="#3B82F6" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <span className="text-xs font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">안정세</span>
                </div>
              </div>
            </div>

            <div className="w-full border-t border-gray-100 my-6"></div>

            {/* 누적 관심 해시태그 */}
            <div className="w-full text-left">
              <h4 className="text-xs font-bold text-gray-400 tracking-wider mb-3">누적 관심 태그</h4>
              <div className="flex flex-wrap gap-1.5">
                {profile.tags && profile.tags.length > 0 ? (
                  profile.tags.map((tag, idx) => (
                    <span key={idx} className="inline-flex items-center space-x-1 px-2.5 py-1 bg-gray-100 text-gray-600 rounded-lg text-xs font-semibold">
                      <Tag className="w-3 h-3 text-gray-400 shrink-0" />
                      <span>{tag}</span>
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-gray-400 font-light">등록된 태그가 없습니다.</span>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Center Column (col-span-6): Timeline Feed */}
        <section className="col-span-6 space-y-6">
          {/* 필터 및 정렬 바 */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 flex flex-col space-y-3 sm:flex-row sm:space-y-0 sm:items-center sm:justify-between">
            {/* 카테고리 필터 */}
            <div className="flex items-center flex-wrap gap-3">
              {Object.keys(categoryFilter).map((cat) => (
                <label key={cat} className="inline-flex items-center space-x-2 text-xs font-bold text-gray-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={categoryFilter[cat]}
                    onChange={() => setCategoryFilter(prev => ({ ...prev, [cat]: !prev[cat] }))}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>{categoryMeta[cat].label}</span>
                </label>
              ))}
            </div>

            {/* 정렬 셀렉터 */}
            <div className="flex items-center space-x-2 shrink-0">
              <span className="text-xs font-bold text-gray-400">정렬</span>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="bg-gray-50 border border-gray-200 text-xs font-bold text-gray-700 py-1 px-2.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
              >
                <option value="desc">최신순</option>
                <option value="asc">과거순</option>
              </select>
            </div>
          </div>

          {/* 수직 타임라인 피드 */}
          <div className="relative pl-6 space-y-6 border-l-2 border-gray-200">
            {/* Pinned Logs 최상단 고정 노출 */}
            {displayPinnedLogs.map((log) => (
              <div key={log.log_id} className="relative">
                {/* 수직 타임라인 마커 */}
                <span className="absolute -left-[31px] top-4 w-4 h-4 rounded-full border-4 border-white bg-red-500 shadow-sm z-10"></span>
                
                {/* 1등급 고정 상담 카드 (연한 붉은색 배경) */}
                <div className="bg-red-50/70 border border-red-200 rounded-2xl p-5 shadow-sm space-y-3 relative transition-all duration-200 hover:shadow-md hover:border-red-300">
                  <div className="absolute top-4 right-4 flex items-center space-x-1.5">
                    <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 bg-red-100 text-red-700 border border-red-200 rounded-full text-[10px] font-extrabold">
                      <Pin className="w-3 h-3 fill-red-500 text-red-500 shrink-0" />
                      <span>중요 고정</span>
                    </span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${categoryMeta[log.category].badgeBg}`}></span>
                    <span className="text-xs font-bold text-gray-400">{log.teacher_name} 교사</span>
                    <span className="text-[10px] text-gray-400 font-medium">•</span>
                    <span className="text-xs font-medium text-gray-400 flex items-center space-x-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{new Date(log.consulted_at).toLocaleDateString()}</span>
                    </span>
                  </div>

                  <h3 className="text-sm font-extrabold text-red-950 leading-tight pr-16">{log.summary}</h3>
                  
                  <p className="text-sm leading-relaxed text-red-900 whitespace-pre-wrap font-medium">{log.content}</p>

                  <div className="pt-2 border-t border-red-100 flex items-center justify-between">
                    <div className="flex flex-wrap gap-1">
                      {log.tags && log.tags.split(',').map((tag, idx) => (
                        <span key={idx} className="px-2 py-0.5 bg-red-100/60 text-red-700 rounded-md text-[10px] font-bold">
                          {tag.trim()}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center space-x-1 text-[10px] text-red-500 font-bold">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>1등급 비공개</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* 일반 Normal Logs 노출 */}
            {displayNormalLogs.length > 0 || displayPinnedLogs.length > 0 ? (
              displayNormalLogs.map((log) => (
                <div key={log.log_id} className="relative animate-fade-in">
                  {/* 수직 타임라인 마커 */}
                  <span className="absolute -left-[31px] top-4 w-4 h-4 rounded-full border-4 border-white bg-blue-500 shadow-sm z-10"></span>

                  {/* 일반 상담 카드 */}
                  <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-3 transition-all duration-200 hover:shadow-md hover:border-gray-300">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-0.5 text-[10px] font-extrabold rounded-md border ${categoryMeta[log.category].bg}`}>
                          {categoryMeta[log.category].label}
                        </span>
                        <span className="text-xs font-bold text-gray-500">{log.teacher_name} 교사</span>
                        <span className="text-[10px] text-gray-400 font-medium">•</span>
                        <span className="text-xs font-medium text-gray-400 flex items-center space-x-1">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{new Date(log.consulted_at).toLocaleDateString()}</span>
                        </span>
                      </div>
                      
                      {/* 보안등급 뱃지 */}
                      <span className="text-[10px] text-gray-400 font-bold flex items-center space-x-1">
                        {log.security_level === 2 ? (
                          <>
                            <Lock className="w-3 h-3 text-orange-400 shrink-0" />
                            <span className="text-orange-500">2등급 내부공유</span>
                          </>
                        ) : (
                          <>
                            <Unlock className="w-3 h-3 text-gray-400 shrink-0" />
                            <span>3등급 일반</span>
                          </>
                        )}
                      </span>
                    </div>

                    <h3 className="text-sm font-extrabold text-gray-900 leading-tight">{log.summary}</h3>
                    
                    {/* 마스킹 또는 원문 내용 렌더링 */}
                    <p className={`text-sm leading-relaxed whitespace-pre-wrap ${
                      log.content.includes('보안 처리된 민감 정보') 
                        ? 'text-gray-400 italic bg-gray-50 border border-gray-100 rounded-xl p-3 flex items-center space-x-2 font-medium' 
                        : 'text-gray-600 font-medium'
                    }`}>
                      {log.content.includes('보안 처리된 민감 정보') && <AlertTriangle className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />}
                      <span>{log.content}</span>
                    </p>

                    {log.tags && (
                      <div className="pt-2 border-t border-gray-50 flex flex-wrap gap-1">
                        {log.tags.split(',').map((tag, idx) => (
                          <span key={idx} className="px-2 py-0.5 bg-gray-100 text-gray-500 rounded-md text-[10px] font-bold">
                            {tag.trim()}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="p-12 text-center text-gray-400 font-light">해당 필터에 일치하는 상담 기록이 없습니다.</div>
            )}
          </div>
        </section>

        {/* Right Column (col-span-3): Quick Actions & Memo */}
        <section className="col-span-3 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-gray-900 flex items-center space-x-1.5">
                <FileEdit className="w-5 h-5 text-blue-600 shrink-0" />
                <span>간편 상담 일지 입력</span>
              </h3>
              
              {/* 임시저장 표시 알림창 */}
              {autoSaveStatus && (
                <span className="text-[10px] text-gray-400 font-bold flex items-center space-x-1 animate-pulse">
                  <Clock className="w-3 h-3 text-gray-400" />
                  <span>{autoSaveStatus}</span>
                </span>
              )}
            </div>

            {formSuccess && (
              <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-xl text-xs font-bold flex items-center space-x-1.5">
                <Check className="w-4 h-4 shrink-0" />
                <span>상담 일지가 성공적으로 저장되었습니다!</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">구분</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="HOMEROOM">담임 면담</option>
                  <option value="SUBJECT">교과 지도</option>
                  <option value="STAFF">행정/생활 지도</option>
                  <option value="ADMISSION">입학 상담원</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">상담 요약 (한 줄)</label>
                <input
                  type="text"
                  required
                  placeholder="예: 프로그래밍 과제 고민 상담"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs font-medium text-gray-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">상담 내용 (상세)</label>
                <textarea
                  required
                  rows={6}
                  placeholder="상담을 나눈 구체적인 이야기를 입력하세요..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs font-medium text-gray-800 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">보안 등급</label>
                <div className="grid grid-cols-3 gap-2">
                  {[1, 2, 3].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSecurityLevel(lvl)}
                      className={`py-1.5 px-2 rounded-lg text-[10px] font-bold border transition-all duration-200 active:scale-95 ${
                        securityLevel === lvl
                          ? lvl === 1 
                            ? 'bg-red-50 text-red-700 border-red-400 shadow-sm'
                            : lvl === 2
                              ? 'bg-orange-50 text-orange-700 border-orange-400 shadow-sm'
                              : 'bg-gray-100 text-gray-900 border-gray-400 shadow-sm'
                          : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      {lvl === 1 ? '1등급 민감' : lvl === 2 ? '2등급 내부' : '3등급 일반'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">해시태그 (쉼표 구분)</label>
                <input
                  type="text"
                  placeholder="#학업,#우울,#진로"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs font-medium text-gray-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="pt-2 flex items-center space-x-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 px-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-md hover:shadow-blue-500/25 active:scale-95 transition-all duration-200 text-xs flex items-center justify-center space-x-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5 shrink-0" />
                  <span>상담 저장</span>
                </button>
                <button
                  type="button"
                  onClick={triggerAutoSave}
                  className="py-2.5 px-3 border border-gray-200 hover:bg-gray-50 text-gray-600 font-bold rounded-xl text-xs active:scale-95 transition-all duration-200"
                  title="현재까지 작성 내용 임시저장"
                >
                  <Save className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </form>
          </div>
        </section>

      </div>

      {/* 6. 임시저장 데이터 복구 확인 모달 팝업 */}
      {showRestoreModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 border border-gray-100 animate-scale-in">
            <h3 className="font-extrabold text-gray-900 text-lg flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-orange-500 shrink-0" />
              <span>임시저장 복구</span>
            </h3>
            <p className="text-gray-500 text-xs font-medium mt-2 leading-relaxed">
              이전에 작성 중이던 상담 일지 초안이 로컬스토리지에 저장되어 있습니다. 복원하시겠습니까?
            </p>
            <div className="mt-6 flex items-center justify-end space-x-2">
              <button
                onClick={discardDraft}
                className="py-2 px-3 border border-gray-200 hover:border-red-200 hover:bg-red-50 text-gray-500 hover:text-red-600 rounded-lg text-xs font-bold transition-all duration-150"
              >
                삭제하기
              </button>
              <button
                onClick={restoreDraft}
                className="py-2 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold shadow-md hover:shadow-blue-500/20 transition-all duration-150 active:scale-95"
              >
                복원하기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
