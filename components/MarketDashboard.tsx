
import React, { useState, useEffect } from 'react';
import { getMarketTrends } from '../services/geminiService';
import { useTranslation } from '../App';
import { DashboardData, LogisticsMilestone, ExpressHeatmap, SocialPulse, ArbitrageOpportunity, InventoryRisk, SeasonalDNA } from '../types';

const LogisticsIndicator: React.FC<{ milestone: LogisticsMilestone; type: 'sea' | 'air' | 'fbn' }> = ({ milestone, type }) => {
    const isClosed = milestone.status === 'CLOSED';
    const isClosing = milestone.status === 'CLOSING';
    const icon = type === 'sea' ? '🚢' : type === 'air' ? '✈️' : '📦';
    const statusColor = isClosed ? 'bg-red-500' : isClosing ? 'bg-amber-500' : 'bg-emerald-500';
    const textColor = isClosed ? 'text-red-400' : isClosing ? 'text-amber-400' : 'text-emerald-400';

    return (
        <div className={`flex-1 p-4 rounded-2xl border transition-all ${isClosed ? 'bg-red-500/5 border-red-500/20' : isClosing ? 'bg-amber-500/5 border-amber-500/20 animate-pulse' : 'bg-white/5 border-white/10'}`}>
            <div className="flex justify-between items-start mb-2">
                <span className="text-xl">{icon}</span>
                <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-widest ${statusColor} text-white`}>{milestone.status}</span>
            </div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">{milestone.label}</p>
            <div className="flex items-baseline gap-2">
                <p className={`text-lg font-black ${isClosed ? 'text-slate-600' : 'text-white'}`}>{milestone.date}</p>
                {!isClosed && <span className={`text-[10px] font-bold ${textColor}`}>{milestone.daysLeft}d left</span>}
            </div>
        </div>
    );
};

const MarketDashboard: React.FC = () => {
  const { t, lang } = useTranslation();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTrends = async () => {
      setLoading(true);
      try {
        const result = await getMarketTrends(lang);
        setData(result);
      } catch (e) { console.error(e); } finally { setLoading(false); }
    };
    fetchTrends();
  }, [lang]);

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
      <div className="w-12 h-12 border-4 border-slate-200 border-t-yellow-400 rounded-full animate-spin"></div>
      <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Entering Operation Room...</p>
    </div>
  );

  const briefing = data?.briefing;

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20 text-slate-900">
      
      {/* 1. NEWS TICKER (High-End Dark) */}
      {briefing?.newsTicker && (
        <div className="bg-slate-900 text-white rounded-2xl overflow-hidden flex items-center h-12 shadow-2xl border border-white/5 relative">
           <div className="bg-yellow-400 text-black px-6 h-full flex items-center font-black text-xs uppercase tracking-widest shrink-0 z-20 shadow-[4px_0_15px_rgba(0,0,0,0.3)]">
              Veteran Intel
           </div>
           <div className="flex-1 overflow-hidden relative h-full">
               <div className="whitespace-nowrap animate-[marquee_30s_linear_infinite] absolute top-1/2 -translate-y-1/2">
                  {briefing.newsTicker.map((news, i) => (
                      <span key={i} className="mx-10 text-sm font-bold text-slate-300">
                          <span className="text-yellow-400 mr-3">●</span> {news}
                      </span>
                  ))}
               </div>
           </div>
           <div className="absolute right-0 w-20 h-full bg-gradient-to-l from-slate-900 to-transparent z-10"></div>
        </div>
      )}

      {/* 2. HERO: SEASONAL DNA & CAMPAIGN (Strategic View) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 bg-slate-900 rounded-[2.5rem] p-10 shadow-2xl relative overflow-hidden border border-white/10 group">
              <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none text-9xl">🐪</div>
              <div className="relative z-10 h-full flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-6">
                       <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase border border-emerald-500/30">Strategic Phase</span>
                       <span className="text-white/40 text-[10px] font-bold uppercase tracking-widest">{t.dashboard.daysLeft}: {briefing?.daysLeft}d</span>
                    </div>
                    <h2 className="text-4xl md:text-6xl font-black text-white mb-4 tracking-tighter leading-tight">
                        {briefing?.campaignPhase}
                    </h2>
                    <div className="flex flex-wrap gap-4 mt-8">
                        {briefing?.seasonalDNA && (
                            <div className="bg-white/5 backdrop-blur-md border border-white/10 p-6 rounded-3xl flex-1 min-w-[300px]">
                                <p className="text-yellow-400 font-black text-xs uppercase mb-3 flex items-center gap-2">
                                    ☀️ Seasonal DNA Alert
                                </p>
                                <p className="text-white text-sm font-bold mb-2">{briefing.seasonalDNA.weatherAlert}</p>
                                <p className="text-slate-400 text-xs leading-relaxed">{briefing.seasonalDNA.consumerPsychology}</p>
                                <div className="mt-4 pt-4 border-t border-white/5 text-[10px] font-black text-emerald-400 uppercase tracking-widest">
                                    Action: {briefing.seasonalDNA.inventoryAction}
                                </div>
                            </div>
                        )}
                    </div>
                  </div>
              </div>
          </div>
          
          {/* LOGISTICS CLOCK */}
          <div className="bg-slate-800 rounded-[2.5rem] p-8 border border-white/5 shadow-xl">
               <h4 className="text-white/40 font-black text-[10px] uppercase tracking-[0.2em] mb-6">Supply Chain Health</h4>
               <div className="space-y-4">
                  {briefing?.logisticsDeadlines && (
                      <>
                        <LogisticsIndicator milestone={briefing.logisticsDeadlines.seaFreightCutoff} type="sea" />
                        <LogisticsIndicator milestone={briefing.logisticsDeadlines.airFreightCutoff} type="air" />
                        <LogisticsIndicator milestone={briefing.logisticsDeadlines.inboundDeadline} type="fbn" />
                      </>
                  )}
               </div>
          </div>
      </div>

      {/* 3. HIGHLIGHTS ROW 1: EXPRESS HEATMAP & SOCIAL PULSE */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Express Heatmap Card */}
          <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100">
              <div className="flex justify-between items-center mb-8">
                  <div>
                      <h3 className="text-slate-900 font-black text-lg">Express 货架热力图</h3>
                      <p className="text-slate-400 text-[10px] uppercase font-bold tracking-widest">FBN Market Penetration</p>
                  </div>
                  <div className="w-10 h-10 bg-yellow-400 rounded-xl flex items-center justify-center text-xl">🔥</div>
              </div>
              <div className="space-y-6">
                  {briefing?.expressHeatmap?.map((item, i) => (
                      <div key={i} className="group cursor-default">
                          <div className="flex justify-between items-end mb-2">
                              <span className="text-sm font-black text-slate-800">{item.category}</span>
                              <div className="text-right">
                                  <span className={`text-[10px] font-black mr-2 ${item.trend === 'UP' ? 'text-emerald-500' : 'text-amber-500'}`}>
                                      {item.trend === 'UP' ? '▲' : '▼'}
                                  </span>
                                  <span className="text-lg font-black text-slate-900">{item.expressRatio}%</span>
                              </div>
                          </div>
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-slate-900 transition-all duration-1000 group-hover:bg-yellow-400" style={{ width: `${item.expressRatio}%` }}></div>
                          </div>
                          <p className="text-[10px] text-slate-500 mt-2 font-bold uppercase italic">{item.marketGap}</p>
                      </div>
                  ))}
              </div>
          </div>

          {/* Social Pulse Card */}
          <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100">
              <div className="flex justify-between items-center mb-8">
                  <div>
                      <h3 className="text-slate-900 font-black text-lg">GCC 社交脉搏</h3>
                      <p className="text-slate-400 text-[10px] uppercase font-bold tracking-widest">Real-time Social DNA</p>
                  </div>
                  <div className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center text-xl">📱</div>
              </div>
              <div className="grid grid-cols-1 gap-4">
                  {briefing?.socialPulse?.map((pulse, i) => (
                      <div key={i} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-indigo-200 transition-colors">
                          <div className="flex justify-between items-center mb-3">
                              <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">{pulse.platform}</span>
                              <div className="flex gap-1">
                                  {[...Array(5)].map((_, idx) => (
                                      <div key={idx} className={`w-1 h-3 rounded-full ${idx < pulse.relevanceScore / 20 ? 'bg-indigo-500' : 'bg-slate-200'}`}></div>
                                  ))}
                              </div>
                          </div>
                          <p className="text-sm font-black text-slate-800 mb-3">#{pulse.trendTopic}</p>
                          <div className="flex flex-wrap gap-2">
                              {pulse.keywords.map((kw, j) => (
                                  <span key={j} className="text-[9px] font-bold bg-white px-2 py-1 rounded-md border border-slate-200 text-slate-500">{kw}</span>
                              ))}
                          </div>
                      </div>
                  ))}
              </div>
          </div>
      </div>

      {/* 4. HIGHLIGHTS ROW 2: ARBITRAGE OPPORTUNITIES (Veteran View) */}
      <div className="bg-slate-900 rounded-[2.5rem] p-8 shadow-2xl border border-white/5 overflow-hidden relative">
          <div className="absolute -bottom-10 -right-10 text-white/5 font-black text-[12rem] pointer-events-none">NOON</div>
          <div className="relative z-10">
              <div className="flex justify-between items-center mb-10">
                  <div>
                      <h3 className="text-white font-black text-xl">跨平台利差看盘</h3>
                      <p className="text-slate-500 text-[10px] uppercase font-bold tracking-widest">Noon vs Amazon Arbitrage Radar</p>
                  </div>
                  <div className="bg-yellow-400 text-black px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-tighter">
                      套利机会扫描中...
                  </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {briefing?.arbitrage?.map((arb, i) => (
                      <div key={i} className="bg-white/5 border border-white/10 p-6 rounded-3xl hover:bg-white/10 transition-colors">
                          <h4 className="text-white text-sm font-black mb-4 truncate">{arb.product}</h4>
                          <div className="flex justify-between items-end mb-6">
                              <div>
                                  <p className="text-[9px] text-slate-500 uppercase font-bold mb-1">Price Gap</p>
                                  <p className="text-2xl font-black text-emerald-400">+{arb.gapPercent}%</p>
                              </div>
                              <div className="text-right">
                                  <p className="text-[9px] text-slate-500 uppercase font-bold mb-1">Amazon vs Noon</p>
                                  <p className="text-xs font-bold text-white">{arb.amazonPrice} vs {arb.noonPrice} <span className="text-[8px] text-slate-500">AED</span></p>
                              </div>
                          </div>
                          <div className="bg-yellow-400/10 border border-yellow-400/20 p-3 rounded-xl text-[10px] text-yellow-400 font-bold leading-relaxed">
                              Strategy: {arb.strategy}
                          </div>
                      </div>
                  ))}
              </div>
          </div>
      </div>

      {/* 5. HIGHLIGHTS ROW 3: INVENTORY RISK (Margin Protection) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100">
              <h3 className="text-slate-900 font-black text-lg mb-2">库龄利润预警</h3>
              <p className="text-slate-400 text-[10px] uppercase font-bold tracking-widest mb-8">FBN Ageing vs Margin</p>
              <div className="space-y-4">
                  {briefing?.inventoryRisk?.map((risk, i) => (
                      <div key={i} className="p-4 rounded-2xl border border-slate-50 bg-slate-50">
                          <div className="flex justify-between items-center mb-2">
                              <span className="text-xs font-black text-slate-800">{risk.label}</span>
                              <span className="text-[10px] font-bold text-red-500 bg-red-50 px-2 py-0.5 rounded">{risk.currentAge} Days</span>
                          </div>
                          <p className="text-[11px] text-slate-600 mb-3 font-medium">{risk.profitImpact}</p>
                          <div className="text-[10px] font-black text-indigo-600 uppercase flex items-center gap-2">
                              <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-pulse"></span>
                              Action: {risk.action}
                          </div>
                      </div>
                  ))}
              </div>
          </div>
          
          {/* RISING STARS (Simplified) */}
          <div className="lg:col-span-2 bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100">
              <h3 className="text-emerald-600 font-black text-sm uppercase tracking-widest mb-8">🚀 Rising Stars - 小资品牌专供</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {data?.rising.map((item, i) => (
                    <div key={i} className="p-6 bg-emerald-50/50 rounded-3xl border border-emerald-100 group hover:scale-[1.02] transition-transform">
                        <div className="flex justify-between mb-2 font-black text-slate-800 text-lg tracking-tight">
                            <span>{item.name}</span>
                            <span className="text-emerald-600">{item.growthRate}</span>
                        </div>
                        <p className="text-xs text-slate-500 font-medium mb-4 leading-relaxed">{item.reason}</p>
                        <div className="bg-white/80 p-3 rounded-xl border border-emerald-100 text-[10px] font-black text-slate-700 uppercase">
                             {item.action}
                        </div>
                    </div>
                  ))}
              </div>
          </div>
      </div>
    </div>
  );
};

export default MarketDashboard;
