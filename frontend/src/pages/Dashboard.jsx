import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Users, 
  MessageSquare, 
  AlertTriangle, 
  ChevronRight, 
  TrendingUp, 
  ArrowRight,
  TrendingDown
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  AreaChart, 
  Area 
} from 'recharts';
import api from '../api';

export default function Dashboard() {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState({ monthly_logs_count: 0, risk_students_count: 0 });
  const [funnel, setFunnel] = useState([]);
  const [dropReasons, setDropReasons] = useState([]);
  const [workload, setWorkload] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  // 1. 대시보드 모든 통계 API 로드
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [metricsRes, funnelRes, workloadRes, alertsRes] = await Promise.all([
          api.get('/api/dashboard/metrics'),
          api.get('/api/dashboard/funnel'),
          api.get('/api/dashboard/workload'),
          api.get('/api/dashboard/alerts')
        ]);
        
        setMetrics(metricsRes.data);
        setFunnel(funnelRes.data.funnel);
        setDropReasons(funnelRes.data.drop_reasons);
        setWorkload(workloadRes.data);
        setAlerts(alertsRes.data);
      } catch (err) {
        console.error('대시보드 데이터 로드 실패:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  if (loading) {
    return <div className="p-12 text-center text-gray-500 font-medium">대시보드 정보를 로드하는 중...</div>;
  }

  // 깔때기 차트 한국어 매칭 헬퍼
  const stageLabels = {
    LEAD: '최초 문의',
    CONSULTED: '사전 상담',
    INTERVIEW: '전형 면접',
    ACCEPTED: '합격',
    REGISTERED: '최종 등록'
  };

  const processedFunnelData = funnel.map(item => ({
    stageName: stageLabels[item.stage] || item.stage,
    count: item.value
  }));

  return (
    <div className="space-y-6">
      {/* 1. 상단 핵심 요약 지표 카드 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* 금월 총 상담 건수 */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold text-gray-400 tracking-wider">금월 총 상담 건수</span>
            <h3 className="text-2xl font-extrabold text-gray-900">{metrics.monthly_logs_count} 건</h3>
            <div className="flex items-center text-green-600 text-xs font-bold space-x-1.5 mt-2">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>전월 대비 12% 증가</span>
            </div>
          </div>
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shadow-inner">
            <MessageSquare className="w-6 h-6" />
          </div>
        </div>

        {/* 4주 미상담 위기 학생 수 */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold text-gray-400 tracking-wider">장기 미상담 관심 필요 학생</span>
            <h3 className="text-2xl font-extrabold text-red-600">{metrics.risk_students_count} 명</h3>
            <div className="flex items-center text-red-600 text-xs font-bold space-x-1.5 mt-2">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>최근 30일 이내 상담 이력 없음</span>
            </div>
          </div>
          <div className="w-12 h-12 bg-red-50 text-red-600 rounded-xl flex items-center justify-center shadow-inner">
            <Users className="w-6 h-6" />
          </div>
        </div>

        {/* 입학 등록 전환율 (Mock) */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold text-gray-400 tracking-wider">입학 상담 ➔ 등록 전환율</span>
            <h3 className="text-2xl font-extrabold text-gray-900">78.4 %</h3>
            <div className="flex items-center text-blue-600 text-xs font-bold space-x-1.5 mt-2">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>합격 대비 정식 등록율 양호</span>
            </div>
          </div>
          <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center shadow-inner">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

      </div>

      {/* 2. 차트 영역 (Middle Row) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* 교사별 상담 워크로드 (BarChart) */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm col-span-6 space-y-4">
          <h4 className="text-sm font-extrabold text-gray-900">교사별 상담 참여도 및 워크로드</h4>
          <div className="h-64">
            {workload.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={workload} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: '#F8FAFC' }} />
                  <Bar dataKey="count" fill="#3B82F6" radius={[4, 4, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-gray-400">데이터가 없습니다.</div>
            )}
          </div>
        </div>

        {/* 입학 파이프라인 (깔때기 시각화) */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-extrabold text-gray-900">입학 파이프라인 전환율</h4>
            <span className="text-[10px] text-gray-400 font-bold">단계별 전환율 추이</span>
          </div>
          
          <div className="grid grid-cols-12 gap-4 h-64">
            {/* 파이프라인 차트 (col-span-8) */}
            <div className="col-span-8 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={processedFunnelData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="stageName" stroke="#94A3B8" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="count" stroke="#6366F1" fill="#EEF2FF" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* 중도 이탈자 사유 리스트 (col-span-4) */}
            <div className="col-span-4 border-l border-gray-100 pl-4 overflow-y-auto h-full flex flex-col justify-center">
              <h5 className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mb-2">중도 포기 사유 분석</h5>
              {dropReasons.length > 0 ? (
                <div className="space-y-2">
                  {dropReasons.map((reason, idx) => (
                    <div key={idx} className="flex justify-between items-start text-xs font-semibold">
                      <span className="text-gray-500 truncate mr-2">{reason.reason}</span>
                      <span className="text-red-500 shrink-0 font-bold">{reason.count}건</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[10px] text-gray-400 font-light">등록된 이탈 사유가 없습니다.</p>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* 3. 하단 경고 및 알림 리스트 (Bottom Row) */}
      <div className="grid grid-cols-1 gap-6">
        
        {/* 장기 상담 미실시 (4주) 경고 알림 리스트 */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-extrabold text-gray-900 flex items-center space-x-1.5">
                <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
                <span>장기 상담 미실시 관리 필요 리스트</span>
              </h4>
              <p className="text-xs text-gray-400 font-light mt-0.5">최근 30일 이내에 담당 교직원으로부터 면담 및 기록이 누락된 재학생들입니다.</p>
            </div>
            <Link to="/students" className="inline-flex items-center space-x-1 text-xs font-bold text-blue-600 hover:text-blue-500">
              <span>전체 학생 조회</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            {alerts.length > 0 ? (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-400 font-bold">
                    <th className="p-3">학년/반</th>
                    <th className="p-3">이름</th>
                    <th className="p-3">최종 상담 일지 날짜</th>
                    <th className="p-3 text-center">조치</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                  {alerts.map((alert) => (
                    <tr key={alert.student_id} className="hover:bg-red-50/10 transition-colors">
                      <td className="p-3 font-bold text-gray-900">{alert.grade}학년 {alert.class_room}반</td>
                      <td className="p-3 font-bold text-gray-900">{alert.name}</td>
                      <td className="p-3 text-red-500 font-bold">{alert.last_consulted_at}</td>
                      <td className="p-3 text-center">
                        <Link
                          to={`/students/${alert.student_id}`}
                          className="inline-flex items-center space-x-1 px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg text-[10px] font-bold border border-red-200 transition-colors"
                        >
                          <span>즉시 면담</span>
                          <ChevronRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-8 text-center text-gray-400 font-light border border-dashed border-gray-100 rounded-2xl">
                장기 상담 미실시 관리 대상이 없습니다. 학급 관리 상태가 훌륭합니다!
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
