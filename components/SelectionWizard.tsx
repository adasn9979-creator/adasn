
import React, { useState, useEffect, useRef } from 'react';
import { getQuickProductInsight, getDeepProductInsight } from '../services/geminiService';
import { ProductInsight, CalculatorPrefill } from '../types';
import { useTranslation } from '../App';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
  <div className={`bg-slate-800/50 animate-pulse rounded-2xl ${className}`}></div>
);

const SelectionWizard: React.FC = () => {
  const { t, lang, prefillCalculator } = useTranslation();
  const [categoryIndex, setCategoryIndex] = useState(0);
  const [subCategory, setSubCategory] = useState('');
  const [insight, setInsight] = useState<Partial<ProductInsight> | null>(null);
  const [loadingQuick, setLoadingQuick] = useState(false);
  const [loadingDeep, setLoadingDeep] = useState(false);
  const [activeTab, setActiveTab] = useState<'strategy' | 'blueocean' | 'voc' | 'growth' | 'risk'>('strategy');
  
  const [loadingText, setLoadingText] = useState(t.wizard.analyzing);
  const loadingIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (categoryIndex >= t.categories.length) setCategoryIndex(0);
  }, [t.categories, categoryIndex]);

  useEffect(() => {
    return () => {
        if (loadingIntervalRef.current) window.clearInterval(loadingIntervalRef.current);
    };
  }, []);

  const handleAnalyze = async () => {
    if (!subCategory.trim()) return;
    
    setLoadingQuick(true);
    setLoadingDeep(true);
    setInsight(null);
    setLoadingText("老兵正在评估核心战术...");
    setActiveTab('strategy');

    let stepIndex = 0;
    const steps = [
        "老兵快速拆解品类逻辑...",
        "正在输出核心战略诊断...",
        "正在联网抓取 Noon 实时对手...",
        "分析蓝海缺口中...",
        "VoC 痛点深度挖掘...",
        "正在生成全量投研报告..."
    ];
    
    if (loadingIntervalRef.current) window.clearInterval(loadingIntervalRef.current);
    loadingIntervalRef.current = window.setInterval(() => {
        stepIndex = (stepIndex + 1) % steps.length;
        setLoadingText(steps[stepIndex]);
    }, 1500);

    try {
      const quickData = await getQuickProductInsight(t.categories[categoryIndex], subCategory, lang);
      setInsight(quickData);
      setLoadingQuick(false);

      const deepData = await getDeepProductInsight(t.categories[categoryIndex], subCategory, lang);
      setInsight(prev => ({ ...prev, ...deepData }));
    } catch (e) {
      console.error(e);
      alert("分析失败，请检查网络后重试。");
    } finally {
      setLoadingDeep(false);
      setLoadingQuick(false);
      if (loadingIntervalRef.current) window.clearInterval(loadingIntervalRef.current);
    }
  };

  const handleBridgeToCalculator = () => {
    if (!insight) return;
    
    const prefill: CalculatorPrefill = {
      sellingPrice: insight.priceTier?.low || 0,
      length: insight.estimatedSpecs?.length || 30,
      width: insight.estimatedSpecs?.width || 20,
      height: insight.estimatedSpecs?.height || 10,
      weightG: insight.estimatedSpecs?.weightG || 500,
      categoryName: insight.category || "",
      commissionRate: 15,
      sourceProduct: subCategory
    };
    
    prefillCalculator(prefill);
  };

  /**
   * 核心修复逻辑：杜绝 400 链接
   * 1. 优先使用 SKU 搜索，这是 Noon 最稳定的入向。
   * 2. 补全协议头 https:。
   * 3. 严格执行 encodeURIComponent 编码。
   */
  const getCompetitorLink = (comp: any) => {
    const NOON_BASE = 'https://www.noon.com/uae-en';
    
    // 策略 A：SKU 优先（最稳定）
    if (comp.sku && typeof comp.sku === 'string') {
        const cleanSku = comp.sku.trim().toUpperCase();
        if (cleanSku.startsWith('N')) {
            return `${NOON_BASE}/search?q=${encodeURIComponent(cleanSku)}`;
        }
    }

    // 策略 B：清理 AI 返回的 URL（兼容性处理）
    if (comp.url && typeof comp.url === 'string' && comp.url.includes('noon.com')) {
        let finalUrl = comp.url.trim();
        if (finalUrl.startsWith('//')) finalUrl = 'https:' + finalUrl;
        else if (!finalUrl.startsWith('http')) finalUrl = 'https://' + finalUrl;
        return finalUrl;
    }

    // 策略 C：关键词搜索备选（确保编码）
    const query = (comp.name || comp.sku || subCategory || '').toString().trim();
    if (query) {
        return `${NOON_BASE}/search?q=${encodeURIComponent(query)}`;
    }

    return `${NOON_BASE}/search`;
  };

  const getDemandColor = (score: number) => {
    if (score >= 80) return 'text-green-400';
    if (score >= 50) return 'text-yellow-400';
    return 'text-red-400';
  };
  
  const getBlueOceanColor = (score: number) => {
    if (score >= 80) return '#3b82f6'; 
    if (score >= 60) return '#60a5fa'; 
    return '#94a3b8'; 
  };

  const getVerdictStyle = (verdict?: string) => {
    switch (verdict) {
      case 'GO': return 'bg-green-500 text-white';
      case 'NO-GO': return 'bg-red-600 text-white';
      case 'CAUTION': return 'bg-yellow-400 text-black';
      default: return 'bg-slate-700 text-white';
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <div className="bg-white p-8 rounded-[2rem] shadow-xl border border-slate-100 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
           <span className="text-9xl">🇦🇪</span>
        </div>
        
        <div className="mb-8 relative z-10">
          <div className="flex items-center space-x-3 space-x-reverse mb-2">
            <span className="bg-slate-900 text-yellow-400 text-[10px] font-black px-2 py-1 rounded uppercase tracking-widest">NOON VETERAN OPS</span>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight">{t.wizard.title}</h2>
          </div>
          <p className="text-slate-500 text-sm font-medium">{t.wizard.sub}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 relative z-10">
          <div className="space-y-2">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">{t.wizard.categoryLabel}</label>
            <div className="relative">
              <select 
                value={categoryIndex} 
                onChange={(e) => setCategoryIndex(Number(e.target.value))} 
                className="w-full px-4 py-4 rounded-xl border-2 border-slate-100 bg-slate-50 focus:ring-0 focus:border-yellow-400 outline-none transition-all font-bold text-slate-700 appearance-none"
              >
                {t.categories.map((c: string, idx: number) => <option key={idx} value={idx}>{c}</option>)}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">▼</div>
            </div>
          </div>
          <div className="space-y-2">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">{t.wizard.subCategoryLabel}</label>
            <input 
              type="text" 
              placeholder={t.wizard.placeholder} 
              value={subCategory} 
              onChange={(e) => setSubCategory(e.target.value)} 
              className="w-full px-4 py-4 rounded-xl border-2 border-slate-100 bg-slate-50 focus:ring-0 focus:border-yellow-400 outline-none transition-all font-bold text-slate-800 placeholder:font-medium" 
            />
          </div>
        </div>

        <button 
          onClick={handleAnalyze} 
          disabled={loadingQuick || !subCategory} 
          className={`relative z-10 w-full py-5 rounded-xl font-black tracking-widest uppercase transition-all flex items-center justify-center space-x-3 ${loadingQuick ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-yellow-400 text-black hover:bg-yellow-300 hover:shadow-lg hover:-translate-y-1 active:translate-y-0 shadow-[0_4px_15px_rgba(250,204,21,0.4)]'}`}
        >
          {loadingQuick ? (
             <span className="flex items-center gap-3">
                 <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin"></div> 
                 <span className="animate-pulse">{loadingText}</span>
             </span>
          ) : (
             <span className="flex items-center gap-2">🔍 {t.wizard.button}</span>
          )}
        </button>
      </div>

      {insight && (
        <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
          <div className="bg-slate-900 text-white rounded-[2.5rem] shadow-2xl relative border border-slate-800 overflow-hidden">
            <div className="p-8 md:p-10 border-b border-slate-800 relative">
               <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-yellow-400 via-orange-500 to-yellow-400"></div>
               {loadingDeep && (
                 <div className="absolute top-3 right-8 flex items-center gap-2 text-[9px] font-black text-yellow-400 uppercase animate-pulse">
                   <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                   Deep Intel Loading...
                 </div>
               )}
               <div className="flex flex-col xl:flex-row justify-between items-start gap-8">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-4">
                      <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 text-[10px] font-bold uppercase border border-blue-500/20">{insight.category}</span>
                      <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-400 text-[10px] font-bold uppercase border border-purple-500/20">{insight.launchWindow}</span>
                    </div>
                    <h3 className="text-3xl md:text-5xl font-black tracking-tight mb-6">{subCategory}</h3>
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-6 relative overflow-hidden group hover:bg-white/10 transition-colors">
                        <div className={`absolute top-0 left-0 px-4 py-1.5 text-[10px] font-black uppercase tracking-widest ${getVerdictStyle(insight.verdict)}`}>
                            {insight.verdict}
                        </div>
                        <h4 className="mt-6 text-xl md:text-2xl font-black text-white mb-2">{insight.verdictTitle}</h4>
                        <p className="text-slate-300 font-medium leading-relaxed">
                             <span className="text-yellow-400 font-bold">老兵核心逻辑：</span>
                             {insight.decisionPoint}
                        </p>
                    </div>
                  </div>
                  <div className="flex flex-row xl:flex-col gap-4 min-w-[200px] w-full xl:w-auto">
                      <div className="flex-1 bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 text-center">
                          <div className={`text-5xl font-black ${getDemandColor(insight.demandScore || 0)}`}>{insight.demandScore || '--'}</div>
                          <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">{t.wizard.demand}</div>
                      </div>
                      <div className="flex-1 bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 text-center">
                           <div className="text-5xl font-black text-blue-400">{insight.blueOceanScore || '--'}</div>
                           <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">{t.wizard.blueOceanTitle}</div>
                      </div>
                  </div>
               </div>
            </div>

            <div className="flex border-b border-slate-800 px-6 overflow-x-auto bg-slate-900/50 sticky top-0 z-20 backdrop-blur-md">
              {[
                { id: 'strategy', label: t.wizard.tabStrategy, icon: '🎯' },
                { id: 'blueocean', label: t.wizard.tabBlueOcean, icon: '🌊' },
                { id: 'voc', label: t.wizard.tabVoc, icon: '🗣️' },
                { id: 'growth', label: t.wizard.tabGrowth, icon: '🚀' },
                { id: 'risk', label: t.wizard.tabRisk, icon: '🛡️' }
              ].map(tab => (
                <button 
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-8 py-5 text-sm font-bold uppercase tracking-wider transition-all border-b-2 whitespace-nowrap ${activeTab === tab.id ? 'border-yellow-400 text-yellow-400' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
                >
                  <span>{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            <div className="p-8 md:p-10 min-h-[400px]">
              {activeTab === 'strategy' && (
                <div className="space-y-8 animate-in fade-in zoom-in-95 duration-300">
                   <div className="bg-gradient-to-r from-yellow-400 to-orange-400 p-6 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-6 shadow-[0_8px_30px_rgba(250,204,21,0.3)]">
                      <div className="text-black">
                         <h4 className="font-black text-lg">🧮 利润一键穿透 (Finance Precision)</h4>
                         <p className="text-sm font-bold opacity-80">已自动同步建议售价与物流规格</p>
                      </div>
                      <button 
                        onClick={handleBridgeToCalculator}
                        className="bg-black text-yellow-400 px-8 py-3 rounded-xl font-black uppercase text-sm hover:scale-105 active:scale-95 transition-all shadow-xl"
                      >
                        跳转计算器算账 ↗
                      </button>
                   </div>

                   {loadingDeep && !insight.competitors ? (
                     <div className="space-y-4">
                        <Skeleton className="h-12 w-1/3" />
                        <Skeleton className="h-64 w-full" />
                     </div>
                   ) : insight.competitors && insight.competitors.length > 0 ? (
                     <div className="bg-white text-slate-900 rounded-3xl border border-slate-200 shadow-lg relative overflow-hidden">
                        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                             <div>
                                <h4 className="text-slate-900 font-black uppercase text-sm tracking-widest">{t.wizard.benchmarkTitle}</h4>
                                <p className="text-[10px] text-slate-500">已检索 Noon.ae 前台实时数据</p>
                             </div>
                             <div className="bg-yellow-400 px-3 py-1 rounded text-[10px] font-black uppercase">LIVE INTEL</div>
                        </div>
                        <div className="max-h-[500px] overflow-y-auto">
                            <table className="w-full text-left">
                                <thead className="bg-slate-50 sticky top-0 z-10 text-[10px] font-black uppercase text-slate-400 tracking-widest">
                                    <tr>
                                        <th className="px-6 py-3">Noon 产品信息 / SKU</th>
                                        <th className="px-6 py-3">售价 (AED)</th>
                                        <th className="px-6 py-3">评分/评论</th>
                                        <th className="px-6 py-3 text-right">实时链接</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                   {insight.competitors.map((comp, idx) => (
                                     <tr key={idx} className="hover:bg-yellow-50/50 transition-colors group">
                                        <td className="px-6 py-4">
                                            <div className="font-bold text-sm text-slate-800 line-clamp-1">{comp.name}</div>
                                            <div className="flex items-center gap-2 mt-1">
                                              {comp.sku && <span className="text-[9px] font-mono text-slate-400 border border-slate-200 px-1 rounded">{comp.sku}</span>}
                                              {comp.isExpress && <span className="bg-yellow-400 text-black px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-tighter italic">noon express</span>}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 font-black text-slate-900 text-lg">{comp.price}</td>
                                        <td className="px-6 py-4 text-xs font-medium text-slate-600">
                                            <span className="text-yellow-500 font-bold">★ {comp.rating}</span> <span className="text-[10px] text-slate-400">({comp.reviews})</span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <a href={getCompetitorLink(comp)} target="_blank" rel="noreferrer" className="inline-block text-[10px] font-bold px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-yellow-400 hover:text-black text-white transition-all">
                                               {t.wizard.checkOnNoon} ↗
                                            </a>
                                        </td>
                                     </tr>
                                   ))}
                                </tbody>
                            </table>
                        </div>
                     </div>
                   ) : null}
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-slate-800/30 p-8 rounded-3xl border border-slate-700/30">
                          <h4 className="text-slate-400 font-black uppercase text-[10px] tracking-widest mb-4">FBN 仓发建议</h4>
                          <p className="text-sm text-slate-300 mb-6 leading-relaxed">{insight.fbnSuitability}</p>
                          <div className="bg-slate-900 p-5 rounded-2xl border border-slate-700">
                             <span className="text-[10px] text-yellow-600 font-bold uppercase block mb-1">捆绑策略 (Bundle Idea)</span>
                             {loadingDeep && !insight.bundleStrategy ? <Skeleton className="h-4 w-full mt-2" /> : <p className="text-yellow-400 font-bold text-sm">{insight.bundleStrategy}</p>}
                          </div>
                      </div>
                      <div className="bg-slate-800/30 p-8 rounded-3xl border border-slate-700/30">
                          <h4 className="text-slate-400 font-black uppercase text-[10px] tracking-widest mb-4">定价雷达 (AED)</h4>
                          <div className="flex items-end justify-between mt-8">
                              <div className="text-center">
                                 <div className="text-3xl font-black text-white">{insight.priceTier?.low || '--'}</div>
                                 <div className="text-[10px] text-slate-500 uppercase font-bold mt-1">低位区间</div>
                              </div>
                              <div className="h-1.5 flex-1 bg-slate-700 mx-6 rounded-full relative">
                                 <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 bg-yellow-400 rounded-full shadow-[0_0_10px_rgba(250,204,21,0.5)]"></div>
                              </div>
                              <div className="text-center">
                                 <div className="text-3xl font-black text-white">{insight.priceTier?.high || '--'}</div>
                                 <div className="text-[10px] text-slate-500 uppercase font-bold mt-1">高位区间</div>
                              </div>
                          </div>
                      </div>
                   </div>
                </div>
              )}

              {activeTab === 'blueocean' && (
                <div className="space-y-8 animate-in fade-in zoom-in-95 duration-300">
                  {loadingDeep && !insight.blueOceanRadar ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <Skeleton className="h-48 w-full" />
                      <Skeleton className="h-48 w-full" />
                      <Skeleton className="h-48 w-full" />
                      <Skeleton className="h-48 w-full" />
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="bg-slate-800/30 p-8 rounded-3xl border border-slate-700/30">
                        <div className="flex justify-between items-start mb-6">
                          <h4 className="text-slate-400 font-black uppercase text-[10px] tracking-widest">1. Express 渗透率雷达</h4>
                          <span className="bg-blue-500 text-white text-[10px] font-black px-2 py-0.5 rounded">物流缺口</span>
                        </div>
                        <div className="flex items-center gap-8">
                          <div className="relative w-32 h-32 shrink-0">
                            <svg className="w-full h-full" viewBox="0 0 36 36">
                              <path className="stroke-slate-700 stroke-[3]" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" />
                              <path className="stroke-blue-400 stroke-[3] transition-all duration-1000" strokeDasharray={`${insight.blueOceanRadar?.expressPenetration || 0}, 100`} d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" strokeLinecap="round" />
                              <text x="18" y="20.5" className="fill-white font-black text-[8px] text-center" textAnchor="middle">{insight.blueOceanRadar?.expressPenetration || 0}%</text>
                            </svg>
                          </div>
                          <div>
                            <p className="text-xs text-slate-400 font-medium leading-relaxed">
                              { (insight.blueOceanRadar?.expressPenetration || 0) > 60 
                                ? "红海警示：大部分卖家已在 FBN 仓发，需卷差异化或价格。" 
                                : "蓝海机会：大量产品仍为自发货模式，入 FBN 仓发将获得巨大流量优势。"}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="bg-slate-800/30 p-8 rounded-3xl border border-slate-700/30">
                         <h4 className="text-slate-400 font-black uppercase text-[10px] tracking-widest mb-6">2. 价格段空网检测器</h4>
                         <div className="space-y-3">
                            {insight.blueOceanRadar?.priceGaps?.map((gap, i) => (
                               <div key={i} className={`p-3 rounded-xl flex items-center justify-between border ${gap.recommended ? 'bg-yellow-400/10 border-yellow-400/40 shadow-lg' : 'bg-slate-900 border-slate-700 opacity-60'}`}>
                                  <div>
                                     <div className="text-xs font-black text-white">{gap.range} AED</div>
                                     <div className={`text-[9px] font-bold uppercase tracking-widest mt-0.5 ${gap.density === 'Low' || gap.density === 'Empty' ? 'text-green-400' : 'text-red-400'}`}>
                                        竞争强度: {gap.density}
                                     </div>
                                  </div>
                                  {gap.recommended && <div className="bg-yellow-400 text-black text-[9px] font-black px-2 py-1 rounded uppercase">推荐切入</div>}
                               </div>
                            ))}
                         </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'voc' && (
                  <div className="space-y-8 animate-in fade-in zoom-in-95 duration-300">
                      {loadingDeep && !insight.reviewAnalysis ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                           <Skeleton className="h-64 w-full" />
                           <Skeleton className="h-64 w-full" />
                        </div>
                      ) : insight.reviewAnalysis ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              <div className="bg-red-500/10 p-8 rounded-3xl border border-red-500/20">
                                  <h4 className="text-red-400 font-black uppercase text-[10px] tracking-widest mb-5">⚠️ 痛点反馈 (必须改良点)</h4>
                                  <ul className="space-y-4">
                                      {insight.reviewAnalysis.painPoints?.map((point, i) => (
                                          <li key={i} className="flex items-start gap-3 text-sm text-slate-300">
                                              <span className="text-red-500 mt-1">✕</span>
                                              <span>{point}</span>
                                          </li>
                                      ))}
                                  </ul>
                              </div>
                              <div className="bg-green-500/10 p-8 rounded-3xl border border-green-500/20">
                                  <h4 className="text-green-400 font-black uppercase text-[10px] tracking-widest mb-5">✅ 卖点提炼 (主图/A+核心)</h4>
                                  <ul className="space-y-4">
                                      {insight.reviewAnalysis.delighters?.map((point, i) => (
                                          <li key={i} className="flex items-start gap-3 text-sm text-slate-300">
                                              <span className="text-green-500 mt-1">✓</span>
                                              <span>{point}</span>
                                          </li>
                                      ))}
                                  </ul>
                              </div>
                          </div>
                      ) : null}
                  </div>
              )}

              {activeTab === 'growth' && (
                 <div className="space-y-8 animate-in fade-in zoom-in-95 duration-300">
                    {loadingDeep && !insight.monthlyTrend ? (
                      <Skeleton className="h-64 w-full" />
                    ) : insight.monthlyTrend ? (
                        <div className="bg-slate-800 p-8 rounded-3xl border border-slate-700">
                             <h4 className="text-slate-400 font-black uppercase text-[10px] tracking-widest mb-8">{t.wizard.trendTitle}</h4>
                             <div className="h-52 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={insight.monthlyTrend}>
                                        <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 11, fontWeight: 'bold'}} />
                                        <Tooltip cursor={{fill: '#1e293b', radius: 8}} contentStyle={{borderRadius: '16px', border: 'none', backgroundColor: '#0f172a', color: '#fff'}} />
                                        <Bar dataKey="trend" radius={[6, 6, 0, 0]} barSize={40}>
                                            {insight.monthlyTrend.map((entry, index) => <Cell key={`cell-${index}`} fill={getBlueOceanColor(entry.trend)} />)}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                             </div>
                        </div>
                    ) : null}
                 </div>
              )}

              {activeTab === 'risk' && (
                 <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
                     <div className="bg-red-500/10 p-8 rounded-3xl border border-red-500/20">
                         <h4 className="text-red-400 font-black uppercase text-[10px] tracking-widest mb-6">运营风险预警</h4>
                         <ul className="space-y-4">
                           {insight.risks?.map((risk, i) => (
                             <li key={i} className="flex items-start gap-4 text-sm text-slate-300">
                               <span className="text-red-500 mt-1">⚠️</span>
                               <span className="leading-relaxed">{risk}</span>
                             </li>
                           ))}
                         </ul>
                     </div>
                 </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SelectionWizard;
